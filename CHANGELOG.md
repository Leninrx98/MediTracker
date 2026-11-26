## [2026-11-25] - Fichas Resumen de Tratamientos, Gráficos de Cumplimiento y Respaldo Lateral

### Añadido
- **Carrusel de Fichas Resumen (`Tratamientos.jsx`):** Vista horizontal estilo tarjetas (`Tratamiento Nº 1`, `Nº 2`...) con información clínica esencial y bloque visual de **Gráficos y Porcentaje de Cumplimiento** (gráfico circular SVG de torta/dona + 3 barras horizontales en verde, amarillo y rojo).
- **Despliegue Semanal Centrado:** Al seleccionar una Ficha Resumen, se despliegan debajo en horizontal las tarjetas por bloque semanal (`Semana Nº 1`, `Semana Nº 2`, `Semana Nº 3`) con su balance porcentual semanal y acceso rápido al desglose de 7 días para notas de contexto en tomas fuera de hora.
- **Vista de Resumen Final:** Pantalla consolidada de cierre al completar o consultar el balance final de un tratamiento, con métricas totales y retorno directo al carrusel principal.
- **Mini-Gráficos en Inicio (`Dashboard.jsx`):** Indicador visual circular y barra segmentada de cumplimiento integrado dentro de las tarjetas de control diario y especialistas.

### Cambiado
- **Menú Lateral (`MainLayout.jsx`):** Reubicación del módulo de **Respaldo y Reporte Clínico** (Exportar JSON, Restaurar JSON y Generar Ficha Clínica PDF) dentro del cajón lateral izquierdo (`≡`), manteniendo la pantalla de Inicio despejada.

### Verificado
- Compilación de producción (`npm run build`) ejecutada sin errores con generación de Service Worker y PWA listos para empaquetado Android.