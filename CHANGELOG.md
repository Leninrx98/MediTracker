## [1.1.0] - 2026-11-28 — Bloque 1: Cimientos, Multi-Perfil, Escenario Fijo 100dvh y Tasas Valor BCV

### Corregido
- **Enrutamiento y Cold Start (`src/App.jsx`):** Eliminado bucle de redirección a `/` provocado por la dependencia `[navigate]`; el aterrizaje forzado en Inicio ahora se ejecuta únicamente en el arranque inicial de la aplicación.
- **Acceso Directo a Especialistas (`src/features/dashboard/Dashboard.jsx`):** Preservado el estado de navegación al limpiar el parámetro `?doctor=`, evitando el auto-cierre instantáneo de la ficha del médico seleccionado desde el menú lateral.
- **Ajuste Vertical 100dvh (`src/features/tratamientos/Tratamientos.jsx`):** Reestructurada la vista *Registro* con distribución flexible `h-full min-h-0` para encajar las tarjetas resumen completas dentro del viewport móvil sin recortes superiores ni inferiores.
- **Tasas Valor BCV a Futuro (`src/features/shared/SelectorCostoBcv.jsx`):** Eliminada la restricción `maxDate={hoyISO}` en el selector de fecha de referencia para permitir registrar presupuestos y citas futuras con tasas valor ya publicadas (ej. tasa del lunes publicada el viernes por la tarde).

### Agregado
- **Programación de Exámenes a Futuro (`src/features/examenes/ModalNuevoExamen.jsx`):** Incorporados los selectores táctiles de fecha (`SelectorFechaTactil`) y hora (`SelectorHoraTactil`) sin restricción de fecha máxima, sincronizados automáticamente con la fecha de referencia de tasa BCV.