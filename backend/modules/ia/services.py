import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from fastapi import HTTPException
from uuid import UUID
from typing import List, Any

from sqlalchemy.orm import selectinload
from . import models, schemas
from modules.compartido.openrouter_client import chat_completion, chat_completion_json
from modules.compartido.prompts import TUTOR_SYSTEM_PROMPT, RUTA_GENERATION_PROMPT

# Locks en memoria (Single-Flight) para evitar generaciones IA duplicadas sobre la misma lección
_INFLIGHT_LOCKS: dict[str, asyncio.Lock] = {}


def _get_inflight_lock(key: str) -> asyncio.Lock:
    lock = _INFLIGHT_LOCKS.get(key)
    if lock is None:
        lock = asyncio.Lock()
        _INFLIGHT_LOCKS[key] = lock
    return lock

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

def _calcular_alcance_por_nivel(nivel_raw: str) -> dict[str, Any]:
    """Determina la profundidad real del temario (módulos y casillas) según el nivel elegido."""
    norm = (nivel_raw or "").strip().lower()
    if norm in ("avanzado", "experto", "profesional", "advanced"):
        return {
            "nivel_label": "Avanzado",
            "modulos_rango": "7 a 8",
            "lecciones_por_modulo": "4 a 5",
            "total_rango": "30 a 36",
            "enfoque_nivel": (
                "Nivel profesional avanzado: omite lo básico y profundiza en arquitectura, "
                "funcionamiento interno, optimización, seguridad, escalabilidad, trade-offs y casos reales de producción."
            ),
            "max_tokens": 11000,
        }
    if norm in ("bases", "intermedio", "intermediate"):
        return {
            "nivel_label": "Intermedio",
            "modulos_rango": "5 a 6",
            "lecciones_por_modulo": "4 a 5",
            "total_rango": "22 a 28",
            "enfoque_nivel": (
                "Nivel intermedio completo: repasa brevemente bases clave y profundiza en patrones aplicados, "
                "estructuras reales, manejo de errores, integraciones y resolución práctica de problemas."
            ),
            "max_tokens": 8500,
        }
    return {
        "nivel_label": "Principiante",
        "modulos_rango": "3 a 4",
        "lecciones_por_modulo": "4 a 5",
        "total_rango": "14 a 18",
        "enfoque_nivel": (
            "Nivel principiante desde cero: cimientos claros, terminología esencial, ejemplos guiados "
            "paso a paso y práctica progresiva sin asumir experiencia previa."
        ),
        "max_tokens": 6500,
    }


async def generar_ruta(
    db: AsyncSession,
    usuario_id: UUID,
    ruta_in: schemas.RutaAprendizajeCreate
) -> models.RutaAprendizaje:
    alcance = _calcular_alcance_por_nivel(ruta_in.nivel_objetivo)

    # 1. Crear el registro base de la ruta
    nueva_ruta = models.RutaAprendizaje(
        usuario_id=usuario_id,
        tema=ruta_in.tema,
        nivel_objetivo=alcance["nivel_label"]
    )
    db.add(nueva_ruta)
    await db.flush()  # Obtenemos el ID antes del commit

    # 2. Construir el prompt con el perfil del usuario y el alcance dinámico por nivel
    prompt_usuario = RUTA_GENERATION_PROMPT.format(
        tema=ruta_in.tema,
        nivel=alcance["nivel_label"],
        modulos_rango=alcance["modulos_rango"],
        lecciones_por_modulo=alcance["lecciones_por_modulo"],
        total_rango=alcance["total_rango"],
        enfoque_nivel=alcance["enfoque_nivel"],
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
            max_tokens=alcance["max_tokens"],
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


def _parsear_markdown_leccion(raw_text: str, fallback_query: str) -> tuple[str, str]:
    """Extrae `VIDEO_QUERY:` (si existe) y el cuerpo Markdown limpio sin depender de JSON."""
    texto = (raw_text or "").strip()
    if texto.startswith("```markdown"):
        texto = texto[len("```markdown"):].strip()
        if texto.endswith("```"):
            texto = texto[:-3].strip()
    elif texto.startswith("```") and not texto.startswith("```json"):
        texto = texto[3:].strip()
        if texto.endswith("```"):
            texto = texto[:-3].strip()

    video_query = ""
    lineas = texto.splitlines()
    if lineas and lineas[0].strip().upper().startswith("VIDEO_QUERY:"):
        video_query = lineas[0].split(":", 1)[1].strip().strip('"').strip("'")
        texto = "\n".join(lineas[1:]).strip()

    return texto, (video_query or fallback_query)


async def generar_contenido_leccion(
    db: AsyncSession,
    leccion_id: UUID,
    usuario_id: UUID | None = None
) -> models.Leccion:
    from modules.compartido.prompts import LECCION_CONTENT_GENERATION_PROMPT
    from modules.compartido.openrouter_client import chat_completion
    from modules.compartido.youtube_search import buscar_video_youtube_unico, limpiar_query_educativa
    from sqlalchemy.orm.attributes import flag_modified
    import time
    
    # 1. Obtener la lección y validar pertenencia
    if usuario_id is not None:
        leccion = await obtener_leccion_de_usuario(db, leccion_id, usuario_id)
    else:
        leccion = await obtener_leccion_por_id(db, leccion_id)

    # Fast-path: si ya tiene teoría generada en BD, devolver de inmediato
    if isinstance(leccion.contenido, dict) and leccion.contenido.get("teoria"):
        return leccion

    # Single-Flight Lock por lección: evita que 2 peticiones simultáneas generen lo mismo
    lock = _get_inflight_lock(f"leccion:{leccion_id}")
    async with lock:
        # Re-leer desde BD tras adquirir el lock por si otra petición concurrente ya lo guardó
        await db.refresh(leccion)
        if isinstance(leccion.contenido, dict) and leccion.contenido.get("teoria"):
            return leccion

        result = await db.execute(select(models.RutaAprendizaje).where(models.RutaAprendizaje.id == leccion.ruta_id))
        ruta = result.scalars().first()
        
        if not ruta:
            raise HTTPException(status_code=404, detail="Ruta no encontrada para esta lección")

        # 2. Preparar el prompt en Markdown puro (evita fallos de JSON con LaTeX/comillas)
        prompt = LECCION_CONTENT_GENERATION_PROMPT.format(
            tema_ruta=ruta.tema,
            titulo_leccion=leccion.titulo,
            nivel=ruta.nivel_objetivo,
            dificultad=leccion.dificultad,
            resumen=leccion.contenido.get("resumen", "") if leccion.contenido else ""
        )

        # 3. Recopilar URLs de videos ya usados en la ruta para deduplicar y lanzar LLM + YouTube en paralelo
        res_otras = await db.execute(
            select(models.Leccion.contenido).where(
                models.Leccion.ruta_id == leccion.ruta_id,
                models.Leccion.id != leccion.id,
            )
        )
        urls_usadas = [
            c.get("video_url")
            for c in res_otras.scalars().all()
            if isinstance(c, dict) and c.get("video_url")
        ]

        base_video_query = limpiar_query_educativa(ruta.tema, leccion.titulo)
        keywords_tema = [ruta.tema, leccion.titulo]

        t0 = time.monotonic()
        llm_task = chat_completion(
            messages=[{"role": "user", "content": prompt}],
            model_key="ruta",
            temperature=0.45,
            max_tokens=2600,
        )
        yt_task = buscar_video_youtube_unico(
            base_video_query,
            urls_usadas=urls_usadas,
            palabras_clave_requeridas=keywords_tema,
        )

        llm_result, yt_result = await asyncio.gather(llm_task, yt_task, return_exceptions=True)

        if isinstance(llm_result, Exception):
            raise HTTPException(status_code=500, detail=f"Error generando contenido de lección: {llm_result}")

        teoria_md, video_query = _parsear_markdown_leccion(str(llm_result), base_video_query)
        video_encontrado = None if isinstance(yt_result, Exception) else yt_result

        # Si la búsqueda paralela inicial no halló video relevante, intentar con la query corta de la IA y luego con el tema general
        if not video_encontrado and video_query != base_video_query:
            video_encontrado = await buscar_video_youtube_unico(
                video_query,
                urls_usadas=urls_usadas,
                palabras_clave_requeridas=keywords_tema,
            )
        if not video_encontrado:
            video_encontrado = await buscar_video_youtube_unico(
                f"{ruta.tema} tutorial español",
                urls_usadas=urls_usadas,
                palabras_clave_requeridas=[ruta.tema],
            )

        # 4. Actualizar la lección en DB (haciendo un merge con el contenido existente si lo hay)
        contenido_actual = dict(leccion.contenido) if leccion.contenido else {}
        
        contenido_actual["teoria"] = teoria_md
        contenido_actual["video_search_query"] = video_query
        contenido_actual["video_url"] = video_encontrado["video_url"] if video_encontrado else ""
        contenido_actual["video_titulo"] = video_encontrado["video_titulo"] if video_encontrado else ""
        contenido_actual["recursos_extra"] = contenido_actual.get("recursos_extra", [])
        
        leccion.contenido = contenido_actual
        flag_modified(leccion, "contenido")

        await db.commit()
        await db.refresh(leccion)
        print(f"[IA] Lección '{leccion.titulo}' generada en {time.monotonic() - t0:.2f}s ({len(teoria_md)} chars)")
        
        return leccion


async def cambiar_video_leccion(
    db: AsyncSession,
    leccion_id: UUID,
    usuario_id: UUID
) -> models.Leccion:
    """
    Busca un video alternativo de YouTube para la lección actual descartando el video
    actual, los previamente descartados y los ya usados en otras lecciones de la ruta.
    """
    from modules.compartido.youtube_search import buscar_video_youtube_unico, limpiar_query_educativa
    from sqlalchemy.orm.attributes import flag_modified

    leccion = await obtener_leccion_de_usuario(db, leccion_id, usuario_id)
    result = await db.execute(select(models.RutaAprendizaje).where(models.RutaAprendizaje.id == leccion.ruta_id))
    ruta = result.scalars().first()
    if not ruta:
        raise HTTPException(status_code=404, detail="Ruta no encontrada para esta lección")

    contenido_actual = dict(leccion.contenido) if leccion.contenido else {}
    video_anterior = str(contenido_actual.get("video_url") or "").strip()
    descartados = list(contenido_actual.get("videos_descartados") or [])
    if video_anterior and video_anterior not in descartados:
        descartados.append(video_anterior)

    res_otras = await db.execute(
        select(models.Leccion.contenido).where(
            models.Leccion.ruta_id == leccion.ruta_id,
            models.Leccion.id != leccion.id,
        )
    )
    urls_usadas = [
        c.get("video_url")
        for c in res_otras.scalars().all()
        if isinstance(c, dict) and c.get("video_url")
    ] + descartados

    keywords_tema = [ruta.tema, leccion.titulo]
    query_principal = str(contenido_actual.get("video_search_query") or "").strip()
    query_limpia = limpiar_query_educativa(ruta.tema, leccion.titulo)

    candidatas = []
    for q in (query_principal, query_limpia, f"{ruta.tema} tutorial español"):
        if q and q not in candidatas:
            candidatas.append(q)

    video_nuevo = None
    for idx, q in enumerate(candidatas):
        kws = keywords_tema if idx < 2 else [ruta.tema]
        video_nuevo = await buscar_video_youtube_unico(
            q,
            urls_usadas=urls_usadas,
            max_results=12,
            palabras_clave_requeridas=kws,
        )
        if video_nuevo:
            break

    if not video_nuevo:
        raise HTTPException(
            status_code=404,
            detail="No se encontró otro video relevante distinto en YouTube para esta lección."
        )

    contenido_actual["video_url"] = video_nuevo["video_url"]
    contenido_actual["video_titulo"] = video_nuevo["video_titulo"]
    contenido_actual["videos_descartados"] = descartados[-15:]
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

    # 2. Single-Flight Lock por examen de lección
    lock = _get_inflight_lock(f"examen:{leccion_id}")
    async with lock:
        await db.refresh(leccion)
        contenido_actual = dict(leccion.contenido) if leccion.contenido else {}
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

        def _parsear_preguntas_examen(examen_raw: Any) -> list[dict]:
            if not isinstance(examen_raw, dict):
                return []
            raw_list = (
                examen_raw.get("preguntas")
                or examen_raw.get("questions")
                or examen_raw.get("items")
                or []
            )
            if not isinstance(raw_list, list):
                return []
            limpias: list[dict] = []
            letras_map = {"a": 0, "b": 1, "c": 2, "d": 3}
            for p in raw_list:
                if not isinstance(p, dict):
                    continue
                texto_p = p.get("pregunta") or p.get("enunciado") or p.get("question")
                opciones_raw = p.get("opciones") or p.get("alternativas") or p.get("options") or []
                if not texto_p or not isinstance(opciones_raw, list) or len(opciones_raw) < 2:
                    continue
                opciones = [str(o).strip() for o in opciones_raw if str(o).strip()]
                if len(opciones) < 2:
                    continue
                raw_corr = p.get("respuesta_correcta")
                if raw_corr is None:
                    raw_corr = p.get("correcta", p.get("indice_correcto", p.get("answer", 0)))
                idx_corr = 0
                if isinstance(raw_corr, int):
                    idx_corr = raw_corr
                elif isinstance(raw_corr, str):
                    s = raw_corr.strip()
                    if s.isdigit():
                        idx_corr = int(s)
                    elif s.lower() in letras_map:
                        idx_corr = letras_map[s.lower()]
                    elif s in opciones:
                        idx_corr = opciones.index(s)
                if idx_corr < 0 or idx_corr >= len(opciones):
                    idx_corr = 0
                limpias.append({
                    "pregunta": str(texto_p).strip(),
                    "opciones": opciones[:4],
                    "respuesta_correcta": idx_corr,
                    "explicacion": str(p.get("explicacion") or p.get("justificacion") or "").strip(),
                })
            return limpias

        preguntas_limpias: list[dict] = []
        last_err: Exception | None = None
        for intento in range(2):
            try:
                examen_generado = await chat_completion_json(
                    messages=[{"role": "user", "content": prompt}],
                    model_key="ruta",
                    temperature=0.3 if intento == 0 else 0.2,
                    max_tokens=2500,
                )
                preguntas_limpias = _parsear_preguntas_examen(examen_generado)
                if preguntas_limpias:
                    break
                print(f"[IA] Examen intento {intento + 1} devolvió estructura inválida: keys={list(examen_generado.keys()) if isinstance(examen_generado, dict) else type(examen_generado)}")
            except Exception as e:
                last_err = e
                print(f"[IA] Error generando examen intento {intento + 1}: {e}")

        if not preguntas_limpias:
            detail = f"La IA no pudo estructurar preguntas válidas. Intenta de nuevo. ({last_err})" if last_err else "La IA no pudo estructurar preguntas válidas. Intenta de nuevo."
            raise HTTPException(status_code=500, detail=detail)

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


MINIJUEGO_SCHEMAS = {
    "EMPAREJAR": """{
  "pares": [
    {"termino": "Concepto técnico 1", "definicion": "Definición precisa y breve 1"},
    {"termino": "Concepto técnico 2", "definicion": "Definición precisa y breve 2"},
    {"termino": "Concepto técnico 3", "definicion": "Definición precisa y breve 3"},
    {"termino": "Concepto técnico 4", "definicion": "Definición precisa y breve 4"}
  ]
}""",
    "VERDADERO_FALSO": """{
  "preguntas": [
    {"afirmacion": "Afirmación técnica clara 1", "es_verdad": true, "explicacion": "Por qué es verdadera"},
    {"afirmacion": "Afirmación técnica clara 2", "es_verdad": false, "explicacion": "Por qué es falsa"},
    {"afirmacion": "Afirmación técnica clara 3", "es_verdad": true, "explicacion": "Por qué es verdadera"},
    {"afirmacion": "Afirmación técnica clara 4", "es_verdad": false, "explicacion": "Por qué es falsa"}
  ]
}""",
    "RELLENAR": """{
  "ejercicios": [
    {"frase": "En este contexto, ___ se utiliza para lograr...", "respuesta": "termino_correcto", "opciones": ["termino_correcto", "distractor_1", "distractor_2", "distractor_3"]},
    {"frase": "Para optimizar el proceso conviene aplicar ___.", "respuesta": "otra_clave", "opciones": ["distractor_a", "otra_clave", "distractor_b", "distractor_c"]},
    {"frase": "El componente ___ gestiona la comunicación principal.", "respuesta": "clave_3", "opciones": ["distractor_x", "distractor_y", "clave_3", "distractor_z"]},
    {"frase": "Cuando ocurre un error, ___ permite recuperarse.", "respuesta": "clave_4", "opciones": ["distractor_1", "distractor_2", "distractor_3", "clave_4"]}
  ]
}""",
    "ORDENAR": """{
  "fragmentos": [
    "Paso 1 en orden lógico correcto",
    "Paso 2 en orden lógico correcto",
    "Paso 3 en orden lógico correcto",
    "Paso 4 en orden lógico correcto"
  ],
  "orden_correcto": [0, 1, 2, 3]
}""",
}


def _normalizar_datos_minijuego(tipo: str, raw: Any) -> dict | None:
    """Valida y normaliza la estructura JSON del minijuego aceptando sinónimos comunes de claves."""
    if not isinstance(raw, dict):
        return None
    # Por si el modelo envuelve la respuesta dentro de {"datos_minijuego": {...}} o {"data": {...}}
    data = raw
    for wrapper_key in ("datos_minijuego", "minijuego", "data", "contenido"):
        if isinstance(raw.get(wrapper_key), dict):
            data = raw[wrapper_key]
            break

    if tipo == "EMPAREJAR":
        raw_pares = (
            data.get("pares")
            or data.get("pairs")
            or data.get("items")
            or data.get("elementos")
            or data.get("conceptos")
            or []
        )
        if not isinstance(raw_pares, list):
            return None
        pares = []
        for p in raw_pares:
            if not isinstance(p, dict):
                continue
            termino = (
                p.get("termino")
                or p.get("concepto")
                or p.get("term")
                or p.get("titulo")
                or p.get("clave")
                or p.get("izquierda")
            )
            definicion = (
                p.get("definicion")
                or p.get("descripcion")
                or p.get("definition")
                or p.get("significado")
                or p.get("valor")
                or p.get("derecha")
            )
            if termino and definicion:
                pares.append({
                    "termino": str(termino).strip(),
                    "definicion": str(definicion).strip(),
                })
        return {"pares": pares} if len(pares) >= 2 else None

    if tipo == "VERDADERO_FALSO":
        raw_qs = (
            data.get("preguntas")
            or data.get("afirmaciones")
            or data.get("items")
            or data.get("statements")
            or []
        )
        if not isinstance(raw_qs, list):
            return None
        preguntas = []
        for q in raw_qs:
            if not isinstance(q, dict):
                continue
            afirmacion = (
                q.get("afirmacion")
                or q.get("enunciado")
                or q.get("pregunta")
                or q.get("frase")
                or q.get("texto")
            )
            es_v = None
            for k in ("es_verdad", "es_verdadero", "verdadero", "respuesta", "correcta", "is_true"):
                if k in q:
                    es_v = q[k]
                    break
            if afirmacion and es_v is not None:
                if isinstance(es_v, str):
                    es_v = es_v.strip().lower() in ("true", "verdadero", "v", "si", "sí", "1")
                preguntas.append({
                    "afirmacion": str(afirmacion).strip(),
                    "es_verdad": bool(es_v),
                    "explicacion": str(q.get("explicacion") or q.get("justificacion") or "").strip(),
                })
        return {"preguntas": preguntas} if len(preguntas) >= 2 else None

    if tipo == "RELLENAR":
        raw_ejs = (
            data.get("ejercicios")
            or data.get("preguntas")
            or data.get("items")
            or data.get("frases")
            or []
        )
        if not isinstance(raw_ejs, list):
            return None
        ejercicios = []
        for ej in raw_ejs:
            if not isinstance(ej, dict):
                continue
            frase_raw = ej.get("frase") or ej.get("enunciado") or ej.get("oracion") or ej.get("texto") or ej.get("pregunta")
            resp_raw = ej.get("respuesta") or ej.get("respuesta_correcta") or ej.get("correcta") or ej.get("solucion")
            if not frase_raw or not resp_raw:
                continue
            frase = str(frase_raw).strip()
            resp = str(resp_raw).strip()
            if "___" not in frase:
                frase = f"{frase} ___"
            opciones_raw = ej.get("opciones") or ej.get("alternativas") or ej.get("options") or []
            opciones = [str(o).strip() for o in opciones_raw if str(o).strip()] if isinstance(opciones_raw, list) else []
            if resp not in opciones:
                opciones.insert(0, resp)
            if len(opciones) >= 2:
                ejercicios.append({
                    "frase": frase,
                    "respuesta": resp,
                    "opciones": opciones[:4],
                })
        return {"ejercicios": ejercicios} if len(ejercicios) >= 2 else None

    if tipo == "ORDENAR":
        raw_frags = (
            data.get("fragmentos")
            or data.get("pasos")
            or data.get("elementos")
            or data.get("items")
            or data.get("bloques")
            or []
        )
        if not isinstance(raw_frags, list):
            return None
        fragmentos = []
        for f in raw_frags:
            if isinstance(f, dict):
                val = f.get("texto") or f.get("paso") or f.get("contenido") or f.get("fragmento")
                if val:
                    fragmentos.append(str(val).strip())
            elif str(f).strip():
                fragmentos.append(str(f).strip())
        if len(fragmentos) < 3:
            return None
        orden = data.get("orden_correcto") or data.get("orden") or data.get("order")
        expected_set = set(range(len(fragmentos)))
        if (
            not isinstance(orden, list)
            or len(orden) != len(fragmentos)
            or set(int(x) for x in orden if isinstance(x, int) or (isinstance(x, str) and x.isdigit())) != expected_set
        ):
            orden_clean = list(range(len(fragmentos)))
        else:
            orden_clean = [int(x) for x in orden]
        return {"fragmentos": fragmentos, "orden_correcto": orden_clean}

    return None


async def obtener_o_generar_minijuego_leccion(
    db: AsyncSession,
    leccion_id: UUID,
    usuario_id: UUID
) -> schemas.MinijuegoLeccionResponse:
    from modules.compartido.prompts import MINIJUEGO_GENERATION_PROMPT
    from sqlalchemy.orm.attributes import flag_modified

    leccion = await obtener_leccion_de_usuario(db, leccion_id, usuario_id)
    contenido_actual = dict(leccion.contenido) if leccion.contenido else {}

    tipo_minijuego = str(contenido_actual.get("tipo_minijuego") or "EMPAREJAR").upper().strip()
    if tipo_minijuego not in MINIJUEGO_SCHEMAS:
        tipo_minijuego = "EMPAREJAR"

    # 1. Si ya existen datos válidos cacheados en BD, devolverlos sin llamar a la IA
    datos_cache = _normalizar_datos_minijuego(tipo_minijuego, contenido_actual.get("datos_minijuego"))
    if datos_cache is not None:
        return schemas.MinijuegoLeccionResponse(
            leccion_id=leccion.id,
            titulo=leccion.titulo,
            tipo_minijuego=tipo_minijuego,
            datos_minijuego=datos_cache,
        )

    # 2. Single-Flight Lock por minijuego de lección
    lock = _get_inflight_lock(f"minijuego:{leccion_id}")
    async with lock:
        await db.refresh(leccion)
        contenido_actual = dict(leccion.contenido) if leccion.contenido else {}
        datos_cache = _normalizar_datos_minijuego(tipo_minijuego, contenido_actual.get("datos_minijuego"))
        if datos_cache is not None:
            return schemas.MinijuegoLeccionResponse(
                leccion_id=leccion.id,
                titulo=leccion.titulo,
                tipo_minijuego=tipo_minijuego,
                datos_minijuego=datos_cache,
            )

        # Si no existen, generarlos bajo demanda con IA
        result = await db.execute(select(models.RutaAprendizaje).where(models.RutaAprendizaje.id == leccion.ruta_id))
        ruta = result.scalars().first()
        if not ruta:
            raise HTTPException(status_code=404, detail="Ruta no encontrada para esta lección")

        resumen = contenido_actual.get("resumen", "")
        objetivos = contenido_actual.get("objetivos", [])
        if objetivos:
            resumen = f"{resumen} | Objetivos: {', '.join(objetivos)}".strip(" |")

        prompt = MINIJUEGO_GENERATION_PROMPT.format(
            tema_ruta=ruta.tema,
            modulo_titulo=contenido_actual.get("modulo_titulo", "Módulo de práctica"),
            titulo_leccion=leccion.titulo,
            nivel=ruta.nivel_objetivo,
            dificultad=leccion.dificultad,
            resumen=resumen or f"Práctica interactiva sobre {leccion.titulo}",
            tipo_minijuego=tipo_minijuego,
            esquema_json=MINIJUEGO_SCHEMAS[tipo_minijuego],
        )

        datos_limpios = None
        last_err: Exception | None = None
        for intento in range(2):
            try:
                raw_json = await chat_completion_json(
                    messages=[{"role": "user", "content": prompt}],
                    model_key="ruta",
                    temperature=0.3 if intento == 0 else 0.2,
                    max_tokens=2500,
                )
                datos_limpios = _normalizar_datos_minijuego(tipo_minijuego, raw_json)
                if datos_limpios is not None:
                    break
                print(
                    f"[IA] Minijuego {tipo_minijuego} intento {intento + 1} devolvió estructura inválida: "
                    f"keys={list(raw_json.keys()) if isinstance(raw_json, dict) else type(raw_json)}"
                )
            except Exception as e:
                last_err = e
                print(f"[IA] Error generando minijuego {tipo_minijuego} intento {intento + 1}: {e}")

        if datos_limpios is None:
            detail = (
                f"La IA no devolvió datos válidos para el minijuego. Intenta de nuevo. ({last_err})"
                if last_err
                else "La IA no devolvió datos válidos para el minijuego. Intenta de nuevo."
            )
            raise HTTPException(status_code=500, detail=detail)

        # 3. Guardar en caché dentro de leccion.contenido
        contenido_actual["tipo_minijuego"] = tipo_minijuego
        contenido_actual["datos_minijuego"] = datos_limpios
        leccion.contenido = contenido_actual
        flag_modified(leccion, "contenido")
        await db.commit()

        return schemas.MinijuegoLeccionResponse(
            leccion_id=leccion.id,
            titulo=leccion.titulo,
            tipo_minijuego=tipo_minijuego,
            datos_minijuego=datos_limpios,
        )


def _normalizar_lecciones_generadas(ruta_generada: dict, nivel_default: str) -> List[schemas.LeccionPreviewItem]:
    """Normaliza las lecciones devueltas por el LLM a una lista plana y ordenada de LeccionPreviewItem."""
    lecciones_json = ruta_generada.get("lecciones", [])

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

    items: List[schemas.LeccionPreviewItem] = []
    for idx, lec_data in enumerate(lecciones_json, start=1):
        if not isinstance(lec_data, dict):
            continue
        orden_lec = int(lec_data.get("orden") or idx)
        mod_num_def = int(lec_data.get("modulo_numero") or ((orden_lec - 1) // 4 + 1))
        mod_tit_def = str(lec_data.get("modulo_titulo") or f"Módulo {mod_num_def}").strip()
        mod_desc_def = str(lec_data.get("modulo_descripcion") or "").strip()
        tipo_lec = str(lec_data.get("tipo") or "lesson").strip().lower()
        if tipo_lec not in ("lesson", "minijuego", "quiz", "boss"):
            tipo_lec = "lesson"
        tipo_mj = lec_data.get("tipo_minijuego") if tipo_lec == "minijuego" else None

        items.append(schemas.LeccionPreviewItem(
            orden=idx,
            modulo_numero=mod_num_def,
            modulo_titulo=mod_tit_def,
            modulo_descripcion=mod_desc_def,
            titulo=str(lec_data.get("titulo") or f"Lección {idx}").strip(),
            dificultad=str(lec_data.get("dificultad") or nivel_default),
            resumen=str(lec_data.get("resumen") or "").strip(),
            objetivos=lec_data.get("objetivos") if isinstance(lec_data.get("objetivos"), list) else [],
            tipo=tipo_lec,
            tipo_minijuego=tipo_mj,
        ))
    return items


async def previsualizar_ruta(
    ruta_in: schemas.RutaAprendizajeCreate
) -> schemas.RutaPreviewResponse:
    alcance = _calcular_alcance_por_nivel(ruta_in.nivel_objetivo)

    prompt_usuario = RUTA_GENERATION_PROMPT.format(
        tema=ruta_in.tema,
        nivel=alcance["nivel_label"],
        modulos_rango=alcance["modulos_rango"],
        lecciones_por_modulo=alcance["lecciones_por_modulo"],
        total_rango=alcance["total_rango"],
        enfoque_nivel=alcance["enfoque_nivel"],
        tiempo=getattr(ruta_in, 'tiempo', '30 minutos al dia'),
        objetivo=getattr(ruta_in, 'objetivo', 'Crecimiento profesional'),
        estilo_aprendizaje=getattr(ruta_in, 'estilo_aprendizaje', 'Practico'),
        tono_tutor=getattr(ruta_in, 'tono_tutor', 'Amigable'),
    )

    try:
        ruta_generada = await chat_completion_json(
            messages=[{"role": "user", "content": prompt_usuario}],
            model_key="ruta",
            temperature=0.4,
            max_tokens=alcance["max_tokens"],
        )
    except Exception as e:
        print(f"[ERROR] Falló OpenRouter al previsualizar ruta: {e}")
        raise HTTPException(
            status_code=500,
            detail="La IA está saturada y no pudo generar la vista previa del temario. Intenta de nuevo."
        )

    lecciones_preview = _normalizar_lecciones_generadas(ruta_generada, alcance["nivel_label"])
    if not lecciones_preview:
        raise HTTPException(
            status_code=500,
            detail="La IA devolvió un temario vacío. Intenta generar de nuevo."
        )

    return schemas.RutaPreviewResponse(
        tema=ruta_in.tema,
        titulo=str(ruta_generada.get("titulo") or ruta_in.tema).strip(),
        descripcion=str(ruta_generada.get("descripcion") or "").strip(),
        nivel_objetivo=alcance["nivel_label"],
        lecciones=lecciones_preview,
    )


async def confirmar_ruta(
    db: AsyncSession,
    usuario_id: UUID,
    ruta_confirm: schemas.RutaConfirmarCreate
) -> models.RutaAprendizaje:
    alcance = _calcular_alcance_por_nivel(ruta_confirm.nivel_objetivo)
    nueva_ruta = models.RutaAprendizaje(
        usuario_id=usuario_id,
        tema=ruta_confirm.tema.strip(),
        nivel_objetivo=alcance["nivel_label"],
    )
    db.add(nueva_ruta)
    await db.flush()

    for idx, lec in enumerate(ruta_confirm.lecciones, start=1):
        tipo_lec = lec.tipo if lec.tipo in ("lesson", "minijuego", "quiz", "boss") else "lesson"
        leccion = models.Leccion(
            ruta_id=nueva_ruta.id,
            orden=idx,
            titulo=lec.titulo.strip() or f"Lección {idx}",
            dificultad=lec.dificultad or alcance["nivel_label"],
            contenido={
                "resumen": lec.resumen,
                "objetivos": lec.objetivos,
                "tipo": tipo_lec,
                "tipo_minijuego": lec.tipo_minijuego if tipo_lec == "minijuego" else None,
                "datos_minijuego": None,
                "modulo_numero": lec.modulo_numero,
                "modulo_titulo": lec.modulo_titulo,
                "modulo_descripcion": lec.modulo_descripcion,
            }
        )
        db.add(leccion)

    await db.commit()
    await db.refresh(nueva_ruta, ["lecciones"])
    return nueva_ruta


async def expandir_ruta(
    db: AsyncSession,
    ruta_id: UUID,
    usuario_id: UUID,
    enfoque: str | None = None
) -> schemas.ExpandirRutaResponse:
    from modules.compartido.prompts import EXPANDIR_RUTA_PROMPT

    ruta = await obtener_ruta_por_id(db, ruta_id, usuario_id)
    lecciones_existentes = sorted(ruta.lecciones, key=lambda x: x.orden) if ruta.lecciones else []

    max_orden = max((l.orden for l in lecciones_existentes), default=0)
    max_modulo = 0
    for l in lecciones_existentes:
        c = l.contenido or {}
        if isinstance(c.get("modulo_numero"), int):
            max_modulo = max(max_modulo, c["modulo_numero"])
    if max_modulo == 0 and lecciones_existentes:
        max_modulo = (len(lecciones_existentes) - 1) // 4 + 1

    siguiente_modulo = max_modulo + 1
    orden_inicial = max_orden + 1

    temario_lines = [f"- {l.orden}. {l.titulo}" for l in lecciones_existentes]
    temario_actual = "\n".join(temario_lines) if temario_lines else "(Sin lecciones previas)"
    enfoque_limpio = (enfoque or "").strip() or "Siguiente nivel lógico de profundización y aplicación real"

    prompt = EXPANDIR_RUTA_PROMPT.format(
        tema_ruta=ruta.tema,
        nivel=ruta.nivel_objetivo,
        siguiente_modulo_num=siguiente_modulo,
        orden_inicial=orden_inicial,
        enfoque_usuario=enfoque_limpio,
        temario_actual=temario_actual,
    )

    try:
        mod_json = await chat_completion_json(
            messages=[{"role": "user", "content": prompt}],
            model_key="ruta",
            temperature=0.45,
            max_tokens=4000,
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"No se pudo generar el nuevo módulo con IA: {e}"
        )

    lecciones_nuevas_raw = mod_json.get("lecciones", [])
    if not isinstance(lecciones_nuevas_raw, list) or len(lecciones_nuevas_raw) == 0:
        raise HTTPException(
            status_code=500,
            detail="La IA no devolvió lecciones válidas para el nuevo módulo. Intenta de nuevo."
        )

    modulo_titulo = str(mod_json.get("modulo_titulo") or f"Módulo {siguiente_modulo}: Profundización").strip()
    modulo_desc = str(mod_json.get("modulo_descripcion") or "").strip()

    nuevas_lecciones: List[models.Leccion] = []
    for offset, lec_data in enumerate(lecciones_nuevas_raw):
        if not isinstance(lec_data, dict):
            continue
        tipo_lec = str(lec_data.get("tipo") or "lesson").strip().lower()
        if tipo_lec not in ("lesson", "minijuego", "quiz", "boss"):
            tipo_lec = "lesson"
        tipo_mj = lec_data.get("tipo_minijuego") if tipo_lec == "minijuego" else None

        nueva_lec = models.Leccion(
            ruta_id=ruta.id,
            orden=orden_inicial + offset,
            titulo=str(lec_data.get("titulo") or f"{siguiente_modulo}.{offset + 1} Lección").strip(),
            dificultad=str(lec_data.get("dificultad") or ruta.nivel_objetivo),
            contenido={
                "resumen": str(lec_data.get("resumen") or "").strip(),
                "objetivos": lec_data.get("objetivos") if isinstance(lec_data.get("objetivos"), list) else [],
                "tipo": tipo_lec,
                "tipo_minijuego": tipo_mj,
                "datos_minijuego": None,
                "modulo_numero": siguiente_modulo,
                "modulo_titulo": modulo_titulo,
                "modulo_descripcion": modulo_desc,
            }
        )
        db.add(nueva_lec)
        nuevas_lecciones.append(nueva_lec)

    await db.commit()
    for nl in nuevas_lecciones:
        await db.refresh(nl)

    return schemas.ExpandirRutaResponse(
        modulo_numero=siguiente_modulo,
        modulo_titulo=modulo_titulo,
        lecciones_agregadas=len(nuevas_lecciones),
        lecciones=nuevas_lecciones,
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

