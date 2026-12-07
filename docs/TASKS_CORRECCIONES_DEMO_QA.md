# Plan de Tareas — Correcciones Integrales de Prueba Demo QA

Lista organizada por bloques para resolver **todos** los defectos detectados en [INFORME_PRUEBA_DEMO_QA.md](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/docs/INFORME_PRUEBA_DEMO_QA.md), priorizando primero los bloqueantes visuales y funcionales (`P0`/`P1`) hasta el pulido final (`P2`/`P3`).

---

## Bloque 1: Críticos visuales, API Client y Estabilidad IA (`P0` / `P1`) `[x]`
- [x] **`DM-01` (`TutorView.tsx` + `index.css`):** Corregir contraste de las burbujas del usuario (fondo `#0F172A` con texto/negritas `#FFFFFF` reales sin ser sobrescritos por `.markdown-content`).
- [x] **`DM-17` (`index.css` y `Dashboard.tsx`):** Mover `@keyframes spin`, `fadeIn`, `scaleIn` y `pulse` a `apps/web/src/index.css` para que ningún spinner quede congelado tras cargar el Dashboard.
- [x] **`DM-03` (`packages/shared/src/api-client/index.ts`, `Register.tsx`, `Login.tsx`):**
  - [x] Formatear arrays `detail` de errores `422` de FastAPI/Pydantic en `apiFetch` para no mostrar `[object Object]`.
  - [x] Agregar `minLength={6}`, `maxLength={72}`, `.trim()` en `nombre` y validación previa en `Register.tsx`, más aviso de confirmación al redirigir a `/login`.
- [x] **`DM-16` (`packages/shared/src/api-client/index.ts`):** Derivar `getBaseUrl()` y `getWsBaseUrl()` dinámicamente de `import.meta.env.VITE_API_URL` / `window.location.hostname` para funcionar en LAN y `vite preview`.
- [x] **`DM-02` (`openrouter_client.py` y `NuevaRutaWizard.tsx`):** Agregar presupuesto máximo total de espera por petición en `chat_completion_json` (evitar bloqueos >120 s) y reemplazar el texto `"IA gratuita"` en `NuevaRutaWizard.tsx`.

---

## Bloque 2: Minijuegos y Evaluaciones (`P1` / `P2`) `[ ]`
- [ ] **`DM-04` (`EmparejadorGame.tsx`):** Barajar definiciones con Fisher-Yates al iniciar y bloquear clics durante el feedback de error de `600ms` (con cleanup del timeout).
- [ ] **`DM-05` (`MinijuegoView.tsx`):** Guardar progreso (`/completar`) automáticamente al ganar el minijuego, añadir estado `saving`/`disabled` contra doble clic y mostrar error real si falla.
- [ ] **`DM-06` (`MinijuegoView.tsx`, `RellenarGame.tsx`, `OrdenarGame.tsx`):** Validar `datos_minijuego` con `hasValidDatos` (incluyendo `Array.isArray(data.orden_correcto)`) y agregar guardas defensivas para evitar crashes `TypeError`.
- [ ] **`DM-07` (`VerdaderoFalsoGame.tsx`):** Conservar el bono de racha (`streak * 10`) en la última pregunta al llamar a `onComplete`.
- [ ] **`DM-08` (`OrdenarGame.tsx`):** Agregar botones accesibles `↑` / `↓` en cada tarjeta para soporte móvil/táctil y asegurar que el shuffle nunca inicie ya resuelto.
- [ ] **`DM-09` (`ExamenView.tsx`):** Mostrar alerta real con botón de reintento si falla `completarLeccion` (eliminar falso positivo en verde).
- [ ] **`DM-18` (`MinijuegoView.tsx`, `ExamenView.tsx`):** Alinear el XP mostrado en pantalla con el XP realmente enviado/otorgado por el backend.

---

## Bloque 3: Lecciones, Mapa, Rutas e Inicio (`P1` / `P2`) `[ ]`
- [ ] **`DM-10` (`LeccionDuolingoView.tsx`):**
  - [ ] Cambiar color de texto del botón CTA activo de `#0F2A2E` a `#FFFFFF`.
  - [ ] Evitar recorte de tooltips en `offset = -72` y mostrar etiquetas breves visibles en táctil.
  - [ ] Corregir restos de tema oscuro (`#E8B94A` en loader y conector `rgba(245,243,238,0.06)`).
- [ ] **`DM-11` y `DM-18` (`LeccionContenidoView.tsx`):**
  - [ ] Mostrar `Módulo {lesson.contenido?.modulo_numero ?? 1}` en lugar de `lesson.orden`.
  - [ ] Alinear la recompensa mostrada (`+50 XP`) con lo que otorga el backend.
  - [ ] Agregar estado `completing`/`disabled` y manejo real de error en `"Marcar lección como completada"`.
  - [ ] Validar protocolo `http:`/`https:` en enlaces de `recursos_extra`.
- [ ] **`DM-14` y `DM-19` (`InicioView.tsx`):** Mostrar skeletons `.skeleton-box` mientras `loading === true` (evitar flash de ceros) y eliminar el badge `"Próximamente"` de la tarjeta de Estudio Colaborativo.
- [ ] **`DM-20` (`ProgresoView.tsx`, `AprendizajeView.tsx`, `RutaDetalleView.tsx`):**
  - [ ] Corregir etiqueta `"Progreso general de tus rutas"` en `ProgresoView.tsx`.
  - [ ] Ocultar pestaña muerta `"Guardadas"` en `AprendizajeView.tsx` y corregir `setLoading(false)` / error visible.
  - [ ] Corregir `"{N} actividades en el plan"` (en vez de `"módulos"`) en `RutaDetalleView.tsx`.

---

## Bloque 4: Tutor IA y Estudio Colaborativo (`P1` / `P2`) `[ ]`
- [ ] **`DM-13` y `DM-29` (`TutorView.tsx`):**
  - [ ] Mostrar banner de error con reintento y rollback si falla `handleSend`.
  - [ ] Bloquear doble envío (`if (sending) return`) en chips de sugerencia y verificar conversación activa antes de insertar la respuesta.
  - [ ] En `"Ver lección →"`, navegar a `examen` o `minijuego` según el tipo real del nodo.
- [ ] **`DM-26` (`SocialView.tsx`, `SalaEnVivo.tsx`, `SocialLobby.tsx`, `ChatSalaPanel.tsx`, `RetoColaborativoPanel.tsx`, `PizarraColaborativaPanel.tsx`, `ResumenSesionModal.tsx`):**
  - [ ] Mostrar aviso/redirección si el WS cierra con código `1008` y limpiar `typingMap` en `usuario_desconectado`.
  - [ ] Añadir guarda `if (!retoActual) return null` en `RetoColaborativoPanel.tsx`.
  - [ ] En `Modo Duelo`, sincronizar reinicio de estado entre todos los clientes y restringir `"Siguiente pregunta →"` al anfitrión.
  - [ ] Comparar `esMio` únicamente por `usuario_id` en `ChatSalaPanel.tsx` y parsear fechas UTC correctamente.
  - [ ] Permitir que `SocialView` muestre error real si falla la carga del lobby y no cerrar modal de `SocialLobby` si falla la creación.
  - [ ] Envolver `navigator.clipboard.writeText(...)` en `try/catch`.
- [ ] **`DM-27` (`backend/modules/sesiones/repository.py`):** Evitar `SAWarning` en `eliminar_participante` usando `delete(...).where(...)` atómico en lugar de `db.delete(obj)`.

---

## Bloque 5: Responsividad Móvil (`390×844`), Ayuda, Perfil y Configuración (`P1` / `P2`) `[ ]`
- [ ] **`DM-12` (Móvil `< 900px`):**
  - [ ] `TutorView.tsx`: iniciar `sidebarOpen` en `false` en `< 900px` y mostrar el panel `Mis chats` como overlay en móvil.
  - [ ] `SalaEnVivo.tsx`: cambiar `minmax(360px, 1fr)` a `minmax(min(100%, 320px), 1fr)`.
  - [ ] `NuevaRutaWizard.tsx`: cambiar `repeat(3, 1fr)` en Pasos 3 y 6 a `repeat(auto-fit, minmax(150px, 1fr))` y reducir padding en móvil.
  - [ ] `Dashboard.tsx`: cambiar `height: 56` a `minHeight: 56` con padding vertical en `<header>`.
  - [ ] `SocialLobby.tsx` y `ConfigPreferencias.tsx`: añadir `flexWrap: "wrap"` a las barras de pestañas/niveles.
  - [ ] `App.tsx`: ajustar `Nav` y `Footer` para `390px` sin desbordes horizontales.
- [ ] **`DM-15` (`AyudaView.tsx`):** Reemplazar el formulario simulado de `"Reportar un problema"` por una acción honesta (`mailto:soporte@estudilabai.com` prellenado con asunto y cuerpo).
- [ ] **`DM-28` (`PerfilView.tsx`, `ConfigNotificaciones.tsx`, `ConfigPrivacidad.tsx`):**
  - [ ] Agregar botón `"Cancelar"` y mensajes de confirmación/error en `PerfilView.tsx`.
  - [ ] Extraer el subcomponente `Toggle` fuera del render en `ConfigNotificaciones.tsx` y `ConfigPrivacidad.tsx` (con `role="switch"`).

---

## Bloque 6: Consistencia de Marca, Limpieza de Emojis y Pulido (`P2` / `P3`) `[ ]`
- [ ] **`DM-21` y `DM-25` (`App.tsx`, `Sidebar.tsx`, `index.html`):** Unificar nombre de marca (`EstudiLabAi`), reemplazar enlaces muertos `href="#"` del footer y crear favicon SVG válido en `apps/web/public/`.
- [ ] **`DM-22` (`App.tsx`, `RutaDetalleView.tsx`, `TutorView.tsx`, `prompts.py`):** Retirar emojis residuales en la UI y ajustar la regla de emojis en `TUTOR_SYSTEM_PROMPT`.
- [ ] **Pulido `P3`:** Corregir pluralizaciones (`1 día`, `1 completada`, `1 conectado`), ajustar texto de botón en rutas completadas (`Repasar ruta`), y eliminar código muerto (`ConfigIdioma.tsx`, `mobileMenuOpen` sin uso en `App.tsx`, prop `live` en `Sidebar.tsx`).

