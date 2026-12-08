"""
Configuración central de la app (variables de entorno).
Nunca hardcodear secretos aquí: siempre leer de variables de entorno.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    redis_url: str
    jwt_secret: str
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 30
    ai_api_key: str = ""
    ai_base_url: str = "https://openrouter.ai/api/v1"
    ai_allow_paid_models: bool = True
    openrouter_model_tutor: str = "google/gemini-2.5-flash"
    openrouter_model_ruta: str = "google/gemini-2.5-flash"
    openrouter_fallback_models: str = "openai/gpt-4o-mini,openrouter/free"
    google_ai_api_key: str = ""
    google_ai_model: str = "gemini-3.5-flash-lite"
    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-120b"
    stripe_api_key: str = ""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
