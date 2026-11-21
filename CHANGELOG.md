## [0.8.0] - 2026-11-20

### Agregado
- **Módulo de Seguimiento y Adherencia Diaria (`AdherenciaService`):** Registro offline multi-perfil de tomas cumplidas indexado por fecha (`YYYY-MM-DD`) y hora real de confirmación.
- **Tablero Interactivo de Control de Tomas (`Dashboard`):** Barra de progreso global del día, botón de registro rápido en un toque y cuadrícula desplegable de celdas redondeadas con estados clínicos (**Cumplida**, **Atrasada**, **Siguiente**, **Pendiente**).
- **Métrica de Cumplimiento en Reporte Médico (`FichaClinicaService`):** Nueva columna **Adherencia (7d)** en la tabla de tratamientos activos dentro de la ficha clínica imprimible/PDF.
- **Empaquetado Nativo Android y CI/CD (`Capacitor` + `GitHub Actions`):** Inicialización del proyecto nativo `android/` y workflow `.github/workflows/build-apk.yml` (Node.js 22 + Java JDK 21) para generar y publicar automáticamente `app-debug.apk`.