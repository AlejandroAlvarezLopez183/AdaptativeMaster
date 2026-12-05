# Plan de Mejoras — Generación de Rutas de Aprendizaje

Lista de tareas priorizadas para lograr rutas más profundas, completas y adaptadas al nivel real del estudiante sin superar el límite de tokens de `openrouter/free`.

---

## Bloque 1: Minijuegos bajo demanda (Base para rutas largas) `[x]`
- [x] **Backend (`modules/compartido/prompts.py`):**
  - [x] Simplificar `RUTA_GENERATION_PROMPT` para que al crear la ruta NO genere los `datos_minijuego` completos, solo el esqueleto (`titulo`, `resumen`, `objetivos`, `tipo`, `tipo_minijuego`, `modulo_*`).
  - [x] Crear `MINIJUEGO_GENERATION_PROMPT` específico para generar los datos de un minijuego (`EMPAREJAR`, `VERDADERO_FALSO`, `RELLENAR`, `ORDENAR`) adaptado al tema de la ruta y lección.
- [x] **Backend (`modules/ia`):**
  - [x] Crear endpoint `POST /api/ia/lecciones/{leccion_id}/minijuego` que valide pertenencia, devuelva `datos_minijuego` desde caché si ya existen en `leccion.contenido`, o los genere con IA y los guarde en BD.
- [x] **Shared y Frontend:**
  - [x] Agregar `iaClient.generarMinijuegoLeccion(leccionId, token)` en `packages/shared/src/api-client/ia.ts`.
  - [x] Actualizar `MinijuegoView.tsx` para solicitar los datos al backend si `datosMinijuego` viene vacío (con pantalla de carga mientras la IA los prepara).

---

## Bloque 2: Profundidad dinámica según el nivel `[x]`
- [x] **Backend (`modules/ia/services.py` y `prompts.py`):**
  - [x] Calcular automáticamente el rango de módulos y casillas según `nivel_objetivo`:
    - **Principiante:** 3–4 módulos (~14–18 casillas).
    - **Intermedio:** 5–6 módulos (~22–28 casillas).
    - **Avanzado:** 7–8 módulos (~32–40 casillas) con enfoque en arquitectura, casos reales y optimización.
  - [x] Inyectar esas metas dinámicas en `RUTA_GENERATION_PROMPT` para que el temario realmente escale con el nivel elegido.
- [x] **Frontend (`NuevaRutaWizard.tsx`):**
  - [x] Mostrar al usuario un indicador visual del alcance estimado (módulos y lecciones aproximadas) según el nivel que seleccione.

---

## Bloque 3: Evaluación parcial (`quiz`) al cierre de cada módulo `[x]`
- [x] **Backend (`modules/compartido/prompts.py`):**
  - [x] Instruir en `RUTA_GENERATION_PROMPT` que cada módulo intermedio cierre con un nodo `"tipo": "quiz"` y que el último módulo cierre con `"tipo": "boss"` (Examen Final de Maestría).
- [x] **Frontend (`LeccionDuolingoView.tsx` y `RutaDetalleView.tsx`):**
  - [x] Verificar que los nodos `quiz` se distingan visualmente de las lecciones y minijuegos y abran directamente `ExamenView` con generación por IA.

---

## Bloque 4: Expansión continua ("+ Agregar módulo a la ruta") `[x]`
- [x] **Backend (`modules/ia`):**
  - [x] Crear endpoint `POST /api/ia/rutas/{ruta_id}/expandir` que reciba opcionalmente un subtema/enfoque, lea los títulos existentes de la ruta y genere **1 módulo adicional** (4–5 casillas) continuando el `orden` correlativo.
- [x] **Shared y Frontend:**
  - [x] Agregar `iaClient.expandirRuta(rutaId, enfoqueOpcional, token)` en `packages/shared/src/api-client/ia.ts`.
  - [x] Agregar botón **"+ Profundizar / Agregar módulo"** en `RutaDetalleView.tsx` y al final del mapa en `LeccionDuolingoView.tsx`.

---

## Bloque 5: Vista previa editable del temario antes de confirmar `[x]`
- [x] **Backend (`modules/ia`):**
  - [x] Permitir un flujo de previsualización (generar borrador JSON sin guardar aún, o guardar al confirmar el temario ajustado por el usuario).
- [x] **Frontend (`NuevaRutaWizard.tsx`):**
  - [x] Mostrar la lista de módulos y subtemas propuestos antes de crear la ruta definitiva, permitiendo quitar temas que el usuario ya domina o añadir un subtema puntual.

---

## Bloque 6: Videos de YouTube reales y sin repetición (sin API Key) `[x]`
- [x] **Dependencia y servicio de búsqueda (`backend/requirements.txt` y `modules/compartido/youtube_search.py`):**
  - [x] Agregar `yt-dlp` al backend (modo solo metadatos `extract_flat` con `ytsearch8:`, sin descargar video ni requerir API Key de YouTube).
  - [x] Implementar helper `buscar_video_youtube_unico(query, urls_usadas)` que:
    - Busque los primeros 8 resultados reales para la consulta.
    - Descarte cualquier video cuyo ID ya esté asignado a otra lección de la misma ruta (cero repeticiones).
    - Filtre *Shorts* o videos demasiado cortos (< 2 min) o muy largos (> 45 min).
    - Devuelva `{ video_url, video_titulo }` del primer video válido y único.
- [x] **Prompt y servicio de lecciones (`prompts.py` y `modules/ia/services.py`):**
  - [x] Cambiar `"video_url"` por `"video_search_query"` en `LECCION_CONTENT_GENERATION_PROMPT` para que la IA genere una búsqueda específica del subtema en español en lugar de inventar URLs.
  - [x] En `generar_contenido_leccion`, recopilar las URLs de video ya usadas en las demás lecciones de la misma ruta, ejecutar `buscar_video_youtube_unico(...)` y cachear `video_url`, `video_titulo` y `video_search_query` en `leccion.contenido`.
- [x] **Frontend (`LeccionContenidoView.tsx`):**
  - [x] Mostrar el reproductor embebido cuando haya `video_url` válida y agregar botón fallback **"Ver explicaciones en YouTube ↗"** con `video_search_query` si no se encontró video o si el usuario prefiere abrir más resultados.

