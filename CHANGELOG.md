## [Unreleased] - 2026-11-13

### 🚀 Novedades (Features)
- **Aislamiento de Datos por Usuario (`src/core/db/`):** Separación de colecciones de `localStorage` mediante prefijos por usuario (`meditracker_<username>_<coleccion>`) con migración automática de registros heredados y exportación/importación de respaldos JSON personalizados por cuenta.
- **Motor Multimoneda Oficial BCV (`CurrencyService`):** Implementación de sincronización oficial en tiempo real y edición manual offline para **USD (BCV)** y **EUR (BCV)**, con widget de control directo en el `Dashboard`.
- **Integración Financiera Dual (USD / EUR / VES) en Módulos Clínicos:** Incorporación de cálculo automático de conversión y visualización dual en **Consultas Médicas**, **Tratamientos** y **Exámenes y Estudios** (con precarga automática de tasa BCV).

### ♻️ Refactorización (Refactor)
- **Consolidación de Arquitectura Modular:** Limpieza de rutas heredadas (`src/components/`, `src/pages/`, `src/services/`, `src/layouts/`) tras la migración completa hacia la estructura basada en `core/`, `features/` y `shared/`.