from pydantic import BaseModel, Field
from typing import List
from datetime import datetime, date
from uuid import UUID

class CompletarLeccionRequest(BaseModel):
    puntaje: int = Field(default=100, ge=0, le=100)
    xp: int | None = Field(default=None, ge=10, le=500)
    tz_offset: int = Field(default=0, ge=-840, le=840)

class XPHistorialResponse(BaseModel):
    id: UUID
    cantidad: int
    motivo: str
    fecha: datetime

    class Config:
        from_attributes = True

class RachasResponse(BaseModel):
    dias_actuales: int
    mejor_racha: int
    ultima_actividad: date | None

    class Config:
        from_attributes = True

class LogrosResponse(BaseModel):
    id: UUID
    nombre: str
    descripcion: str
    criterio: str
    obtenido_en: datetime

    class Config:
        from_attributes = True

class Habilidad(BaseModel):
    nombre: str
    porcentaje: int

class DiaTracker(BaseModel):
    dia: str
    completado: bool
    es_hoy: bool = False
    fecha: str | None = None

class DashboardProgresoResponse(BaseModel):
    xp_total: int
    racha: RachasResponse
    ultimos_xp: List[XPHistorialResponse]
    logros_obtenidos: List[LogrosResponse]
    progreso_ruta: int = 0
    lecciones_completadas_total: int = 0
    habilidades: List[Habilidad] = []
    actividad_semana: List[DiaTracker] = []
    conceptos_reforzar: List[str] = []
