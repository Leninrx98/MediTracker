# Changelog - MediTracker

Todas las notas notables de este proyecto serán documentadas en este archivo.

## [1.1.0] - 2026-11-09

### 🚀 Agregado
- **Autenticación Ágil:** Migración del login a nombre de usuario (`username`) para agilizar las pruebas y el desarrollo local.
- **Módulo de Casos y Bitácora:** Registro de notas e incidencias médicas con marcas de tiempo inmutables y categorías (síntomas, efectos secundarios, indicaciones).
- **Intercambio por QR:** Generación de código QR dinámico (`qrcode.react`) con la ficha resumida en formato JSON de cada tratamiento.
- **Seguridad UX:** Alerta modal de confirmación antes de archivar/eliminar un tratamiento.

## [1.0.0-alpha] - 2026-11-08

### 🚀 Agregado
- **Arquitectura Mobile-First:** Interfaz centrada y optimizada para dispositivos Android.
- **Navegación Móvil:** Barra inferior (`BottomNav`) con acceso a las vistas principales.
- **Modo Oscuro Automático:** Adaptación visual basada en Tailwind CSS (`dark:`).
- **Gestión de Tratamientos:** Registro, persistencia local y vista de historial.