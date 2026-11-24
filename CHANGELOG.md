## [0.8.5] - 2026-11-22

### Agregado
- **Integración Nativa de Barras del Sistema (`SystemBarsService` + `styles.xml`):** Sincronización automática de la `StatusBar` superior mediante `@capacitor/status-bar` y adaptación nativa de `statusBarColor` y `navigationBarColor` al tema oscuro (`#111827`) en Android.
- **Contenedor de Menú Lateral Deslizable (`MainLayout`):** Estructura de *Drawer* izquierdo con gatillo en cabecera y slot reservado (`#drawer-settings-slot`) para alojar futuras configuraciones de cuenta y preferencias.
- **Selectores Táctiles Modernos (`SelectorFechaTactil` y `SelectorHoraTactil`):** Nuevos componentes modales de selección táctil para calendario y selector horario de 2 columnas (24h / minutos), integrados en el modal de `Tratamientos`.

### Contexto Técnico
- **Fase 1 del Roadmap (En progreso):** Queda pendiente únicamente sustituir los `<input type="date">` / `<input type="time">` restantes en `SelectorCostoBcv.jsx` y `Consultas` antes de avanzar a la Fase 2.