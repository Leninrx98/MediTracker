## [1.2.0] - 2026-11-24

### Añadido
- **OCR Local con Revisión Manual (`ModalEscanerPdf`):** Extracción de texto 100% offline mediante `tesseract.js` (`spa`) al escanear récipes u órdenes médicas, con área de edición obligatoria antes de anexar el PDF.
- **Visor y Editor OCR en Exámenes:** Despliegue y corrección directa de la transcripción OCR dentro de cada ficha de estudio (`Examenes.jsx`).
- **Stock Inicial Opcional en Tratamientos:** Acordeón desplegable en `ModalNuevoTratamiento` para definir cantidad disponible, umbral de alerta y unidad desde el registro o edición.

### Cambiado
- **Paleta Dark Mode Cálido (`stone`):** Unificación visual completa de los módulos principales (`Tratamientos`, `Consultas`, `Exámenes`, `Casos`) y modales secundarios (`ModalNuevoTratamiento`, `ModalNuevaConsulta`, `ModalNuevoExamen`, `ModalNuevaObservacion`, `ModalDetalleGastos`, `ModalEscanerPdf`) hacia superficies grafito cálido (`stone-800/900`) con acentos ámbar y esmeralda.
- **Tarjetas Colapsables por Defecto:** Las agrupaciones de especialistas y fichas en `Tratamientos`, `Consultas`, `Exámenes` y `Casos` inician compactas por defecto y despliegan sus detalles al tocarlas.