# Evaluación de Ingeniería: Generación de Rutas y Contenido de Subtemas (Adaptative Master)

## 1. Diagnóstico del estado actual

Tras revisar [openrouter_client.py](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/backend/modules/compartido/openrouter_client.py) y [prompts.py](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/backend/modules/compartido/prompts.py), el sistema tiene una buena base arquitectónica (deduplicación Single-Flight, limpieza de `<think>`, presupuesto de tiempo y parseo tolerante), pero presenta **4 fallas estructurales** que explican por qué hoy falla, tarda demasiado y se rompe en pruebas reales:

### Problema 1: `openrouter/free` es una ruleta no determinística
- Actualmente `_resolve_free_models()` fuerza `["openrouter/free"]` y bloquea cualquier modelo sin sufijo `:free`.
- El router `openrouter/free` asigna proveedores al azar, incluyendo modelos muy pequeños (1B–3B) o modelos de razonamiento saturados (`nemotron`, `lfm`, etc.) que:
  - Ignoran las instrucciones de formato JSON.
  - Consumen todo el `max_tokens` en pensamiento oculto y devuelven contenido vacío.
  - Responden con `429 / 503` o tardan >30s en contestar.

### Problema 2: Pedir Markdown + LaTeX + código dentro de un string JSON (`LECCION_CONTENT_GENERATION_PROMPT`)
- En [prompts.py](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/backend/modules/compartido/prompts.py#L137-L173), se exige que una clase completa de 500–1000 palabras con tablas Markdown, bloques de código y fórmulas LaTeX (`\sum`, `\pi`, `\rightarrow`) venga **escapada dentro de una cadena JSON** (`"teoria": "..."`).
- En JSON, cada `\` de LaTeX debe ser `\\` y cada comilla `"` debe ser `\"`. Los modelos pequeños/medianos rompen este escape con altísima frecuencia, disparando `JSONDecodeError`, reintentos completos y timeouts de >60s.

### Problema 3: Timeouts largos por intento + temarios demasiado grandes en una sola llamada
- `req_timeout` es de **45 segundos** cuando `max_tokens > 4000`. Si el primer modelo asignado al azar se queda colgado 45s y el segundo falla a los 30s, el presupuesto de 75s se agota sin entregar nada al usuario.
- Además, pedir 30–40 lecciones de golpe en un solo JSON multiplica la probabilidad de truncamiento y dispara el tiempo de generación (TTFT + generación de >3000 tokens).

### Problema 4: Sin red de seguridad (fallback) ante caída de proveedor en vivo
- Si OpenRouter tiene saturación global justo durante la demostración de mañana, el endpoint lanza `ValueError` / `RuntimeError` y la UI muestra un error rojo en plena presentación.

---

## 2. Punto de vista como Ingeniero de Software

En una demostración en vivo, **la previsibilidad y la latencia valen más que la complejidad**. Depender de un enrutador aleatorio gratuito (`openrouter/free`) en el camino crítico de la demo es un riesgo inaceptable: aunque el código esté bien hecho, la infraestructura externa te puede hacer quedar mal en el peor momento.

La solución profesional se apoya en **3 pilares**:

### Pilar A — Cambiar de "ruleta aleatoria" a un proveedor/lista determinística y rápida
Tienes 3 caminos viables (ordenados de mejor a menor para la demo de mañana):

1. **Opción 1 (Recomendada para Demo — Gratis y ultrarrápida, 2–4 segundos):**
   - **Groq API (tier gratuito)** con `llama-3.3-70b-versatile` (~250–300 tokens/s, JSON excelente) o **Google AI Studio (tier gratuito)** con `gemini-2.5-flash` / `gemini-2.0-flash` (nativo en español, JSON confiable, ~3–5s).
   - Ambos son compatibles con OpenAI API (`base_url` configurable en `.env`), por lo que el cambio en el cliente HTTP es mínimo y puedes dejar OpenRouter como fallback automático.
2. **Opción 2 (OpenRouter con $1–$5 USD de crédito — costo real de la demo < $0.05 USD):**
   - Quitar el bloqueo estricto de `:free` mediante una variable de entorno (`ALLOW_PAID_MODELS=true`) y usar `google/gemini-2.0-flash-001` o `openai/gpt-4o-mini` en OpenRouter.
   - 100 generaciones completas de rutas + lecciones cuestan menos de 5 centavos de dólar, con latencia de 2–5s y 99.9% de éxito en JSON.
3. **Opción 3 (100% OpenRouter Free, pero con lista curada en lugar de `openrouter/free`):**
   - Consultar los modelos `:free` grandes activos hoy (ej. Llama 3.3 70B, Gemma 3 27B, Qwen 2.5/3 32B+) y pasarlos en orden explícito en `models: [m1, m2, m3, "openrouter/free"]` para evitar que caiga primero en modelos de 1.7B.
   - *Nota:* sigue sujeto a rate limits (`429`) de OpenRouter en horas pico, por lo que es menos seguro que Opción 1 o 2 para una demo en vivo.

### Pilar B — Eliminar el JSON frágil en el contenido de subtemas (Lecciones)
- **No pedir `teoria` dentro de JSON.** Pedir la lección en **Markdown puro** con un formato de 2 bloques simples:
  - Primera línea: `VIDEO_QUERY: <consulta corta para YouTube>`
  - Resto del texto: la clase completa en Markdown + LaTeX + código.
- **Beneficios inmediatos:**
  - **0% errores de parseo JSON** por comillas o backslashes de LaTeX.
  - **2x más rápido** (sin reintentos por JSON malformado y menos tokens desperdiciados).
  - Compatible con cualquier modelo, incluso modelos medianos.

### Pilar C — Acelerar la generación de rutas y blindar la demo
- **Rutas más ágiles:** Ajustar `RUTA_GENERATION_PROMPT` para generar un temario inicial compacto y de alta calidad (**3 a 4 módulos, 12 a 16 nodos** en total) que se genera en **3–6 segundos**, dejando el crecimiento adicional al botón existente de **Expandir ruta**.
- **Timeouts inteligentes (Fail-Fast):** Bajar el timeout por intento a **15–18 segundos** (en lugar de 45s) para cambiar de modelo rápido si uno se queda colgado.
- **Pre-calentamiento para la demo:** Tener 1–2 rutas ya generadas y con sus primeras lecciones cargadas en BD antes de presentar, y probar el flujo completo en vivo con un script de smoke-test que mida tiempos reales (`< 8s` ruta, `< 6s` lección).

---

## 3. Comparativa de impacto esperado

| Métrica | Estado actual (`openrouter/free`) | Con solución propuesta |
|---|---|---|
| Tiempo de generación de ruta | 30s – 75s+ (timeout frecuente) | **3s – 7s** |
| Tiempo de contenido de subtema | 25s – 75s+ (errores de JSON/LaTeX) | **2s – 5s** |
| Tasa de error de formato | Alta (modelos 1B–3B aleatorios) | **< 1%** (Markdown puro + modelo estable) |
| Riesgo en demo en vivo | Alto | **Muy bajo** (fail-fast + fallback + rutas pre-cargadas) |

