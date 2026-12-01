"""
Esquemas (Pydantic) del módulo usuarios.
Usados para validar el input de las peticiones (request) y el output (response).
"""
from typing import Any
from pydantic import BaseModel, EmailStr, Field, field_validator
from uuid import UUID
from datetime import datetime

class UserBase(BaseModel):
    email: EmailStr
    nombre: str

class UserCreate(UserBase):
    password: str = Field(..., min_length=6, max_length=72)

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: UUID
    rol: str
    nivel: str | None = None
    intereses: list | None = None
    objetivos: str | None = None
    preferencias: dict[str, Any] | None = None
    created_at: datetime

    @field_validator("preferencias", mode="before")
    @classmethod
    def coerce_preferencias(cls, v: Any) -> dict[str, Any] | None:
        if isinstance(v, list):
            return {}
        return v
    
    class Config:
        from_attributes = True

class UserPerfilUpdate(BaseModel):
    nombre: str | None = Field(default=None, min_length=2, max_length=255)
    nivel: str | None = None
    intereses: list | None = None
    objetivos: str | None = None
    preferencias: dict[str, Any] | None = None

class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=6, max_length=72)

class Token(BaseModel):
    access_token: str
    token_type: str
