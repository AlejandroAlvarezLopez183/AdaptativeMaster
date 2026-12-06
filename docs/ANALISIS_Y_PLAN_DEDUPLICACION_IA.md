# Análisis y Plan de Solución — Generaciones Duplicadas y Peticiones Repetidas

**Problema reportado:**  
Al salir de una vista mientras se está generando contenido con IA (una ruta o el contenido de un subtema/lección) usando el menú lateral y volver a entrar, el sistema **vuelve a disparar la generación**, acumulando solicitudes en paralelo y haciendo que la espera sea mucho más larga. Además, los logs del backend muestran ráfagas de peticiones repetidas (`GET /api/usuarios/me`, `GET /api/ia/rutas/...`, `GET /api/progreso/dashboard`).

---

## 1. Diagnóstico a partir de los Logs

En los logs compartidos de `estudilabai-backend-1` se observan **3 síntomas concretos**:

1. **Doble generación concurrente al salir y volver a entrar (Problema principal):**
   - El usuario entra a una lección nueva → el frontend dispara `POST /api/ia/lecciones/{id}/generar-contenido`.
   - Mientras el backend sigue procesando esa petición (OpenRouter + `yt-dlp`), el usuario cambia de sección en el menú lateral → React desmonta `LeccionContenidoView` y pierde el estado local `isGenerating`.
   - El usuario regresa a la lección antes de que termine la primera generación → el frontend consulta `GET /api/ia/lecciones/{id}`, ve que `contenido.teoria` aún no está guardado en BD y **dispara un segundo `POST /generar-contenido` idéntico**.
   - Como el backend no verifica si ya existe una generación activa para ese `leccion_id`, **ambas llamadas corren al mismo tiempo** contra OpenRouter y `yt-dlp`, saturando el pool gratuito y duplicando la latencia.
2. **Llamadas repetidas a `GET /api/usuarios/me` en cada navegación:**
   - En `Dashboard.tsx`, el `useEffect` que ejecuta `auth.getMe(token)` tiene `[navigate]` en su arreglo de dependencias. Al cambiar la URL interna del Dashboard, el efecto se dispara repetidamente en cada cambio de pestaña.
3. **Peticiones `GET` duplicadas en pares (`x2`) al navegar:**
   - En modo desarrollo, React 18 `<StrictMode>` ejecuta el ciclo *mount → unmount → remount* en cada componente, disparando dos veces seguidas las consultas de `InicioView`, `AprendizajeView`, `RutaDetalleView`, `TutorView` y `SocialView` al no existir deduplicación de peticiones en curso (*in-flight*).

---

## 2. Arquitectura de la Solución

La solución combina **protección en el backend (fuente de verdad)** + **deduplicación en el frontend (experiencia inmediata)**:

### A. Deduplicación *In-Flight* en Backend (Single-Flight Lock por recurso)
- Mantener en `backend/modules/ia/services.py` un diccionario de tareas activas en memoria (`_INFLIGHT_LECCION_CONTENT: dict[UUID, asyncio.Task]`, `_INFLIGHT_EXAMEN`, `_INFLIGHT_MINIJUEGO` y `_INFLIGHT_PREVIEW: dict[str, asyncio.Task]`).
- Si llega una segunda petición para generar la **misma lección** mientras la primera todavía está corriendo:
  - En lugar de iniciar una nueva llamada a OpenRouter/`yt-dlp`, la segunda petición **espera (`await`) el resultado de la tarea que ya está en curso** y devuelve exactamente el mismo resultado en cuanto termine.
- Si la primera tarea ya terminó y guardó el contenido en PostgreSQL, el backend devuelve el contenido guardado de inmediato (0 llamadas a la IA).
- Al finalizar (con éxito o error), la entrada se limpia en un bloque `finally` para permitir reintentos si hubo fallo.

### B. Deduplicación *In-Flight* en Frontend (Cliente compartido)
- Crear un registro ligero de promesas activas en el frontend (`inFlightRequests = new Map<string, Promise<any>>()`) para:
  - `generarContenidoLeccion(leccionId)`
  - `previsualizarRuta(hashParametros)`
  - `generarExamen(leccionId)` / `generarMinijuego(leccionId)`
- Si el usuario sale de la lección y vuelve a entrar 5 segundos después, el componente se "engancha" a la **misma promesa HTTP que ya estaba en vuelo**, mostrando el indicador de carga continuo sin lanzar otra petición al servidor.

### C. Eliminar Re-fetches Innecesarios en `Dashboard.tsx`
- Ejecutar `auth.getMe(token)` **una sola vez al montar el Dashboard** (con `[]` en lugar de `[navigate]`), manteniendo el listener de `storage` para cambios de sesión entre pestañas.

---

## 3. Plan de Implementación por Bloques

### Bloque 1: Single-Flight Lock en Backend (`backend/modules/ia/services.py`) `[x]`
- [x] Implementar un helper reutilizable `_get_inflight_lock(key)` con `asyncio.Lock` por recurso.
- [x] Proteger `generar_contenido_leccion(db, leccion_id, usuario_id)`:
  - Verificar primero si `leccion.contenido.get("teoria")` ya existe en BD (si existe, retornarlo sin llamar a la IA).
  - Si ya hay una generación en curso para `leccion_id`, esperar el lock y re-leer desde BD en lugar de abrir una segunda llamada a OpenRouter + `yt-dlp`.
- [x] Aplicar el mismo bloqueo a `obtener_o_generar_examen_leccion` y `obtener_o_generar_minijuego_leccion` por `leccion_id`.

### Bloque 2: Deduplicación de Promesas en Frontend (`packages/shared/src/api-client/ia.ts`) `[x]`
- [x] Agregar un mapa de promesas en curso (*in-flight*) en `packages/shared/src/api-client/ia.ts` (`dedupeInFlight`) para `generarContenidoLeccion`, `generarExamenLeccion`, `generarMinijuegoLeccion` y `previsualizarRuta`.
- [x] Evitar duplicar `previsualizarRuta` si ya existe una solicitud idéntica en curso (incluyendo doble montaje en `StrictMode`).

### Bloque 3: Limpieza de `GET /api/usuarios/me` en `Dashboard.tsx` `[x]`
- [x] Cambiar el `useEffect` de carga inicial de usuario en `Dashboard.tsx` para ejecutarse una sola vez al montar (`[]`), eliminando las llamadas repetidas a `/api/usuarios/me` en cada clic del menú lateral.

---

## 4. Resultado Esperado

- **0 generaciones duplicadas** al salir y volver a entrar a una lección, examen, minijuego o vista previa de ruta.
- **Menor tiempo de espera real** (la segunda visita aprovecha el progreso de la generación que ya estaba corriendo).
- **Logs limpios** sin ráfagas repetidas de `/api/usuarios/me` al navegar por el menú lateral.

