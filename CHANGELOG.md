## [2026-12-03] - Guía Interactiva en Escáner OCR y Verificación Clínica

### Añadido
- **Tour interactivo en Escáner de Documentos (`ModalEscanerPdf`):** Nuevo recorrido guiado (`modal-escaner`) que explica el funcionamiento 100 % offline para documentos impresos o digitales, la carga mediante cámara o PDF, la extracción OCR y el anexado al formulario.
- **Tour interactivo en Verificación Clínica (`VistaVerificacionEscaneo`):** Nuevo recorrido en vista dividida (`vista-verificacion`) con alertas para comparar el documento original, completar datos faltantes del especialista y descartar medicamentos duplicados antes de confirmar.
- **Anclajes `data-tour`:** Incorporación de selectores específicos en `ModalEscanerPdf` (`escaner-aviso`, `escaner-fuente`, `escaner-ocr`, `escaner-procesar`) y `VistaVerificacionEscaneo` (`verif-documento`, `verif-medico-fecha`, `verif-lista-items`, `verif-confirmar`).

### Cambiado
- **Priorización de vías rápidas en `TourContext`:** Reordenamiento de los pasos del asistente en `Tratamientos`, `Consultas`, `Exámenes` y sus modales para presentar primero las opciones de escaneo y autocompletado (`Récipe IA`, `Express` y carga de PDF) antes del ingreso manual.
- **Jerarquía de detección de modales:** Ajuste en `MODAL_SCOPES_ORDEN` para que las vistas superpuestas (`vista-verificacion` y `modal-escaner`) tengan prioridad sobre los modales de formulario subyacentes.