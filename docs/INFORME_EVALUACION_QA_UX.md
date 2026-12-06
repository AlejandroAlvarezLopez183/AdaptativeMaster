# Informe Final de Evaluación QA y UX — EstudiLabAi

**Fecha de evaluación:** 5 de diciembre de 2026  
**Perfil evaluador:** Usuario nuevo / Especialista QA y UX en Aplicaciones Web  
**Base metodológica:** [PROTOCOLO_EVALUACION_QA_UX.md](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/docs/PROTOCOLO_EVALUACION_QA_UX.md)  
**Tipo de auditoría:** Análisis de flujo de navegación, inspección de arquitectura frontend/backend y medición real de tiempos de respuesta en entorno local Docker.

---

## 1. Resumen Ejecutivo

EstudiLabAi presenta una propuesta funcional sólida y una estética limpia, clara y moderna en sus vistas principales. Sin embargo, al recorrer el sistema con ojos de un usuario nuevo y criterios de QA/UX profesional, emergen **dos problemas estructurales de alto impacto** que deterioran significativamente la confianza y fluidez de uso:

1. **Navegación sin historial ni persistencia en URL (arquitectura "monolito de estado" en `/dashboard`):** Toda la aplicación interna vive en una única ruta `/dashboard` gobernada por `useState`. Esto provoca que presionar **Atrás** en el navegador saque al usuario de la plataforma, recargar (`F5`) lo devuelva siempre a `Inicio`, y navegar entre apartados desmonte vistas activas sin aviso (perdiendo formularios o sesiones). Además, existen callejones sin salida en flujos clave (`LeccionDuolingoView` sin botón de retorno, `NuevaRutaWizard` sin botón "Paso anterior").
2. **Latencia extrema e impredecible en generación de rutas y contenido IA:** Aunque las consultas propias del backend responden en **8–38 ms**, las operaciones que dependen de `openrouter/free` y `yt-dlp` exhibieron tiempos reales críticos: **>120 segundos (timeout)** en una prueba en vivo de vista previa de ruta debido a reintentos encadenados por respuestas vacías o JSON truncados, y **13.78 segundos** solo para resolver un video de YouTube por lección, todo ello con un spinner genérico sin progreso por etapas ni opción de cancelar.

### Puntuación por Eje (escala 1–10)

| Eje de Evaluación | Calificación | Diagnóstico breve |
|---|---|---|
| **A. Intuitividad y Arquitectura de Información** | **7.5 / 10** | Interfaz visualmente limpia y entendible; falla en orientación espacial (breadcrumb no clicable, sidebar sin estado activo en sub-vistas) y elementos falsamente clicables (`AyudaView`). |
| **B. Navegación, Retorno y Persistencia de Estado** | **4.0 / 10** | Punto más débil del sistema: ausencia de URLs reales dentro del dashboard, botón Atrás roto, pérdida total de contexto al recargar `F5`, falta de "Volver" en el mapa y falta de "Paso anterior" en el wizard. |
| **C. Rendimiento y Tiempos de Respuesta (Rutas IA)** | **4.5 / 10** | APIs locales muy rápidas (<40 ms), pero generación de rutas vulnerable a bloqueos de 60–120+ s por reintentos de `openrouter/free` + `yt-dlp` secuencial (13.8 s) sin UX de espera ni cancelación. |
| **D. Puntos Extra de QA / UX** | **6.5 / 10** | Buen progreso en estudio colaborativo y borrado con modal en rutas, pero faltan confirmaciones antes de acciones destructivas en salas, responsividad del sidebar en móvil, ruta 404 y limpieza de restos de iconos/emojis. |
| **Promedio Global** | **5.6 / 10** | Funcionalmente potente, pero requiere estabilizar navegación/URLs y resiliencia/UX de espera en IA antes de exposición a usuarios reales. |

---

## 2. Matriz de Hallazgos Priorizados

| ID | Módulo | Severidad | Descripción del Problema | Impacto en el Usuario | Causa Técnica / Archivo | Recomendación |
|---|---|---|---|---|---|---|
| **QA-01** | Navegación Global | **P0** | **Todo el Dashboard vive en una única URL (`/dashboard`).** No existen rutas anidadas (`/dashboard/rutas/:id`, `/dashboard/lecciones/:id`, `/dashboard/social/:codigo`, etc.). | Al presionar **Atrás** del navegador desde cualquier lección, ruta o sala, el usuario es expulsado a `/login` o `/`. Al presionar **`F5`**, pierde su ubicación exacta y regresa a `Inicio`, teniendo que repetir todo el recorrido. | `App.tsx` (L1019) define solo `/dashboard`; `Dashboard.tsx` (L24–27) guarda `active`, `selectedRutaId`, `selectedLeccionId` y `selectedMinijuego` solo en `useState`. | Migrar la navegación interna a rutas reales de `react-router-dom` (`/dashboard/inicio`, `/dashboard/rutas`, `/dashboard/rutas/:rutaId`, `/dashboard/rutas/:rutaId/mapa`, `/dashboard/lecciones/:leccionId`, `/dashboard/tutor`, `/dashboard/social/:salaId?`) o sincronizar con `useSearchParams` + `history`. |
| **QA-02** | Generación de Rutas IA | **P0** | **Generación de vista previa propensa a bloqueos >120 s / `ReadTimeout`.** Durante la prueba en vivo, `openrouter/free` asignó un modelo reasoning con respuesta vacía (intento 1) y luego un JSON truncado de 9,829 caracteres (intento 2), superando 120 s antes de completar. | Un usuario nuevo espera más de 2 minutos frente a un spinner estático y termina recibiendo un error, percibiendo que la plataforma está caída. | `backend/modules/compartido/openrouter_client.py` usa 3 reintentos secuenciales con timeouts de hasta 90 s cada uno (`3 × 90 s = 270 s` peor caso) y depende del enrutamiento aleatorio de `openrouter/free` sin JSON schema compacto ni timeout estricto por intento. | Reducir timeout por intento (ej. 25–35 s), compactar el esquema JSON del temario (omitir resúmenes/descripciones largas en el preview), mantener una lista corta de modelos gratuitos rápidos verificados antes de caer a `openrouter/free`, y mostrar feedback por etapas + botón cancelar. |
| **QA-03** | Mapa de Lecciones (`LeccionDuolingoView`) | **P1** | **Callejón sin salida: no existe botón "Volver".** Al entrar al mapa horizontal de lecciones no hay botón para regresar a `Detalle de la ruta` ni a `Mi aprendizaje`. | El usuario queda atrapado visualmente en el mapa y debe usar el menú lateral (`Mi aprendizaje`) y volver a buscar y abrir su ruta para llegar al detalle. | `Dashboard.tsx` (L190–202) no pasa `onGoBack` ni `setActive` a `LeccionDuolingoView.tsx` (L531–550). | Agregar un botón claro `← Volver al detalle de la ruta` en la cabecera de `LeccionDuolingoView` y un breadcrumb clicable en el topbar. |
| **QA-04** | Wizard de Nueva Ruta (`NuevaRutaWizard`) | **P1** | **Sin botón "Paso anterior" en pasos 2–6 y pérdida de datos al reintentar un error.** Al elegir una opción en los pasos 2–6 avanza automáticamente sin forma de retroceder un paso; si falla el paso 7, "Intentar de nuevo" ejecuta `setStep(1)` y borra el flujo. | Si el usuario se equivoca en el paso 5 o falla la IA en el paso 7, está obligado a cancelar y rellenar los 6 pasos desde cero. | `NuevaRutaWizard.tsx` (L140–158, L277, L614–622): solo ofrece "Cancelar y volver" y el botón de reintento llama `setStep(1)` en lugar de incrementar `previewTrigger`. | Añadir botón `← Paso anterior` (`setStep(s => s - 1)`) en los pasos 2–6, cambiar "Intentar de nuevo" en paso 7 para reintentar directamente `setPreviewTrigger(t => t + 1)` conservando las respuestas, y permitir cancelar durante la carga. |
| **QA-05** | Contenido de Lección (`LeccionContenidoView`) | **P1** | **Latencia acumulada secuencial (~25–40 s) al abrir una lección nueva y ausencia de error visible si falla la generación.** `generar_contenido_leccion` espera al LLM y después ejecuta `yt-dlp` (medido en **13.78 s**), y si el `POST` falla el frontend lo silencia en `console.error`. | Al abrir la primera lección de una ruta nueva, el usuario espera ~30–40 s y, si falla la IA, ve una pantalla vacía sin botón "Reintentar". | `backend/modules/ia/services.py` (L400–428) ejecuta `chat_completion_json` y `buscar_video_youtube_unico` de forma estrictamente secuencial; `LeccionContenidoView.tsx` (L42–44) solo hace `console.error` sin estado de error ni botón de reintento. | Lanzar la búsqueda de video en paralelo con el LLM usando `asyncio.gather` (con query base `tema + titulo_leccion`), reducir el timeout de `yt-dlp`, o cargar el video de forma asíncrona tras renderizar la teoría; agregar banner de error + botón "Reintentar" en frontend. |
| **QA-06** | Cambio de Pestañas y Estado | **P1** | **Desmontaje silencioso al cambiar de sección en el Sidebar.** Cambiar de menú lateral mientras se está en el Wizard, un Examen, un Minijuego o una Sala en vivo desmonta inmediatamente el componente sin confirmación. | Un clic accidental en el menú lateral cierra el WebSocket de la sala colaborativa o borra el avance de un examen/wizard en progreso. | `Dashboard.tsx` (L180–253) usa renderizado condicional excluyente (`active === ... ? <View /> : ...`) sin advertencia de salida ni persistencia en `sessionStorage`. | Mostrar diálogo de confirmación al salir de flujos con trabajo en progreso (examen, wizard, sala activa) o persistir borrador del wizard en `sessionStorage`. |
| **QA-07** | Orientación Espacial (Sidebar + Topbar) | **P2** | **Breadcrumb estático y pérdida de estado activo en el menú lateral.** Al entrar a sub-vistas (`ruta_detalle`, `leccion_duolingo`, `leccion_contenido`, `examen`, `minijuego`, `nueva_ruta_wizard`), ningún ítem del Sidebar queda resaltado y el breadcrumb `Panel / ...` no es clicable. | El usuario pierde noción de la jerarquía (no ve que sigue dentro de `Mi aprendizaje` ni puede hacer clic en la ruta previa del breadcrumb). | `Dashboard.tsx` (L130–157) y `Sidebar.tsx` (L106–148) comparan estrictamente `active === item.id`. | Mapear sub-vistas a su sección padre en `Sidebar` (resaltar `Mi aprendizaje`) y convertir el breadcrumb del topbar en enlaces navegables (`Mi aprendizaje / Detalle de ruta / Mapa / Lección`). |
| **QA-08** | Centro de Ayuda (`AyudaView`) | **P2** | **5 tarjetas interactivas falsas ("dead affordances").** Todas las tarjetas muestran `cursor: pointer` y animación hover, pero ninguna tiene evento `onClick`. | Un usuario nuevo que busca ayuda o intenta reportar un error hace clic repetidamente sin respuesta, generando frustración y percepción de producto inacabado. | `apps/web/src/pages/Dashboard/views/AyudaView.tsx` (L69–113). | Implementar contenido real (acordeón de FAQs, formulario/correo de soporte, modal de privacidad/seguridad) o retirar las tarjetas que no tengan acción real. |
| **QA-09** | Lección → Tutor IA (Retorno de contexto) | **P2** | **Flujo unidireccional de Lección a Tutor IA.** Desde `LeccionContenidoView`, el botón "Abrir Tutor IA" navega a `tutor`, pero desde `TutorView` no hay un acceso rápido para volver a la lección que se estaba leyendo. | El usuario consulta una duda al Tutor y luego debe volver a `Mi aprendizaje` → abrir ruta → abrir mapa → volver a buscar la lección. | `Dashboard.tsx` (L222–232) solo hace `setActive("tutor")` sin guardar la vista de origen (`previousActive`). | Guardar `previousView` o mostrar un botón contextual `← Volver a la lección` en `TutorView` cuando `selectedLeccionId` está activo y se vino desde una lección. |
| **QA-10** | Confirmaciones de Acciones Destructivas | **P2** | **Acciones irreversibles en 1 clic sin confirmación.** En Estudio Colaborativo, **"Finalizar sala"** (tanto en `SalaEnVivo` como en `SocialLobby`) y **"Abandonar sala"** se ejecutan inmediatamente al primer clic sin diálogo de confirmación. | Un clic accidental del anfitrión cierra la sala de estudio para todos los participantes conectados en ese momento. | `SalaEnVivo.tsx` (L323–335, L427–460) y `SocialLobby.tsx` (L266–282). | Agregar modal ligero de confirmación (como el que ya existe al eliminar una ruta en `AprendizajeView`) antes de finalizar o abandonar definitivamente una sala. |
| **QA-11** | Responsividad y Móvil | **P2** | **Sidebar fijo de 260 px sin menú hamburguesa ni colapso en móvil.** El layout raíz tiene `height: 100vh; overflow: hidden` con un `<aside>` fijo de 260 px y `<main>` con `padding: 32px 40px`. | En pantallas menores a 900 px o tablets/móviles, el menú lateral ocupa casi toda la pantalla y comprime o corta el área de trabajo. | `Dashboard.tsx` (L121–179) y `Sidebar.tsx` (L223–233). | Implementar drawer colapsable con botón hamburguesa en el topbar para viewports `< 900px` y reducir el padding horizontal de `<main>` en móvil. |
| **QA-12** | Mapa de Lecciones (`LeccionDuolingoView`) | **P2** | **Nodo Jefe (`boss`) / `checkpoint` activo renderiza un ícono vacío.** Al haber limpiado emojis anteriormente, quedó un `<span style={{ fontSize: 32 }}></span>` vacío dentro del botón del examen final cuando está desbloqueado. | El nodo más importante del mapa (Examen Final) aparece como un cuadrado de color liso sin símbolo ni texto visual en su interior. | `LeccionDuolingoView.tsx` (L174, L180). | Reemplazar el `<span>` vacío por el SVG `<IconBoss color="#FFFFFF" />` o `<IconCheckpoint color="#FFFFFF" />` que ya están definidos en las líneas 46–61 del mismo archivo. |
| **QA-13** | Pestaña "Guardadas" (`AprendizajeView`) | **P3** | **Pestaña sin mecanismo para poblarla.** Existe la pestaña `Guardadas` junto a `En curso` y `Completadas`, pero no hay botón en la UI para archivar o guardar una ruta. | Un usuario nuevo entra a `Guardadas` y se pregunta cómo guardar rutas sin encontrar opción alguna. | `AprendizajeView.tsx` (L71). | Ocultar temporalmente la pestaña `Guardadas` hasta que exista la acción de archivar/guardar, o implementar el botón "Archivar ruta". |
| **QA-14** | Routing General y Landing (`App.tsx`) | **P3** | **Sin ruta 404 (`*`), sin redirección en `/login` si ya hay sesión, enlaces muertos en footer (`href="#"`) e inconsistencia de marca.** | Si el usuario escribe una URL errónea ve una página en blanco; si abre `/login` estando autenticado debe loguearse de nuevo; el footer tiene links sin destino; el producto se llama `Adaptative Master` en UI y `EstudiLabAi` en el proyecto. | `App.tsx` (L52–57, L971, L1015–1020). | Añadir `<Route path="*" element={<Navigate to="/" replace />} />`, redirigir `/login` y `/registro` a `/dashboard` si hay token válido, reemplazar o quitar links `#` del footer y unificar el nombre de marca. |
| **QA-15** | Consistencia Visual (Emojis residuales) | **P3** | **Emojis residuales en vistas anteriores.** Aunque Estudio Colaborativo quedó limpio sin emojis, persisten en `NuevaRutaWizard.tsx` (`🎮`, `📝`, `🏆`) y `LeccionDuolingoView.tsx` (`✨`). | Inconsistencia estética respecto a la línea visual limpia definida para la interfaz. | `NuevaRutaWizard.tsx` (L714–718) y `LeccionDuolingoView.tsx` (L735). | Reemplazar por etiquetas limpias (`Minijuego`, `Quiz`, `Examen Final`, `Agregar módulo`). |

---

## 3. Análisis de Tiempos de Respuesta (Medición Real)

Se ejecutó un benchmark directo contra el contenedor `estudilabai-backend-1` (`http://127.0.0.1:8000`) usando un token JWT válido sobre la base de datos activa:

### 3.1 Resultados Medidos

| Operación / Endpoint | Resultado | Tiempo Medido | Evaluación UX |
|---|---|---|---|
| `GET /api/sesiones/mis-sesiones` | `200 OK` | **0.008 s (8 ms)** | Excelente (instantáneo) |
| `GET /api/sesiones/salas` | `200 OK` | **0.010 s (10 ms)** | Excelente (instantáneo) |
| `GET /api/ia/rutas` | `200 OK` | **0.013 s (13 ms)** | Excelente (instantáneo) |
| `GET /api/progreso/dashboard` | `200 OK` | **0.017 s (17 ms)** | Excelente (instantáneo) |
| `GET /api/usuarios/me` | `200 OK` | **0.038 s (38 ms)** | Excelente (instantáneo) |
| Búsqueda de video YouTube (`yt-dlp`, 1 lección) | `ok=True` | **13.78 s** | **Alto** — bloquea la carga de teoría al abrir lección nueva |
| `POST /api/ia/rutas/preview` (Principiante: "Docker básico") | **`ReadTimeout`** | **> 120.00 s** | **Crítico** — 2 fallos seguidos de modelos gratuitos (`nemotron` vacío + JSON truncado de 9,829 chars) dispararon reintento 3/3 |

### 3.2 Diagnóstico del Cuello de Botella en Generación de Rutas y Lecciones

1. **Variabilidad extrema de `openrouter/free`:**
   - Al delegar el enrutamiento ciegamente a `openrouter/free`, la plataforma puede asignar modelos *reasoning* muy lentos o modelos que agotan tokens antes de cerrar un JSON grande (como el temario completo con resúmenes y objetivos por cada actividad).
   - Como el backend tiene `3 intentos × hasta 90 s`, un usuario puede quedar atrapado hasta **4.5 minutos** antes de recibir una respuesta o error.
2. **Doble espera secuencial en la primera apertura de una lección:**
   - `generar_contenido_leccion` espera primero a que OpenRouter genere hasta 4,000 tokens de teoría y **solo después** ejecuta `yt-dlp` (**+13.78 s adicionales**), sumando fácilmente **25–45 segundos** por lección.
3. **Percepción de espera en el Frontend:**
   - Durante el paso 7 del Wizard (`NuevaRutaWizard.tsx`), el usuario solo ve un spinner circular estático sin barra de progreso simulada/por etapas, sin contador de tiempo transcurrido y sin botón para cancelar. A partir de los 10–15 segundos sin cambio visual, la mayoría de usuarios nuevos asumen que la página se trabó y presionan `F5` (lo que, combinado con **QA-01**, les hace perder todo el flujo).
4. **Peticiones redundantes observadas en logs:**
   - En los logs de `estudilabai-backend-1` se registraron ráfagas de hasta 4 llamadas repetidas consecutivas a `GET /api/ia/rutas` y `GET /api/ia/rutas/{id}` al alternar vistas, producto de remontajes sin caché compartida en cliente.

---

## 4. Plan de Acción Sugerido (Roadmap de Correcciones)

Ordenado por **impacto en experiencia de usuario vs. esfuerzo técnico**:

### Fase 1 — Navegación Real y Retornos Sin Pérdida de Contexto (Prioridad Máxima) `[x]`
- [x] **Sincronizar navegación del Dashboard con la URL (`react-router-dom`):** soportar rutas como `/dashboard/:section`, `/dashboard/rutas/:rutaId`, `/dashboard/rutas/:rutaId/mapa`, `/dashboard/lecciones/:leccionId` y `/dashboard/social?sala=:codigo` para que **Atrás**, **Adelante** y **`F5`** funcionen de forma nativa.
- [x] **Cerrar callejones sin salida:** añadir botón `← Volver al detalle de la ruta` en `LeccionDuolingoView`, botón `← Paso anterior` en pasos 2–6 de `NuevaRutaWizard`, corrección del botón `Intentar de nuevo` en paso 7 (sin reiniciar a paso 1) y botón `← Volver a la lección` en `TutorView` cuando se abrió desde una lección.
- [x] **Breadcrumbs clicables y Sidebar consistente:** resaltar siempre la sección padre (`Mi aprendizaje`) al estar en sub-vistas y hacer navegables los niveles del breadcrumb en el topbar.

### Fase 2 — Velocidad y Resiliencia en Generación de Rutas y Lecciones IA `[x]`
- [x] **Optimizar `openrouter_client.py` y el prompt de preview:** reducir el tamaño del JSON solicitado en `/api/ia/rutas/preview` (menos verbosidad por lección para evitar truncamientos de 9,800+ chars), bajar el timeout por intento a `35–40 s` con fallback controlado y evitar que el usuario espere >90 s.
- [x] **Paralelizar `yt-dlp` con la generación de teoría:** en `generar_contenido_leccion`, ejecutar la búsqueda de video concurrentemente con el LLM (`asyncio.gather`) o cargarla en segundo plano tras mostrar la teoría, ahorrando ~14 s de espera bloqueante por lección.
- [x] **Mejorar UX de espera:** agregar mensajes progresivos por etapa en el Step 7 del Wizard y en `LeccionContenidoView` (ej. *"Analizando tema..." → "Estructurando módulos..." → "Validando actividades..."*), botón de cancelar y estado de error recuperable con botón **Reintentar**.

### Fase 3 — Pulido QA / UX y Confianza del Usuario `[x]`
- [x] **Confirmación antes de acciones destructivas:** modal de confirmación para **Finalizar sala** y **Abandonar sala** (en `SalaEnVivo` y `SocialLobby`).
- [x] **Reparar elementos rotos o incompletos:** activar contenido real en `AyudaView.tsx`, restaurar el ícono SVG del nodo Jefe en `LeccionDuolingoView.tsx`, añadir ruta catch-all `404` y redirección en `/login` y `/registro` para usuarios ya autenticados, y limpiar emojis residuales.
- [x] **Responsividad móvil:** convertir el `Sidebar` de 260 px en drawer colapsable para pantallas `< 900px`.

