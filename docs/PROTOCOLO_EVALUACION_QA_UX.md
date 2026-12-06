# Protocolo de Evaluación QA y UX — Navegación y Rendimiento de EstudiLabAi

**Rol del evaluador:** Usuario nuevo con perfil de **Especialista QA / UX en Aplicaciones Web**.  
**Objetivo:** Auditar la experiencia de navegación de extremo a extremo (E2E) dentro de EstudiLabAi, detectando fricciones de usabilidad, pérdidas de estado o contexto al navegar/regresar, cuellos de botella en tiempos de respuesta (especialmente en generación de rutas con IA) y oportunidades de mejora prioritarias.

---

## 1. Alcance de la Evaluación

La auditoría cubrirá los flujos principales de la aplicación desde la perspectiva de un usuario que ingresa por primera vez:

1. **Acceso y Primer Contacto:** Landing Page → Registro / Inicio de sesión → Dashboard Principal.
2. **Creación y Gestión de Rutas de Aprendizaje:** Mis Rutas → Wizard de Nueva Ruta (pasos + vista previa editable + confirmación) → Detalle de Ruta → Lección / Contenido / Examen / Minijuego → Expansión de ruta.
3. **Tutor IA:** Selección de ruta/lección → Conversación → Historial ("Mis chats") → Cambio de conversación y retorno.
4. **Estudio Colaborativo:** Lobby (Salas activas, Mis sesiones, Compañeros) → Crear / Unirse a sala → Sala en vivo (Reto IA, Modo Duelo, Pizarra, Pomodoro, Objetivos, Chat + `@tutor`) → Volver a salas / Abandonar / Finalizar y Ver resumen.
5. **Perfil y Configuración:** Navegación entre pestañas de perfil, racha, estadísticas y ajustes de cuenta.

---

## 2. Ejes de Evaluación y Criterios

### Eje A: Intuitividad y Arquitectura de Información
- **Claridad del primer uso (Onboarding):** ¿Un usuario nuevo entiende en menos de 10 segundos qué hacer primero al entrar al Dashboard?
- **Jerarquía y etiquetado:** ¿Los nombres de menús, botones y pestañas son claros, consistentes y sin ambigüedades?
- **Orientación espacial:** ¿El usuario sabe en todo momento en qué sección está (breadcrumbs, títulos claros, pestaña activa resaltada)?
- **Flujo lógico:** ¿La cantidad de clics para completar tareas frecuentes (crear ruta, abrir lección, entrar a una sala, preguntar al tutor) es razonable?

### Eje B: Errores de Navegación, Retorno y Persistencia de Estado
- **Botón "Atrás" del navegador y recarga (`F5`):**
  - ¿Qué ocurre si el usuario entra a una ruta, una lección, el wizard o una sala colaborativa y presiona el botón **Atrás** del navegador o recarga la página?
  - ¿Se conserva la ubicación mediante rutas/URLs reales (deep-linking) o el sistema lo devuelve al inicio obligándolo a repetir todo el recorrido?
- **Cambio entre módulos del menú lateral:**
  - Si el usuario está a mitad de un flujo (ej. llenando el Wizard de Nueva Ruta, viendo una lección específica o dentro de una sala) y cambia a otra sección del menú lateral y regresa, ¿se conserva su estado o se pierde?
- **Retorno interno (botones "Volver"):**
  - ¿Todos los sub-apartados tienen un retorno claro que devuelva exactamente al punto anterior (y no a una pantalla genérica)?
- **Rutas rotas o estados huérfanos:**
  - ¿Existen botones que no responden, estados que se quedan cargando indefinidamente o vistas vacías tras una acción?

### Eje C: Rendimiento y Tiempos de Respuesta (Foco: Generación de Rutas IA)
- **Medición de tiempos reales (latencia):**
  - Tiempo de generación de **Vista Previa** de ruta por nivel (`Principiante`, `Intermedio`, `Avanzado`).
  - Tiempo de **Confirmación y creación** de la ruta (incluyendo búsqueda de videos de YouTube y persistencia).
  - Tiempo de **Expansión de ruta** y generación bajo demanda (exámenes, minijuegos, retos colaborativos, `@tutor`).
  - Tiempo de carga inicial del Dashboard y cambio entre vistas.
- **Percepción de espera (UX de carga):**
  - ¿El usuario recibe feedback claro de lo que está ocurriendo durante esperas largas (> 5 segundos)?
  - ¿Existen indicadores de progreso por etapas, mensajes informativos o prevención de doble clic mientras la IA responde?
  - ¿Qué pasa si una petición tarda demasiado o falla (timeout / error de red / límite de OpenRouter)?

### Eje D: Puntos Extra Críticos de QA / UX
- **Manejo de errores y estados vacíos (Empty States):**
  - Mensajes de error comprensibles para el usuario final (sin tecnicismos ni códigos crudos) y acciones claras de recuperación.
- **Responsividad y desbordamientos visuales:**
  - Comportamiento en pantallas medianas/pequeñas, scrolls internos vs. scroll general, elementos cortados o superpuestos.
- **Consistencia visual y funcional:**
  - Coherencia de botones, modales, confirmaciones antes de acciones destructivas (ej. eliminar historial, finalizar sala, abandonar sala).
- **Gestión de sesión y pestañas múltiples:**
  - Comportamiento al abrir la aplicación en dos pestañas, expiración de token y cierre de sesión.

---

## 3. Escala de Severidad para Hallazgos

Cada problema detectado durante la evaluación se clasificará con el siguiente estándar:

| Nivel | Etiqueta | Criterio |
|---|---|---|
| **P0** | **Crítico (Bloqueante)** | Impide completar un flujo principal, provoca pérdida grave de datos/progreso o deja la app bloqueada. |
| **P1** | **Alto** | Obliga a repetir flujos completos al navegar/regresar, genera confusión fuerte o tiempos de espera sin feedback. |
| **P2** | **Medio** | Fricción de usabilidad, inconsistencia visual o falta de confirmación/estado intermedio que degrada la experiencia. |
| **P3** | **Bajo (Mejora)** | Detalle estético, microcopy o sugerencia de pulido para elevar la calidad percibida. |

---

## 4. Formato del Informe Final de Evaluación

Al ejecutar la evaluación, se entregará un reporte estructurado con:

1. **Resumen Ejecutivo:** Puntuación general por eje (1–10) y veredicto desde la óptica de un usuario nuevo.
2. **Matriz de Hallazgos:** Tabla priorizada (`ID`, `Módulo`, `Severidad`, `Descripción`, `Impacto en el usuario`, `Archivo/Causa técnica`, `Recomendación`).
3. **Análisis de Tiempos de Respuesta:** Tabla comparativa de tiempos medidos/estimados en generación de rutas y acciones IA, con diagnóstico de percepción de espera.
4. **Plan de Acción Sugerido (Roadmap de Correcciones):** Bloques ordenados por impacto vs. esfuerzo para resolver los hallazgos sin romper funcionalidad existente.

