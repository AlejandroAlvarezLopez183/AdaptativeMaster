"""
Búsqueda de videos reales de YouTube sin API Key usando yt-dlp en modo metadatos.
Evita URLs alucinadas por el LLM, filtra videos repetidos dentro de la misma ruta
y valida relevancia por palabras clave y duración educativa.
"""
import asyncio
import logging
import re
import unicodedata
from typing import Iterable

logger = logging.getLogger(__name__)

_YT_ID_REGEX = re.compile(
    r"(?:v=|youtu\.be/|embed/|shorts/)([A-Za-z0-9_-]{11})"
)

_STOPWORDS = {
    "de", "del", "la", "las", "el", "los", "en", "y", "e", "o", "u", "a", "al",
    "un", "una", "unos", "unas", "para", "por", "con", "sin", "sobre", "entre",
    "como", "que", "su", "sus", "tu", "tus", "mi", "mis", "lo", "le", "les",
    "es", "son", "ser", "esta", "este", "estos", "estas", "se", "si", "no",
    "tutorial", "espanol", "curso", "clase", "leccion", "modulo", "introduccion",
    "teoria", "diseno", "fundamentos", "basico", "intermedio", "avanzado",
    "practica", "guia", "paso", "capas", "conceptos", "completo", "desde", "cero",
}


def _normalizar_texto(texto: str) -> str:
    """Convierte a minúsculas y elimina acentos para comparación robusta."""
    nfkd = unicodedata.normalize("NFKD", texto or "")
    sin_acentos = "".join(c for c in nfkd if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9\s+#]", " ", sin_acentos.lower()).strip()


def extraer_palabras_clave(texto: str) -> set[str]:
    """Extrae tokens significativos (>= 3 chars o C#/C++/IA/JS/SQL/UX) excluyendo stopwords."""
    norm = _normalizar_texto(texto)
    tokens = set()
    for tok in norm.split():
        if tok in _STOPWORDS:
            continue
        if len(tok) >= 3 or tok in {"ia", "ai", "js", "ts", "c#", "c++", "go", "r", "ui", "ux"}:
            tokens.add(tok)
    return tokens


def limpiar_query_educativa(tema: str, titulo: str) -> str:
    """
    Construye una búsqueda limpia para YouTube eliminando numeración de lección
    (ej. '2.4 ', 'Módulo 3:') y acortando títulos demasiado académicos.
    """
    titulo_limpio = re.sub(r"^\s*(?:m[oó]dulo\s*\d+\s*[:.-]?\s*)?", "", titulo or "", flags=re.IGNORECASE)
    titulo_limpio = re.sub(r"^\s*\d+(?:\.\d+)*\s*[:.-]?\s*", "", titulo_limpio).strip()

    palabras_tema = [w for w in (tema or "").split() if len(w) > 1][:4]
    palabras_titulo = [
        w for w in titulo_limpio.split()
        if _normalizar_texto(w) not in _STOPWORDS and len(w) > 2
    ][:5]

    combinadas: list[str] = []
    vistos: set[str] = set()
    for w in [*palabras_tema, *palabras_titulo]:
        k = _normalizar_texto(w)
        if k and k not in vistos:
            vistos.add(k)
            combinadas.append(w)

    base = " ".join(combinadas).strip() or (tema or titulo_limpio).strip()
    return f"{base} tutorial español"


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
        "socket_timeout": 8,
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
    palabras_clave_requeridas: Iterable[str] | None = None,
) -> dict[str, str] | None:
    """
    Busca en YouTube usando `query` y retorna el mejor video real que:
    1. No esté repetido en `urls_usadas` (comparado por ID de YouTube).
    2. No sea un Short ni exceda 60 minutos (evita directos/compilaciones irrelevantes).
    3. Coincida al menos con 1 palabra clave del tema/lección si se especifican.
    4. Prioriza videos con mayor relevancia de título y duración educativa ideal (2–45 min).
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

    keywords_norm: set[str] = set()
    if palabras_clave_requeridas:
        for kw in palabras_clave_requeridas:
            keywords_norm |= extraer_palabras_clave(str(kw))

    entries = await asyncio.to_thread(_buscar_metadatos_sync, consulta, max_results)
    if not entries:
        return None

    candidatos_ideales: list[tuple[int, dict[str, str]]] = []
    candidatos_relajados: list[tuple[int, dict[str, str]]] = []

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

        # Descartar videos de más de 60 min (compilaciones/charlas largas) o menores a 45s
        if isinstance(duracion, (int, float)):
            if duracion > 3600 or duracion < 45:
                continue

        # Validar relevancia por palabras clave en el título
        score_relevancia = 0
        if keywords_norm:
            titulo_norm = _normalizar_texto(titulo)
            titulo_tokens = set(titulo_norm.split())
            score_relevancia = sum(
                1 for kw in keywords_norm
                if kw in titulo_tokens or (len(kw) >= 4 and kw in titulo_norm)
            )
            if score_relevancia == 0:
                continue

        candidato = {
            "video_url": f"https://www.youtube.com/watch?v={vid}",
            "video_titulo": titulo,
        }

        if isinstance(duracion, (int, float)) and 120 <= duracion <= 2700:
            candidatos_ideales.append((score_relevancia, candidato))
        else:
            candidatos_relajados.append((score_relevancia, candidato))

    if candidatos_ideales:
        candidatos_ideales.sort(key=lambda x: x[0], reverse=True)
        elegido = candidatos_ideales[0][1]
        logger.info(f"[YouTubeSearch] Seleccionado ideal: {elegido['video_titulo']} -> {elegido['video_url']}")
        return elegido

    if candidatos_relajados:
        candidatos_relajados.sort(key=lambda x: x[0], reverse=True)
        elegido = candidatos_relajados[0][1]
        logger.info(f"[YouTubeSearch] Seleccionado (fallback relevante): {elegido['video_titulo']} -> {elegido['video_url']}")
        return elegido

    return None
