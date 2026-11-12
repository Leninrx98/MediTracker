## [Unreleased] - 2026-11-12

### 🚀 Novedades (Features)
- **Sistema de Respaldo y Privacidad Offline (`BackupService`):** Implementación de exportación e importación de datos locales en formato JSON (`tratamientos`, `historial`, `bitacora`, `consultas`, `examenes`) con validación de integridad y recarga automática.
- **Tarjeta de Respaldo en Dashboard:** Integración visual en la vista principal para descargar y restaurar copias de seguridad con retroalimentación de estado.
- **Autenticación y Registro Local Real:** Conexión de `Login.jsx` y `App.jsx` con `AuthService` para permitir el registro de usuarios, validación de contraseñas y visualización dinámica de perfil e iniciales en `MainLayout`.

### 🐛 Correcciones (Bugfixes)
- **Enrutamiento Anidado (`Outlet`):** Ajuste en `src/App.jsx` para anidar correctamente las rutas de las vistas bajo `MainLayout`, solucionando el renderizado vacío al navegar por el menú inferior.

### 📝 Contexto Técnico
Se consolida la soberanía de datos *Offline-First* mediante respaldos portables en JSON y se habilita el control de acceso local con persistencia de sesión, manteniendo intacta la arquitectura modular y los registros clínicos previos.