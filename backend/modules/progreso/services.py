from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from datetime import datetime, date, timedelta
from uuid import UUID

from . import models, schemas
from modules.ia.models import RutaAprendizaje, Leccion
from sqlalchemy.orm import selectinload

def _utc_a_fecha_local(dt: datetime, tz_offset: int = 0) -> date:
    """Convierte un datetime UTC a la fecha local según getTimezoneOffset() (minutos tras UTC)."""
    offset_acotado = max(-840, min(840, int(tz_offset or 0)))
    return (dt - timedelta(minutes=offset_acotado)).date()

def _hoy_local(tz_offset: int = 0) -> date:
    return _utc_a_fecha_local(datetime.utcnow(), tz_offset)

async def otorgar_xp(db: AsyncSession, usuario_id: UUID, cantidad: int, motivo: str):
    nuevo_xp = models.XPHistorial(
        usuario_id=usuario_id,
        cantidad=cantidad,
        motivo=motivo
    )
    db.add(nuevo_xp)
    await db.commit()

async def actualizar_racha(db: AsyncSession, usuario_id: UUID, tz_offset: int = 0):
    result = await db.execute(
        select(models.Rachas).where(models.Rachas.usuario_id == usuario_id)
    )
    racha = result.scalars().first()
    
    hoy = _hoy_local(tz_offset)
    
    if not racha:
        racha = models.Rachas(
            usuario_id=usuario_id,
            dias_actuales=1,
            mejor_racha=1,
            ultima_actividad=hoy
        )
        db.add(racha)
    else:
        if racha.ultima_actividad == hoy:
            # Ya se actualizó hoy
            return racha
            
        ayer = hoy - timedelta(days=1)
        
        if racha.ultima_actividad == ayer:
            # Mantuvo la racha
            racha.dias_actuales += 1
            if racha.dias_actuales > racha.mejor_racha:
                racha.mejor_racha = racha.dias_actuales
        else:
            # Perdió la racha
            racha.dias_actuales = 1
            
        racha.ultima_actividad = hoy
        
    await db.commit()
    return racha

async def marcar_leccion_completada(
    db: AsyncSession,
    usuario_id: UUID,
    leccion_id: UUID,
    puntaje: int = 100,
    xp: int = 50,
    tz_offset: int = 0
):
    # Verificar que la lección exista y pertenezca a una ruta del usuario actual
    result = await db.execute(
        select(Leccion)
        .join(RutaAprendizaje, Leccion.ruta_id == RutaAprendizaje.id)
        .where(
            Leccion.id == leccion_id,
            RutaAprendizaje.usuario_id == usuario_id,
        )
    )
    leccion = result.scalars().first()
    if not leccion:
        raise ValueError("La lección no existe o no pertenece al usuario")

    puntaje_val = max(0, min(100, int(puntaje)))
    xp_val = max(10, min(500, int(xp)))

    # Verificar si ya está completada
    result_prog = await db.execute(
        select(models.ProgresoLeccion).where(
            models.ProgresoLeccion.usuario_id == usuario_id,
            models.ProgresoLeccion.leccion_id == leccion_id
        )
    )
    progreso = result_prog.scalars().first()
    
    if progreso and progreso.completado:
        # Actualizar mejor puntaje e intentos si vuelve a jugarla/evaluarla
        progreso.intentos = (progreso.intentos or 1) + 1
        if puntaje_val > (progreso.puntaje or 0):
            progreso.puntaje = puntaje_val
        await db.commit()
        return progreso

    if progreso:
        progreso.completado = True
        progreso.puntaje = puntaje_val
        progreso.intentos = (progreso.intentos or 0) + 1
        progreso.completado_en = datetime.utcnow()
    else:
        progreso = models.ProgresoLeccion(
            usuario_id=usuario_id,
            leccion_id=leccion_id,
            completado=True,
            puntaje=puntaje_val,
            intentos=1,
            completado_en=datetime.utcnow()
        )
        db.add(progreso)
    
    # Lógica de gamificación
    await otorgar_xp(db, usuario_id, cantidad=xp_val, motivo=f"Lección completada: {leccion.titulo}")
    await actualizar_racha(db, usuario_id, tz_offset=tz_offset)
    
    await db.commit()
    return progreso

async def obtener_dashboard(
    db: AsyncSession,
    usuario_id: UUID,
    tz_offset: int = 0
) -> schemas.DashboardProgresoResponse:
    # 1. Total de XP
    result = await db.execute(
        select(func.sum(models.XPHistorial.cantidad))
        .where(models.XPHistorial.usuario_id == usuario_id)
    )
    xp_total = result.scalar() or 0
    
    # 2. Racha (si pasaron >1 días sin actividad local, la racha actual visible es 0)
    result = await db.execute(
        select(models.Rachas).where(models.Rachas.usuario_id == usuario_id)
    )
    racha_obj = result.scalars().first()
    hoy = _hoy_local(tz_offset)
    ayer = hoy - timedelta(days=1)
    if not racha_obj:
        racha_data = schemas.RachasResponse(dias_actuales=0, mejor_racha=0, ultima_actividad=None)
    else:
        racha_vigente = (
            racha_obj.ultima_actividad is not None
            and racha_obj.ultima_actividad >= ayer
        )
        racha_data = schemas.RachasResponse(
            dias_actuales=racha_obj.dias_actuales if racha_vigente else 0,
            mejor_racha=racha_obj.mejor_racha,
            ultima_actividad=racha_obj.ultima_actividad
        )
        
    # 3. Últimos XP
    result = await db.execute(
        select(models.XPHistorial)
        .where(models.XPHistorial.usuario_id == usuario_id)
        .order_by(models.XPHistorial.fecha.desc())
        .limit(5)
    )
    ultimos_xp = result.scalars().all()
    
    # 4. Obtener Rutas y progresos
    result_rutas = await db.execute(
        select(RutaAprendizaje)
        .options(selectinload(RutaAprendizaje.lecciones))
        .where(RutaAprendizaje.usuario_id == usuario_id)
    )
    rutas = result_rutas.scalars().unique().all()

    result_progresos = await db.execute(
        select(models.ProgresoLeccion)
        .where(models.ProgresoLeccion.usuario_id == usuario_id, models.ProgresoLeccion.completado == True)
    )
    progresos = result_progresos.scalars().all()
    lecciones_completadas_ids = {p.leccion_id for p in progresos}

    total_lecciones = 0
    total_completadas = 0
    habilidades = []
    pendientes = []

    for ruta in rutas:
        lecciones_ruta = ruta.lecciones
        total_ruta = len(lecciones_ruta)
        completadas_ruta = sum(1 for l in lecciones_ruta if l.id in lecciones_completadas_ids)
        
        total_lecciones += total_ruta
        total_completadas += completadas_ruta
        
        porcentaje_ruta = int((completadas_ruta / total_ruta * 100)) if total_ruta > 0 else 0
        habilidades.append(schemas.Habilidad(nombre=ruta.tema, porcentaje=porcentaje_ruta))
        
        for l in sorted(lecciones_ruta, key=lambda x: x.orden):
            if l.id not in lecciones_completadas_ids:
                pendientes.append(l.titulo)

    progreso_general = int((total_completadas / total_lecciones * 100)) if total_lecciones > 0 else 0
    conceptos_reforzar = pendientes[:3]

    # Tracker Semanal (sincronizado con zona horaria local y todas las fuentes de actividad)
    lunes = hoy - timedelta(days=hoy.weekday())
    domingo = lunes + timedelta(days=6)
    
    # Consultar también XPHistorial de los últimos 9 días UTC para cubrir cualquier huso horario
    umbral_utc = datetime.utcnow() - timedelta(days=9)
    result_xp_semana = await db.execute(
        select(models.XPHistorial.fecha)
        .where(
            models.XPHistorial.usuario_id == usuario_id,
            models.XPHistorial.fecha >= umbral_utc
        )
    )
    fechas_xp = result_xp_semana.scalars().all()
    
    fechas_completadas: set[date] = set()
    for p in progresos:
        if p.completado_en:
            fecha_local = _utc_a_fecha_local(p.completado_en, tz_offset)
            if lunes <= fecha_local <= domingo:
                fechas_completadas.add(fecha_local)
                
    for f_xp in fechas_xp:
        if f_xp:
            fecha_local = _utc_a_fecha_local(f_xp, tz_offset)
            if lunes <= fecha_local <= domingo:
                fechas_completadas.add(fecha_local)
                
    if racha_data.dias_actuales > 0 and racha_obj and racha_obj.ultima_actividad:
        for d in range(racha_data.dias_actuales):
            dia_racha = racha_obj.ultima_actividad - timedelta(days=d)
            if lunes <= dia_racha <= hoy:
                fechas_completadas.add(dia_racha)
    
    dias_semana_map = ["L", "M", "M", "J", "V", "S", "D"]
    semana = []
    
    for i in range(7):
        dia_fecha = lunes + timedelta(days=i)
        completado = dia_fecha in fechas_completadas
        semana.append(
            schemas.DiaTracker(
                dia=dias_semana_map[i],
                completado=completado,
                es_hoy=(dia_fecha == hoy),
                fecha=dia_fecha.isoformat()
            )
        )

    return schemas.DashboardProgresoResponse(
        xp_total=xp_total,
        racha=racha_data,
        ultimos_xp=ultimos_xp,
        logros_obtenidos=[],
        progreso_ruta=progreso_general,
        lecciones_completadas_total=total_completadas,
        habilidades=habilidades,
        actividad_semana=semana,
        conceptos_reforzar=conceptos_reforzar
    )
