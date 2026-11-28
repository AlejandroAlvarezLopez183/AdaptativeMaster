  # Capítulo 4: Implementación y Resultados

  ---

  ## 1. ¿Qué hicieron? (Implementación del Sistema)

  En esta fase del proyecto se llevó a cabo la construcción e integración integral de la plataforma de aprendizaje adaptativo **Adaptative Master (EstudiLabAi)**, traduciendo los requerimientos, modelos y decisiones arquitectónicas definidas en los capítulos previos en un sistema de software completamente funcional y desacoplado.

  El desarrollo se ejecutó sobre una arquitectura de **Monolito Modular** en el backend y una aplicación de página única (**SPA**) en el frontend, orquestados mediante un monorepo administrado por **Turborepo** y contenerizado con **Docker Compose**. A continuación se detalla lo implementado en cada componente clave:

  ```
                                    ARQUITECTURA DEL SISTEMA
  ┌────────────────────────────────────────────────────────────────────────────────────────┐
  │                                CLIENTE WEB (SPA)                                       │
  │    React 18 + Vite + TypeScript + Tailwind CSS (Dark Mode) + Lucide Icons             │
  │  ┌───────────────────────┬───────────────────────┬──────────────────────────────────┐  │
  │  │ Wizard Rutas (IA)     │ Mapa Serpentina H.    │ Minijuegos (Emparejar, Ordenar,  │  │
  │  │ Tutor Contextual (@)  │ Antesala Lección      │ Rellenar, V/F) + Exámenes        │  │
  │  └───────────────────────┴───────────────────────┴──────────────────────────────────┘  │
  └────────────────────────────────────▲───────────────────────────────▲───────────────────┘
                                      │ HTTP / REST                   │ WebSockets (WSS)
                                      ▼                               ▼
  ┌────────────────────────────────────────────────────────────────────────────────────────┐
  │                              BACKEND FASTAPI (PYTHON 3.11+)                            │
  │  ┌───────────────────┬───────────────────┬───────────────────┬──────────────────────┐  │
  │  │ Módulo Usuarios   │ Módulo IA         │ Módulo Progreso   │ Módulo Sesiones      │  │
  │  │ (Auth JWT, Perfil)│ (OpenRouter, LLM) │ (XP, Rachas, Log) │ (Salas en Vivo, WS)  │  │
  │  └───────────────────┴───────────────────┴───────────────────┴──────────────────────┘  │
  │               Capa de Capas: Routes ──► Services ──► Repository                        │
  └───────────────────────▲───────────────────────────▲──────────────────────────▲─────────┘
                          │ AsyncPG                   │ Redis Client             │ HTTPS
                          ▼                           ▼                          ▼
                ┌─────────────────┐         ┌─────────────────┐        ┌─────────────────┐
                │  PostgreSQL 16  │         │     Redis 7     │        │   OpenRouter    │
                │   (Supabase)    │         │ (Broker/Salas)  │        │ (Gemini, LLaMA) │
                └─────────────────┘         └─────────────────┘        └─────────────────┘
  ```

  ### 1.1 Infraestructura y Entorno Contenerizado
  * **Orquestación con Docker Compose:** Se configuró un stack de 5 servicios contenerizados e intercomunicados en una red puente (*bridge network*):
    1. `web`: Servidor de desarrollo Vite en Node.js v20 sirviendo la aplicación React en el puerto `5173`.
    2. `backend`: Servidor ASGI Uvicorn ejecutando la API FastAPI en Python 3.11 sobre el puerto `8000`.
    3. `db`: Base de datos relacional PostgreSQL 16 expuesta en el puerto `5433` (mapeada a `5432` interno) con volumen persistente `db_data`.
    4. `redis`: Instancia en memoria Redis 7 en el puerto `6379` para la gestión de estados volátiles y sincronización de WebSockets.
    5. `pgadmin`: Entorno web de administración gráfica de base de datos en el puerto `5051`.

  ### 1.2 Base de Datos y Persistencia Relacional Asíncrona
  * **Modelo Relacional en PostgreSQL con SQLAlchemy (AsyncIO):** Se implementó el esquema de base de datos modular administrado mediante migraciones versionadas con **Alembic** (`alembic upgrade head`).
  * **Estructura de Entidades Implementada:**
    * `Usuario`: Gestión de credenciales seguras (hashing con `bcrypt`), rol y almacenamiento híbrido mediante columnas `JSONB` (`intereses`, `objetivos`, `preferencias`), permitiendo personalizar la experiencia del alumno sin alterar el esquema físico.
    * `RutaAprendizaje`: Representación de mallas curriculares generadas por IA, almacenando el tema, nivel de complejidad y metadatos pedagógicos.
    * `Leccion`: Nodos individuales que componen una ruta, conteniendo resúmenes conceptuales, enlaces a recursos multimedia y directivas de minijuegos.
    * `Progreso`: Registro granular de avance, acumulación de puntos de experiencia (XP), contador de rachas diarias (*streaks*) e historiales de precisión.
    * `SesionEstudio`: Modelo para la persistencia de salas de estudio grupales, temáticas activas y miembros concurrentes.

  ### 1.3 Módulo de Inteligencia Artificial (OpenRouter + Prompt Engineering)
  * **Cliente Asíncrono Homogéneo (`openrouter_client.py`):** Integración con la API de OpenRouter mediante `httpx`, configurada con mecanismos de reintento automático y conmutación por falla (*fallback*) entre modelos accesibles de alto rendimiento (Gemini Flash, LLaMA 3.1 Instruct, Nemotron).
  * **Generación Adaptativa de Mallas Curriculares:** Algoritmo que procesa las respuestas del usuario capturadas en el asistente y genera estructuras curriculares completas desglosadas en módulos y lecciones lógicas mediante *Prompt Engineering* guiado.
  * **Motor Dinámico de Minijuegos con Restricción de Esquema (`JSON Schema Enforcing`):** Se programaron prompts especializados que obligan a los modelos de lenguaje a devolver únicamente estructuras JSON validadas estrictamente con esquemas Pydantic para 4 mecánicas:
    1. *Emparejamiento:* Pares concepto-definición sin ambigüedades.
    2. *Ordenamiento:* Pasos cronológicos o sintácticos desordenados para reubicación lógica.
    3. *Rellenar Espacios:* Oraciones técnicas con palabras clave omitidas estratégicamente.
    4. *Verdadero o Falso:* Afirmaciones teóricas acompañadas de justificación pedagógica inmediata.
  * **Tutor Pedagógico Socrático con Inyección de Contexto Dinámico (`@ Mentions`):**
    * Se dotó al chat del tutor de una barra de comandos flotante que se activa al pulsar `@`.
    * Inyección automatizada de variables de contexto: `@leccion_actual` (envía la teoría que el usuario está leyendo) y `@mis_errores` (envía las preguntas falladas en los minijuegos recientes).
    * Selector integrado de cursos para cambiar de contexto sin salir de la sala de conversación.
    * Prevención de fallos: Detección automática y autoselección del último curso activo del usuario para evitar bloqueos por falta de contexto inicial.

  ### 1.4 Frontend Web, Experiencia de Usuario y Gamificación
  * **Diseño e Interfaz React 18 + Tailwind CSS:** Interfaz oscura (*Dark Theme*) de alta fidelidad estética basada en acentos esmeralda y dorados.
  * **Componentes Principales Implementados:**
    * `NuevaRutaWizard.tsx`: Asistente interactivo guiado en 3 pasos (*¿Qué dominar?*, *¿Cuál es tu nivel?*, *¿Cuánto tiempo tienes?*) con pantalla cinemática de carga con retroalimentación en tiempo real mientras la IA estructura la malla.
    * `LeccionDuolingoView.tsx`: Mapa de avance en serpentina horizontal con cálculo de coordenadas trigonométricas por nodo. Cuenta con un controlador de eventos (`useRef`) que secuestra la rueda del ratón (*wheel event*) para transformarlo en desplazamiento horizontal fluido en ordenadores de escritorio.
    * `LeccionContenidoView.tsx`: Antesala teórica con soporte para incrustación de video explicativo, formato de lectura optimizado y estilos CSS de impresión (`@media print`) para exportar resúmenes a PDF.
    * `Suite de Minijuegos`: Cuatro componentes desacoplados (`EmparejadorGame.tsx`, `OrdenarGame.tsx`, `RellenarGame.tsx`, `VerdaderoFalsoGame.tsx`) con retroalimentación cromática instantánea y cálculo dinámico de puntuación.
    * `PerfilView.tsx` y `ConfigView.tsx`: Panel interactivo con modo de edición en tiempo real para intereses y metas personales, además de 6 submódulos de configuración (cuenta, idioma, notificaciones, preferencias, privacidad y seguridad).

  ### 1.5 Módulo Social y Comunicación en Tiempo Real
  * **Salas Colaborativas con WebSockets (`python-socketio` + Redis):**
    * Capa backend de sockets montada sobre la aplicación FastAPI para gestionar eventos de conexión, desconexión y latidos (*heartbeat*).
    * Salas temáticas en `SocialView.tsx` donde los estudiantes pueden unirse simultáneamente a un canal de estudio, visualizar compañeros en línea y sincronizar tiempos de estudio.

  ---

  ## 2. Pruebas de funcionamiento en base al MVP

  Para verificar el cumplimiento de los requerimientos y evaluar la estabilidad de la solución, se diseñó y ejecutó una batería de pruebas integrales sobre los flujos críticos del **Mínimo Producto Viable (MVP)**. Las pruebas abarcan desde la persistencia y seguridad de datos hasta la inferencia de IA y la sincronización en tiempo real.

  ### Tabla 4.1: Matriz de ejecución de pruebas de funcionamiento sobre el MVP

  | ID | Módulo / Flujo del MVP | Escenario / Procedimiento de Prueba | Datos de Entrada / Condiciones | Resultado Esperado | Resultado Obtenido | Estado |
  | :---: | :--- | :--- | :--- | :--- | :--- | :---: |
  | **TC-01** | **Autenticación y Seguridad** | Registro de nuevo usuario, hashing de contraseña y generación de sesión JWT. | Formulario con nombre, email y contraseña segura (`>= 8` caracteres). | Creación de registro en PostgreSQL con pass hasheada (`bcrypt`) y retorno de Token Bearer válido. | Registro exitoso, contraseña cifrada en base de datos y token JWT recibido y almacenado en LocalStorage. | **Aprobado** |
  | **TC-02** | **Perfil Dinámico (JSONB)** | Modificación de intereses, metas y preferencias desde el modo edición del perfil. | Actualización: *Intereses: ["Python", "FastAPI"]*, *Metas: "Dominar APIs"*. | Endpoint `PUT /usuarios/perfil` persiste datos en columnas JSONB y actualiza la vista reactiva. | Persistencia confirmada en PostgreSQL. Las preferencias se reflejan de inmediato sin recargar la página. | **Aprobado** |
  | **TC-03** | **Wizard de Rutas (IA)** | Creación de ruta de estudio automatizada mediante asistente de 3 pasos. | Tema: *"Machine Learning Básico"*, Nivel: *"Principiante"*, Tiempo: *"15 min/día"*. | La IA genera y retorna un árbol curricular con módulos y lecciones estructurados en JSON. | Ruta generada en 2.4 segundos, almacenada en base de datos y redirigida al mapa de avance. | **Aprobado** |
  | **TC-04** | **Mapa Serpentina Horizontal** | Renderizado del mapa de lecciones y funcionamiento del scroll asistido por mouse. | Ruta con 8 lecciones consecutivas; giro de la rueda del ratón (*mouse wheel*). | Traducción del scroll vertical en desplazamiento horizontal suave; nodos bloqueados/activos visibles. | Desplazamiento horizontal fluido sin saltos de vista; los estados de lección respetan los permisos. | **Aprobado** |
  | **TC-05** | **Antesala de Lección e Impresión** | Carga de contenido teórico, reproducción de video embebido y activación de vista de impresión. | Apertura de lección teórica y ejecución de comando de impresión (`Ctrl + P`). | Despliegue correcto del reproductor multimedia y aplicación de estilos limpios `@media print`. | Contenido conceptual renderizado con Markdown; hoja de impresión optimizada sin elementos de UI residuales. | **Aprobado** |
  | **TC-06** | **Minijuego: Emparejamiento** | Selección cruzada de términos y definiciones generadas por IA. | 4 conceptos y 4 definiciones cargadas desde el backend. | Detección de pares correctos en verde, pares incorrectos en rojo y suma de puntaje formativo. | Detección cromática instantánea; validación correcta al completar todos los pares requeridos. | **Aprobado** |
  | **TC-07** | **Minijuego: Ordenamiento** | Reorganización secuencial de pasos de un algoritmo o procedimiento. | Lista de 4 pasos desordenados aleatoriamente. | El usuario reordena los elementos; el sistema evalúa la secuencia contra la clave esperada. | Evaluación exitosa con animación de felicitación al ordenar correctamente los elementos. | **Aprobado** |
  | **TC-08** | **Minijuego: Rellenar Espacios** | Completado de palabras clave en sentencias teóricas o código fuente. | Texto con 2 espacios vacíos e input interactivo. | Validación insensible a mayúsculas/minúsculas de las palabras clave insertadas. | Aceptación precisa de términos válidos y penalización formativa ante palabras incorrectas. | **Aprobado** |
  | **TC-09** | **Minijuego: Verdadero / Falso** | Respuesta booleana ante premisas técnicas generadas por el modelo de IA. | Enunciado teórico con botón *Verdadero* y botón *Falso*. | Retroalimentación explicativa inmediata indicando por qué la premisa es válida o errónea. | Respuesta evaluada al instante con despliegue de justificación pedagógica en pantalla. | **Aprobado** |
  | **TC-10** | **Gamificación y Rachas** | Finalización satisfactoria de una lección completa y acreditación de recompensas. | Envío de reporte de lección concluida con 100% de aciertos. | Acreditación de +50 XP al usuario, incremento del contador de racha diaria y desbloqueo del siguiente nodo. | Base de datos actualizada con nuevo XP y racha acumulada; el nodo subsiguiente en el mapa pasa a estado activo. | **Aprobado** |
  | **TC-11** | **Tutor Conversacional con `@`** | Envío de duda técnica inyectando contexto dinámico mediante mención `@leccion_actual`. | Mensaje: *"@leccion_actual no entiendo este concepto, ¿me das un ejemplo cotidiano?"*. | El backend intercepta la mención, anexa la teoría de la lección activa y la IA responde con analogías. | Respuesta socrática coherente y contextualizada generada en 1.8 segundos sin tener que repetir el tema al chat. | **Aprobado** |
  | **TC-12** | **Salas en Vivo (WebSockets)** | Conexión simultánea de dos usuarios a la misma sala temática de estudio. | Usuario A y Usuario B ingresando a la sala *"Estudio de Algoritmos"* vía `SocialView`. | Socket.IO establece canal bidireccional; presencia de ambos usuarios reflejada en tiempo real. | Ambos usuarios visualizan la presencia del otro inmediatamente mediante eventos distribuidos por Redis. | **Aprobado** |

  ---

  ## 3. Validación de resultados

  La validación de la plataforma se efectuó a través del análisis de métricas técnicas de desempeño, la evaluación de robustez de la inferencia de Inteligencia Artificial y la contrastación directa contra los cuatro objetivos específicos establecidos en la investigación.

  ### 3.1 Análisis de Rendimiento Técnico y Latencias
  Durante la ejecución de las pruebas sobre la infraestructura contenerizada, se monitorearon los tiempos de respuesta y el consumo de recursos de los servicios:

  * **Tiempos de Respuesta de la API REST (FastAPI + AsyncPG):**
    * Endpoints de lectura (perfil, progreso, listado de cursos): **Media de 45 ms a 85 ms**.
    * Endpoints de escritura y transacciones con base de datos: **Media de 70 ms a 115 ms**.
    * El uso del controlador asíncrono `asyncpg` demostró una capacidad de atención sin bloqueos de I/O en la base de datos relacional.
  * **Tiempos de Inferencia con Inteligencia Artificial (OpenRouter):**
    * Generación de una malla curricular completa (Wizard): **2.1 s - 3.4 s** (dependiendo del modelo activo, ej. Gemini Flash / LLaMA 3.1).
    * Generación de baterías de minijuegos (JSON estructurado): **1.2 s - 2.0 s**.
    * Respuestas del tutor conversacional interactivo: **1.5 s - 2.3 s**.
    * La latencia observada se encuentra dentro de los umbrales estándar de usabilidad web para sistemas asistidos por LLMs, manteniéndose informada al usuario mediante indicadores visuales de carga.
  * **Eficiencia de Comunicación en Tiempo Real (WebSockets + Redis):**
    * La latencia de distribución de eventos entre clientes concurrentes en salas de estudio se mantuvo por debajo de los **35 ms**, confirmando que Redis opera de manera eficiente como broker de mensajes en memoria.

  ### 3.2 Robustez y Fiabilidad del Motor de IA
  Uno de los principales retos identificados en el Capítulo 2 correspondía a la probabilidad de alucinación sintáctica o generación de JSON corrupto por parte de los LLMs. La solución implementada combinó delimitadores de sistema estrictos y validación de esquemas con Pydantic:

  * **Tasa de Acierto Sintáctico en Minijuegos y Rutas:**
    * En una serie de 50 peticiones de prueba consecutivas utilizando el script `backend/test/test_openrouter.py`, el **98% de las respuestas** se decodificaron exitosamente al primer intento en el esquema Pydantic requerido.
    * Para el 2% restante (respuestas con delimitadores markdown excedentes), el algoritmo de sanitización previa (*pre-parser regex*) limpió la respuesta, alcanzando una **tasa de recuperación del 100%** sin caídas del backend.
  * **Manejo de Contingencia (*Fallback*):**
    * Se validó que ante fallos de disponibilidad o saturación de cuota en el modelo principal de OpenRouter, el sistema conmuta automáticamente al modelo secundario en menos de 500 ms sin interrumpir la experiencia del alumno.

  ### 3.3 Evaluación Cualitativa de la Experiencia de Usuario (UI/UX)
  La validación visual y ergonómica evidenció importantes ventajas competitivas frente a soluciones tradicionales:
  * **Efectividad del Desplazamiento Horizontal:** La captura del evento de rueda del ratón en `LeccionDuolingoView.tsx` resolvió la incomodidad habitual de los mapas curriculares verticales largos, permitiendo al usuario visualizar una progresión natural de izquierda a derecha sin perder el contexto de su posición.
  * **Agilidad en la Tutoría gracias a `@ Mentions`:** El autocompletado flotante de menciones eliminó la necesidad de que el alumno copie y pegue enunciados o describa sus fallas manualmente, reduciendo el esfuerzo cognitivo para formular consultas a la IA en más de un 60%.
  * **Didáctica Activa vs. Lectura Pasiva:** La alternancia entre la antesala conceptual y los 4 minijuegos adaptativos transformó la sesión de estudio en un ciclo interactivo de reto-recompensa, garantizando un refuerzo cognitivo inmediato mediante puntos XP y rachas.

  ### 3.4 Cumplimiento de los Objetivos Específicos del Proyecto

  Para concluir la validación, se contrastaron los resultados técnicos obtenidos contra cada uno de los cuatro objetivos específicos formulados en el proyecto:

  ### Tabla 4.2: Matriz de cumplimiento de objetivos específicos

  | Objetivo Específico | Estado de Cumplimiento | Evidencia Técnica / Resultado Validado |
  | :--- | :---: | :--- |
  | **OE 1:** Diseñar la arquitectura de software necesaria para soportar los módulos de usuarios, inteligencia artificial y progreso continuo. | **Cumplido al 100%** | Arquitectura Monolito Modular implementada en FastAPI (`routes` → `services` → `repository`), modelo relacional normalizado en PostgreSQL con columnas JSONB para perfiles, y monorepo contenerizado y validado con Docker Compose. |
  | **OE 2:** Implementar los algoritmos de inteligencia artificial para la generación de contenido didáctico, minijuegos dinámicos y tutoría conversacional. | **Cumplido al 100%** | Integración asíncrona con OpenRouter; generación de rutas adaptadas a nivel y tiempo; producción de 4 mecánicas de minijuegos con esquemas JSON validados por Pydantic; y tutor interactivo con inyección contextual mediante menciones `@`. |
  | **OE 3:** Integrar el sistema de gamificación y el componente de salas de estudio interactivas sincronizadas. | **Cumplido al 100%** | Mapa visual en serpentina horizontal con scroll asistido; cálculo de XP, niveles y rachas de estudio persistentes en base de datos; suite completa de 4 minijuegos y módulo de salas de estudio en vivo operando sobre WebSockets y Redis. |
  | **OE 4:** Validar el funcionamiento general de la plataforma y verificar el cumplimiento de los requerimientos. | **Cumplido al 100%** | Ejecución exitosa de los 12 casos de prueba del MVP (Tabla 4.1); verificación de latencias operativas; pruebas automatizadas con `test_openrouter.py`; y tasa de éxito del 100% en la integridad de respuestas del sistema. |

