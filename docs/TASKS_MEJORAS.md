# Plan de Mejoras y Pendientes — EstudiLabAi (AdaptativeMaster)

Lista de tareas priorizadas para cerrar huecos funcionales, eliminar datos simulados y consolidar el sistema.

---

## Bloque 1: Arreglar Configuraciones de verdad `[x]`
- [x] **Backend (`modules/usuarios`):**
  - [x] Corregir el tipo de `preferencias` en `UserResponse` y `UserPerfilUpdate` (`dict[str, Any] | None`, manteniendo compatibilidad si existen valores previos tipo lista en BD).
  - [x] Permitir actualizar `nombre` en `PUT /api/usuarios/perfil` y hacer merge seguro de `preferencias` (sin sobreescribir claves de otras secciones).
  - [x] Agregar endpoint real `PUT /api/usuarios/cambiar-password` que valide la contraseña actual con `bcrypt`, exija longitud mínima (≥ 6 caracteres) y guarde el nuevo hash en BD.
- [x] **Shared (`packages/shared`):**
  - [x] Agregar `nombre?: string` a `UserPerfilUpdate`.
  - [x] Agregar método `auth.cambiarPassword(data, token)` en `packages/shared/src/api-client/auth.ts`.
- [x] **Frontend (`ConfigView` y `ConfigSections`):**
  - [x] Conectar `ConfigCuenta.tsx` a `PUT /api/usuarios/perfil` para guardar `nombre` real y actualizar el estado global (`onUpdateUser`).
  - [x] Conectar `ConfigSeguridad.tsx` a `PUT /api/usuarios/cambiar-password` con validación real y manejo de errores del backend (ej. contraseña actual incorrecta).
  - [x] Verificar que `ConfigNotificaciones.tsx` y `ConfigPrivacidad.tsx` guarden correctamente en BD (sin error 422) y conserven sus valores al recargar.
  - [x] Limpiar `ConfigView.tsx`: retirar la sección simulada de **Idioma** (no aplica multi-idioma real) para evitar opciones sin efecto en la plataforma.

---

## Bloque 2: Corregir Progreso real en Rutas y Dashboard `[x]`
- [x] Calcular `progreso_porcentaje` y `lecciones_completadas` reales en `GET /api/ia/rutas` y `GET /api/ia/rutas/{ruta_id}` (y clasificar rutas completadas al 100%).
- [x] Corregir el contador de lecciones completadas en `ProgresoView.tsx` (actualmente topado a 5 por contar sobre `ultimos_xp`).
- [x] Mostrar la racha real del usuario en `PerfilView.tsx` (en lugar del `"0"` fijo) y pasar `onUpdateUser` desde `Dashboard.tsx`.
- [x] Conectar el perfil real del usuario (`objetivos`, `nivel`, `preferencias`) al prompt del Tutor IA en `backend/modules/ia/services.py` (reemplazar los 3 `TODO`s hardcodeados).
- [x] Validar pertenencia del usuario (evitar IDOR) en los endpoints de lecciones y completado de progreso.

---

## Bloque 3: Conectar `ExamenView` a la IA y a la BD `[x]`
- [x] Crear endpoint en backend para generar evaluaciones (`quiz` / `boss`) adaptadas al tema real de la lección/ruta mediante IA.
- [x] Conectar `ExamenView.tsx` para recibir `leccionId`, cargar las preguntas reales y marcar la lección como completada en BD al aprobar.
- [x] Enviar y persistir el puntaje/XP real desde `MinijuegoView.tsx` en el backend.
- [x] Corregir el bug de victoria en `OrdenarGame.tsx` (no marcar victoria si falló) y arreglar el contraste de colores (texto claro sobre fondo blanco) en `OrdenarGame.tsx` y `RellenarGame.tsx`.

---

## Bloque 4: Pulir Estudio Colaborativo (`SocialView` + `modules/sesiones`) `[x]`
- [x] Quitar los compañeros demo hardcodeados en `backend/modules/sesiones/services.py` para mostrar únicamente usuarios reales (y mostrar estado vacío honesto cuando no haya otros usuarios).
- [x] Corregir `listar_mensajes_recientes` en `backend/modules/sesiones/repository.py` para traer los 50 mensajes **más recientes** (en lugar de los 50 más antiguos por `ORDER BY ASC`).
- [x] Escuchar el evento WebSocket `usuario_desconectado` en `SocialView.tsx` y evitar la URL hardcodeada `ws://localhost:8000`.
- [x] Sincronizar la pizarra de apuntes grupales por WebSocket (y persistirla en la sesión).
- [x] Agregar endpoint y botón para finalizar/cerrar salas activas.
