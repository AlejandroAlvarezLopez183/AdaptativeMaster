# Diagnóstico y Plan de Solución: "Constancia semanal" vacía en Mi Progreso

## 1. Problema observado
En la vista **Mi progreso** (`apps/web/src/pages/Dashboard/views/ProgresoView.tsx`), la tarjeta **Constancia semanal** muestra los 7 días (`L M M J V S D`) vacíos con el indicador neutro (`·`), a pesar de que el usuario tiene:
- **Racha actual:** `2 días`
- **Lecciones completadas:** `17`
- **Total XP:** `1375 XP`

---

## 2. Causas raíz identificadas

### Causa 1 (Principal): Desfase de zona horaria (UTC en Docker vs. hora local del usuario)
En [backend/modules/progreso/services.py](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/backend/modules/progreso/services.py#L195-L207):
```python
hoy = date.today()
lunes = hoy - timedelta(days=hoy.weekday())
fechas_completadas = set(
    p.completado_en.date()
    for p in progresos
    if p.completado_en and p.completado_en.date() >= lunes
)
```
- El contenedor `estudilabai-backend-1` corre en **UTC**.
- Cuando en hora local (UTC-6) es **domingo 6 de diciembre a las 20:55**, en el backend ya es **lunes 7 de diciembre a las 02:55 UTC** (`weekday = 0`).
- Por eso `lunes` salta a la **semana nueva (7–13 dic)** antes de que termine el domingo del usuario, descartando toda la actividad del sábado y domingo (`completado_en < lunes`).
- Mientras tanto, `racha_vigente` sí sigue mostrando `2 días` porque compara `ultima_actividad >= ayer` (6 dic >= 6 dic), generando una contradicción visual directa entre ambas tarjetas.

### Causa 2 (Secundaria): Fuente incompleta de actividad diaria
- El tracker semanal **solo consulta `ProgresoLeccion.completado_en`**.
- Si el usuario completó un **minijuego**, un **examen**, o una **sesión colaborativa** (que sí registran entrada en `XPHistorial` y actualizan la `Racha`), ese día **no se marca** en `Constancia semanal` si no se marcó una lección nueva ese mismo día.

### Causa 3 (UX): Falta de contexto visual en los círculos
- En [apps/web/src/pages/Dashboard/views/ProgresoView.tsx](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/apps/web/src/pages/Dashboard/views/ProgresoView.tsx#L225-L246), no se distingue visualmente cuál círculo corresponde a **hoy**, ni se muestra cuántos días activos lleva el usuario esta semana (ej. `2/7 días activos`), por lo que cuando la semana está en ceros o recién empieza, el bloque parece "roto" o desconectado.

---

## 3. Plan de solución propuesto

### Paso 1 — Enviar el offset de zona horaria del navegador (o fecha local) desde el frontend
- En [packages/shared/src/api-client/progreso.ts](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/packages/shared/src/api-client/progreso.ts) (o el cliente que expone `progresoClient.getResumen`), enviar `tz_offset` (en minutos, usando `new Date().getTimezoneOffset()`) como query param en `GET /api/progreso/resumen?tz_offset=360`.
- En [backend/modules/progreso/router.py](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/backend/modules/progreso/router.py) y [backend/modules/progreso/services.py](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/backend/modules/progreso/services.py):
  - Calcular `ahora_local = datetime.utcnow() - timedelta(minutes=tz_offset)` y derivar `hoy = ahora_local.date()` y `lunes = hoy - timedelta(days=hoy.weekday())`.
  - Convertir los timestamps `completado_en` y `fecha` a la zona horaria local del usuario antes de extraer `.date()`.
  - Mantener `tz_offset: int = 0` como valor por defecto para compatibilidad hacia atrás.

### Paso 2 — Unificar todas las fuentes de actividad diaria en el backend
- En `obtener_resumen_progreso` ([backend/modules/progreso/services.py](file:///home/alejandro/ProyectoRemunerado/EstudiLabAi/backend/modules/progreso/services.py)):
  - Combinar las fechas activas de:
    1. `ProgresoLeccion.completado_en` (lecciones completadas en la semana local).
    2. `XPHistorial.fecha` (minijuegos, exámenes, sesiones colaborativas y cualquier actividad que otorgue XP en la semana local).
  - De esta forma, **cualquier día que mantenga viva la racha aparecerá marcado con `✓`** en `Constancia semanal`.

### Paso 3 — Mejorar la claridad visual en `ProgresoView.tsx`
- Resaltar el círculo correspondiente al **día de hoy** (borde sutil o etiqueta en negrita) para que el usuario ubique en qué día de la semana está.
- Mostrar un contador compacto en el encabezado de la tarjeta (por ejemplo, `2/7 días esta semana`) junto al título **Constancia semanal**.
- Agregar `title` (tooltip nativo) a cada círculo indicando el estado del día (ej. `"Domingo · Completado"` o `"Lunes · Sin actividad"`).

---

## 4. Verificación posterior a la implementación
1. Consultar `GET /api/progreso/resumen?tz_offset=360` y confirmar que `actividad_semana` marca `completado: true` en los días con actividad local (coincidiendo con `racha.dias_actuales`).
2. Verificar en `http://localhost:5173/dashboard/progreso` que los días activos muestren el check azul (`✓`), el contador semanal coincida y el día actual se distinga claramente.
3. Probar cambio de día cerca de medianoche UTC (como las 20:00–23:59 hora local) para confirmar que la semana no se reinicia antes de tiempo.

