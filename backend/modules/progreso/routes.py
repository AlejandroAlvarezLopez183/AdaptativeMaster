from fastapi import APIRouter, Body, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID

from modules.usuarios.dependencies import get_db, get_current_user
from modules.usuarios.models import Usuario
from . import schemas, services

router = APIRouter(prefix="/progreso", tags=["Gamificación y Progreso"])

@router.get("/dashboard", response_model=schemas.DashboardProgresoResponse)
async def ver_dashboard(
    tz_offset: int = Query(default=0, ge=-840, le=840),
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(get_current_user)
):
    """Obtiene el resumen de XP, Rachas y Logros del usuario logueado"""
    return await services.obtener_dashboard(db, current_user.id, tz_offset=tz_offset)

@router.post("/leccion/{leccion_id}/completar")
async def completar_leccion(
    leccion_id: UUID,
    payload: schemas.CompletarLeccionRequest | None = Body(default=None),
    db: AsyncSession = Depends(get_db),
    current_user: Usuario = Depends(get_current_user)
):
    """Marca una lección como completada y otorga recompensas (XP y Rachas)"""
    puntaje = payload.puntaje if payload is not None else 100
    xp = payload.xp if (payload is not None and payload.xp is not None) else 50
    tz_offset = payload.tz_offset if payload is not None else 0
    try:
        await services.marcar_leccion_completada(
            db, current_user.id, leccion_id, puntaje=puntaje, xp=xp, tz_offset=tz_offset
        )
        return {"mensaje": "Lección completada. ¡Has ganado experiencia!", "xp_ganado": xp, "puntaje": puntaje}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
