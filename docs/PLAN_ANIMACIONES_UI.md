# Plan de Animaciones y Transiciones de Ventana — EstudiLabAi

**Objetivo:** Dotar a EstudiLabAi de transiciones de ventana, modales, drawers y micro-interacciones fluidas, sobrias y consistentes que mejoren la percepción de velocidad y continuidad al navegar, sin recargar la interfaz ni perjudicar el rendimiento.

---

## 1. Estrategia Técnica Recomendada

Actualmente el proyecto (`apps/web/package.json`) no incluye librerías externas de animación y solo utiliza una regla CSS genérica (`.animate-fade-in` con `0.6s`, demasiado lenta para cambios frecuentes de pestaña).

### Enfoque recomendado: **CSS Nativo + Componente Wrapper ligero (`PageTransition`)**
- **Cero dependencias pesadas** (no aumenta el bundle ni exige reconstruir contenedores Docker).
- **Rendimiento nativo a 60 fps** animando únicamente propiedades aceleradas por GPU (`opacity` y `transform`).
- **Accesibilidad garantizada:** soporte automático para `@media (prefers-reduced-motion: reduce)`.
- *(Opcional futuro)*: Si más adelante se requieren animaciones complejas de salida sincronizada (*shared layout* o *exit animations*), se puede añadir `framer-motion` sin reescribir la arquitectura.

---

## 2. Principios de Diseño de Movimiento

| Tipo de animación | Duración | Curva (`easing`) | Transformación |
|---|---|---|---|
| **Micro-interacción** (hover, botones, badges) | `140ms – 160ms` | `ease-out` | `scale(0.98)` al clic, color/borde |
| **Cambio de vista / ventana** | `200ms – 240ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | `opacity: 0 → 1` + `translateY(8px → 0)` |
| **Navegación jerárquica** (entrar a sub-vista / paso wizard) | `220ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | `opacity: 0 → 1` + `translateX(14px → 0)` |
| **Modales y diálogos** | `180ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | Backdrop fade + card `scale(0.96 → 1)` |
| **Drawers laterales** (Sidebar móvil, panel Mis chats) | `240ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | `translateX(-100% → 0)` |

---

## 3. Plan de Implementación por Bloques

### Bloque 1: Sistema base de animaciones y accesibilidad (`apps/web/src/index.css`) `[ ]`
- [ ] Definir variables y `@keyframes` reutilizables en `index.css`:
  - `view-enter`: fade + `translateY(8px → 0)` (`220ms`) para cambios de ventana principales.
  - `slide-in-right` / `slide-in-left`: desplazamiento horizontal suave (`220ms`) para pasos del wizard y navegación hacia adelante/atrás.
  - `modal-backdrop-in` y `modal-card-in`: entrada suave de fondo difuminado y tarjeta modal (`scale(0.96 → 1)`).
  - `drawer-in-left`: entrada deslizada para el `Sidebar` en móvil.
  - `shimmer`: efecto skeleton de carga para tarjetas y listas.
- [ ] Ajustar `.animate-fade-in` actual de `0.6s` a `0.24s` para que las pantallas se sientan ágiles.
- [ ] Agregar regla global `@media (prefers-reduced-motion: reduce)` que desactive desplazamientos y reduzca duraciones a `0.01ms` para usuarios sensibles al movimiento.

---

### Bloque 2: Transiciones de cambio de ventana (`App.tsx` y `Dashboard.tsx`) `[ ]`
- [ ] **Cambio de rutas principales (`App.tsx`):** envolver las rutas públicas (`/`, `/login`, `/registro`) en un contenedor con `key={location.pathname}` y clase `view-enter` para suavizar el paso de Landing → Login/Registro → Dashboard.
- [ ] **Cambio de vistas dentro del Dashboard (`Dashboard.tsx`):**
  - Envolver el contenido de `<main>` en un contenedor animado vinculado a `key={location.pathname}` para que cada cambio de sección (`Inicio`, `Mi aprendizaje`, `Aprender con otros`, `Tutor IA`, `Mi progreso`, `Configuración`, `Centro de ayuda`, `Perfil`) tenga una transición fluida.
  - Diferenciar visualmente navegación **lateral** (menú principal → `view-enter`) de navegación **en profundidad** (`Aprendizaje → Detalle → Mapa → Lección` → `slide-in-right`).
  - Reiniciar el scroll de `<main>` a `top: 0` suavemente al cambiar de vista.

---

### Bloque 3: Modales, Drawers y Pasos del Wizard `[ ]`
- [ ] **Modales de confirmación y formularios:** aplicar `modal-backdrop-in` y `modal-card-in` en:
  - `SalaEnVivo.tsx` (confirmación Finalizar / Abandonar).
  - `SocialLobby.tsx` (Crear sala y confirmación Finalizar).
  - `ResumenSesionModal.tsx` (Resumen IA de sesión).
  - `RutaDetalleView.tsx` y `AprendizajeView.tsx` (Eliminar ruta y Expandir ruta).
  - `TutorView.tsx` (Modal Nuevo chat).
- [ ] **Drawer móvil (`Dashboard.tsx`):** animar la apertura del `Sidebar` en `< 900px` con `drawer-in-left` + backdrop fade.
- [ ] **Wizard de Nueva Ruta (`NuevaRutaWizard.tsx`):** detectar dirección (`avanzar` vs. `retroceder`) para aplicar `slide-in-right` al pasar al siguiente paso y `slide-in-left` al presionar `← Paso anterior`.

---

### Bloque 4: Micro-interacciones, Pestañas y Skeletons `[ ]`
- [ ] **Transición entre pestañas internas:** aplicar fade suave (`180ms`) al cambiar entre pestañas en `SocialLobby` (`Salas activas` / `Mis sesiones` / `Compañeros`), `SalaEnVivo` (`Reto IA` / `Pizarra`) y `AprendizajeView` (`En curso` / `Completadas`).
- [ ] **Entrada escalonada (*stagger*) sutil:** aplicar pequeños retardos (`30ms` por tarjeta, máximo `150ms`) en las listas de rutas (`AprendizajeView`) y salas (`SocialLobby`).
- [ ] **Skeletons de carga (`shimmer`):** reemplazar los textos planos `"Cargando..."` en `InicioView`, `AprendizajeView`, `RutaDetalleView` y `ProgresoView` por bloques skeleton limpios para evitar saltos bruscos de layout.

---

## 4. Criterios de Verificación

- Ninguna transición bloquea clics ni retrasa la interacción (duración máxima `240ms` en navegación).
- Sin parpadeos (*flicker*) ni re-ejecución innecesaria al escribir en inputs o recibir mensajes WebSocket.
- Compilación limpia (`npx tsc --noEmit`) y respeto a `prefers-reduced-motion`.

