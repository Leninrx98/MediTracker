## [Unreleased] - 2026-11-11

### 🚀 Novedades (Features)
- Establecimiento de la arquitectura modular y desacoplada (tipo LEGO / Feature-Sliced Design).
- Creación del archivo de configuración maestro `src/modules.config.js` para control de activación de características (Feature Toggles).

### 🔧 Mejoras (Refactors/Tweaks)
- Reorganización física del proyecto en directorios independientes (`src/core`, `src/shared`, `src/features`).
- Agrupación de vistas principales junto a sus modales específicos para garantizar autonomía por módulo.

### 🐛 Correcciones (Bugfixes)
- Solución completa de errores de importación (`Failed to resolve import` y errores 500 de Vite) derivados de la reubicación de carpetas.
- Corrección de rutas relativas en `MainLayout`, `Dashboard`, `Tratamientos`, `Consultas`, `Examenes`, `Casos` y sus modales correspondientes (`ModalNuevoExamen`, `ModalNuevoTratamiento`, etc.).
- Ajuste de sintaxis de comandos en PowerShell para evitar errores con operadores de encadenamiento.

### 📝 Contexto Técnico
La migración a una estructura modular permite aislar responsabilidades, mantener el enfoque *Offline-First* y facilitar la integración segura de nuevos bloques de código sin comprometer la estabilidad visual ni la navegación existente en Vite y React Router.