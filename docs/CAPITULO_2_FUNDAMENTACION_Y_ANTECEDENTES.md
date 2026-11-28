# Capítulo 2: Fundamentación y Antecedentes del Proyecto

---

## 1.1 Antecedentes del proyecto

El desarrollo de plataformas educativas asistidas por computadora ha evolucionado notablemente durante la última década, transitando desde repositorios rígidos de contenidos estáticos hacia entornos de aprendizaje interactivos, gamificados y adaptativos. Para sustentar la propuesta de **Adaptative Master (EstudiLabAi)**, se investigaron proyectos, plataformas y antecedentes clave que abordan de manera directa la didáctica digital, la motivación del usuario y la asistencia inteligente al estudiante.

### 1. Duolingo (Duolingo Inc., 2012)
* **Propósito y enfoque:** Plataforma orientada a la adquisición de segundas lenguas mediante microaprendizaje interactivo (*micro-learning*) y mecánicas de juego (*gamification*).
* **Tecnologías y didáctica:** Arquitectura distribuida en la nube con algoritmos de repetición espaciada (*Spaced Repetition Systems* - SRS) y árboles de habilidades visuales estructurados por niveles progresivos.
* **Resultados relevantes:** Ha demostrado que fragmentar el contenido en sesiones de 5 a 10 minutos combinadas con retroalimentación inmediata, contadores de rachas diarias y clasificaciones semanales disminuye drásticamente la tasa de deserción estudiantil [1].
* **Aporte como referencia:** Provee el modelo pedagógico y visual para el **mapa de progreso en serpentina** y la estructura de recompensas. No obstante, su limitación estructural radica en que sus lecciones son estáticas y restringidas exclusivamente a la enseñanza de idiomas.

### 2. Khan Academy y Khanmigo (Khan Academy, 2023)
* **Propósito y enfoque:** Organización educativa sin fines de lucro que recientemente integró a **Khanmigo**, un tutor conversacional pedagógico basado en Modelos de Lenguaje Grande (LLMs) desarrollado en colaboración con OpenAI [2].
* **Tecnologías y didáctica:** Arquitectura web a gran escala conectada mediante APIs a modelos fundacionales, programados con técnicas de *Prompt Engineering* socrático para guiar al estudiante sin entregarle la respuesta directa.
* **Resultados relevantes:** Se evidenció una mejora sustancial en la resolución de problemas matemáticos y de ciencias cuando el estudiante cuenta con retroalimentación contextual instantánea adaptada al ejercicio que está resolviendo en pantalla.
* **Aporte como referencia:** Establece las bases operativas de un **tutor con contexto activo**. Sin embargo, Khanmigo está restringido por un modelo de suscripción de pago mensual y carece de espacios de estudio colaborativo o minijuegos adaptativos fuera de su currículo pregrabado.

### 3. Hacker X (Hacker X Team, 2020)
* **Propósito y enfoque:** Aplicación móvil especializada en la formación paso a paso en ciberseguridad, pruebas de penetración y hacking ético [3].
* **Tecnologías y didáctica:** Aplicación móvil con interfaz moderna en modo oscuro, dividida en módulos secuenciales breves con ejemplos prácticos y cuestionarios de autoevaluación.
* **Resultados relevantes:** Logró democratizar un tema técnico de alta complejidad gracias a un diseño sin distracciones y una ruta clara de aprendizaje paso a paso.
* **Aporte como referencia:** Fue el detonante inicial e inspiración para este proyecto, demostrando que áreas altamente técnicas pueden enseñarse de manera progresiva y didáctica. Su principal limitación es su naturaleza estrictamente monotemática (solo ciberseguridad), abriendo la oportunidad para **Adaptative Master** de generalizar este esquema a cualquier rama del conocimiento asistida por IA.

---

## 1.2 Análisis de soluciones existentes

A partir de los antecedentes identificados, se evaluaron formalmente las soluciones más representativas del mercado frente a los requerimientos de flexibilidad, multidisciplina y aprendizaje colaborativo.

### Tabla 1.1: Comparativa de soluciones existentes frente a Adaptative Master

| Solución | Principales Características | Tecnologías Clave | Ventajas | Limitaciones | Necesidades no atendidas / Aporte de Adaptative Master |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Duolingo** | Microlecciones interactivas, gamificación (rachas, XP, ligas) y árbol de habilidades. | Web / Móvil, Python, AWS, algoritmos SRS propietarios. | Formato corto y dinámico que maximiza la retención; alta adherencia por gamificación [1]. | Exclusivo para idiomas; no permite personalizar rutas para materias técnicas o crear cursos bajo demanda. | **Extensión multidisciplinaria:** Aplica el formato visual de serpentina y mecánicas de juego a cualquier materia solicitada por el alumno mediante IA. |
| **Khan Academy (Khanmigo)** | Biblioteca de lecciones en video con tutor socrático inteligente con contexto del contenido. | Plataforma web escalable, APIs de OpenAI (GPT-4), React. | Tutor con alta precisión contextual que guía paso a paso sin resolver los ejercicios por el alumno [2]. | Acceso de pago mensual; currículo cerrado y pregrabado; sin herramientas de estudio social en vivo. | **Accesibilidad y estudio colaborativo:** Incorpora un tutor conversacional accesible mediante modelos optimizados y salas de estudio colaborativas en tiempo real. |
| **Hacker X** | Rutas estructuradas y secuenciales enfocadas en hacking ético y ciberseguridad. | App móvil nativa/híbrida, contenido interactivo guiado. | Ruta directa, sin distracciones, ideal para autoestudio guiado paso a paso [3]. | Monotemático; no permite adaptar el ritmo ni generar nuevos temas dinámicamente. | **Universalidad asistida por IA:** Permite al usuario generar dinámicamente cualquier malla curricular adaptada a su nivel y disponibilidad temporal. |
| **Adaptative Master** *(Propuesta)* | Generación dinámica de rutas curriculares con IA, tutor contextual interactivo, minijuegos adaptativos y salas de estudio en vivo. | React, TypeScript, FastAPI, PostgreSQL (Supabase), WebSockets, OpenRouter (LLMs). | Solución integral que combina personalización por IA, interactividad gamificada, soporte colaborativo y bajo costo operativo. | Requiere conexión a Internet para inferencia de modelos de IA y establecimiento de masa crítica para el modo social. | **Propuesta superadora:** Plataforma modular que adapta el camino a la medida del usuario y utiliza la comunidad y el juego para asegurar la constancia. |

---

## 1.3 Fundamentos teóricos y conceptos relacionados

Para sustentar el diseño y desarrollo de **Adaptative Master**, se consideran los siguientes fundamentos teóricos e informáticos:

### 1.3.1 Aprendizaje Adaptativo (*Adaptive Learning*)
El aprendizaje adaptativo es una metodología pedagógica asistida por tecnología que ajusta el contenido, la dificultad y las rutas de aprendizaje de acuerdo con las necesidades, conocimientos previos y velocidad de asimilación de cada estudiante [4]. En lugar de un temario rígido, el sistema evalúa el progreso y desempeño continuo para remodelar el contenido didáctico.

### 1.3.2 Gamificación en Entornos Educativos
Definida como la aplicación de dinámicas y elementos de diseño de juegos en contextos no lúdicos [5]. En este proyecto se aplican formalmente:
* **Puntos de Experiencia (XP):** Refuerzo positivo inmediato tras la conclusión de actividades.
* **Rachas diarias (*Streaks*):** Mecanismo de persistencia conductual para formar hábitos de estudio consistentes.
* **Minijuegos Evaluativos:** Evaluación formativa basada en retos cognitivos activos (emparejamiento, ordenación, completado y discriminación de verdad/falsedad).

### 1.3.3 Arquitectura Monolítica Modular
Es un patrón de diseño arquitectónico de software en el cual todo el sistema se despliega en una única base de código pero se divide internamente en módulos funcionales aislados y de alta cohesión (por ejemplo: `usuarios`, `ia`, `progreso`, `sesiones`) [6]. Cada módulo encapsula sus propias capas de enrutamiento (`routes.py`), lógica de negocio (`services.py`) y persistencia (`repository.py`), facilitando el mantenimiento, pruebas unitarias y una futura transición hacia microservicios sin la complejidad prematura de una infraestructura distribuida.

### 1.3.4 Modelos de Lenguaje Grande (LLMs) e Ingeniería de Prompts
Los Modelos de Lenguaje Grande basados en arquitecturas *Transformer* procesan y generan texto con alto nivel de coherencia contextual. Mediante la **Ingeniería de Prompts (*Prompt Engineering*)**, se configuran instrucciones de sistema (*system prompts*) con restricciones de formato JSON estricto para estructurar las rutas de estudio, los minijuegos adaptativos y las respuestas socráticas del tutor sin intervención humana manual [7].

### 1.3.5 Comunicación Bidireccional en Tiempo Real (WebSockets)
Protocolo de red sobre TCP que establece un canal de comunicación persistente y dúplex entre el cliente y el servidor. Resulta fundamental para coordinar salas de estudio colaborativas en vivo, sincronización de estados y presencia de usuarios sin incurrir en la sobrecarga (*overhead*) de peticiones HTTP recurrentes (*polling*) [8].

### 1.3.6 Persistencia Asíncrona en Bases de Datos Relacionales
El almacenamiento de perfiles de usuario, avance modular y relaciones de entidades requiere integridad referencial estricta mediante el modelo relacional (SQL). La persistencia se opera de forma asíncrona mediante I/O no bloqueante (`asyncpg` y SQLAlchemy), permitiendo atender concurrentemente múltiples solicitudes de lectura y escritura sin degradar los tiempos de respuesta del servidor [6].

---

## 1.4 Tecnologías y herramientas relacionadas

A continuación se describen las tecnologías y herramientas seleccionadas para la construcción del sistema:

### 1. FastAPI (Python 3.11+)
* **¿Qué es?:** Framework web moderno de alto rendimiento diseñado para construir APIs REST en Python basadas en estándares abiertos (OpenAPI y JSON Schema) [6].
* **Características:** Soporte nativo para asincronismo (`async`/`await`), validación automática de datos mediante Pydantic y documentación interactiva autogenerada (Swagger UI).
* **Pertinencia:** Permite gestionar la lógica del backend de manera veloz, procesando concurrentemente llamadas externas a modelos de IA y operaciones en base de datos.

### 2. TypeScript y React 18 (Vite)
* **¿Qué es?:** TypeScript es un superconjunto tipado de JavaScript; React 18 es una biblioteca declarativa basada en componentes para interfaces de usuario, optimizada con el empaquetador Vite.
* **Características:** Tipado estricto en tiempo de compilación, Virtual DOM eficiente, modularidad de interfaces y soporte de renderizado condicional rápido.
* **Pertinencia:** Proporciona una interfaz web reactiva, fluida y escalable para renderizar el mapa de avance en serpentina, los minijuegos y el chat con el tutor.

### 3. Tailwind CSS
* **¿Qué es?:** Framework CSS de clases de utilidad de bajo nivel.
* **Características:** Permite estilizar componentes directamente en el código de vista, garantizando coherencia visual, soporte nativo de modo oscuro (*Dark Mode*) y diseño responsivo sin escribir hojas de estilo redundantes.
* **Pertinencia:** Brinda la estética oscura inmersiva que incrementa la concentración del estudiante durante sesiones prolongadas.

### 4. PostgreSQL con Supabase
* **¿Qué es?:** PostgreSQL es un sistema de gestión de bases de datos relacional y robusto; Supabase ofrece infraestructura en la nube optimizada para PostgreSQL.
* **Características:** Cumplimiento ACID completo, soporte nativo de campos JSONB (para almacenar metas, preferencias y configuraciones dinámicas) y alta disponibilidad.
* **Pertinencia:** Asegura el almacenamiento confiable y estructurado del progreso del estudiante, credenciales, historiales de lecciones y sesiones de estudio.

### 5. WebSockets y Python Socket.IO
* **¿Qué es?:** Protocolo y biblioteca para comunicación bidireccional basada en eventos.
* **Características:** Baja latencia, reconexión automática y soporte de salas (*rooms*) y canales temáticos.
* **Pertinencia:** Es el motor del módulo social de **Adaptative Master**, permitiendo a los usuarios unirse a salas temáticas y estudiar simultáneamente en tiempo real.

### 6. OpenRouter API (Pasarela Multimodelo de IA)
* **¿Qué es?:** Plataforma unificada que brinda una interfaz homogénea tipo OpenAI para consumir diversos Modelos de Lenguaje Grande (LLMs) comerciales y de código abierto [7].
* **Características:** Acceso a modelos avanzados y de uso gratuito (ej. Gemini Flash, LLaMA 3.1, Nemotron), balanceo de carga, conmutación por error (*fallback*) y control detallado de tokens.
* **Pertinencia:** Permite generar dinámicamente el contenido curricular y sustentar el tutor inteligente sin atar la arquitectura a un único proveedor cerrado, optimizando costos y garantizando disponibilidad continua.

---

## 1.5 Desarrollo de la propuesta

### Oportunidad identificada
El análisis de los antecedentes reveló una brecha evidente en las soluciones actuales: las plataformas con gamificación comprobada y alta retención (como Duolingo) se limitan casi exclusivamente a idiomas; los entornos técnicos guiados (como Hacker X) son monotemáticos y rígidos; y las plataformas que integran IA avanzada (como Khan Academy con Khanmigo) presentan barreras de pago y carecen de dinámicas sociales colaborativas integradas.

Existe, por tanto, la oportunidad de diseñar **Adaptative Master**, una plataforma unificada que integre:
1. **Universalidad temática:** El estudiante puede aprender cualquier disciplina técnica o teórica creando su ruta con un Asistente Wizard inteligente.
2. **Didáctica activa:** Transformación de la teoría generada por IA en 4 tipos de minijuegos adaptativos en lugar de cuestionarios monótonos.
3. **Tutor conversacional con contexto granular:** Uso de comandos `@` para resolver dudas específicas de la lección activa o de errores previos.
4. **Comunidad y estudio colaborativo:** Salas grupales en tiempo real para combatir el aislamiento típico del aprendizaje autodidacta en línea.

### Pertinencia del proyecto
El desarrollo del proyecto es pertinente y viable porque aprovecha modelos fundacionales accesibles a través de OpenRouter, minimizando los costos de inferencia y democratizando el acceso a una educación personalizada y de alta calidad mediante tecnologías web modernas, abiertas y mantenibles.

---

## 1.6 Referencias bibliográficas (Formato IEEE)

* [1] L. von Ahn and S. Hacker, "Duolingo: Learn a Language for Free," *Proceedings of the SIGCHI Conference on Human Factors in Computing Systems*, Duolingo Inc., Pittsburgh, PA, 2012.
* [2] Khan Academy, "Khanmigo: AI-powered teaching and learning assistant," Khan Academy Technical Documentation, 2023. [En línea]. Disponible en: https://www.khanacademy.org/khanmigo
* [3] Hacker X Organization, "Hacker X: Cybersecurity, Ethical Hacking and Penetration Testing Interactive Courses," Mobile App Platform Documentation, 2020.
* [4] P. Brusilovsky and M. T. Maybury, "From adaptive hypermedia to the adaptive web," *Communications of the ACM*, vol. 45, no. 5, pp. 30–33, May 2002.
* [5] S. Deterding, D. Dixon, R. Khaled, and L. Nacke, "From game design elements to gamefulness: defining 'gamification'," in *Proceedings of the 15th International Academic MindTrek Conference: Envisioning Future Media Environments*, Tampere, Finland, 2011, pp. 9–15.
* [6] S. Tiarks and FastAPI Contributors, "FastAPI: Modern, Fast (High-Performance) Web Framework for Building APIs with Python," 2020. [En línea]. Disponible en: https://fastapi.tiangolo.com/
* [7] OpenRouter, "OpenRouter API Documentation: Unified Interface for Large Language Models," 2024. [En línea]. Disponible en: https://openrouter.ai/docs
* [8] I. Fette and A. Melnikov, "The WebSocket Protocol," RFC 6455, Internet Engineering Task Force (IETF), Dec. 2011. [En línea]. Disponible en: https://www.rfc-editor.org/rfc/rfc6455

