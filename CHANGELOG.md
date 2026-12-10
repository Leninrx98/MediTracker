## [09/12/2026] - Gestión Temporal, Escáner Directo y Edición en Archivo

### Added
- **Confirmación de dosis previas en tratamientos *En curso* (`ModalNuevoTratamiento.jsx`):** Despliegue automático de ajuste retrospectivo al guardar un tratamiento iniciado días atrás, permitiendo marcar tomas anteriores en lote (*A tiempo*, *Con retraso*, *Omitida*) o de forma individual antes de registrar la ficha.
- **Carga retrospectiva por semanas en modo *Historial* (`ModalNuevoTratamiento.jsx`):** Grilla interactiva por días y semanas para registrar el cumplimiento histórico de tratamientos finalizados en el expediente.
- **Edición y reactivación desde *Archivo* (`Tratamientos.jsx`, `ModalNuevoTratamiento.jsx`):** Botón de edición directa en tarjetas archivadas con alerta de confirmación cuando la modificación de fechas vuelve a dejar el tratamiento vigente.

### Changed
- **Importación directa desde vista dividida (`ModalEscanerPdf.jsx`):** Al confirmar los datos verificados en el escáner offline (PDF o imagen), se anexa el documento y se crean los tratamientos/exámenes detectados en un solo paso sin volver a la pantalla intermedia.
- **Cuadrícula diaria de adherencia (`RegistroTratamientosMap.jsx`):** Edición libre de estados en tomas de hoy y días pasados con recálculo inmediato del porcentaje semanal y notas de contexto en tomas con retraso.

### Fixed
- **Orden de ejecución de hooks en modal de tratamientos (`ModalNuevoTratamiento.jsx`):** Reubicación de `useMemo` antes del retorno condicional `if (!isOpen)` para evitar desmontajes en blanco al abrir el formulario manual.