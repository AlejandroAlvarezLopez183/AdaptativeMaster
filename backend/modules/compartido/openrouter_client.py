"""
Cliente de OpenRouter exclusivo para modelos gratuitos (100% Free).

Utiliza el router oficial `openrouter/free` (y fallback nativo `models` de OpenRouter
si se configura un modelo `:free` preferido en `.env`) sin mantener listas manuales,
excluyendo procesos de pensamiento internos y reintentando automáticamente cuando
se requiere salida JSON válida.

Documentación: https://openrouter.ai/docs
"""

import asyncio
import json
import logging
import re
import time
from typing import Any

import httpx

from modules.compartido.config import settings

logger = logging.getLogger(__name__)

OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
FREE_ROUTER_ID = "openrouter/free"

# Códigos HTTP reintentables (rate limit o saturación temporal de un proveedor gratuito)
RETRIABLE_STATUS_CODES = {408, 429, 500, 502, 503, 504, 529}


def _get_headers() -> dict[str, str]:
    """Cabeceras requeridas por OpenRouter."""
    return {
        "Authorization": f"Bearer {settings.ai_api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://adaptativemaster.com",
        "X-Title": "Adaptative Master",
    }


def _resolve_free_models(model_key: str) -> list[str]:
    """
    Resuelve los modelos a usar garantizando que SIEMPRE sean 100% gratuitos.
    - Si en `.env` está `openrouter/free` (por defecto), devuelve `["openrouter/free"]`.
    - Si en `.env` hay un modelo específico terminado en `:free`, devuelve
      `[preferido, "openrouter/free"]` para que OpenRouter haga fallback nativo en 1 sola llamada.
    - Si por error alguien configura un modelo de pago (sin `:free`), lo bloquea y usa `openrouter/free`.
    """
    configured = (
        settings.openrouter_model_tutor
        if model_key == "tutor"
        else settings.openrouter_model_ruta
    )
    configured = (configured or "").strip()

    if not configured or configured == FREE_ROUTER_ID:
        return [FREE_ROUTER_ID]

    if configured.endswith(":free"):
        return [configured, FREE_ROUTER_ID]

    logger.warning(
        f"[OpenRouter] El modelo configurado '{configured}' no es gratuito (falta ':free'). "
        f"Forzando '{FREE_ROUTER_ID}' para evitar cargos."
    )
    return [FREE_ROUTER_ID]


def _clean_thinking_artifacts(text: str) -> str:
    """
    Limpia artefactos de razonamiento interno (<think>...</think> o bloques
    'Thinking Process:') que algunos modelos gratuitos imprimen en el contenido.
    """
    if not text:
        return ""

    # 1. Eliminar bloques cerrados <think>...</think> o <reasoning>...</reasoning>
    cleaned = re.sub(r"<(think|reasoning)>.*?</\1>", "", text, flags=re.DOTALL | re.IGNORECASE)

    # 2. Si quedó una etiqueta <think> abierta sin cerrar pero hay un bloque JSON o respuesta clara después
    if "<think>" in cleaned.lower():
         cleaned = re.sub(r"<think>.*?(?=\{|```|\n#|\n\*\*)", "", cleaned, flags=re.DOTALL | re.IGNORECASE)

    # 3. Limpiar preámbulos en inglés tipo "Thinking Process:\n1. Analyze...\n\n<respuesta real>"
    lower = cleaned.lstrip().lower()
    if lower.startswith("thinking process:") or lower.startswith("here's a thinking process"):
        # Si hay un JSON o bloque de código más adelante, cortar hasta ahí
        json_match = re.search(r"(```json|```|\{)", cleaned)
        if json_match:
            cleaned = cleaned[json_match.start():]
        else:
            partes = [p.strip() for p in cleaned.split("\n\n") if p.strip()]
            # Descartar párrafos iniciales de análisis numerado/viñetas y conservar la respuesta final
            no_meta = [
                p for p in partes[1:]
                if not re.match(r"^(\d+\.|\*|-)\s*(analyze|understand|determine|draft|review|step)", p, re.IGNORECASE)
            ]
            if no_meta:
                cleaned = "\n\n".join(no_meta)

    return cleaned.strip()


def _extract_json(raw: str) -> dict:
    """
    Extrae y parsea un objeto JSON desde la respuesta del modelo en 4 etapas.
    Lanza ValueError si no contiene JSON válido.
    """
    cleaned = _clean_thinking_artifacts(raw)

    # Intento 1: JSON puro directo
    try:
        parsed = json.loads(cleaned)
        if isinstance(parsed, dict):
            return parsed
    except json.JSONDecodeError:
        pass

    # Intento 2: Bloques ```json ... ``` (del último al primero)
    if "```json" in cleaned:
        for bloque in reversed(cleaned.split("```json")[1:]):
            try:
                candidate = bloque.split("```")[0].strip()
                parsed = json.loads(candidate)
                if isinstance(parsed, dict):
                    return parsed
            except (IndexError, json.JSONDecodeError):
                pass

    # Intento 3: Bloques genéricos ``` ... ```
    if "```" in cleaned:
        for bloque in reversed(cleaned.split("```")[1:]):
            candidate = bloque.strip()
            if candidate.startswith("{"):
                try:
                    parsed = json.loads(candidate)
                    if isinstance(parsed, dict):
                        return parsed
                except json.JSONDecodeError:
                    pass

    # Intento 4: Extracción entre la primera '{' y la última '}' (estricto y luego lenient strict=False)
    start_idx = cleaned.find("{")
    end_idx = cleaned.rfind("}")
    if start_idx != -1 and end_idx != -1 and end_idx > start_idx:
        snippet = cleaned[start_idx : end_idx + 1]
        for strict_mode in (True, False):
            try:
                parsed = json.loads(snippet, strict=strict_mode)
                if isinstance(parsed, dict):
                    return parsed
            except json.JSONDecodeError:
                pass

    # Intento 5: JSON ligeramente truncado pero con bloque "teoria" aprovechable
    if '"teoria"' in cleaned:
        m = re.search(r'"teoria"\s*:\s*"((?:[^"\\]|\\.)*)', cleaned, flags=re.DOTALL)
        if m and len(m.group(1)) > 200:
            raw_teoria = m.group(1)
            try:
                teoria_dec = json.loads(f'"{raw_teoria}"', strict=False)
            except json.JSONDecodeError:
                teoria_dec = raw_teoria.replace("\\n", "\n").replace('\\"', '"')
            return {"teoria": teoria_dec, "video_search_query": "", "recursos_extra": []}

    raise ValueError(
        f"No se pudo extraer un objeto JSON válido (longitud={len(raw)} chars). "
        f"Inicio: {raw[:300]!r}"
    )


async def _call_openrouter(
    client: httpx.AsyncClient,
    models: list[str],
    messages: list[dict],
    temperature: float,
    max_tokens: int,
    response_format: dict | None = None,
    include_reasoning_opt: bool = True,
) -> str | None:
    """
    Ejecuta una petición a OpenRouter usando `openrouter/free` (o fallback nativo `models`).
    Devuelve el contenido limpio o `None` si debe reintentarse.
    """
    # Los modelos gratuitos de razonamiento consumen parte de `max_tokens` pensando en silencio;
    # garantizamos un piso de 2048 tokens y esfuerzo de razonamiento bajo para no truncar respuestas.
    effective_max_tokens = max(max_tokens, 2048)

    payload: dict[str, Any] = {
        "messages": messages,
        "temperature": temperature,
        "max_tokens": effective_max_tokens,
    }
    if include_reasoning_opt:
        # Pedir a OpenRouter que minimice y excluya tokens de razonamiento interno de la salida visible
        payload["reasoning"] = {"effort": "low", "exclude": True}

    if len(models) == 1:
        payload["model"] = models[0]
    else:
        payload["model"] = models[0]
        payload["models"] = models

    if response_format:
        payload["response_format"] = response_format

    try:
        req_timeout = 45.0 if effective_max_tokens > 4000 else 30.0
        response = await client.post(
            f"{OPENROUTER_BASE_URL}/chat/completions",
            headers=_get_headers(),
            json=payload,
            timeout=req_timeout,
        )

        if response.status_code in RETRIABLE_STATUS_CODES:
            logger.warning(
                f"[OpenRouter] HTTP {response.status_code} con {models}. Reintentando..."
            )
            return None

        # Si algún proveedor gratuito rechaza `response_format` o `reasoning` con 400/404, permitir fallback
        if response.status_code in (400, 404):
            logger.warning(
                f"[OpenRouter] HTTP {response.status_code} ({response.text[:180]}). Reintentando sin restricciones..."
            )
            return None

        response.raise_for_status()

        data = response.json()
        if "error" in data and "choices" not in data:
            logger.warning(f"[OpenRouter] Error en payload: {data['error']}. Reintentando...")
            return None

        used_model = data.get("model", models[0])
        content = data["choices"][0]["message"].get("content")

        if not content or not str(content).strip():
            logger.warning(
                f"[OpenRouter] El modelo gratuito '{used_model}' devolvió contenido vacío. Reintentando..."
            )
            return None

        cleaned = _clean_thinking_artifacts(str(content))
        if not cleaned:
            logger.warning(
                f"[OpenRouter] Contenido vacío tras limpiar '<think>' de '{used_model}'. Reintentando..."
            )
            return None

        logger.info(f"[OpenRouter] Respuesta exitosa usando modelo gratuito: '{used_model}'")
        return cleaned

    except (httpx.TimeoutException, httpx.ConnectError, httpx.RequestError) as e:
        logger.warning(f"[OpenRouter] Timeout/Red ({e}). Reintentando...")
        return None
    except (httpx.HTTPStatusError, KeyError, IndexError, json.JSONDecodeError) as e:
        logger.warning(f"[OpenRouter] Respuesta inesperada ({e}). Reintentando...")
        return None


async def chat_completion(
    messages: list[dict],
    model_key: str = "tutor",
    temperature: float = 0.7,
    max_tokens: int = 1500,
    response_format: dict | None = None,
    max_attempts: int = 4,
    max_total_seconds: float = 55.0,
) -> str:
    """
    Llama a OpenRouter usando exclusivamente modelos gratuitos (`openrouter/free`).
    Si el proveedor gratuito elegido al azar está saturado o devuelve vacío,
    reintenta automáticamente hasta `max_attempts` veces dentro de un presupuesto total de tiempo.
    """
    models = _resolve_free_models(model_key)
    deadline = time.monotonic() + max_total_seconds

    async with httpx.AsyncClient() as client:
        for attempt in range(1, max_attempts + 1):
            if attempt > 1 and time.monotonic() >= deadline:
                logger.warning(f"[OpenRouter] Presupuesto de tiempo ({max_total_seconds}s) agotado antes del intento {attempt}.")
                break
            result = await _call_openrouter(
                client=client,
                models=models,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
                response_format=response_format,
                include_reasoning_opt=(attempt == 1),
            )
            if result is not None:
                return result

            if attempt < max_attempts and time.monotonic() < deadline:
                await asyncio.sleep(0.4 * attempt)

    raise RuntimeError(
        f"No se obtuvo respuesta de '{FREE_ROUTER_ID}' tras {max_attempts} intentos "
        f"(rol='{model_key}'). Intenta nuevamente en unos segundos."
    )


async def chat_completion_json(
    messages: list[dict],
    model_key: str = "ruta",
    temperature: float = 0.3,
    max_tokens: int = 8000,
    max_attempts: int = 5,
    max_total_seconds: float = 75.0,
) -> dict:
    """
    Solicita y parsea JSON válido usando exclusivamente modelos gratuitos (`openrouter/free`).
    - Intento 1: envía `response_format={"type": "json_object"}` y `reasoning.exclude=True`.
    - Intentos siguientes: si el proveedor gratuito devuelve vacío (ej. modelos nemotron) o
      JSON inválido, reintenta sin restricciones dentro del presupuesto `max_total_seconds`.
    """
    models = _resolve_free_models(model_key)
    last_error: Exception | None = None
    deadline = time.monotonic() + max_total_seconds

    async with httpx.AsyncClient() as client:
        for attempt in range(1, max_attempts + 1):
            if attempt > 1 and time.monotonic() >= deadline:
                logger.warning(f"[OpenRouter] Presupuesto de tiempo JSON ({max_total_seconds}s) agotado antes del intento {attempt}.")
                break
            fmt = {"type": "json_object"} if attempt == 1 else None
            raw = await _call_openrouter(
                client=client,
                models=models,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
                response_format=fmt,
                include_reasoning_opt=(attempt == 1),
            )

            if raw is not None:
                try:
                    return _extract_json(raw)
                except ValueError as err:
                    last_error = err
                    logger.warning(
                        f"[OpenRouter] Intento {attempt}/{max_attempts}: el modelo gratuito no devolvió "
                        f"JSON válido ({err}). Reintentando con otro modelo de '{FREE_ROUTER_ID}'..."
                    )

            if attempt < max_attempts:
                await asyncio.sleep(0.4 * attempt)

    raise ValueError(
        f"No se obtuvo JSON válido desde '{FREE_ROUTER_ID}' tras {max_attempts} intentos. "
        f"Último detalle: {last_error}"
    )
