# Tasks: Estabilización y Aceleración de Generación IA para Demo

> Referencia técnica: [EVALUACION_Y_SOLUCION_IA_DEMO.md](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/docs/EVALUACION_Y_SOLUCION_IA_DEMO.md)

## Bloque 1 — Estrategia de Proveedor y Modelos (Prioridad P0)
- [x] **1.1** Definir proveedor principal para la demo en `.env` (OpenRouter rápido: `google/gemini-2.5-flash` → fallback `openai/gpt-4o-mini` → `openrouter/free`).
- [x] **1.2** Actualizar `backend/modules/compartido/config.py` y `backend/.env.example` para soportar `AI_BASE_URL` configurable, `OPENROUTER_FALLBACK_MODELS` (lista ordenada) y bandera `AI_ALLOW_PAID_MODELS`.
- [x] **1.3** Refactorizar `_resolve_models()` en `backend/modules/compartido/openrouter_client.py` para usar la lista determinística de modelos confiables antes de caer en `openrouter/free`.
- [x] **1.4** Reducir `req_timeout` por intento a `18-24s` (fail-fast) y ajustar `max_total_seconds` a `45-55s` para evitar esperas colgadas.

## Bloque 2 — Desacoplar JSON en Contenido de Subtemas (Prioridad P0)
- [x] **2.1** Simplificar `LECCION_CONTENT_GENERATION_PROMPT` en `backend/modules/compartido/prompts.py` para devolver **Markdown puro** con cabecera simple (`VIDEO_QUERY: ...`) en lugar de JSON escapado.
- [x] **2.2** Actualizar `generar_contenido_leccion` en `backend/modules/ia/services.py` para parsear `VIDEO_QUERY:` + Markdown directamente con `chat_completion()` (eliminando fallos por escape de LaTeX/comillas).
- [x] **2.3** Mantener compatibilidad con la estructura de respuesta hacia el frontend (`teoria`, `video_youtube`, `recursos_extra`).

## Bloque 3 — Optimización de Generación de Rutas (Prioridad P1)
- [x] **3.1** Ajustar los rangos de módulos/lecciones iniciales en `RUTA_GENERATION_PROMPT` (`3-4 módulos`, `12-20 nodos`) para reducir tokens de salida y lograr tiempos rápidos.
- [x] **3.2** Validar que el parseo en `previsualizar_ruta` y `crear_ruta` tolere variaciones menores sin descartar una ruta válida.
- [x] **3.3** Agregar log estructurado con modelo usado y latencia (`[IA] Respuesta exitosa en X.XXs usando modelo: ...`) para monitorear en vivo.

## Bloque 4 — Verificación y Blindaje Pre-Demo (Prioridad P0 antes de presentar)
- [x] **4.1** Ejecutar prueba real (smoke test) generando ruta y contenido de subtema midiendo latencia y tasa de éxito (100% éxito al primer intento: ruta en `11.56s`, lección en `11.94s` con `openai/gpt-4o-mini`).
- [ ] **4.2** Verificar en el navegador (`http://localhost:5173`) el flujo completo: crear ruta -> abrir subtema -> ver teoría Markdown/LaTeX + video -> probar minijuego y quiz.
- [ ] **4.3** Dejar 1–2 rutas completas pre-cargadas en la cuenta de demo como respaldo en caso de caída de red durante la presentación.

