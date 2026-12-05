"""
Búsqueda de videos reales de YouTube sin API Key usando yt-dlp en modo metadatos.
Evita URLs alucinadas por el LLM y filtra videos repetidos dentro de la misma ruta.
"""
import asyncio
import logging
import re
from typing import Iterable

logger = logging.getLogger(__name__)

_YT_ID_REGEX = re.compile(
    r"(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{11})"
)


def extraer_youtube_id(url: str | None) -> str | None:
    """Extrae el ID de 11 caracteres de una URL de YouTube."""
    if not url:
        return None
    match = _YT_ID_REGEX.search(url)
    return match.group(1) if match else None


def _buscar_metadatos_sync(query: str, max_results: int = 8) -> list[dict]:
    """Ejecuta búsqueda plana (solo metadatos, sin descargas) en YouTube con yt-dlp."""
    try:
        import yt_dlp
    except ImportError:
        logger.warning("[YouTubeSearch] yt-dlp no está instalado.")
        return []

    ydl_opts = {
        "quiet": True,
        "no_warnings": True,
        "extract_flat": True,
        "skip_download": True,
        "ignoreerrors": True,
        "socket_timeout": 10,
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(f"ytsearch{max_results}:{query}", download=False)
            if not info:
                return []
            entries = info.get("entries") or []
            return [e for e in entries if isinstance(e, dict)]
    except Exception as e:
        logger.warning(f"[YouTubeSearch] Error buscando '{query}': {e}")
        return []


async def buscar_video_youtube_unico(
    query: str,
    urls_usadas: Iterable[str] | None = None,
    max_results: int = 8,
) -> dict[str, str] | None:
    """
    Busca en YouTube usando `query` y retorna el primer video real que:
    1. No esté repetido en `urls_usadas` (comparado por ID de YouTube).
    2. No sea un Short.
    3. Tenga duración educativa razonable (entre 2 y 45 min), con fallback relajado si ninguno cae en ese rango.

    Returns:
        {"video_url": "https://www.youtube.com/watch?v=...", "video_titulo": "..."} o None.
    """
    consulta = (query or "").strip()
    if not consulta:
        return None

    ids_usados = set()
    if urls_usadas:
        for u in urls_usadas:
            vid = extraer_youtube_id(u)
            if vid:
                ids_usados.add(vid)

    entries = await asyncio.to_thread(_buscar_metadatos_sync, consulta, max_results)
    if not entries:
        return None

    candidatos_validos: list[dict[str, str]] = []

    for entry in entries:
        vid = entry.get("id") or extraer_youtube_id(entry.get("url") or entry.get("webpage_url"))
        if not vid or len(str(vid)) != 11:
            continue
        vid = str(vid)
        if vid in ids_usados:
            continue

        raw_url = str(entry.get("url") or entry.get("webpage_url") or "")
        if "/shorts/" in raw_url:
            continue

        titulo = str(entry.get("title") or "Video explicativo").strip()
        duracion = entry.get("duration")

        candidato = {
            "video_url": f"https://www.youtube.com/watch?v={vid}",
            "video_titulo": titulo,
        }

        # Prioridad 1: duración educativa ideal entre 2 y 45 minutos
        if isinstance(duracion, (int, float)) and 120 <= duracion <= 2700:
            logger.info(f"[YouTubeSearch] Seleccionado ({int(duracion)}s): {titulo} -> {candidato['video_url']}")
            return candidato

        candidatos_validos.append(candidato)

    # Prioridad 2 (fallback relajado): primer candidato no repetido ni Short
    if candidatos_validos:
        elegido = candidatos_validos[0]
        logger.info(f"[YouTubeSearch] Seleccionado (fallback): {elegido['video_titulo']} -> {elegido['video_url']}")
        return elegido

    return None

