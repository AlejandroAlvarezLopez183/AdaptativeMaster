"""
Rutas HTTP y WebSockets del módulo sesiones (Estudio Colaborativo).
"""
import asyncio
import json
from typing import List, Dict, Set
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from jose import jwt, JWTError

from modules.compartido.config import settings
from modules.compartido.database import async_session
from modules.usuarios.dependencies import get_current_user, get_db
from modules.usuarios import models as usuarios_models
from . import services, schemas

router = APIRouter(prefix="/sesiones", tags=["Sesiones Multijugador / Estudio Colaborativo"])


# ── Gestor de Conexiones WebSocket en Tiempo Real ───────────────────────────

class ConnectionManager:
    def __init__(self):
        # Map: room_identifier -> list of {"ws", "user_id", "user_name"}
        self.active_rooms: Dict[str, List[Dict]] = {}
        # Map: room_identifier -> contenido actual de la pizarra colaborativa
        self.room_notes: Dict[str, str] = {}
        # Map: room_identifier -> lista de preguntas IA generadas para el reto de la sala
        self.room_challenges: Dict[str, List[dict]] = {}
        # Map: room_identifier -> estado sincronizado del Pomodoro grupal
        self.room_pomodoro: Dict[str, dict] = {}
        # Map: room_identifier -> checklist de objetivos compartidos de la sesión
        self.room_objectives: Dict[str, List[dict]] = {}
        # Map: room_identifier -> estado del modo competencia / duelo
        self.room_duel: Dict[str, dict] = {}

    def _unique_users(self, room_id: str) -> List[Dict[str, str]]:
        seen = {}
        for conn in self.active_rooms.get(room_id, []):
            seen[conn["user_id"]] = conn["user_name"]
        return [{"id": uid, "nombre": uname} for uid, uname in seen.items()]

    async def connect(self, websocket: WebSocket, room_id: str, user_id: str, user_name: str):
        await websocket.accept()
        if room_id not in self.active_rooms:
            self.active_rooms[room_id] = []
        
        self.active_rooms[room_id].append({
            "ws": websocket,
            "user_id": user_id,
            "user_name": user_name
        })

        # Enviar estado actual de la pizarra colaborativa si ya tiene apuntes
        if room_id in self.room_notes:
            try:
                await websocket.send_text(json.dumps({
                    "type": "pizarra_actualizada",
                    "contenido": self.room_notes[room_id],
                    "emisor_id": "",
                    "emisor_nombre": "Sistema"
                }))
            except Exception:
                pass

        # Enviar reto IA activo de la sala si ya se generó
        if room_id in self.room_challenges:
            try:
                await websocket.send_text(json.dumps({
                    "type": "retos_generados",
                    "preguntas": self.room_challenges[room_id],
                    "generado_por": "Sistema"
                }))
            except Exception:
                pass

        # Enviar estado actual del Pomodoro grupal si está configurado
        if room_id in self.room_pomodoro:
            try:
                await websocket.send_text(json.dumps({
                    "type": "pomodoro_actualizado",
                    **self.room_pomodoro[room_id]
                }))
            except Exception:
                pass

        # Enviar checklist de objetivos compartidos si existe
        if room_id in self.room_objectives:
            try:
                await websocket.send_text(json.dumps({
                    "type": "objetivos_actualizados",
                    "objetivos": self.room_objectives[room_id]
                }))
            except Exception:
                pass

        # Enviar estado de modo duelo / tabla de posiciones si existe
        if room_id in self.room_duel:
            try:
                await websocket.send_text(json.dumps({
                    "type": "duelo_actualizado",
                    **self.room_duel[room_id]
                }))
            except Exception:
                pass

        usuarios_unicos = self._unique_users(room_id)
        # Notificar a la sala que un usuario se ha conectado
        await self.broadcast(room_id, {
            "type": "usuario_conectado",
            "user_id": user_id,
            "user_name": user_name,
            "conectados_count": len(usuarios_unicos),
            "usuarios": usuarios_unicos
        })

    def disconnect(self, websocket: WebSocket, room_id: str) -> Dict:
        leaving_user = None
        if room_id in self.active_rooms:
            for conn in list(self.active_rooms[room_id]):
                if conn["ws"] == websocket:
                    leaving_user = conn
                    self.active_rooms[room_id].remove(conn)
                    break
            if not self.active_rooms[room_id]:
                del self.active_rooms[room_id]
        return leaving_user

    async def broadcast(self, room_id: str, message: dict):
        if room_id in self.active_rooms:
            serialized = json.dumps(message)
            for conn in list(self.active_rooms[room_id]):
                try:
                    await conn["ws"].send_text(serialized)
                except Exception:
                    pass

manager = ConnectionManager()


async def _procesar_tutor_en_sala(sesion_id_str: str, texto: str, emisor_nombre: str):
    """Ejecuta en segundo plano la respuesta de @tutor y la transmite por WebSocket."""
    await manager.broadcast(sesion_id_str, {
        "type": "tutor_escribiendo",
        "escribiendo": True,
    })
    try:
        async with async_session() as db:
            tutor_resp = await services.responder_tutor_en_sala(
                db=db,
                sesion_id=UUID(sesion_id_str),
                pregunta_usuario=texto,
                emisor_nombre=emisor_nombre,
                pizarra=manager.room_notes.get(sesion_id_str, ""),
            )
            await manager.broadcast(sesion_id_str, {
                "type": "nuevo_mensaje",
                "mensaje": tutor_resp.model_dump(mode="json"),
            })
    except Exception as e:
        print(f"[ERROR] _procesar_tutor_en_sala({sesion_id_str}): {e}")
    finally:
        await manager.broadcast(sesion_id_str, {
            "type": "tutor_escribiendo",
            "escribiendo": False,
        })


# ── Endpoints REST (Matchmaking & API_DOCS.md) ───────────────────────────────

@router.get("/busqueda", response_model=schemas.BusquedaSesionesResponse)
async def buscar_companeros(
    user: usuarios_models.Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Retorna compañeros de estudio sugeridos según las rutas o intereses comunes."""
    return await services.buscar_companeros(db, user.id)


@router.get("/proxima", response_model=schemas.ProximaSesionResponse)
async def obtener_proxima_sesion(
    user: usuarios_models.Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Consulta si el usuario tiene una sesión activa o próxima programada."""
    return await services.get_proxima_sesion(db, user.id)


@router.get("/salas", response_model=List[schemas.SesionListItem])
async def listar_salas_activas(
    user: usuarios_models.Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Lista las salas de estudio abiertas y activas en la comunidad."""
    return await services.listar_salas_publicas(db)


@router.get("/mis-sesiones", response_model=List[schemas.SesionListItem])
async def listar_mis_sesiones(
    user: usuarios_models.Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Lista las sesiones de estudio en las que el usuario ha participado o creado."""
    return await services.listar_mis_sesiones(db, user.id)


@router.post("/crear", response_model=schemas.SesionDetalleResponse)
async def crear_sala_estudio(
    req: schemas.CrearSesionRequest,
    user: usuarios_models.Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Crea una nueva sala colaborativa y genera un código de invitación único."""
    return await services.crear_sala(db, user.id, req.tema)


@router.post("/unirse", response_model=schemas.SesionDetalleResponse)
async def unirse_por_codigo(
    req: schemas.UnirseSesionRequest,
    user: usuarios_models.Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Permite unirse a una sala existente mediante código de invitación."""
    return await services.unirse_a_sala_por_codigo(db, user.id, req.codigo_invitacion)


@router.get("/{sesion_id}", response_model=schemas.SesionDetalleResponse)
async def obtener_detalle_sesion(
    sesion_id: UUID,
    user: usuarios_models.Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Obtiene información completa de la sala, sus participantes y el historial de chat."""
    return await services.obtener_detalle_sala(db, sesion_id, user.id)


@router.post("/{sesion_id}/mensajes", response_model=schemas.MensajeSesionResponse)
async def enviar_mensaje_chat(
    sesion_id: UUID,
    req: schemas.EnviarMensajeRequest,
    user: usuarios_models.Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Envía un mensaje al chat de la sala (vía HTTP REST con moderación)."""
    mensaje_resp = await services.enviar_mensaje(db, sesion_id, user.id, req.text)

    # Notificar también vía WebSocket si hay usuarios conectados
    await manager.broadcast(str(sesion_id), {
        "type": "nuevo_mensaje",
        "mensaje": mensaje_resp.model_dump(mode="json")
    })

    if services.contiene_mencion_tutor(req.text):
        asyncio.create_task(_procesar_tutor_en_sala(str(sesion_id), req.text, user.nombre))

    return mensaje_resp


@router.post("/{sesion_id}/salir")
async def salir_de_sesion(
    sesion_id: UUID,
    user: usuarios_models.Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Marca la desconexión del usuario en la sala y notifica vía WebSocket."""
    await services.salir_de_sala(db, sesion_id, user.id)
    room_key = str(sesion_id)
    usuarios_unicos = [u for u in manager._unique_users(room_key) if u["id"] != str(user.id)]
    await manager.broadcast(room_key, {
        "type": "usuario_desconectado",
        "user_id": str(user.id),
        "user_name": user.nombre,
        "conectados_count": len(usuarios_unicos),
        "usuarios": usuarios_unicos
    })
    return {"status": "ok", "message": "Has salido de la sesión"}


@router.post("/{sesion_id}/finalizar", response_model=schemas.ResumenSesionResponse)
async def finalizar_sesion(
    sesion_id: UUID,
    user: usuarios_models.Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Cierra la sala, genera un resumen con IA, otorga XP real y notifica por WS."""
    room_key = str(sesion_id)
    pizarra_actual = manager.room_notes.get(room_key, "")
    resumen_resp = await services.finalizar_sala(db, sesion_id, user.id, pizarra=pizarra_actual)

    manager.room_notes.pop(room_key, None)
    manager.room_challenges.pop(room_key, None)
    manager.room_pomodoro.pop(room_key, None)
    manager.room_objectives.pop(room_key, None)
    manager.room_duel.pop(room_key, None)

    await manager.broadcast(room_key, {
        "type": "sala_finalizada",
        "message": "El creador ha finalizado esta sala de estudio.",
        "resumen": resumen_resp.model_dump(mode="json"),
    })
    return resumen_resp


@router.get("/{sesion_id}/resumen", response_model=schemas.ResumenSesionResponse)
async def obtener_resumen_sesion(
    sesion_id: UUID,
    user: usuarios_models.Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Devuelve el resumen guardado de una sesión de estudio."""
    return await services.obtener_resumen_sala(db, sesion_id, user.id)


@router.post("/{sesion_id}/generar-reto", response_model=schemas.RetoColaborativoResponse)
async def generar_reto_colaborativo(
    sesion_id: UUID,
    user: usuarios_models.Usuario = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Genera preguntas colaborativas con IA sobre el tema real de la sala y las sincroniza por WS."""
    reto = await services.generar_reto_ia_sala(db, sesion_id)
    room_key = str(sesion_id)
    preguntas_dict = [p.model_dump() for p in reto.preguntas]
    manager.room_challenges[room_key] = preguntas_dict

    await manager.broadcast(room_key, {
        "type": "retos_generados",
        "preguntas": preguntas_dict,
        "generado_por": user.nombre,
    })
    return reto


# ── Endpoint WebSocket en Tiempo Real ───────────────────────────────────────

@router.websocket("/ws/{sesion_id}")
async def websocket_sala(
    websocket: WebSocket,
    sesion_id: str,
    token: str = Query(...)
):
    """
    Canal bidireccional en tiempo real para la sala de estudio.
    Soporta chat en directo, presencia de participantes y sincronización de ejercicios.
    """
    # 1. Validar autenticación vía JWT Token
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
        user_id_str: str = payload.get("sub")
        if not user_id_str:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
        user_id = UUID(user_id_str)
    except (JWTError, ValueError):
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    # 2. Validar UUID de sala, existencia, estado activa y usuario
    try:
        sesion_uuid = UUID(sesion_id)
    except ValueError:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    async with async_session() as db:
        user = await db.get(usuarios_models.Usuario, user_id)
        if not user:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
        sesion_db = await services.repository.obtener_sesion_por_id(db, sesion_uuid)
        if not sesion_db or sesion_db.estado != "activa":
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
        user_name = user.nombre
        await services.repository.agregar_o_reconectar_participante(db, sesion_uuid, user_id)

    await manager.connect(websocket, sesion_id, str(user_id), user_name)

    try:
        while True:
            data_raw = await websocket.receive_text()
            try:
                data = json.loads(data_raw)
            except Exception:
                continue

            msg_type = data.get("type")

            # A. Mensaje de chat
            if msg_type == "mensaje":
                texto = data.get("text", "")
                if texto.strip():
                    async with async_session() as db:
                        try:
                            msg_resp = await services.enviar_mensaje(db, UUID(sesion_id), user_id, texto)
                            await manager.broadcast(sesion_id, {
                                "type": "nuevo_mensaje",
                                "mensaje": msg_resp.model_dump(mode="json")
                            })
                            if services.contiene_mencion_tutor(texto):
                                asyncio.create_task(_procesar_tutor_en_sala(sesion_id, texto, user_name))
                        except Exception as e:
                            await websocket.send_text(json.dumps({
                                "type": "error",
                                "message": str(e)
                            }))

            # B. Sincronización de reto o ejercicio colaborativo
            elif msg_type == "reto_colaborativo":
                # Reenviar el estado del reto (pregunta actual, opción seleccionada) a toda la sala
                await manager.broadcast(sesion_id, {
                    "type": "reto_actualizado",
                    "emisor_id": str(user_id),
                    "emisor_nombre": user_name,
                    "payload": data.get("payload", {})
                })

            # C. Indicador de "escribiendo..."
            elif msg_type == "escribiendo":
                await manager.broadcast(sesion_id, {
                    "type": "usuario_escribiendo",
                    "user_id": str(user_id),
                    "user_name": user_name,
                    "escribiendo": bool(data.get("escribiendo", True))
                })

            # D. Sincronización en tiempo real de la pizarra de apuntes grupales
            elif msg_type == "pizarra_sync":
                contenido = str(data.get("contenido", ""))
                manager.room_notes[sesion_id] = contenido
                await manager.broadcast(sesion_id, {
                    "type": "pizarra_actualizada",
                    "contenido": contenido,
                    "emisor_id": str(user_id),
                    "emisor_nombre": user_name
                })

            # E. Sincronización del Temporizador Pomodoro grupal
            elif msg_type == "pomodoro_sync":
                from datetime import datetime
                modo = str(data.get("modo", "estudio"))
                if modo not in ("estudio", "descanso"):
                    modo = "estudio"
                segundos = max(0, min(3600, int(data.get("segundos_restantes", 1500))))
                corriendo = bool(data.get("corriendo", False))
                estado_pomo = {
                    "modo": modo,
                    "segundos_restantes": segundos,
                    "corriendo": corriendo,
                    "actualizado_en": datetime.utcnow().isoformat() + "Z",
                    "emisor_id": str(user_id),
                    "emisor_nombre": user_name,
                }
                manager.room_pomodoro[sesion_id] = estado_pomo
                await manager.broadcast(sesion_id, {
                    "type": "pomodoro_actualizado",
                    **estado_pomo
                })

            # F. Checklist de objetivos compartidos de la sesión
            elif msg_type == "objetivos_sync":
                raw_objs = data.get("objetivos", [])
                if isinstance(raw_objs, list):
                    clean_objs = []
                    for item in raw_objs[:8]:
                        if isinstance(item, dict) and str(item.get("texto", "")).strip():
                            clean_objs.append({
                                "id": str(item.get("id", "")),
                                "texto": str(item["texto"]).strip()[:140],
                                "completado": bool(item.get("completado", False)),
                            })
                    manager.room_objectives[sesion_id] = clean_objs
                    await manager.broadcast(sesion_id, {
                        "type": "objetivos_actualizados",
                        "objetivos": clean_objs,
                    })

            # G. Modo Duelo / Competencia en el Reto IA
            elif msg_type == "duelo_modo":
                nuevo_modo = "duelo" if data.get("modo") == "duelo" else "equipo"
                duelo_state = {
                    "modo": nuevo_modo,
                    "puntajes": {},
                    "respondieron_ids": [],
                }
                manager.room_duel[sesion_id] = duelo_state
                await manager.broadcast(sesion_id, {
                    "type": "duelo_actualizado",
                    **duelo_state,
                })

            elif msg_type == "duelo_respuesta":
                duelo_state = manager.room_duel.setdefault(sesion_id, {
                    "modo": "duelo",
                    "puntajes": {},
                    "respondieron_ids": [],
                })
                uid_str = str(user_id)
                if uid_str not in duelo_state["respondieron_ids"]:
                    duelo_state["respondieron_ids"].append(uid_str)
                    es_correcta = bool(data.get("es_correcta", False))
                    prev_entry = duelo_state["puntajes"].get(uid_str, {
                        "user_id": uid_str,
                        "nombre": user_name,
                        "puntos": 0,
                        "aciertos": 0,
                    })
                    if es_correcta:
                        # Bono de +20 por ser el primero en acertar en la ronda
                        ya_acertaron = any(
                            p.get("ultima_ronda_ok") for p in duelo_state["puntajes"].values()
                        )
                        bonus = 0 if ya_acertaron else 20
                        prev_entry["puntos"] += 100 + bonus
                        prev_entry["aciertos"] += 1
                        prev_entry["ultima_ronda_ok"] = True
                    else:
                        prev_entry["ultima_ronda_ok"] = False
                    duelo_state["puntajes"][uid_str] = prev_entry

                await manager.broadcast(sesion_id, {
                    "type": "duelo_actualizado",
                    **duelo_state,
                })

            elif msg_type == "duelo_nueva_ronda":
                duelo_state = manager.room_duel.setdefault(sesion_id, {
                    "modo": "duelo",
                    "puntajes": {},
                    "respondieron_ids": [],
                })
                duelo_state["respondieron_ids"] = []
                for p in duelo_state["puntajes"].values():
                    p["ultima_ronda_ok"] = False
                await manager.broadcast(sesion_id, {
                    "type": "duelo_actualizado",
                    **duelo_state,
                })

    except (WebSocketDisconnect, RuntimeError):
        leaving = manager.disconnect(websocket, sesion_id)
        if leaving:
            async with async_session() as db:
                try:
                    await services.salir_de_sala(db, UUID(sesion_id), user_id)
                except Exception:
                    pass

            usuarios_unicos = manager._unique_users(sesion_id)
            await manager.broadcast(sesion_id, {
                "type": "usuario_desconectado",
                "user_id": leaving["user_id"],
                "user_name": leaving["user_name"],
                "conectados_count": len(usuarios_unicos),
                "usuarios": usuarios_unicos
            })
