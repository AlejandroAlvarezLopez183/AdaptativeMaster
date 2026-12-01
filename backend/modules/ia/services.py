from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from fastapi import HTTPException
from uuid import UUID
from typing import List

from sqlalchemy.orm import selectinload
from . import models, schemas
from modules.compartido.openrouter_client import chat_completion, chat_completion_json
from modules.compartido.prompts import TUTOR_SYSTEM_PROMPT, RUTA_GENERATION_PROMPT

async def listar_rutas(db: AsyncSession, usuario_id: UUID) -> List[models.RutaAprendizaje]:
    result = await db.execute(
        select(models.RutaAprendizaje)
        .options(selectinload(models.RutaAprendizaje.lecciones))
        .where(models.RutaAprendizaje.usuario_id == usuario_id)
        .order_by(models.RutaAprendizaje.generada_en.desc())
    )
    return result.scalars().all()

async def obtener_ruta_por_id(db: AsyncSession, ruta_id: UUID, usuario_id: UUID) -> models.RutaAprendizaje:
    result = await db.execute(
        select(models.RutaAprendizaje)
        .options(selectinload(models.RutaAprendizaje.lecciones))
        .where(models.RutaAprendizaje.id == ruta_id, models.RutaAprendizaje.usuario_id == usuario_id)
    )
    ruta = result.scalars().first()
    if not ruta:
        raise HTTPException(status_code=404, detail="Ruta no encontrada")
    return ruta

async def obtener_leccion_por_id(db: AsyncSession, leccion_id: UUID) -> models.Leccion:
    result = await db.execute(
        select(models.Leccion).where(models.Leccion.id == leccion_id)
    )
    leccion = result.scalars().first()
    if not leccion:
        raise HTTPException(status_code=404, detail="Leccion no encontrada")
    return leccion


async def obtener_leccion_de_usuario(
    db: AsyncSession,
    leccion_id: UUID,
    usuario_id: UUID
) -> models.Leccion:
    result = await db.execute(
        select(models.Leccion)
        .join(models.RutaAprendizaje, models.Leccion.ruta_id == models.RutaAprendizaje.id)
        .where(
            models.Leccion.id == leccion_id,
            models.RutaAprendizaje.usuario_id == usuario_id,
        )
    )
    leccion = result.scalars().first()
    if not leccion:
        raise HTTPException(status_code=404, detail="Lección no encontrada")
    return leccion

async def generar_ruta(
    db: AsyncSession,
    usuario_id: UUID,
    ruta_in: schemas.RutaAprendizajeCreate
) -> models.RutaAprendizaje:
    # 1. Crear el registro base de la ruta
    nueva_ruta = models.RutaAprendizaje(
        usuario_id=usuario_id,
        tema=ruta_in.tema,
        nivel_objetivo=ruta_in.nivel_objetivo
    )
    db.add(nueva_ruta)
    await db.flush()  # Obtenemos el ID antes del commit

    # 2. Construir el prompt con el perfil del usuario y llamar al LLM
    prompt_usuario = RUTA_GENERATION_PROMPT.format(
        tema=ruta_in.tema,
        nivel=ruta_in.nivel_objetivo,
        tiempo=getattr(ruta_in, 'tiempo', '30 minutos al dia'),
        objetivo=getattr(ruta_in, 'objetivo', 'Crecimiento profesional'),
        estilo_aprendizaje=getattr(ruta_in, 'estilo_aprendizaje', 'Practico'),
        tono_tutor=getattr(ruta_in, 'tono_tutor', 'Amigable'),
    )

    try:
        ruta_generada = await chat_completion_json(
            messages=[
                {"role": "user", "content": prompt_usuario}
            ],
            model_key="ruta",
            temperature=0.4,
            max_tokens=8000,
        )
    except Exception as e:
        # Si la IA falla, hacemos rollback de la ruta base (no dejamos basura en la BD)
        await db.rollback()
        print(f"[ERROR] Falló OpenRouter al generar ruta: {e}")
        raise HTTPException(
            status_code=500,
            detail="La IA está saturada y no pudo generar tu temario. Por favor intenta de nuevo."
        )

    # 3. Persistir las lecciones generadas por el LLM
    lecciones_json = ruta_generada.get("lecciones", [])

    # Soporte por si la IA agrupa en 'modulos': [ { 'lecciones': [...] } ]
    if "modulos" in ruta_generada and isinstance(ruta_generada["modulos"], list):
        lecciones_json = []
        orden_idx = 1
        for mod in ruta_generada["modulos"]:
            mod_num = mod.get("numero") or mod.get("orden") or 1
            mod_titulo = mod.get("titulo") or f"Módulo {mod_num}"
            mod_desc = mod.get("descripcion", "")
            for lec in mod.get("lecciones", []):
                lec["orden"] = orden_idx
                lec["modulo_numero"] = mod_num
                lec["modulo_titulo"] = mod_titulo
                lec["modulo_descripcion"] = mod_desc
                lecciones_json.append(lec)
                orden_idx += 1

    for lec_data in lecciones_json:
        # Fallback de módulo si viene sin módulo explícito
        orden_lec = lec_data.get("orden", 1)
        mod_num_def = lec_data.get("modulo_numero") or ((orden_lec - 1) // 4 + 1)
        mod_tit_def = lec_data.get("modulo_titulo") or f"Módulo {mod_num_def}"
        mod_desc_def = lec_data.get("modulo_descripcion", "")

        leccion = models.Leccion(
            ruta_id=nueva_ruta.id,
            orden=orden_lec,
            titulo=lec_data.get("titulo", "Sin título"),
            dificultad=lec_data.get("dificultad", "Principiante"),
            contenido={
                "resumen": lec_data.get("resumen", ""),
                "objetivos": lec_data.get("objetivos", []),
                "tipo": lec_data.get("tipo", "lesson"),
                "tipo_minijuego": lec_data.get("tipo_minijuego", None),
                "datos_minijuego": lec_data.get("datos_minijuego", None),
                "modulo_numero": mod_num_def,
                "modulo_titulo": mod_tit_def,
                "modulo_descripcion": mod_desc_def,
            }
        )
        db.add(leccion)

    await db.commit()
    # Refrescamos la ruta cargando explícitamente la relación lecciones recién creadas
    await db.refresh(nueva_ruta, ["lecciones"])
    return nueva_ruta

async def enviar_mensaje_tutor(
    db: AsyncSession,
    leccion_id: UUID,
    texto: str,
    usuario_id: UUID | None = None
) -> schemas.MensajeTutorResponse:
    # 1. Recuperar la lección validando pertenencia del usuario
    if usuario_id is not None:
        leccion = await obtener_leccion_de_usuario(db, leccion_id, usuario_id)
    else:
        leccion = await obtener_leccion_por_id(db, leccion_id)

    contenido_leccion = leccion.contenido or {}
    leccion_contexto = (
        f"Lección: {leccion.titulo}\n"
        f"Resumen: {contenido_leccion.get('resumen', 'No disponible')}\n"
        f"Objetivos: {', '.join(contenido_leccion.get('objetivos', []))}"
    )

    # 1b. Leer perfil real del usuario para personalizar el prompt del Tutor IA
    objetivo_usuario = "Crecimiento profesional"
    estilo_aprendizaje = "Práctico"
    tono_tutor = "Amigable"
    if usuario_id is not None:
        from modules.usuarios.models import Usuario
        user_obj = await db.get(Usuario, usuario_id)
        if user_obj:
            if user_obj.objetivos and user_obj.objetivos.strip():
                objetivo_usuario = user_obj.objetivos.strip()
            prefs = user_obj.preferencias if isinstance(user_obj.preferencias, dict) else {}
            if prefs.get("estilo_aprendizaje"):
                estilo_aprendizaje = str(prefs["estilo_aprendizaje"])
            elif user_obj.nivel:
                estilo_aprendizaje = f"Práctico (Nivel {user_obj.nivel})"
            if prefs.get("tono_tutor"):
                tono_tutor = str(prefs["tono_tutor"])

    # 2. Recuperar historial de la conversación (últimos 10 mensajes)
    historial = await obtener_historial_chat(db, leccion_id)
    mensajes_previos = [
        {"role": m.rol, "content": m.text}
        for m in historial[-10:]  # Solo los últimos 10 para no exceder el contexto
    ]

    # 3. Guardar mensaje del usuario en la BD
    msg_usuario = models.MensajeTutor(
        leccion_id=leccion_id,
        rol="user",
        text=texto
    )
    db.add(msg_usuario)
    await db.flush()

    # 4. Construir el payload de mensajes para el LLM
    system_prompt = TUTOR_SYSTEM_PROMPT.format(
        leccion_contexto=leccion_contexto,
        objetivo_usuario=objetivo_usuario,
        estilo_aprendizaje=estilo_aprendizaje,
        tono_tutor=tono_tutor,
    )

    messages = [
        {"role": "system", "content": system_prompt},
        *mensajes_previos,
        {"role": "user", "content": texto},
    ]

    # 5. Llamar al LLM
    try:
        respuesta_llm = await chat_completion(
            messages=messages,
            model_key="tutor",
            temperature=0.7,
            max_tokens=800,
        )
    except Exception as e:
        respuesta_llm = "Lo siento, tuve un problema al procesar tu pregunta. Intenta de nuevo en un momento. "
        print(f"[ERROR] Fallo llamada a OpenRouter (tutor): {e}")

    # 6. Guardar respuesta del tutor en la BD
    msg_tutor = models.MensajeTutor(
        leccion_id=leccion_id,
        rol="assistant",
        text=respuesta_llm
    )
    db.add(msg_tutor)
    await db.commit()
    await db.refresh(msg_tutor)

    return msg_tutor

async def obtener_historial_chat(
    db: AsyncSession,
    leccion_id: UUID,
    usuario_id: UUID | None = None
) -> List[models.MensajeTutor]:
    if usuario_id is not None:
        await obtener_leccion_de_usuario(db, leccion_id, usuario_id)
    result = await db.execute(
        select(models.MensajeTutor)
        .where(models.MensajeTutor.leccion_id == leccion_id)
        .order_by(models.MensajeTutor.creado_en.asc())
    )
    return result.scalars().all()


async def listar_conversaciones_usuario(
    db: AsyncSession,
    usuario_id: UUID
) -> List[schemas.ConversacionTutorResumen]:
    stmt = (
        select(
            models.Leccion.id.label("leccion_id"),
            models.Leccion.titulo.label("leccion_titulo"),
            models.RutaAprendizaje.id.label("ruta_id"),
            models.RutaAprendizaje.tema.label("ruta_tema"),
            models.MensajeTutor.text.label("ultimo_mensaje"),
            models.MensajeTutor.rol.label("ultimo_rol"),
            models.MensajeTutor.creado_en.label("ultimo_mensaje_en"),
        )
        .join(models.Leccion, models.MensajeTutor.leccion_id == models.Leccion.id)
        .join(models.RutaAprendizaje, models.Leccion.ruta_id == models.RutaAprendizaje.id)
        .where(models.RutaAprendizaje.usuario_id == usuario_id)
        .order_by(models.MensajeTutor.creado_en.desc())
    )
    result = await db.execute(stmt)
    rows = result.all()

    conversaciones_map: dict[UUID, dict] = {}
    for row in rows:
        lec_id = row.leccion_id
        if lec_id not in conversaciones_map:
            conversaciones_map[lec_id] = {
                "leccion_id": lec_id,
                "leccion_titulo": row.leccion_titulo,
                "ruta_id": row.ruta_id,
                "ruta_tema": row.ruta_tema,
                "ultimo_mensaje": row.ultimo_mensaje,
                "ultimo_rol": row.ultimo_rol,
                "ultimo_mensaje_en": row.ultimo_mensaje_en,
                "total_mensajes": 1,
            }
        else:
            conversaciones_map[lec_id]["total_mensajes"] += 1

    return [schemas.ConversacionTutorResumen(**data) for data in conversaciones_map.values()]


async def eliminar_historial_chat(
    db: AsyncSession,
    leccion_id: UUID,
    usuario_id: UUID
) -> None:
    from sqlalchemy import delete

    # Verificar que la lección pertenezca al usuario actual
    result = await db.execute(
        select(models.Leccion.id)
        .join(models.RutaAprendizaje, models.Leccion.ruta_id == models.RutaAprendizaje.id)
        .where(
            models.Leccion.id == leccion_id,
            models.RutaAprendizaje.usuario_id == usuario_id,
        )
    )
    if not result.scalars().first():
        raise HTTPException(status_code=404, detail="Conversación no encontrada")

    await db.execute(
        delete(models.MensajeTutor).where(models.MensajeTutor.leccion_id == leccion_id)
    )
    await db.commit()


async def generar_contenido_leccion(
    db: AsyncSession,
    leccion_id: UUID,
    usuario_id: UUID | None = None
) -> models.Leccion:
    from modules.compartido.prompts import LECCION_CONTENT_GENERATION_PROMPT
    from modules.compartido.openrouter_client import chat_completion_json
    
    # 1. Obtener la lección y su ruta validando pertenencia
    if usuario_id is not None:
        leccion = await obtener_leccion_de_usuario(db, leccion_id, usuario_id)
    else:
        leccion = await obtener_leccion_por_id(db, leccion_id)
    result = await db.execute(select(models.RutaAprendizaje).where(models.RutaAprendizaje.id == leccion.ruta_id))
    ruta = result.scalars().first()
    
    if not ruta:
        raise HTTPException(status_code=404, detail="Ruta no encontrada para esta lección")

    # 2. Preparar el prompt
    prompt = LECCION_CONTENT_GENERATION_PROMPT.format(
        tema_ruta=ruta.tema,
        titulo_leccion=leccion.titulo,
        nivel=ruta.nivel_objetivo,
        dificultad=leccion.dificultad,
        resumen=leccion.contenido.get("resumen", "") if leccion.contenido else ""
    )

    # 3. Llamar a la IA
    try:
        contenido_generado = await chat_completion_json(
            messages=[{"role": "user", "content": prompt}],
            model_key="ruta",
            temperature=0.5,
            max_tokens=4000
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generando contenido de lección: {e}")

    # 4. Actualizar la lección en DB (haciendo un merge con el contenido existente si lo hay)
    contenido_actual = dict(leccion.contenido) if leccion.contenido else {}
    
    contenido_actual["teoria"] = contenido_generado.get("teoria", "")
    contenido_actual["video_url"] = contenido_generado.get("video_url", "")
    contenido_actual["recursos_extra"] = contenido_generado.get("recursos_extra", [])
    
    from sqlalchemy.orm.attributes import flag_modified
    leccion.contenido = contenido_actual
    flag_modified(leccion, "contenido")

    await db.commit()
    await db.refresh(leccion)
    
    return leccion

async def obtener_o_generar_examen_leccion(
    db: AsyncSession,
    leccion_id: UUID,
    usuario_id: UUID
) -> schemas.ExamenLeccionResponse:
    from modules.compartido.prompts import EXAMEN_GENERATION_PROMPT
    from sqlalchemy.orm.attributes import flag_modified

    leccion = await obtener_leccion_de_usuario(db, leccion_id, usuario_id)
    contenido_actual = dict(leccion.contenido) if leccion.contenido else {}
    tipo = contenido_actual.get("tipo", "quiz")

    # Si ya existe un examen cacheado en la lección, devolverlo directo
    examen_cache = contenido_actual.get("examen")
    if isinstance(examen_cache, dict) and isinstance(examen_cache.get("preguntas"), list) and len(examen_cache["preguntas"]) > 0:
        preguntas_ok = [
            schemas.PreguntaExamen(
                pregunta=p.get("pregunta", ""),
                opciones=p.get("opciones", []),
                respuesta_correcta=int(p.get("respuesta_correcta", 0)),
                explicacion=p.get("explicacion", ""),
            )
            for p in examen_cache["preguntas"]
            if p.get("pregunta") and isinstance(p.get("opciones"), list) and len(p.get("opciones", [])) >= 2
        ]
        if preguntas_ok:
            return schemas.ExamenLeccionResponse(
                leccion_id=leccion.id,
                titulo=leccion.titulo,
                tipo=tipo,
                preguntas=preguntas_ok,
            )

    # Si no existe, generarlo con IA adaptado a la ruta y lección
    result = await db.execute(select(models.RutaAprendizaje).where(models.RutaAprendizaje.id == leccion.ruta_id))
    ruta = result.scalars().first()
    if not ruta:
        raise HTTPException(status_code=404, detail="Ruta no encontrada para esta lección")

    num_preguntas = 5 if tipo == "boss" else 4
    resumen = contenido_actual.get("resumen", "")
    objetivos = contenido_actual.get("objetivos", [])
    if objetivos:
        resumen = f"{resumen} | Objetivos: {', '.join(objetivos)}".strip(" |")

    prompt = EXAMEN_GENERATION_PROMPT.format(
        tema_ruta=ruta.tema,
        titulo_leccion=leccion.titulo,
        tipo="Examen Final de Maestría" if tipo == "boss" else "Evaluación de módulo",
        nivel=ruta.nivel_objetivo,
        dificultad=leccion.dificultad,
        resumen=resumen or f"Evaluación de los conceptos clave de {leccion.titulo}",
        num_preguntas=num_preguntas,
    )

    try:
        examen_generado = await chat_completion_json(
            messages=[{"role": "user", "content": prompt}],
            model_key="ruta",
            temperature=0.5,
            max_tokens=2500,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generando examen con IA: {e}")

    raw_preguntas = examen_generado.get("preguntas", [])
    preguntas_limpias: list[dict] = []
    for p in raw_preguntas:
        opciones = p.get("opciones", [])
        if not p.get("pregunta") or not isinstance(opciones, list) or len(opciones) < 2:
            continue
        idx_corr = int(p.get("respuesta_correcta", 0))
        if idx_corr < 0 or idx_corr >= len(opciones):
            idx_corr = 0
        preguntas_limpias.append({
            "pregunta": str(p["pregunta"]).strip(),
            "opciones": [str(o).strip() for o in opciones],
            "respuesta_correcta": idx_corr,
            "explicacion": str(p.get("explicacion", "")).strip(),
        })

    if not preguntas_limpias:
        raise HTTPException(status_code=500, detail="La IA no pudo estructurar preguntas válidas. Intenta de nuevo.")

    contenido_actual["examen"] = {"preguntas": preguntas_limpias}
    leccion.contenido = contenido_actual
    flag_modified(leccion, "contenido")
    await db.commit()

    return schemas.ExamenLeccionResponse(
        leccion_id=leccion.id,
        titulo=leccion.titulo,
        tipo=tipo,
        preguntas=[schemas.PreguntaExamen(**p) for p in preguntas_limpias],
    )


async def eliminar_ruta(db: AsyncSession, ruta_id: UUID, usuario_id: UUID) -> None:
    ruta = await obtener_ruta_por_id(db, ruta_id, usuario_id)
    
    # Si la ruta tiene lecciones, limpiamos los registros asociados de ProgresoLeccion
    if ruta.lecciones:
        from modules.progreso.models import ProgresoLeccion
        from sqlalchemy import delete
        leccion_ids = [l.id for l in ruta.lecciones]
        await db.execute(
            delete(ProgresoLeccion).where(ProgresoLeccion.leccion_id.in_(leccion_ids))
        )

    await db.delete(ruta)
    await db.commit()

