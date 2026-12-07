# Informe Final de Prueba Demo Integral QA — EstudiLabAi

**Fecha:** 6 de diciembre de 2026  
**Modalidad ejecutada:** Opción 3 — Suite E2E en vivo contra APIs REST, WebSockets (2 usuarios concurrentes) y llamadas reales a IA (`openrouter/free` + `yt-dlp`) + auditoría estática exhaustiva de los **37 archivos `.tsx` activos**, `index.css`, `packages/shared/src/`, logs del backend y build de producción (`tsc` + `vite build`).  
**Regla de oro:** **0 archivos de código modificados** durante la auditoría. Todos los usuarios sintéticos creados (`*.qa.*@estudilabai.com`, 6 cuentas en total) fueron **eliminados de PostgreSQL** al finalizar.  
**Prompt base:** [PROMPT_PRUEBA_DEMO_QA.md](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/docs/PROMPT_PRUEBA_DEMO_QA.md)

---

## 1. Veredicto Demo

### **Veredicto: `LISTO CON OBSERVACIONES` (para demo controlada en escritorio)**  
### **Veredicto móvil (`390×844`): `NO LISTO PARA DEMO`**

La arquitectura backend, los flujos de seguridad (JWT, protección IDOR, roles de anfitrión), la deduplicación *Single-Flight*, la búsqueda de videos relevantes de YouTube, la sincronización WebSocket en tiempo real (objetivos, Pomodoro, pizarra, chat y Modo Duelo) y la consistencia de XP/rachas **funcionan de manera sólida en vivo** (`31/31` pruebas E2E funcionales pasaron en la corrida completa y el build de producción compiló con código `0`).

Sin embargo, existen **2 defectos críticos (`P0`)** — uno visual en el chat del **Tutor IA** (burbujas de usuario con texto casi invisible) y la variabilidad de latencia de `openrouter/free` (que en una corrida agotó `>120 s` en vista previa de ruta) — junto con defectos **`P1`** muy visibles si un evaluador los toca en vivo (`[object Object]` en errores 422, `EmparejadorGame` sin barajar, spinners congelados, contraste ilegible en el mapa y desbordamientos en móvil).

### Calificaciones por Categoría (1–10)

| Categoría | Calificación | Diagnóstico resumido |
|---|---|---|
| **Funcionalidad Backend & Tiempo Real** | **8.8 / 10** | APIs locales en `10–70 ms`, IDOR/403 bien protegidos, Single-Flight verificado, WS con 2 usuarios impecable (`duelo_pts=[120, 100]`), abandono y resumen IA + `+35 XP` reales. |
| **Navegación & Continuidad** | **7.8 / 10** | Gran avance con URLs reales (`/dashboard/*`), breadcrumbs clicables, retorno en Mapa/Wizard/Tutor y `?sala=CODIGO`. Afectado en móvil por header de `56px` fijo y sidebar abierto en Tutor. |
| **Consistencia de Datos y Marca** | **6.2 / 10** | XP/racha usan fuente única (`progreso/dashboard`), pero existen desajustes visibles en etiquetas (`+20 XP` vs `+50 XP` real, `Módulo {lesson.orden}`, badge `"Próximamente"` en Estudio Colaborativo, 5 variantes del nombre de marca). |
| **Rendimiento y Estabilidad IA** | **5.8 / 10** | Cuando `openrouter/free` asigna un buen modelo responde muy bien (`3.6 s` Tutor, `5.5 s` lección+video, `36.8 s` preview), pero en una corrida previa el preview superó `120 s` (`ReadTimeout`) al encadenar hasta 5 intentos. |
| **Calidad Visual y Responsividad** | **6.0 / 10** | Diseño limpio y sobrio en escritorio; penalizado por burbujas del usuario ilegibles en `TutorView`, botón de bajo contraste en el mapa, spinners congelados y móvil roto en `TutorView`, `SalaEnVivo`, `NuevaRutaWizard` y `OrdenarGame`. |
| **Calificación Global** | **6.9 / 10** | Muy buena base funcional; con 1 sesión corta de corrección de los `P0`/`P1` sube fácilmente a `9/10` para presentación final. |

---

## 2. Resumen del Plan Demo Ejecutado (E2E en Vivo)

| Bloque | Estado | Evidencia real medida |
|---|---|---|
| **B1. Primer contacto y acceso** | **WARN** | `GET /health` (`0.07s`), registro (`0.53s`), email duplicado (`400`), password incorrecta (`401`), login (`0.53s`), protección sin token (`401`), password corta (`422`). **Observación:** errores `422` devuelven array Pydantic que el cliente convierte en `[object Object]`; registro no hace auto-login ni muestra confirmación. |
| **B2. Dashboard en cero, Perfil, Config y Ayuda** | **WARN** | `/usuarios/me` (`0.01s`), `/progreso/dashboard` (`0.02s`, todo en `0`), `/ia/rutas` (`0.02s`), `/tutor/conversaciones` (`0.02s`), `PUT /usuarios/perfil` (`200`), `PUT /cambiar-password` (incorrecta `400`, correcta `200`). **Observación:** `InicioView` flashea ceros antes de cargar y muestra `"Próximamente"` en Comunidad; formulario de reporte en `AyudaView` es simulado localmente. |
| **B3. Aprendizaje con IA (Ruta, Lección, Video, Minijuego, Examen)** | **WARN** | Corrida 1: `preview` dio **`ReadTimeout` (>120 s)**. Corrida 2: `preview` **`200 OK` en `36.77 s`** (3 módulos, 15 actividades: 9 lecciones, 3 minijuegos, 2 quizzes, 1 boss), `confirmar` (`0.04 s`), IDOR bloqueado (`404`/`404`), `generar_contenido` x2 concurrente **Single-Flight** **`200 OK` en `5.48 s`** (3,456 chars sin `<think>`, video SQL real en español), `cambiar-video` **`200 OK` en `18.19 s`** (video distinto y relevante), `completar` (`0.03 s`, idempotente: mantiene `50 XP`), `minijuego` (`24.94 s`), `examen` (`11.54 s`). **Observación:** UI promete `+20 XP` pero backend otorga `+50 XP`; `EmparejadorGame` no baraja; `LeccionContenidoView` imprime `Módulo {lesson.orden}`. |
| **B4. Tutor IA** | **FAIL (visual)** | Backend **`200 OK` en `3.62 s`** (843 chars sin `<think>`), historial `Mis chats` (`1 conv, 2 msgs`). **Fallo P0 en frontend:** mensajes del usuario casi invisibles por colisión CSS (`#334155`/`#0F172A` sobre fondo `#0F172A`), y en móvil el chat se aplasta a `28px`. |
| **B5. Estudio Colaborativo (2 usuarios + WS)** | **PASS** *(con P1 móvil)* | Crear sala (`0.15 s`), unirse usuario 2 (`200`), bloqueo finalizar por no-creador (`403`), **WS real-time 100% OK** (`objetivos`, `pomodoro`, `pizarra`, `chat`, `duelo_pts=[120, 100]`), `salir` elimina sala de `Mis sesiones` del no-creador, `finalizar` genera resumen IA (`545 chars`) y suma **`+35 XP`** (`50 → 85`) en **`5.04 s`**, `GET /resumen` (`200`). **Observación:** desborde en móvil (`minmax(360px, 1fr)`), JWT visible en logs de uvicorn y `SAWarning` menor al salir justo tras cerrar WS. |
| **B6. Resiliencia, consistencia y build** | **PASS** *(con P2/P3)* | Consistencia exacta: `dash.xp=85`, `racha=1`, `lecciones=1`, `progreso=6%` (detalle y lista coinciden). `tsc --noEmit` y `vite build` **exitosos (`12.07 s`)**; bundle único de `900.63 kB` (`247.53 kB` gzip) sin code-splitting. |

---

## 3. Tiempos Reales Medidos (Operaciones IA vs. REST)

| Operación | Resultado | Tiempo Medido | Referencia Demo |
|---|---|---|---|
| APIs REST locales (`/me`, `/dashboard`, `/rutas`, `/conversaciones`) | `200 OK` | `0.01 s – 0.04 s` | Instantáneo |
| Login / Registro (hash bcrypt) | `200 OK` | `0.34 s – 0.53 s` | Óptimo |
| `POST /api/ia/lecciones/{id}/tutor` | `200 OK` | `3.62 s` | Muy rápido |
| `POST /api/sesiones/{id}/finalizar` (Resumen IA + XP) | `200 OK` | `5.04 s` | Muy rápido |
| `POST /api/ia/lecciones/{id}/generar_contenido` (x2 concurrente Single-Flight + `yt-dlp` paralelo) | `200 OK` | `5.48 s` | Excelente |
| `POST /api/ia/lecciones/{id}/examen` (4 preguntas) | `200 OK` | `11.54 s` | Aceptable |
| `POST /api/ia/lecciones/{id}/cambiar-video` (`yt-dlp`, `max_results=12`) | `200 OK` | `18.19 s` | Moderado-alto |
| `POST /api/ia/lecciones/{id}/minijuego` (`VERDADERO_FALSO`) | `200 OK` | `24.94 s` | Moderado-alto |
| `POST /api/ia/rutas/preview` (Principiante: "SQL básico") — Corrida 2 | `200 OK` | `36.77 s` | Aceptable con barra |
| `POST /api/ia/rutas/preview` (Principiante: "SQL básico") — Corrida 1 | **`ReadTimeout`** | **`> 120.00 s`** | **Riesgo alto en demo** |

---

## 4. Tabla de Hallazgos Priorizados (`P0` a `P3`)

### Críticos (`P0`) — Bloqueantes visuales o de demostración

| ID | Módulo | Severidad | Archivo / Línea | Pasos para reproducir / Evidencia | Resultado real | Resultado esperado | Recomendación |
|---|---|---|---|---|---|---|---|
| **DM-01** | Tutor IA | **P0** | [TutorView.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/TutorView.tsx#L1238-L1250), [index.css](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/index.css#L333-L341) | Abrir `Tutor IA` y enviar cualquier mensaje (o con **negritas**). | Burbuja oscura `#0F172A`, pero `.dashboard-root .markdown-content p, li` fuerza `#334155` y `strong` fuerza `#0F172A` → texto casi invisible (contraste ~1.4:1; negritas 1.0:1). | Texto blanco `#FFFFFF` legible dentro de la burbuja del usuario. | No aplicar la clase `.markdown-content` de fondo claro en la burbuja del usuario o añadir una regla `.user-bubble .markdown-content * { color: #FFFFFF !important; }`. |
| **DM-02** | Generación IA | **P0** | [openrouter_client.py](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/backend/modules/compartido/openrouter_client.py#L290-L315) | Ejecutar `POST /api/ia/rutas/preview` cuando `openrouter/free` asigna modelos lentos o vacíos (corrida 1 de prueba). | `5 intentos × 45 s = 225 s` peor caso; la corrida 1 excedió `120 s` (`ReadTimeout`). | Respuesta estable `< 45 s` o fallo rápido recuperable. | Configurar un modelo `:free` grande preferido en `.env` (`OPENROUTER_MODEL_RUTA`) con fallback a `openrouter/free`, y establecer un presupuesto total de tiempo (ej. `max_total_seconds = 60`). |

### Altos (`P1`) — Muy visibles en una demo en vivo

| ID | Módulo | Severidad | Archivo / Línea | Evidencia / Resultado real | Recomendación |
|---|---|---|---|---|---|
| **DM-03** | API Client & Auth | **P1** | [index.ts](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/packages/shared/src/api-client/index.ts#L37), [Register.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Auth/Register.tsx#L96-L103) | Los errores `422` de FastAPI/Pydantic devuelven `detail: [{ loc, msg }]`; `new Error(errorData.detail)` renderiza literalmente **`[object Object]`**. Además `Register.tsx` no valida `minLength={6}` ni `maxLength={72}`. | Parsear arrays `detail` en `apiFetch` extrayendo `msg` legibles en español y agregar `minLength={6}`/`maxLength={72}` + validación JS en `Register.tsx`. |
| **DM-04** | Minijuegos | **P1** | [EmparejadorGame.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/Minijuegos/EmparejadorGame.tsx#L24-L32) | Las tarjetas de términos y definiciones **nunca se barajan**; cada término queda exactamente frente a su respuesta. | Aplicar Fisher-Yates shuffle independiente al array de definiciones al montar. |
| **DM-05** | Minijuegos | **P1** | [MinijuegoView.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/MinijuegoView.tsx#L121-L124) | El progreso (`/completar`) **no se guarda al ganar**, solo al pulsar `"Continuar la ruta →"`. Salir por sidebar/atrás o recargar pierde el avance; tampoco hay guard contra doble clic ni manejo de error en `catch`. | Persistir `/completar` automáticamente al alcanzar la victoria y mostrar estado real de guardado. |
| **DM-06** | Minijuegos | **P1** | [MinijuegoView.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/MinijuegoView.tsx#L98-L102), [RellenarGame.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/Minijuegos/RellenarGame.tsx#L46) | `cargarMinijuegoIA` no valida `datos_minijuego` con `hasValidDatos`, y `RellenarGame` no valida `if (!ejercicio) return null` (posible `TypeError` crash si la IA devuelve JSON incompleto). | Validar siempre el esquema antes de renderizar y añadir guardas defensivas en `RellenarGame` y `OrdenarGame`. |
| **DM-07** | Minijuegos | **P1** | [VerdaderoFalsoGame.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/Minijuegos/VerdaderoFalsoGame.tsx#L43-L55) | En la última pregunta el HUD suma `50 + streak * 10`, pero `onComplete` descarta el bono de racha (`score + 50`). | Enviar el puntaje ya actualizado con el bono de racha. |
| **DM-08** | Minijuegos (Móvil) | **P1** | [OrdenarGame.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/Minijuegos/OrdenarGame.tsx#L56-L59) | Solo usa HTML5 Drag & Drop (`draggable`), lo que lo deja **injugable en pantallas táctiles/móvil**. | Agregar botones accesibles `↑` / `↓` en cada tarjeta además del drag & drop. |
| **DM-09** | Evaluaciones | **P1** | [ExamenView.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/ExamenView.tsx#L92-L99) | Si falla `completarLeccion`, el banner verde igual muestra **`"Progreso actualizado en tu ruta"`** (falso positivo). | Guardar estado `saveError` y mostrar alerta amarilla/roja con botón reintentar si falla. |
| **DM-10** | Mapa de Lecciones | **P1** | [LeccionDuolingoView.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/LeccionDuolingoView.tsx#L274) | Botón CTA del nodo activo usa texto oscuro `#0F2A2E` sobre fondos `#2563EB`/`#7C3AED`/`#DC2626`/`#059669` (**contraste ~1.9:1, ilegible**). Además los tooltips con título se recortan en `offset = -72` por `overflowY: "hidden"` y no funcionan en táctil. | Cambiar color de texto a `#FFFFFF`, aumentar padding vertical o usar `overflowY: "visible"` y mostrar etiquetas breves bajo cada nodo. |
| **DM-11** | Lección Teórica | **P1** | [LeccionContenidoView.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/LeccionContenidoView.tsx#L249) | Muestra **`Módulo {lesson.orden}`** (ej. `"Módulo 9"` en lección `2.4`) en vez de `lesson.contenido?.modulo_numero`. Además el botón `"Marcar lección como completada"` carece de `disabled` (doble clic) y en `catch` ejecuta `onComplete()` igual. | Usar `lesson.contenido?.modulo_numero ?? 1`, añadir estado `completing` y mostrar error real si falla el guardado. |
| **DM-12** | Responsividad Móvil | **P1** | [TutorView.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/TutorView.tsx#L83), [SalaEnVivo.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/Social/SalaEnVivo.tsx#L581), [NuevaRutaWizard.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/NuevaRutaWizard.tsx#L439), [Dashboard.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/Dashboard.tsx#L364), [App.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/App.tsx#L24) | En `390×844`: `TutorView` inicia con sidebar de `310px` abierto aplastando el chat a `28px`; `SalaEnVivo` usa `minmax(360px, 1fr)` (> `358px` útiles); `NuevaRutaWizard` usa `repeat(3, 1fr)` fijo; `<header>` tiene `height: 56` fijo con breadcrumbs que saltan de línea; Landing `Nav` se aplasta sin menú móvil. | Colapsar `sidebarOpen` en `< 900px` en `TutorView`, cambiar a `minmax(min(100%, 340px), 1fr)` en `SalaEnVivo`, `auto-fit` en Wizard y `minHeight: 56` en `<header>`. |
| **DM-13** | Tutor IA | **P1** | [TutorView.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/TutorView.tsx#L367-L409) | Si falla el envío de un mensaje (`catch`), silencia el error dejando el mensaje optimista sin aviso ni rollback. | Mostrar banner de error con opción de reintentar y revertir contador/mensaje fallido. |
| **DM-14** | Inicio | **P1** | [InicioView.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/InicioView.tsx#L14) | El estado `loading` se calcula pero **no se renderiza**; al entrar siempre flashea `0 días`, `0 XP` y estado vacío antes de recibir respuesta. | Mostrar skeletons `.skeleton-box` mientras `loading === true`. |
| **DM-15** | Centro de Ayuda | **P1** | [AyudaView.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/AyudaView.tsx#L122-L128) | `"Reportar un problema"` es **100% simulado en estado local** (no envía nada al backend) pero afirma que el equipo revisará el reporte. | Conectar a un endpoint real de reportes o reemplazar por un enlace `mailto:` honesto antes de la demo. |
| **DM-16** | Red / Demo LAN | **P1** | [index.ts](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/packages/shared/src/api-client/index.ts#L11) | `getBaseUrl()` está hardcodeado a `http://localhost:8000/api` (`process.env` no existe en Vite); si se muestra la demo desde otro dispositivo en red local o `vite preview` (`4173`), falla. | Derivar dinámicamente de `import.meta.env.VITE_API_URL` o `window.location.hostname`. |

### Medios (`P2`) — Inconsistencias, Animaciones, WS y Seguridad Menor

| ID | Módulo | Severidad | Resumen verificado |
|---|---|---|---|
| **DM-17** | Animaciones globales | **P2** | `@keyframes spin` solo existe dentro de `if (loading)` en `Dashboard.tsx:259` → al terminar de cargar el dashboard, los spinners de `LeccionContenidoView`, `NuevaRutaWizard`, `AprendizajeView` y `RutaDetalleView` quedan **congelados**. También faltan `@keyframes` de `fadeIn`, `scaleIn` y `pulse` en `index.css`. |
| **DM-18** | Inconsistencia XP | **P2** | `LeccionContenidoView` y `LeccionDuolingoView` muestran **`+20 XP`** por lección teórica, pero el backend (`progreso/routes.py:28`) otorga **`+50 XP`**. En `MinijuegoView` se muestra `{finalScore} XP` (ej. `1200`) pero se envía `clamp(25, 300)`. |
| **DM-19** | Inicio | **P2** | `InicioView.tsx:544` muestra badge **`"Próximamente"`** en la tarjeta de Estudio Colaborativo, aunque el módulo ya está 100% activo y el botón navega a él. |
| **DM-20** | Progreso & Rutas | **P2** | `ProgresoView.tsx:125` dice `"ruta activa"` (singular) pero el backend promedia **todas** las rutas; `AprendizajeView.tsx:71` conserva pestaña muerta `"Guardadas"` (backend devuelve `[]` fijo); `RutaDetalleView.tsx:239-242` dice `"{N} módulos en el plan"` cuando `N` es el total de lecciones. |
| **DM-21** | Consistencia de marca | **P2** | Conviven `Adaptative Master`, `EstudiLab AI`, `EstudiLabAi`, `estudiante@estudilab.ai` y `soporte@estudilabai.com`. |
| **DM-22** | Emojis residuales | **P2** | Persisten emojis en `App.tsx:369,435` (`🔒`, `🔥`), `RutaDetalleView.tsx` (`🎮`, `📝`, `🏆`, `✨`), `TutorView.tsx:1076,1611` (`💬`, `✨`) y `TUTOR_SYSTEM_PROMPT` (`prompts.py:19` pide usar emojis). *(Nota: Estudio Colaborativo tiene **0 emojis**.)* |
| **DM-23** | Microcopy Demo | **P2** | `NuevaRutaWizard.tsx:696` muestra al usuario final **`"Finalizando el temario con la IA gratuita..."`** (poco profesional para una demo). |
| **DM-24** | Auth UX | **P2** | `Register.tsx:19-21` redirige a `/login` sin auto-login ni mensaje de `"Cuenta creada con éxito"`; `nombre` no hace `.trim()`. |
| **DM-25** | Landing Footer | **P2** | Los 4 links del footer (`App.tsx:967-984`) son enlaces muertos `href="#"` sin `flexWrap`. |
| **DM-26** | Estudio Colaborativo (WS/UI) | **P2** | (a) Cierre WS `1008` (token expirado) se detiene en silencio; (b) `usuario_desconectado` no limpia `typingMap`; (c) cambiar a `Modo Duelo` solo reinicia `indiceReto` en el emisor y cualquier usuario puede pulsar `"Siguiente pregunta"`; (d) falta guarda `if (!retoActual) return null` en `RetoColaborativoPanel.tsx:352`; (e) `esMio` en `ChatSalaPanel` compara también por `nombre`; (f) fechas UTC naive sin `"Z"` se muestran con desfase horario local; (g) `SocialView` tiene `.catch` internos que vuelven inalcanzable el error general; (h) `SocialLobby` cierra el modal aunque falle `crearSala`. |
| **DM-27** | Backend Seguridad / Logs | **P2** | El token JWT en la URL del WebSocket (`/ws/{id}?token=eyJ...`) queda impreso en texto plano en los logs de acceso de `uvicorn`. También se observó un `SAWarning` en `participantes_sesion` si `POST /salir` coincide con la desconexión del WS. |
| **DM-28** | Configuración & Perfil | **P2** | `PerfilView` no tiene botón `"Cancelar"` ni mensaje de confirmación/error al guardar. En `ConfigNotificaciones` y `ConfigPrivacidad`, `Toggle` se define dentro del componente (rompiendo transiciones CSS) y sus 5 flags no se consumen aún en backend/frontend. |
| **DM-29** | Tutor IA Edge Cases | **P2** | `handleSend` permite doble envío desde chips de sugerencia y no valida cambio de chat al recibir respuesta; `"Ver lección →"` siempre abre `leccion_contenido` aunque sea quiz/minijuego. |

### Bajos / Pulido (`P3`)

- **Bundle único sin code-splitting:** `dist/assets/index-*.js` pesa **`900.63 kB`** (`247.53 kB` gzip); `vite build` advierte sobre chunks `> 500 kB`.
- **Favicon 404:** `apps/web/index.html:5` apunta a `/vite.svg` que no existe (`apps/web/public/` ausente).
- **Código muerto:** `mobileMenuOpen` en `App.tsx:10`, prop `live` en `Sidebar.tsx:207` y archivo huérfano `ConfigIdioma.tsx` (138 líneas).
- **Pluralización fija:** `"1 días"` (`ProgresoView:60`), `"1 completadas"` (`InicioView:180`), `"1 conectados"` (`SocialLobby:518`).
- **Botones de rutas completadas:** `AprendizajeView:285` y `RutaDetalleView:356` siguen diciendo `"Continuar"` cuando el progreso es `100%`.

---

## 5. Top 3 Acciones Inmediatas Antes de Presentar la Demo

1. **Corregir los fallos visuales de contraste y spinners (`15 min`):**
   - Arreglar la regla `.markdown-content` dentro de la burbuja del usuario en `TutorView.tsx` (**DM-01** — P0).
   - Mover `@keyframes spin`, `fadeIn`, `scaleIn` y `pulse` a `apps/web/src/index.css` (**DM-17**).
   - Cambiar `#0F2A2E` → `#FFFFFF` en el botón activo de `LeccionDuolingoView.tsx:274` (**DM-10**).
2. **Asegurar estabilidad de IA y mensajes de error limpios (`20 min`):**
   - Configurar un modelo `:free` grande y rápido como preferido en `.env` (`OPENROUTER_MODEL_RUTA` / `OPENROUTER_MODEL_TUTOR`) con tope global de espera (**DM-02** — P0) y quitar la frase `"IA gratuita"` de `NuevaRutaWizard.tsx:696`.
   - Formatear arrays `422` en `apiFetch` para eliminar **`[object Object]`** y agregar `minLength={6}` en `Register.tsx` (**DM-03**).
3. **Corregir los 3 detalles más notorios al hacer clic en vivo (`25 min`):**
   - Barajar las definiciones en `EmparejadorGame.tsx` (**DM-04**) y guardar `/completar` automáticamente al ganar en `MinijuegoView.tsx` (**DM-05**).
   - Alinear etiquetas reales: `Módulo {lesson.contenido?.modulo_numero}` y `+50 XP` en `LeccionContenidoView.tsx` (**DM-11**, **DM-18**) y quitar el badge `"Próximamente"` en `InicioView.tsx:544` (**DM-19**).
   - *(Si la demo incluye móvil)*: iniciar `sidebarOpen` en `false` en `< 900px` en `TutorView.tsx` y cambiar `minmax(360px, 1fr)` en `SalaEnVivo.tsx` (**DM-12**).

