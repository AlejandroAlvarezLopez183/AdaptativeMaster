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
GOOGLE_AI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai"
GROQ_BASE_URL = "https://api.groq.com/openai/v1"
FREE_ROUTER_ID = "openrouter/free"

# Códigos HTTP reintentables (rate limit, créditos insuficientes, auth/cuota o saturación temporal)
RETRIABLE_STATUS_CODES = {401, 402, 403, 408, 429, 500, 502, 503, 504, 529}


def _get_base_url() -> str:
    return (settings.ai_base_url or OPENROUTER_BASE_URL).rstrip("/")


def _is_openrouter(base_url: str) -> bool:
    return "openrouter.ai" in base_url.lower()


def _get_headers(api_key: str, base_url: str) -> dict[str, str]:
    """Cabeceras para Google AI Studio, Groq y OpenRouter."""
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    if _is_openrouter(base_url):
        headers["HTTP-Referer"] = "https://adaptativemaster.com"
        headers["X-Title"] = "Adaptative Master"
    return headers


def _build_provider_targets(model_key: str) -> list[dict[str, Any]]:
    """
    Construye la cadena anti-bloqueo de proveedores ordenados por prioridad:
    1. Google AI Studio (si GOOGLE_AI_API_KEY está configurado)
    2. Groq (si GROQ_API_KEY está configurado)
    3. OpenRouter (si AI_API_KEY está configurado): primero modelos rápidos, luego `openrouter/free`.
    """
    targets: list[dict[str, Any]] = []

    if (settings.google_ai_api_key or "").strip():
        targets.append({
            "name": "Google AI Studio",
            "base_url": GOOGLE_AI_BASE_URL,
            "api_key": settings.google_ai_api_key.strip(),
            "models": [(settings.google_ai_model or "gemini-3.5-flash-lite").strip()],
        })

    if (settings.groq_api_key or "").strip():
        targets.append({
            "name": "Groq",
            "base_url": GROQ_BASE_URL,
            "api_key": settings.groq_api_key.strip(),
            "models": [(settings.groq_model or "llama-3.3-70b-versatile").strip()],
        })

    if (settings.ai_api_key or "").strip():
        or_models = _resolve_models(model_key)
        or_base = _get_base_url()
        or_key = settings.ai_api_key.strip()
        # Separar modelos principales de OpenRouter del último recurso `openrouter/free`
        paid_or_specific = [m for m in or_models if m != FREE_ROUTER_ID]
        if paid_or_specific:
            targets.append({
                "name": "OpenRouter",
                "base_url": or_base,
                "api_key": or_key,
                "models": paid_or_specific,
            })
        if FREE_ROUTER_ID in or_models or not paid_or_specific:
            targets.append({
                "name": "OpenRouter Free",
                "base_url": or_base,
                "api_key": or_key,
                "models": [FREE_ROUTER_ID],
            })

    return targets


def _resolve_models(model_key: str) -> list[str]:
    """
    Resuelve la lista ordenada de modelos (principal + fallbacks determinísticos).
    - Si `AI_ALLOW_PAID_MODELS=true` (por defecto para demo rápida), respeta el modelo
      configurado (ej. `google/gemini-2.0-flash-001`) seguido de `OPENROUTER_FALLBACK_MODELS`.
    - Si `AI_ALLOW_PAID_MODELS=false`, filtra estrictamente a modelos `:free` o `openrouter/free`.
    """
    configured = (
        settings.openrouter_model_tutor
        if model_key == "tutor"
        else settings.openrouter_model_ruta
    )
    configured = (configured or "").strip()

    fallbacks = [
        m.strip()
        for m in (settings.openrouter_fallback_models or "").split(",")
        if m.strip()
    ]

    candidates: list[str] = []
    for m in [configured, *fallbacks]:
        if m and m not in candidates:
            candidates.append(m)

    if not settings.ai_allow_paid_models:
        free_only = [
            m for m in candidates
            if m == FREE_ROUTER_ID or m.endswith(":free")
        ]
        if not free_only:
            free_only = [FREE_ROUTER_ID]
        return free_only

    return candidates or [FREE_ROUTER_ID]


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


async def _call_provider(
    client: httpx.AsyncClient,
    target: dict[str, Any],
    messages: list[dict],
    temperature: float,
    max_tokens: int,
    response_format: dict | None = None,
    include_reasoning_opt: bool = True,
) -> str | None:
    """
    Ejecuta una petición contra un proveedor compatible OpenAI (Google AI Studio, Groq u OpenRouter).
    Devuelve el contenido limpio o `None` si debe hacerse failover al siguiente proveedor.
    """
    provider_name: str = target["name"]
    base_url: str = target["base_url"]
    api_key: str = target["api_key"]
    models: list[str] = target["models"]

    # Garantizar piso de 2048 tokens cuando se usa el router gratuito con modelos de razonamiento
    effective_max_tokens = max(max_tokens, 2048) if (FREE_ROUTER_ID in models) else max_tokens

    payload: dict[str, Any] = {
        "messages": messages,
        "temperature": temperature,
        "max_tokens": effective_max_tokens,
    }
    if include_reasoning_opt and _is_openrouter(base_url) and models[0] == FREE_ROUTER_ID:
        payload["reasoning"] = {"effort": "low", "exclude": True}
    elif "groq.com" in base_url.lower() and "gpt-oss" in models[0].lower():
        payload["reasoning_effort"] = "low"

    payload["model"] = models[0]
    if len(models) > 1 and _is_openrouter(base_url):
        payload["models"] = models

    if response_format:
        payload["response_format"] = response_format

    t0 = time.monotonic()
    try:
        req_timeout = 30.0 if effective_max_tokens > 6000 else (24.0 if effective_max_tokens > 4000 else 18.0)
        response = await client.post(
            f"{base_url}/chat/completions",
            headers=_get_headers(api_key, base_url),
            json=payload,
            timeout=req_timeout,
        )

        if response.status_code in RETRIABLE_STATUS_CODES:
            logger.warning(
                f"[IA/{provider_name}] HTTP {response.status_code} con {models[0]} "
                f"({response.text[:140]}). Activando failover al siguiente proveedor..."
            )
            return None

        if response.status_code in (400, 404):
            logger.warning(
                f"[IA/{provider_name}] HTTP {response.status_code} ({response.text[:160]}). "
                f"Activando failover..."
            )
            return None

        response.raise_for_status()

        data = response.json()
        if "error" in data and "choices" not in data:
            logger.warning(f"[IA/{provider_name}] Error en payload: {data['error']}. Failover...")
            return None

        used_model = data.get("model", models[0])
        content = data["choices"][0]["message"].get("content")

        if not content or not str(content).strip():
            logger.warning(
                f"[IA/{provider_name}] El modelo '{used_model}' devolvió contenido vacío. Failover..."
            )
            return None

        cleaned = _clean_thinking_artifacts(str(content))
        if not cleaned:
            logger.warning(
                f"[IA/{provider_name}] Contenido vacío tras limpiar '<think>' de '{used_model}'. Failover..."
            )
            return None

        elapsed = time.monotonic() - t0
        logger.info(
            f"[IA/{provider_name}] Respuesta exitosa en {elapsed:.2f}s usando modelo: '{used_model}'"
        )
        return cleaned

    except (httpx.TimeoutException, httpx.ConnectError, httpx.RequestError) as e:
        logger.warning(
            f"[IA/{provider_name}] Timeout/Red ({e}) tras {time.monotonic() - t0:.1f}s. Failover..."
        )
        return None
    except (httpx.HTTPStatusError, KeyError, IndexError, json.JSONDecodeError) as e:
        logger.warning(f"[IA/{provider_name}] Respuesta inesperada ({e}). Failover...")
        return None


async def chat_completion(
    messages: list[dict],
    model_key: str = "tutor",
    temperature: float = 0.7,
    max_tokens: int = 1500,
    response_format: dict | None = None,
    max_attempts: int = 4,
    max_total_seconds: float = 45.0,
) -> str:
    """
    Llama a la cadena anti-bloqueo de proveedores (Google AI Studio -> Groq -> OpenRouter).
    Si un proveedor falla (429/402/timeout), pasa automáticamente al siguiente.
    """
    targets = _build_provider_targets(model_key)
    if not targets:
        raise RuntimeError("No hay ningún proveedor de IA configurado (GOOGLE_AI_API_KEY, GROQ_API_KEY o AI_API_KEY).")

    total_attempts = max(max_attempts, len(targets))
    deadline = time.monotonic() + max_total_seconds

    async with httpx.AsyncClient() as client:
        for attempt in range(1, total_attempts + 1):
            if attempt > 1 and time.monotonic() >= deadline:
                logger.warning(f"[IA] Presupuesto de tiempo ({max_total_seconds}s) agotado antes del intento {attempt}.")
                break
            target = targets[min(attempt - 1, len(targets) - 1)]
            result = await _call_provider(
                client=client,
                target=target,
                messages=messages,
                temperature=temperature,
                max_tokens=max_tokens,
                response_format=response_format,
                include_reasoning_opt=(attempt == 1),
            )
            if result is not None:
                return result

            if attempt < total_attempts and time.monotonic() < deadline:
                await asyncio.sleep(0.25 * attempt)

    nombres = [t["name"] for t in targets]
    raise RuntimeError(
        f"No se obtuvo respuesta de IA tras {total_attempts} intentos "
        f"(proveedores={nombres}, rol='{model_key}'). Intenta nuevamente en unos segundos."
    )


async def chat_completion_json(
    messages: list[dict],
    model_key: str = "ruta",
    temperature: float = 0.3,
    max_tokens: int = 8000,
    max_attempts: int = 4,
    max_total_seconds: float = 55.0,
) -> dict:
    """
    Solicita y parsea JSON válido recorriendo la cadena anti-bloqueo de proveedores.
    """
    targets = _build_provider_targets(model_key)
    if not targets:
        raise ValueError("No hay ningún proveedor de IA configurado.")

    total_attempts = max(max_attempts, len(targets))
    last_error: Exception | None = None
    deadline = time.monotonic() + max_total_seconds

    async with httpx.AsyncClient() as client:
        for attempt in range(1, total_attempts + 1):
            if attempt > 1 and time.monotonic() >= deadline:
                logger.warning(f"[IA] Presupuesto de tiempo JSON ({max_total_seconds}s) agotado antes del intento {attempt}.")
                break
            target = targets[min(attempt - 1, len(targets) - 1)]
            fmt = {"type": "json_object"} if attempt <= 2 else None
            raw = await _call_provider(
                client=client,
                target=target,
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
                        f"[IA/{target['name']}] Intento {attempt}/{total_attempts}: no devolvió "
                        f"JSON válido ({err}). Probando siguiente proveedor..."
                    )

            if attempt < total_attempts and time.monotonic() < deadline:
                await asyncio.sleep(0.25 * attempt)

    nombres = [t["name"] for t in targets]
    raise ValueError(
        f"No se obtuvo JSON válido tras {total_attempts} intentos (proveedores={nombres}). "
        f"Último detalle: {last_error}"
    )
