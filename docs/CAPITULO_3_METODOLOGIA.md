# Capítulo 3: Metodología

---

## 1. Metodología

El presente capítulo tiene como propósito describir el procedimiento metodológico y técnico que se seguirá para desarrollar la plataforma de aprendizaje adaptativo **Adaptative Master**. Con el fin de garantizar una construcción ordenada, mantenible y escalable, se adopta un **enfoque metodológico ágil iterativo e incremental**, fundamentado en las mejores prácticas de la ingeniería de software moderna y el diseño centrado en el usuario.

La estructura operativa de este capítulo toma como referencia directa el cumplimiento del **Objetivo General** y los **cuatro Objetivos Específicos** establecidos para el proyecto. Cada objetivo específico representa una etapa formal del proceso de desarrollo, definiendo las actividades que se realizarán, los procedimientos y técnicas aplicadas, las herramientas y recursos tecnológicos necesarios (fundamentados en el Capítulo 2), la información que se requiere procesar y el producto o resultado esperado.

### Relación entre Objetivos Específicos y Etapas de Desarrollo

* **Objetivo Específico 1 ➔ Etapa 1:** Diseñar la arquitectura de software necesaria para soportar los módulos de usuarios, inteligencia artificial y progreso continuo.
* **Objetivo Específico 2 ➔ Etapa 2:** Implementar los algoritmos de inteligencia artificial para la generación de contenido didáctico, minijuegos dinámicos y tutoría conversacional.
* **Objetivo Específico 3 ➔ Etapa 3:** Integrar el sistema de gamificación y el componente de salas de estudio interactivas sincronizadas.
* **Objetivo Específico 4 ➔ Etapa 4:** Validar el funcionamiento general de la plataforma y verificar el cumplimiento de los requerimientos establecidos.

---

## 2. Procedimiento de desarrollo

A continuación se detalla el procedimiento técnico a seguir para cada una de las cuatro etapas del proyecto:

---

### 2.1 Etapa 1. Diseño de la arquitectura de software para los módulos de usuarios, inteligencia artificial y progreso continuo
*(Correspondiente al Objetivo Específico 1: Diseñar la arquitectura de software necesaria para soportar los módulos de usuarios, inteligencia artificial y progreso continuo)*

#### 1. Actividades que se realizarán:
* Especificación de requerimientos funcionales y no funcionales para la gestión de usuarios, interacción con modelos de lenguaje y seguimiento de progreso formativo.
* Diseño del diagrama Entidad-Relación (ERD) en PostgreSQL para modelar tablas relacionales: cuentas de usuarios, perfiles (con campos JSONB para metas e intereses), mallas curriculares, lecciones, intentos de minijuegos y registros de actividad.
* Estructuración del patrón de arquitectura **Monolito Modular** en el backend con FastAPI, organizando el sistema en capas desacopladas (`routes.py` → `services.py` → `repository.py`) para los módulos de `usuarios`, `ia`, `progreso` y `compartido`.
* Configuración del monorepo mediante Turborepo para sincronizar el cliente web (`apps/web`), el backend (`backend`) y los paquetes de tipos compartidos (`packages/shared`).
* Definición de contratos de API bajo el estándar OpenAPI (Swagger) y diagramación de flujos de interacción e interfaces de usuario preliminares (wireframes).

#### 2. Procedimientos o técnicas que se utilizarán:
* **Modelado Conceptual y Normalización Relacional:** Aplicación de reglas de tercera forma normal (3NF) y almacenamiento híbrido estructurado/semiestructurado con campos JSONB.
* **Diseño Arquitectónico en Capas (Separation of Concerns):** Aislamiento estricto entre lógica de presentación HTTP, reglas de negocio y persistencia de datos.
* **Diseño de Interfaces Centrado en el Usuario (UX/UI):** Bocetado de flujos ergonómicos en modo oscuro (*Dark Mode*) para maximizar la concentración en sesiones prolongadas.

#### 3. Herramientas, tecnologías o recursos necesarios:
* **Modelado y Diagramación:** Draw.io / Mermaid.js para diagramas de arquitectura y esquema relacional.
* **Gestión de Proyecto y Código:** Git, GitHub y Turborepo para control de versiones y orquestación del monorepo.
* **Virtualización Local:** Docker y Docker Compose para el despliegue del entorno integrado de desarrollo.

#### 4. Información que se requiere obtener o procesar:
* Parámetros de autenticación y atributos del perfil del estudiante (intereses, objetivos de aprendizaje, nivel inicial).
* Estructuras de datos relacionales necesarias para representar árboles de lecciones y avance modular.

#### 5. Producto o resultado esperado:
* Diagrama Entidad-Relación (ERD) y especificación formal de la arquitectura de software.
* Contratos de API estandarizados y esqueleto base del monorepo contenerizado con Docker Compose.

---

### 2.2 Etapa 2. Implementación de los algoritmos de inteligencia artificial para la generación de contenido didáctico, minijuegos dinámicos y tutoría conversacional
*(Correspondiente al Objetivo Específico 2: Implementar los algoritmos de inteligencia artificial para la generación de contenido didáctico, minijuegos dinámicos y tutoría conversacional)*

#### 1. Actividades que se realizarán:
* Integración del cliente HTTP asíncrono (`httpx`) para la conexión con la API unificada de OpenRouter, habilitando el consumo de modelos LLM (Gemini Flash, LLaMA 3.1, Nemotron).
* Implementación del generador de rutas curriculares: algoritmo que recibe tema, nivel y tiempo disponible, construyendo una malla modular estructurada mediante prompts de sistema optimizados.
* Desarrollo del motor generador de minijuegos adaptativos: formulación de prompts con salida estrictamente restringida a esquemas JSON para 4 dinámicas didácticas (emparejamiento de conceptos, ordenamiento secuencial, rellenar espacios y verdadero/falso).
* Construcción del servicio de tutoría pedagógica socrática conversacional, incorporando memoria de contexto de la lección y selector de cursos.
* Implementación de procesadores de menciones dinámicas (`@leccion_actual`, `@mis_errores`) para enriquecer el prompt del tutor con datos específicos del usuario en tiempo real.
* Configuración de validación estricta de esquemas de respuesta con Pydantic para blindar al backend contra salidas mal formateadas o alucinaciones sintácticas.

#### 2. Procedimientos o técnicas que se utilizarán:
* **Ingeniería de Prompts Avanzada (*Prompt Engineering*):** Empleo de técnicas de *Few-Shot Prompting* y *Chain-of-Thought* para guiar el razonamiento pedagógico del modelo.
* **Restricción de Esquemas JSON (*JSON Schema Enforcing*):** Validación estructural obligatoria previa a la persistencia en base de datos.
* **Conmutación Dinámica de Modelos (*Model Fallback*):** Mecanismo de contingencia entre modelos de OpenRouter para garantizar disponibilidad y optimización de costos.

#### 3. Herramientas, tecnologías o recursos necesarios:
* **Inteligencia Artificial:** OpenRouter API y modelos fundacionales accesibles.
* **Backend y Lenguajes:** Python 3.11+, FastAPI, `httpx`, Pydantic 2.9.
* **Persistencia Temporal y Control:** SQLAlchemy (AsyncIO) y variables de entorno para llaves de API.

#### 4. Información que se requiere obtener o procesar:
* Solicitudes de estudio del alumno (área de conocimiento, grado de profundidad, tiempo asignado).
* Errores cometidos en minijuegos y temario de la lección activa para contextualizar la conversación con el tutor.

#### 5. Producto o resultado esperado:
* Servicios funcionales del módulo `backend/modules/ia` capaces de generar dinámicamente rutas curriculares completas, contenido para los 4 minijuegos y el flujo conversacional del tutor contextual.

---

### 2.3 Etapa 3. Integración del sistema de gamificación y el componente de salas de estudio interactivas sincronizadas
*(Correspondiente al Objetivo Específico 3: Integrar el sistema de gamificación y el componente de salas de estudio interactivas sincronizadas)*

#### 1. Actividades que se realizarán:
* Desarrollo de la interfaz gráfica web en React 18, Vite y TypeScript, incorporando el mapa interactivo estilo Duolingo en serpentina horizontal con scroll asistido por mouse.
* Implementación de los 4 componentes desacoplados de minijuegos interactivos en el frontend (`EmparejadorGame`, `OrdenarGame`, `RellenarGame`, `VerdaderoFalsoGame`) con retroalimentación inmediata.
* Programación de la lógica de gamificación en el módulo `backend/modules/progreso`: cálculo y acreditación de puntos de experiencia (XP), contador de rachas diarias (*streaks*), tasas de precisión y desbloqueo progresivo de nodos en el mapa.
* Implementación del módulo de sesiones colaborativas (`backend/modules/sesiones`): configuración de WebSockets mediante `python-socketio` y Redis como broker de mensajes en memoria para gestión de salas.
* Creación de la vista social en frontend (`SocialView.tsx`) para la sincronización en tiempo real de salas de estudio grupales, visualización de compañeros conectados y estados activos.

#### 2. Procedimientos o técnicas que se utilizarán:
* **Mecánicas de Gamificación Educativa:** Refuerzo positivo inmediato a través de XP, incentivo de hábitos diarios mediante rachas y visualización de progreso.
* **Arquitectura Orientada a Eventos (*Event-Driven Architecture*):** Transmisión bidireccional y de baja latencia mediante eventos WebSocket tipados (`join_room`, `leave_room`, `study_tick`).
* **Diseño Reactivo Basado en Componentes Atómicos:** Modularidad de vistas y componentes con Tailwind CSS y control de estado reactivo mediante React Hooks.

#### 3. Herramientas, tecnologías o recursos necesarios:
* **Frontend:** React 18, TypeScript, Tailwind CSS, Lucide React, React Router DOM.
* **Comunicación en Tiempo Real y Caché:** WebSockets, Python Socket.IO, Redis 7 (contenedor Docker).
* **Persistencia de Progreso:** PostgreSQL 16 con migraciones Alembic.

#### 4. Información que se requiere obtener o procesar:
* Eventos de interacción del usuario (respuestas en minijuegos, tiempo dedicado, finalización de lección).
* Eventos de red en salas (conexión/desconexión de usuarios, identificador de sala, estado de presencia).

#### 5. Producto o resultado esperado:
* Módulo de gamificación totalmente integrado en el frontend y backend (mapa visual interactivo, minijuegos y recompensas de progreso).
* Componente de salas de estudio colaborativas sincronizadas en tiempo real mediante WebSockets y Redis.

---

### 2.4 Etapa 4. Validación del funcionamiento general de la plataforma y verificación de requerimientos
*(Correspondiente al Objetivo Específico 4: Validar el funcionamiento)*

#### 1. Actividades que se realizarán:
* Diseño y ejecución de casos de prueba unitarios para los módulos de autenticación, generación de tokens JWT y persistencia en base de datos.
* Pruebas de integración sobre los endpoints de IA: verificación de que el 100% de las respuestas generadas por OpenRouter se apeguen al esquema JSON y sean consumibles por los minijuegos.
* Pruebas funcionales de interfaz de usuario en el frontend: validación de los flujos completos de creación de ruta, navegación en mapa horizontal, resolución de minijuegos y consultas al tutor con menciones `@`.
* Pruebas de concurrencia y estabilidad de WebSockets: simulación de múltiples conexiones simultáneas a salas de estudio con Redis para medir latencia y gestión de desconexiones.
* Registro estructurado de métricas de rendimiento, tiempos de respuesta de la API y tasa de cumplimiento de los requerimientos funcionales.

#### 2. Procedimientos o técnicas que se utilizarán:
* **Pruebas Automatizadas Unitarias y Asíncronas:** Empleo de `pytest` y `pytest-asyncio` en el backend.
* **Pruebas de Integración y Componentes Frontend:** Uso de `vitest` y validación de renderizado en navegador con herramientas de desarrollo (DevTools).
* **Inspección de Tráfico y Tiempos de Respuesta:** Medición de latencia de inferencia de modelos LLM y tiempos de respuesta HTTP/WebSocket.

#### 3. Herramientas, tecnologías o recursos necesarios:
* **Entornos de Prueba:** Pytest, Pytest-AsyncIO, Vitest.
* **Herramientas de Diagnóstico:** Navegadores web (Network / Console DevTools), Docker Logs, PgAdmin 4.

#### 4. Información que se requiere obtener o procesar:
* Tiempos de respuesta de endpoints de IA y backend (en milisegundos).
* Códigos de respuesta HTTP, consistencia de datos en PostgreSQL y tasas de acierto en validaciones de esquema Pydantic.

#### 5. Producto o resultado esperado:
* Batería de pruebas automatizadas ejecutadas y reporte estructurado de verificación técnica que valide el funcionamiento integral de la solución (fundamento directo para el análisis del Capítulo 4).

---

## 3. Matriz de Síntesis del Procedimiento de Desarrollo

La siguiente tabla resume la relación directa entre cada etapa metodológica, el objetivo específico que atiende, las herramientas empleadas y el producto entregable generado:

### Tabla 3.1: Matriz de correspondencia entre Objetivos Específicos, Etapas y Productos

| Etapa Metodológica | Objetivo Específico Vinculado | Herramientas y Tecnologías Clave | Procedimientos / Técnicas | Producto Esperado |
| :--- | :--- | :--- | :--- | :--- |
| **Etapa 1:** Arquitectura de Software | OE1: Diseñar la arquitectura de software para usuarios, IA y progreso continuo | Draw.io, Mermaid, Turborepo, Git, Docker Compose, PostgreSQL | Modelado relacional normalizado (3NF + JSONB), Monolito Modular en capas, wireframing UX/UI | ERD validado, contratos OpenAPI y estructura monorepo contenerizada |
| **Etapa 2:** Algoritmos de IA y Contenido | OE2: Implementar algoritmos de IA para contenido, minijuegos y tutoría | OpenRouter API (Gemini, LLaMA), FastAPI, HTTPX, Pydantic | *Few-Shot Prompting*, *JSON Schema Enforcing*, inyección contextual `@` | Módulo de IA funcional generador de rutas, 4 dinámicas de minijuegos y tutor conversacional |
| **Etapa 3:** Gamificación y Salas en Vivo | OE3: Integrar sistema de gamificación y salas de estudio sincronizadas | React 18, TypeScript, Tailwind CSS, WebSockets, Python Socket.IO, Redis | Gamificación (XP, rachas), mapa interactivo en serpentina, arquitectura orientada a eventos | Frontend gamificado con 4 minijuegos y componente de salas de estudio en vivo |
| **Etapa 4:** Validación del Funcionamiento | OE4: Validar el funcionamiento | Pytest, Pytest-AsyncIO, Vitest, Docker Logs, Browser DevTools | Pruebas unitarias, pruebas de integración de IA, validación E2E y análisis de latencia | Batería de pruebas ejecutada y reporte de validación técnica integral |

---

## 4. Consideraciones generales del capítulo

Para el desarrollo formal y académico de este capítulo, se observan las siguientes directrices:

1. **Alineación con los Objetivos Específicos:** La metodología mantiene una correspondencia biunívoca con los cuatro objetivos planteados, asegurando que cada actividad planificada contribuya directamente a una meta concreta del proyecto.
2. **Carácter Procedimental:** Este capítulo se centra exclusivamente en explicar **cómo se desarrollará la solución**, las técnicas aplicadas y las herramientas utilizadas, absteniéndose de presentar resultados finales o evaluaciones definitivas, las cuales forman el cuerpo del **Capítulo 4 (Resultados y Discusión)**.
3. **Consistencia Tecnológica:** Todas las herramientas y librerías citadas (FastAPI, React, PostgreSQL/Supabase, Redis, Socket.IO, OpenRouter) guardan coherencia con la fundamentación tecnológica expuesta en el Capítulo 2.
