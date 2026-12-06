# Evaluación y Plan de Rediseño — Estudio Colaborativo (`SocialView` + `modules/sesiones`)

Análisis del estado actual del módulo de **Estudio Colaborativo**, errores detectados, propuesta de rediseño visual/funcional y checklist de implementación por bloques.

---

## 1. Evaluación del estado actual

### Lo que ya funciona bien
- Creación de salas con código único (`ABC-123`) y unión por código o desde salas públicas.
- Chat en tiempo real vía WebSockets (`/api/sesiones/ws/{sesion_id}`) con persistencia en PostgreSQL, moderación de lenguaje y orden cronológico correcto.
- Reto Colaborativo generado con IA sobre el tema real de la sala y sincronizado por WebSocket.
- Pizarra de apuntes sincronizada en tiempo real por WebSocket.
- Historial **"Mis sesiones de estudio"**, banner de reingreso rápido y cierre de salas por el creador.

### Errores y carencias detectadas

#### A. Errores funcionales / técnicos
1. **Indicador de "escribiendo..." sin conectar en frontend:** el backend ya soporta el evento WebSocket `escribiendo` → `usuario_escribiendo` (`routes.py`), pero `SocialView.tsx` nunca lo emite ni lo muestra en el chat.
2. **Sin estado de conexión ni reconexión automática del WebSocket:** si la red parpadea o el backend se reinicia, el WebSocket se cierra silenciosamente (`ws.onerror` vacío) y el usuario cree seguir "EN VIVO" aunque ya no recibe mensajes ni actualizaciones de la pizarra.
3. **Botón `"Invitar a estudiar juntos"` engañoso:** crea una sala nueva con el nombre del compañero y mete al creador solo, sin copiar automáticamente el código al portapapeles ni notificar/explicar al usuario que debe compartir el código.
4. **Pizarra y reto IA volátiles:** `room_notes` y `room_challenges` viven solo en memoria RAM (`ConnectionManager`); si el backend se reinicia, los apuntes colaborativos de la sala se pierden.
5. **Seguridad en WebSocket y REST de sesiones:** `websocket_sala` acepta la conexión incluso si `sesion_id` no existe o ya está `finalizada` (por `except Exception: pass`), y `GET /{sesion_id}` no valida si la sala sigue activa antes de mostrarla.
6. **Sin opción de cerrar/finalizar salas propias desde el Lobby:** si el usuario creó 3 salas activas y salió de ellas, tiene que entrar una por una para poder finalizarlas.

#### B. Problemas de Diseño, UX y Mantenibilidad
1. **Archivo monolítico (`SocialView.tsx` > 1,500 líneas):** Lobby, Sala en vivo, Chat, Pizarra, Reto IA y tarjetas están mezclados en un solo componente gigante, dificultando su mantenimiento y escalabilidad.
2. **Lobby sobrecargado verticalmente:** muestra 5 secciones apiladas a la vez (Banner superior + Banner sesión activa + Mis sesiones + Crear/Unirse + Compañeros + Salas públicas), obligando a hacer mucho scroll para encontrar lo importante.
3. **Textos internos visibles al usuario final:** el badge `"Fase 5 • Sesiones en Vivo"` es jerga de desarrollo y no debería aparecer en la interfaz del estudiante.
4. **Layout poco responsivo:** grids fijos (`gridTemplateColumns: "1fr 1fr"`, `"repeat(3, 1fr)"`, `"1.25fr 0.95fr"`) se rompen o comprimen en pantallas medianas/portátiles pequeños.
5. **Falta de estado vacío en "Compañeros sugeridos":** si no hay otros usuarios disponibles, la sección queda como un encabezado vacío sin mensaje orientativo.
6. **Sala en vivo sin herramienta de enfoque:** falta un **Temporizador Pomodoro grupal sincronizado** (ej. 25 min estudio / 5 min descanso) y una opción para **descargar/copiar los apuntes grupales** al terminar la sesión.

---

## 2. Propuesta de Rediseño

### Lobby (organizado y limpio)
- **Hero compacto y accionable:** eliminar `"Fase 5 • Sesiones en Vivo"`, integrar directamente en la cabecera los botones rápidos **"+ Crear sala"** (modal limpio) y **"Unirse con código"** (input inline) + métricas reales.
- **Banner inteligente de sesión activa:** si tienes una sala en curso, aparece arriba con **"Volver a la sala →"** y **"Finalizar"** (si eres creador).
- **Navegación por pestañas en el Lobby:**
  - **Salas activas** (salas públicas de la comunidad con buscador/filtro por tema y botón de refrescar).
  - **Mis sesiones** (historial de salas creadas o visitadas, con filtro *Activas / Finalizadas* y botón para finalizar salas propias).
  - **Compañeros** (usuarios reales con intereses afines, con estado vacío honesto y flujo claro de "Crear sala y copiar código para invitar").

### Sala de Estudio en Vivo (más inmersiva y productiva)
- **Cabecera rediseñada:**
  - Indicador real de estado WebSocket (`● Conectado` / `◌ Reconectando...`).
  - **Temporizador Pomodoro grupal sincronizado** (Iniciar / Pausar / Reiniciar sincronizado por WebSocket para todos los miembros).
  - Botón de copiar código con feedback visual claro + **Abandonar** / **Finalizar sala**.
- **Columna principal (3 herramientas limpias):**
  - **Reto IA** (con barra de progreso, marcador grupal, resumen final de resultados y botón "Nuevo reto IA").
  - **Pizarra colaborativa** (con botón **"Copiar apuntes"** y **"Descargar .md"** para llevarse lo estudiado).
- **Columna lateral (Chat + Participantes):**
  - Lista expandible de participantes en línea con avatares y rol (Creador / Participante).
  - Burbujas de chat más limpias + indicador en vivo **`"Luis está escribiendo..."`**.

### Arquitectura de código (Modularización)
Dividir `SocialView.tsx` en subcomponentes claros dentro de `apps/web/src/pages/Dashboard/views/Social/`:
- `SocialLobby.tsx` (cabecera, pestañas, modales de crear/unirse)
- `SalaEnVivo.tsx` (layout de la sala, cabecera, conexión WS con reconexión)
- `RetoColaborativoPanel.tsx` (reto IA sincronizado + marcador)
- `PizarraColaborativaPanel.tsx` (notas en vivo + exportar `.md`)
- `ChatSalaPanel.tsx` (participantes, mensajes e indicador "escribiendo...")
- `PomodoroGrupal.tsx` (temporizador sincronizado por WS)

---

## 3. Plan de Tareas (Checklist por Bloques)

### Bloque 1: Correcciones de Backend y WebSocket `[x]`
- [x] Validar en `websocket_sala` (`backend/modules/sesiones/routes.py`) que `sesion_id` sea UUID válido y que la sala exista y esté `"activa"` antes de aceptar la conexión.
- [x] Agregar evento WebSocket `pomodoro_sync` (`iniciar`, `pausar`, `reiniciar`, `modo`, `segundos_restantes`) en `ConnectionManager` para sincronizar el temporizador grupal y enviarlo a nuevos participantes al conectarse.
- [x] Mejorar `POST /{sesion_id}/salir` para notificar vía WebSocket si el usuario sale por REST.
- [x] Exponer un resumen limpio de participantes y evitar queries N+1 en `listar_salas_publicas` y `listar_mis_sesiones`.

### Bloque 2: Modularización y Rediseño del Lobby `[x]`
- [x] Crear carpeta `apps/web/src/pages/Dashboard/views/Social/` y extraer `SocialLobby.tsx`.
- [x] Rediseñar la cabecera del Lobby: quitar `"Fase 5 • Sesiones en Vivo"`, integrar acciones rápidas **"+ Crear sala"** y **"Unirse con código"** sin ocupar media pantalla.
- [x] Organizar el Lobby en 3 pestañas limpias (**Salas activas**, **Mis sesiones**, **Compañeros**) con buscador de salas, botón de actualizar, estado vacío honesto en Compañeros y botón **"Finalizar"** en salas propias desde *Mis sesiones*.
- [x] Mejorar el flujo de `"Invitar a estudiar juntos"` para que cree la sala, copie el código automáticamente al portapapeles y muestre confirmación clara.

### Bloque 3: Rediseño de la Sala en Vivo y Componentes Modulares `[x]`
- [x] Extraer `SalaEnVivo.tsx` con indicador real de estado WebSocket (`Conectado` / `Reconectando...`) y reconexión automática con backoff.
- [x] Implementar `PomodoroGrupal.tsx` sincronizado en tiempo real entre todos los participantes de la sala.
- [x] Extraer `ChatSalaPanel.tsx` conectando el indicador **`"está escribiendo..."`** (emisión con debounce y recepción de `usuario_escribiendo`).
- [x] Extraer `PizarraColaborativaPanel.tsx` con botones **"Copiar apuntes"** y **"Descargar .md"**.
- [x] Extraer `RetoColaborativoPanel.tsx` con barra de progreso, marcador grupal y pantalla de resumen al completar las 5 preguntas.
- [x] Ajustar el diseño responsivo (CSS grid/flex adaptable) para que funcione bien en pantallas medianas y pequeñas.

### Bloque 4: Verificación integral `[x]`
- [x] Verificar backend (validación WS, Pomodoro sync, batch counts sin N+1) y logs limpios.
- [x] Verificar compilación TypeScript (`tsc --noEmit`) con 0 errores.

