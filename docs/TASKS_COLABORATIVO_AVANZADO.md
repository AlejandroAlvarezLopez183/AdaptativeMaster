# Plan de Tareas — Estudio Colaborativo con IA Avanzada

Plan por bloques para llevar el módulo de **Estudio Colaborativo** al siguiente nivel, comenzando por las 2 funciones de mayor impacto en experiencia de usuario y demostración: **`@tutor` en el chat grupal** y **Resumen automático con IA + XP real al finalizar la sala**.

---

## Bloque 1: `@tutor` dentro del chat grupal (IA colaborativa en vivo) `[x]`
- [x] **Backend (`modules/sesiones`):**
  - [x] Detectar menciones `@tutor` (case-insensitive) al recibir un mensaje en `websocket_sala` (`backend/modules/sesiones/routes.py`) y en `POST /{sesion_id}/mensajes`.
  - [x] Crear servicio `responder_tutor_en_sala(db, sesion_id, pregunta, contexto_mensajes, pizarra)` que construya un prompt con el tema de la sala, los últimos mensajes del chat y la pizarra colaborativa, y consulte `openrouter/free`.
  - [x] Emitir evento WebSocket `tutor_escribiendo` mientras la IA procesa, y al terminar emitir `nuevo_mensaje` con `es_tutor_ia: true` / `usuario_nombre: "Tutor IA"` para que todos los participantes reciban la respuesta en tiempo real.
- [x] **Frontend (`ChatSalaPanel.tsx` y `SalaEnVivo.tsx`):**
  - [x] Renderizar los mensajes del **Tutor IA** con estilo diferenciado (insignia `Tutor IA`, fondo suave azul/morado y soporte de **Markdown + KaTeX**).
  - [x] Mostrar indicador en vivo **`"Tutor IA está analizando la duda..."`** cuando llegue `tutor_escribiendo`.
  - [x] Agregar un botón/atajo rápido **`@tutor`** junto al input del chat para invocar a la IA con 1 clic.

---

## Bloque 2: Resumen automático con IA al finalizar la sala + XP real `[x]`
- [x] **Backend (`modules/sesiones` y `modules/progreso`):**
  - [x] Al ejecutar `POST /api/sesiones/{sesion_id}/finalizar`, recopilar los mensajes del chat + contenido actual de la pizarra colaborativa y generar con IA un **Resumen de la sesión** (temas tratados, conclusiones clave y próximos pasos sugeridos).
  - [x] Guardar el resumen generado (en BD o en un mensaje final de sistema en `mensajes_sesion` para no romper el esquema existente) y devolverlo en la respuesta del endpoint y vía WebSocket `sala_finalizada`.
  - [x] Otorgar **XP real** (`+35 XP` mediante `progreso/services.otorgar_xp` y `actualizar_racha`) a los participantes que enviaron mensajes o estuvieron activos en la sala.
  - [x] Exponer endpoint `GET /api/sesiones/{sesion_id}/resumen` para consultar el resumen desde **Mis sesiones** en cualquier momento.
- [x] **Frontend (`SocialLobby.tsx` y `SalaEnVivo.tsx`):**
  - [x] Mostrar un modal con el **Resumen de la sesión y XP ganado** al finalizar una sala (con opción de descargarlo en `.md`).
  - [x] En la pestaña **Mis sesiones** (para sesiones `Finalizadas`), agregar botón **"Ver resumen"** para consultar el resumen guardado cuando el usuario quiera repasar.

---

## Bloque 3: Checklist de objetivos de la sesión (Opcional) `[x]`
- [x] Sincronizar una lista corta de 3–5 objetivos compartidos de la sesión vía WebSocket (`objetivos_sync`) para que el equipo los vaya marcando durante el Pomodoro.

---

## Bloque 4: Modo Competencia / Duelo en el Reto IA (Opcional) `[x]`
- [x] Permitir alternar en `RetoColaborativoPanel.tsx` entre **Modo Equipo** (respuesta compartida) y **Modo Duelo** (cada participante responde en privado y al final de cada pregunta se revela la tabla de posiciones de la sala).

---

## Bloque 5: Correcciones detectadas en pruebas (Scroll del chat y Flujo de salida) `[x]`

### Problema 1: El chat colaborativo no hace scroll interno y crece con cada mensaje
- **Causa raíz:**
  - En `apps/web/src/pages/Dashboard/views/Social/SalaEnVivo.tsx`, el contenedor raíz usa `minHeight: "calc(100vh - 120px)"` sin acotar una altura máxima (`height` / `maxHeight`).
  - En `apps/web/src/pages/Dashboard/views/Social/ChatSalaPanel.tsx`, el panel del chat solo define `minHeight: 420` sin `maxHeight` ni `minHeight: 0` en el área de mensajes.
  - Al no existir un techo de altura en el contenedor padre, el área de mensajes (`overflowY: "auto"`) se expande verticalmente con cada mensaje nuevo en lugar de activar la barra de desplazamiento interna, empujando el input de envío hacia abajo.
- **Solución propuesta:**
  - [x] Fijar una altura acotada al panel de chat (por ejemplo, `height: "calc(100vh - 240px)"`, `minHeight: 460`, `maxHeight: 680`) y asegurar `minHeight: 0` + `overflowY: "auto"` exclusivamente en el contenedor de la lista de mensajes en `ChatSalaPanel.tsx`, manteniendo fija la cabecera de participantes y el formulario de envío en la parte inferior.
  - [x] Aplicar el mismo criterio de altura controlada a la columna izquierda (`Reto IA` / `Pizarra Colaborativa`) en `SalaEnVivo.tsx` para que ambas columnas se mantengan alineadas visualmente.

### Problema 2: Separación entre "Volver a salas" (salir temporalmente) y "Abandonar sala" (desvincularse)
- **Causa raíz:**
  - Actualmente en `SalaEnVivo.tsx` solo existe un único botón **"Abandonar"** que llama a `POST /api/sesiones/{id}/salir`.
  - En el backend (`backend/modules/sesiones/repository.py`), `marcar_desconexion_participante` únicamente cambia `conectado = False`, pero **no elimina** al usuario de `ParticipantesSesion`. Como consecuencia:
    1. Si el usuario quiere **abandonar definitivamente** la sala para que desaparezca de **Mis sesiones**, no puede hacerlo porque sigue registrado como participante.
    2. Si el usuario solo quiere **regresar al lobby / buscador de salas** sin desvincularse de la sesión, el botón actual resulta ambiguo ("Abandonar").
- **Solución propuesta:**
  - [x] **Backend (`modules/sesiones`):**
    - [x] Diferenciar la desconexión temporal (cerrar WebSocket → `conectado = False`) de **abandonar definitivamente la sala** (`POST /api/sesiones/{id}/salir` o nuevo endpoint `DELETE /api/sesiones/{id}/participantes/me` que elimine el registro del usuario en `ParticipantesSesion` si no es el creador, haciendo que la sala desaparezca de **Mis sesiones**).
    - [x] Si el usuario es el creador de la sala, mantener la regla de que debe usar **"Finalizar sala"** (o permitirle volver al lobby sin cerrar la sala).
  - [x] **Frontend (`SalaEnVivo.tsx`):**
    - [x] Agregar botón **"Volver a salas"** (estilo neutro) que únicamente cierra el WebSocket y regresa al lobby de búsqueda de salas sin desvincular al usuario de **Mis sesiones**.
    - [x] Mantener el botón **"Abandonar sala"** (estilo rojo/peligro, visible para participantes no creadores) que elimine al usuario de la sala para que deje de aparecer en **Mis sesiones** y lo regrese al lobby.

