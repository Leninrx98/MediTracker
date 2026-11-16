## [Unreleased] - 2026-11-15

### 🚀 Novedades (Features)
- **Auditoría Histórica de Gastos Médicos (`ModalDetalleGastos.jsx`):** Nuevo panel administrativo accesible desde el `Dashboard` que consolida los gastos de Tratamientos, Consultas y Exámenes con filtros por categoría y preservación de la tasa oficial BCV aplicada en el momento exacto de cada registro.
- **Programador de Tomas y Exportación de Alarmas `.ics` (`AlarmService`):** Cálculo automático de horarios diarios con soporte para intervalos estándar y personalizados (`0.5h` a `24h`), agenda diaria en el `Dashboard`, descarga directa de recordatorios recurrentes `.ics` para el teléfono y banner de advertencia al reprogramar tratamientos existentes.
- **Perfiles Médicos Vinculados (`ModalNuevoTratamiento.jsx`):** Autocompletado relacional que asocia automáticamente cada médico registrado con su especialidad para agilizar la carga y evitar duplicados.

### ✨ Mejoras y Correcciones (Improvements & Fixes)
- **Fecha Valor BCV Completa (`CurrencyService` & `Dashboard.jsx`):** Diferenciación explícita entre la fecha oficial de vigencia publicada por el Banco Central de Venezuela (en formato largo legible, contemplando fines de semana y días hábiles) y la fecha/hora de sincronización local.
- **UI de Filtros Administrativos:** Ajuste de contenedor flex (`shrink-0`) en `ModalDetalleGastos.jsx` para evitar la compresión vertical de las pestañas de filtrado.