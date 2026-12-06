"""
Lógica de negocio del módulo sesiones.
Aquí van las reglas reales (cálculos, validaciones de negocio, orquestación).
No debe conocer detalles de HTTP ni de SQL directamente.
"""
import random
import string
import re
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from . import repository, schemas, models
from modules.usuarios import services as usuarios_services
from modules.ia import services as ia_services

# ── Moderación de contenido (Regla 8 de AGENTS.md) ──────────────────────────

PALABRAS_PROHIBIDAS = [
    r"\bidiota\b", r"\bestupido\b", r"\bmierda\b", r"\bimbecil\b",
    r"\bhijo de puta\b", r"\bculero\b", r"\bputa\b", r"\bperra\b"
]

TUTOR_MSG_PREFIX = "[TUTOR_IA]\n"
RESUMEN_MSG_PREFIX = "[RESUMEN_SESION]\n"


def contiene_mencion_tutor(texto: str) -> bool:
    """Detecta si el mensaje menciona @tutor para invocar a la IA en la sala."""
    return bool(re.search(r"@tutor\b", texto or "", flags=re.IGNORECASE))


def _formatear_mensaje_resp(
    m: models.MensajesSesion,
    usuarios_dict: dict[UUID, str]
) -> schemas.MensajeSesionResponse:
    raw_text = m.text or ""
    if raw_text.startswith(TUTOR_MSG_PREFIX):
        return schemas.MensajeSesionResponse(
            id=str(m.id),
            sesion_id=str(m.sesion_id),
            usuario_id="tutor-ia",
            usuario_nombre="Tutor IA",
            text=raw_text[len(TUTOR_MSG_PREFIX):],
            enviado_en=m.enviado_en,
            es_tutor_ia=True,
        )
    return schemas.MensajeSesionResponse(
        id=str(m.id),
        sesion_id=str(m.sesion_id),
        usuario_id=str(m.usuario_id),
        usuario_nombre=usuarios_dict.get(m.usuario_id, "Estudiante"),
        text=raw_text,
        enviado_en=m.enviado_en,
        es_tutor_ia=False,
    )


def moderar_texto(texto: str) -> str:
    """Filtra y censura lenguaje ofensivo en salas colaborativas."""
    texto_limpio = texto.strip()
    for patron in PALABRAS_PROHIBIDAS:
        texto_limpio = re.sub(patron, "***", texto_limpio, flags=re.IGNORECASE)
    return texto_limpio

def generar_codigo_sala(prefijo: str = "EST") -> str:
    """Genera un código amigable para unirse a salas (ej: EST-4921)."""
    letras = "".join(random.choices(string.ascii_uppercase, k=3))
    numeros = "".join(random.choices(string.digits, k=3))
    return f"{letras}-{numeros}"

# ── Lógica de Sesiones y Salas ──────────────────────────────────────────────

async def crear_sala(
    db: AsyncSession, 
    usuario_id: UUID, 
    tema: str
) -> schemas.SesionDetalleResponse:
    # 1. Generar código único
    codigo = None
    for _ in range(5):
        posible_codigo = generar_codigo_sala()
        existente = await repository.obtener_sesion_por_codigo(db, posible_codigo)
        if not existente:
            codigo = posible_codigo
            break
    if not codigo:
        codigo = f"SALA-{random.randint(1000, 9999)}"

    # 2. Crear sesión en DB
    sesion = await repository.crear_sesion(db, usuario_id, codigo, tema)
    
    # 3. Añadir al creador como participante
    await repository.agregar_o_reconectar_participante(db, sesion.id, usuario_id)

    # 4. Obtener detalle completo
    return await obtener_detalle_sala(db, sesion.id, usuario_id)

async def unirse_a_sala_por_codigo(
    db: AsyncSession, 
    usuario_id: UUID, 
    codigo: str
) -> schemas.SesionDetalleResponse:
    sesion = await repository.obtener_sesion_por_codigo(db, codigo)
    if not sesion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No se encontró ninguna sala activa con el código '{codigo}'"
        )
    
    await repository.agregar_o_reconectar_participante(db, sesion.id, usuario_id)
    return await obtener_detalle_sala(db, sesion.id, usuario_id)

async def obtener_detalle_sala(
    db: AsyncSession, 
    sesion_id: UUID, 
    usuario_id: UUID
) -> schemas.SesionDetalleResponse:
    sesion = await repository.obtener_sesion_por_id(db, sesion_id)
    if not sesion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sala de estudio no encontrada"
        )

    # Obtener participantes y sus nombres
    participantes_db = await repository.listar_participantes(db, sesion.id)
    user_ids = [p.usuario_id for p in participantes_db]
    if sesion.creador_id not in user_ids:
        user_ids.append(sesion.creador_id)

    usuarios_dict = {
        u.id: u.nombre for u in await usuarios_services.obtener_usuarios_por_ids(db, user_ids)
    }

    participantes_info = [
        schemas.ParticipanteInfo(
            id=str(p.id),
            usuario_id=str(p.usuario_id),
            nombre=usuarios_dict.get(p.usuario_id, "Estudiante"),
            conectado=p.conectado,
            unido_en=p.unido_en
        )
        for p in participantes_db
    ]

    # Obtener mensajes recientes
    mensajes_db = await repository.listar_mensajes_recientes(db, sesion.id, limit=50)
    msg_user_ids = list({m.usuario_id for m in mensajes_db if m.usuario_id not in usuarios_dict})
    if msg_user_ids:
        usuarios_extra = {
            u.id: u.nombre for u in await usuarios_services.obtener_usuarios_por_ids(db, msg_user_ids)
        }
        usuarios_dict.update(usuarios_extra)

    mensajes_info = [
        _formatear_mensaje_resp(m, usuarios_dict)
        for m in mensajes_db
        if not (m.text or "").startswith(RESUMEN_MSG_PREFIX)
    ]

    return schemas.SesionDetalleResponse(
        id=str(sesion.id),
        creador_id=str(sesion.creador_id),
        creador_nombre=usuarios_dict.get(sesion.creador_id, "Creador"),
        tema=sesion.tema,
        codigo_invitacion=sesion.codigo_invitacion,
        estado=sesion.estado,
        creada_en=sesion.creada_en,
        participantes=participantes_info,
        mensajes_recientes=mensajes_info
    )

async def enviar_mensaje(
    db: AsyncSession, 
    sesion_id: UUID, 
    usuario_id: UUID, 
    text: str
) -> schemas.MensajeSesionResponse:
    # 1. Moderación del texto
    texto_moderado = moderar_texto(text)
    if not texto_moderado:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El mensaje no puede estar vacío"
        )

    # 2. Validar que la sala exista y esté activa
    sesion = await repository.obtener_sesion_por_id(db, sesion_id)
    if not sesion or sesion.estado != "activa":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="La sala no está activa"
        )

    # 3. Guardar mensaje
    mensaje = await repository.guardar_mensaje(db, sesion_id, usuario_id, texto_moderado)
    
    # 4. Obtener nombre del emisor
    usuario = await usuarios_services.obtener_usuario_por_id(db, usuario_id)
    nombre = usuario.nombre if usuario else "Estudiante"

    return schemas.MensajeSesionResponse(
        id=str(mensaje.id),
        sesion_id=str(mensaje.sesion_id),
        usuario_id=str(mensaje.usuario_id),
        usuario_nombre=nombre,
        text=mensaje.text,
        enviado_en=mensaje.enviado_en,
        es_tutor_ia=False,
    )


async def responder_tutor_en_sala(
    db: AsyncSession,
    sesion_id: UUID,
    pregunta_usuario: str,
    emisor_nombre: str,
    pizarra: str = ""
) -> schemas.MensajeSesionResponse:
    """Genera una respuesta del Tutor IA contextualizada a la sala colaborativa y la persiste."""
    from modules.compartido.openrouter_client import chat_completion

    sesion = await repository.obtener_sesion_por_id(db, sesion_id)
    if not sesion or sesion.estado != "activa":
        raise HTTPException(status_code=400, detail="La sala no está activa")

    # Contexto reciente del chat grupal (últimos 10 mensajes)
    mensajes_db = await repository.listar_mensajes_recientes(db, sesion_id, limit=10)
    user_ids = list({m.usuario_id for m in mensajes_db})
    usuarios_dict = {
        u.id: u.nombre for u in await usuarios_services.obtener_usuarios_por_ids(db, user_ids)
    }

    historial_lines = []
    for m in mensajes_db:
        fmt = _formatear_mensaje_resp(m, usuarios_dict)
        historial_lines.append(f"{fmt.usuario_nombre}: {fmt.text[:240]}")
    historial_ctx = "\n".join(historial_lines) if historial_lines else "(Inicio de la conversación)"

    pizarra_ctx = (pizarra or "").strip()[:800] or "(Sin apuntes todavía)"

    system_prompt = (
        "Eres el Tutor IA participando en vivo dentro de una sala de estudio colaborativo en español.\n"
        f"Tema principal de la sala: {sesion.tema}\n"
        f"Apuntes actuales de la pizarra grupal:\n{pizarra_ctx}\n\n"
        "Reglas:\n"
        "- Responde de forma clara, didáctica y concisa (máximo 2-3 párrafos cortos o viñetas).\n"
        "- Dirígete al equipo y menciona a quien preguntó si ayuda a dar contexto.\n"
        "- Puedes usar Markdown limpio y LaTeX ($...$) si la duda es matemática o técnica.\n"
        "- Cierra con una breve pregunta guía o ejemplo práctico para fomentar el debate grupal."
    )

    user_prompt = (
        f"Contexto reciente del chat grupal:\n{historial_ctx}\n\n"
        f"Consulta directa de {emisor_nombre}: {pregunta_usuario}"
    )

    try:
        respuesta_ia = await chat_completion(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            model_key="tutor",
            temperature=0.6,
            max_tokens=1000,
        )
    except Exception as e:
        respuesta_ia = "Lo siento equipo, tuve un inconveniente temporal al consultar la IA. Intenten mencionar `@tutor` nuevamente en unos segundos."
        print(f"[ERROR] Falló @tutor en sala {sesion_id}: {e}")

    # Persistir en mensajes_sesion usando creador_id como FK y prefijo interno [TUTOR_IA]
    msg_guardado = await repository.guardar_mensaje(
        db,
        sesion_id,
        sesion.creador_id,
        f"{TUTOR_MSG_PREFIX}{respuesta_ia.strip()}"
    )

    return schemas.MensajeSesionResponse(
        id=str(msg_guardado.id),
        sesion_id=str(msg_guardado.sesion_id),
        usuario_id="tutor-ia",
        usuario_nombre="Tutor IA",
        text=respuesta_ia.strip(),
        enviado_en=msg_guardado.enviado_en,
        es_tutor_ia=True,
    )

async def salir_de_sala(
    db: AsyncSession, 
    sesion_id: UUID, 
    usuario_id: UUID
) -> None:
    """Abandona definitivamente la sala eliminando la membresía del participante (si no es el creador)."""
    sesion = await repository.obtener_sesion_por_id(db, sesion_id)
    if sesion and sesion.creador_id != usuario_id:
        await repository.eliminar_participante(db, sesion_id, usuario_id)
    else:
        await repository.marcar_desconexion_participante(db, sesion_id, usuario_id)


async def finalizar_sala(
    db: AsyncSession,
    sesion_id: UUID,
    usuario_id: UUID,
    pizarra: str = ""
) -> schemas.ResumenSesionResponse:
    from modules.compartido.openrouter_client import chat_completion
    from modules.progreso import services as progreso_services

    sesion = await repository.obtener_sesion_por_id(db, sesion_id)
    if not sesion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sala de estudio no encontrada"
        )
    if sesion.creador_id != usuario_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo el creador de la sala puede finalizarla"
        )

    # 1. Recopilar historial de chat (sin resúmenes previos) y participantes
    mensajes_db = await repository.listar_mensajes_recientes(db, sesion_id, limit=40)
    mensajes_chat = [m for m in mensajes_db if not (m.text or "").startswith(RESUMEN_MSG_PREFIX)]
    participantes_db = await repository.listar_participantes(db, sesion_id)

    user_ids = list({m.usuario_id for m in mensajes_chat} | {p.usuario_id for p in participantes_db})
    usuarios_dict = {
        u.id: u.nombre for u in await usuarios_services.obtener_usuarios_por_ids(db, user_ids)
    }

    pizarra_limpia = (pizarra or "").strip()
    if pizarra_limpia == "• Apuntes compartidos de la sesión:":
        pizarra_limpia = ""

    # 2. Generar resumen automático con IA (o resumen base si la sala no tuvo actividad)
    if mensajes_chat or pizarra_limpia:
        chat_lines = []
        for m in mensajes_chat:
            fmt = _formatear_mensaje_resp(m, usuarios_dict)
            chat_lines.append(f"- {fmt.usuario_nombre}: {fmt.text[:300]}")
        chat_ctx = "\n".join(chat_lines) if chat_lines else "(Sin mensajes en el chat)"
        pizarra_ctx = pizarra_limpia[:1500] if pizarra_limpia else "(Sin apuntes en la pizarra)"

        prompt_resumen = (
            f"Genera un resumen conciso y bien estructurado en Markdown (sin emojis) de una sesión de estudio grupal.\n"
            f"Tema de la sala: {sesion.tema}\n\n"
            f"Mensajes de la sesión:\n{chat_ctx}\n\n"
            f"Apuntes de la pizarra colaborativa:\n{pizarra_ctx}\n\n"
            "Estructura obligatoria en español:\n"
            "### Temas abordados\n"
            "- ...\n\n"
            "### Conclusiones clave\n"
            "- ...\n\n"
            "### Próximos pasos recomendados\n"
            "- ..."
        )
        try:
            resumen_md = await chat_completion(
                messages=[{"role": "user", "content": prompt_resumen}],
                model_key="tutor",
                temperature=0.45,
                max_tokens=1000,
            )
        except Exception as e:
            print(f"[ERROR] Falló generación de resumen IA para sala {sesion_id}: {e}")
            resumen_md = (
                f"### Temas abordados\n- Sesión de estudio sobre **{sesion.tema}**.\n\n"
                f"### Conclusiones clave\n- Se intercambiaron {len(mensajes_chat)} mensajes en equipo.\n\n"
                "### Próximos pasos recomendados\n- Repasar los apuntes guardados y practicar con una evaluación del tema."
            )
    else:
        resumen_md = (
            f"### Temas abordados\n- Sesión iniciada sobre **{sesion.tema}**.\n\n"
            "### Conclusiones clave\n- La sala fue cerrada sin mensajes ni apuntes registrados.\n\n"
            "### Próximos pasos recomendados\n- Abre una nueva sala e intenta usar `@tutor` o la pizarra compartida para generar un resumen detallado."
        )

    # 3. Guardar el resumen en mensajes_sesion (prefijo interno [RESUMEN_SESION])
    await repository.guardar_mensaje(
        db,
        sesion_id,
        sesion.creador_id,
        f"{RESUMEN_MSG_PREFIX}{resumen_md.strip()}"
    )

    # 4. Marcar sala como finalizada
    await repository.finalizar_sesion(db, sesion_id)

    # 5. Otorgar XP real (+35 XP) y actualizar racha a los participantes
    xp_otorgado = 35
    participantes_unicos = {p.usuario_id for p in participantes_db} | {sesion.creador_id}
    for uid in participantes_unicos:
        try:
            await progreso_services.otorgar_xp(
                db,
                uid,
                cantidad=xp_otorgado,
                motivo=f"Sesión colaborativa finalizada: {sesion.tema}",
            )
            await progreso_services.actualizar_racha(db, uid)
        except Exception as e:
            print(f"[WARN] No se pudo otorgar XP colaborativo a {uid}: {e}")

    return schemas.ResumenSesionResponse(
        sesion_id=str(sesion.id),
        tema=sesion.tema,
        estado="finalizada",
        resumen=resumen_md.strip(),
        xp_otorgado=xp_otorgado,
        creada_en=sesion.creada_en,
    )


async def obtener_resumen_sala(
    db: AsyncSession,
    sesion_id: UUID,
    usuario_id: UUID
) -> schemas.ResumenSesionResponse:
    sesion = await repository.obtener_sesion_por_id(db, sesion_id)
    if not sesion:
        raise HTTPException(status_code=404, detail="Sala de estudio no encontrada")

    mensajes_db = await repository.listar_mensajes_recientes(db, sesion_id, limit=50)
    resumen_text = None
    for m in reversed(mensajes_db):
        if (m.text or "").startswith(RESUMEN_MSG_PREFIX):
            resumen_text = m.text[len(RESUMEN_MSG_PREFIX):].strip()
            break

    if not resumen_text:
        resumen_text = (
            f"### Resumen no disponible\n"
            f"Esta sesión sobre **{sesion.tema}** aún no cuenta con un resumen automático generado."
        )

    return schemas.ResumenSesionResponse(
        sesion_id=str(sesion.id),
        tema=sesion.tema,
        estado=sesion.estado,
        resumen=resumen_text,
        xp_otorgado=0,
        creada_en=sesion.creada_en,
    )

async def listar_salas_publicas(
    db: AsyncSession
) -> List[schemas.SesionListItem]:
    sesiones_db = await repository.listar_sesiones_activas(db, limit=20)
    if not sesiones_db:
        return []

    creadores_ids = list({s.creador_id for s in sesiones_db})
    usuarios = await usuarios_services.obtener_usuarios_por_ids(db, creadores_ids)
    creadores_dict = {u.id: u.nombre for u in usuarios}
    conteos = await repository.contar_participantes_por_sesiones(db, [s.id for s in sesiones_db])

    return [
        schemas.SesionListItem(
            id=str(s.id),
            creador_id=str(s.creador_id),
            creador_nombre=creadores_dict.get(s.creador_id, "Estudiante"),
            tema=s.tema,
            codigo_invitacion=s.codigo_invitacion,
            estado=s.estado,
            participantes_count=conteos.get(s.id, 0),
            creada_en=s.creada_en
        )
        for s in sesiones_db
    ]


async def listar_mis_sesiones(
    db: AsyncSession,
    usuario_id: UUID
) -> List[schemas.SesionListItem]:
    sesiones_db = await repository.listar_sesiones_usuario(db, usuario_id, limit=20)
    if not sesiones_db:
        return []

    creadores_ids = list({s.creador_id for s in sesiones_db})
    usuarios = await usuarios_services.obtener_usuarios_por_ids(db, creadores_ids)
    creadores_dict = {u.id: u.nombre for u in usuarios}
    conteos = await repository.contar_participantes_por_sesiones(db, [s.id for s in sesiones_db])

    return [
        schemas.SesionListItem(
            id=str(s.id),
            creador_id=str(s.creador_id),
            creador_nombre=creadores_dict.get(s.creador_id, "Estudiante"),
            tema=s.tema,
            codigo_invitacion=s.codigo_invitacion,
            estado=s.estado,
            participantes_count=conteos.get(s.id, 0),
            creada_en=s.creada_en
        )
        for s in sesiones_db
    ]


async def generar_reto_ia_sala(
    db: AsyncSession,
    sesion_id: UUID
) -> schemas.RetoColaborativoResponse:
    from modules.compartido.openrouter_client import chat_completion_json
    from modules.compartido.prompts import EXAMEN_GENERATION_PROMPT

    sesion = await repository.obtener_sesion_por_id(db, sesion_id)
    if not sesion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sala de estudio no encontrada"
        )

    prompt = EXAMEN_GENERATION_PROMPT.format(
        tema_ruta=sesion.tema,
        titulo_leccion=f"Reto colaborativo en vivo: {sesion.tema}",
        tipo="Reto colaborativo grupal",
        nivel="Intermedio",
        dificultad="Progresiva",
        resumen=f"Preguntas prácticas y conceptuales para debatir en equipo sobre {sesion.tema}",
        num_preguntas=5,
    )

    try:
        res_json = await chat_completion_json(
            messages=[{"role": "user", "content": prompt}],
            model_key="ruta",
            temperature=0.65,
            max_tokens=2500,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"No se pudo generar el reto colaborativo con IA: {e}"
        )

    preguntas: List[schemas.RetoPregunta] = []
    for p in res_json.get("preguntas", []):
        opciones = p.get("opciones", [])
        if not p.get("pregunta") or not isinstance(opciones, list) or len(opciones) < 2:
            continue
        idx_corr = int(p.get("respuesta_correcta", p.get("correcta", 0)))
        if idx_corr < 0 or idx_corr >= len(opciones):
            idx_corr = 0
        preguntas.append(schemas.RetoPregunta(
            pregunta=str(p["pregunta"]).strip(),
            opciones=[str(o).strip() for o in opciones],
            correcta=idx_corr,
            explicacion=str(p.get("explicacion", "")).strip(),
        ))

    if not preguntas:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="La IA no devolvió preguntas válidas. Intenta generar otro reto."
        )

    return schemas.RetoColaborativoResponse(
        tema=sesion.tema,
        preguntas=preguntas,
    )

# ── Matchmaking y Endpoints de API_DOCS.md ───────────────────────────────────

async def buscar_companeros(
    db: AsyncSession, 
    usuario_id: UUID
) -> schemas.BusquedaSesionesResponse:
    # 1. Obtener contexto del usuario actual (su última ruta)
    rutas_usuario = await ia_services.listar_rutas(db, usuario_id)
    if rutas_usuario:
        ruta_actual = rutas_usuario[0].tema
        nivel_actual = rutas_usuario[0].nivel_objetivo
    else:
        ruta_actual = "Python Backend & Inteligencia Artificial"
        nivel_actual = "Intermedio"

    # 2. Obtener otros usuarios de la plataforma
    otros_usuarios = await usuarios_services.listar_otros_usuarios(db, usuario_id, limite=6)
    
    companeros: List[schemas.CompaneroSugerido] = []
    tags_default = ["Algoritmos", "Backend", "APIs", "Machine Learning", "Full Stack", "Data Science"]
    
    for i, user in enumerate(otros_usuarios):
        tag = tags_default[i % len(tags_default)]
        if user.intereses and isinstance(user.intereses, list) and len(user.intereses) > 0:
            tag = str(user.intereses[0])

        companeros.append(schemas.CompaneroSugerido(
            id=str(user.id),
            nombre=user.nombre,
            ruta_actual=user.objetivos or ruta_actual,
            nivel=user.nivel or "Intermedio",
            tag_interes=tag,
            disponible=True
        ))

    return schemas.BusquedaSesionesResponse(
        contexto_actual=schemas.ContextoActual(
            ruta=ruta_actual,
            nivel=nivel_actual
        ),
        companeros_sugeridos=companeros
    )

async def get_proxima_sesion(
    db: AsyncSession, 
    usuario_id: UUID
) -> schemas.ProximaSesionResponse:
    ultima = await repository.obtener_ultima_sesion_usuario(db, usuario_id)
    if not ultima:
        return schemas.ProximaSesionResponse(hay_sesion=False, sesion=None)

    participantes_count = await repository.contar_participantes(db, ultima.id)
    return schemas.ProximaSesionResponse(
        hay_sesion=True,
        sesion=schemas.SesionProxima(
            id=str(ultima.id),
            fecha_hora=ultima.creada_en.isoformat(),
            participantes_count=participantes_count,
            tema=ultima.tema,
            codigo_invitacion=ultima.codigo_invitacion
        )
    )
