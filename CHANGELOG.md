## [1.4.0] - 2026-11-19

### Agregado
- **Escáner de Documentos a PDF (`DocumentScannerService` + `ModalEscanerPdf`):** Captura de récipes médicos y órdenes de estudios desde cámara o galería, mejora de contraste en `<canvas>`, compilación multipágina con `jsPDF`, descarga automática en `Descargas` y almacenamiento ligero en `IndexedDB` por perfil con acceso directo desde las tarjetas de **Tratamientos** y **Exámenes**.
- **Motor de Tasas BCV con Historial por Fecha (`CurrencyService` + `SelectorCostoBcv`):** Diccionario histórico local por día (`YYYY-MM-DD`), sincronización automática diaria al abrir el `Dashboard` y aviso explícito de actualización cuando se registra un gasto de hoy con tasa en caché de un día anterior.
- **Base PWA Offline (`vite-plugin-pwa`):** Configuración de `manifest.webmanifest`, ícono vectorial (`public/icons/icon.svg`) y *Service Worker* con Workbox para caché completa sin conexión a internet.

### Mejorado
- **Unificación Financiera en Modales:** Estandarización del bloque de costos y conversión bidireccional (Bs / Tasa BCV 4 decimales / Divisa) en `ModalNuevoTratamiento.jsx`, `ModalNuevoExamen.jsx` y `ModalNuevaConsulta.jsx`.