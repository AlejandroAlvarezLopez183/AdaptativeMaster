from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
from datetime import datetime
from uuid import UUID

class MensajeTutorBase(BaseModel):
    rol: str
    text: str

class MensajeTutorCreate(BaseModel):
    text: str
    rol: str = "user"

class MensajeTutorResponse(MensajeTutorBase):
    id: UUID
    leccion_id: UUID
    creado_en: datetime

    class Config:
        from_attributes = True

class ConversacionTutorResumen(BaseModel):
    leccion_id: UUID
    leccion_titulo: str
    ruta_id: UUID
    ruta_tema: str
    ultimo_mensaje: str
    ultimo_rol: str
    ultimo_mensaje_en: datetime
    total_mensajes: int

    class Config:
        from_attributes = True

class LeccionBase(BaseModel):
    orden: int
    titulo: str
    contenido: Optional[Dict[str, Any]] = None
    dificultad: str

class LeccionResponse(LeccionBase):
    id: UUID
    ruta_id: UUID

    class Config:
        from_attributes = True

class RutaAprendizajeBase(BaseModel):
    tema: str
    nivel_objetivo: str

class RutaAprendizajeCreate(RutaAprendizajeBase):
    tiempo: Optional[str] = "30 minutos al dia"
    objetivo: Optional[str] = "Crecimiento profesional"
    estilo_aprendizaje: Optional[str] = "Practico"
    tono_tutor: Optional[str] = "Amigable"

class RutaAprendizajeResponse(RutaAprendizajeBase):
    id: UUID
    usuario_id: UUID
    estado: str = "en_curso"
    generada_en: datetime
    lecciones: List[LeccionResponse] = []
    titulo: str = ""
    progreso_porcentaje: int = 0
    lecciones_completadas: int = 0
    lecciones_totales: int = 0

    class Config:
        from_attributes = True

class RutasDashboardResponse(BaseModel):
    en_curso: List[RutaAprendizajeResponse] = []
    guardado: List[RutaAprendizajeResponse] = []
    completado: List[RutaAprendizajeResponse] = []

    class Config:
        from_attributes = True

class TemaRuta(BaseModel):
    id: UUID
    nombre: str
    estado: str
    modulo_numero: Optional[int] = None
    modulo_titulo: Optional[str] = None
    modulo_descripcion: Optional[str] = None
    tipo: Optional[str] = "lesson"

class RutaDetalleResponse(RutaAprendizajeResponse):
    objetivo: str
    nivel: str
    temario: List[TemaRuta]


class PreguntaExamen(BaseModel):
    pregunta: str
    opciones: List[str]
    respuesta_correcta: int
    explicacion: str = ""


class ExamenLeccionResponse(BaseModel):
    leccion_id: UUID
    titulo: str
    tipo: str = "quiz"
    preguntas: List[PreguntaExamen]


class MinijuegoLeccionResponse(BaseModel):
    leccion_id: UUID
    titulo: str
    tipo_minijuego: str
    datos_minijuego: Dict[str, Any]


class ExpandirRutaRequest(BaseModel):
    enfoque: Optional[str] = Field(default=None, max_length=255)


class ExpandirRutaResponse(BaseModel):
    modulo_numero: int
    modulo_titulo: str
    lecciones_agregadas: int
    lecciones: List[LeccionResponse]


class LeccionPreviewItem(BaseModel):
    orden: int
    modulo_numero: int = 1
    modulo_titulo: str = "Módulo 1"
    modulo_descripcion: str = ""
    titulo: str
    dificultad: str = "Intermedio"
    resumen: str = ""
    objetivos: List[str] = []
    tipo: str = "lesson"
    tipo_minijuego: Optional[str] = None


class RutaPreviewResponse(BaseModel):
    tema: str
    titulo: str
    descripcion: str = ""
    nivel_objetivo: str
    lecciones: List[LeccionPreviewItem]


class RutaConfirmarCreate(BaseModel):
    tema: str
    nivel_objetivo: str
    lecciones: List[LeccionPreviewItem] = Field(..., min_length=1)
