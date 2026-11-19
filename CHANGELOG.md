## [1.3.0] - 2026-11-18

### Agregado
- **Ficha Clínica Imprimible / PDF (`FichaClinicaService`):** Generación de resumen clínico limpio por paciente (tratamientos activos con horarios, estudios realizados y bitácora reciente) con tipografía `Arial` optimizada para exportación PDF desde el `Dashboard`.
- **Notificaciones Locales en Vivo (`LiveAlertService` + `BannerAlarmaViva`):** Evaluación cronológica en tiempo real cada 15 segundos con alerta sonora sintetizada vía Web Audio API y banner emergente de confirmación de toma.
- **Selector Rápido de Perfiles (`Login.jsx`):** Detección de cuentas locales en el dispositivo para alternar rápidamente entre perfiles aislados, forzando desmontaje limpio de estado en `App.jsx` (`key={usuario.username}`).
- **Motor Relacional Clínico (`CatalogoService`):** Vinculación determinista mediante clave compuesta (`Médico + Especialidad`) para diferenciar especialistas homónimos y heredar contexto clínico completo en la bitácora.

### Mejorado
- **Cronograma Compacto en Dashboard:** Agrupación de las tomas diarias por cada medicamento activo mostrando únicamente su próxima hora y un acordeón individual para desplegar el horario completo bajo demanda.
- **Módulo de Exámenes y Estudios:** Diferenciación explícita entre **Orden Médica** (mostrando especialidad entre paréntesis) y **Control Preventivo / Iniciativa Propia**, manteniendo precisión exacta de 4 decimales en tasas BCV.

### Corregido
- **Limpieza de Formularios Clínicos:** Eliminación de campos administrativos innecesarios (calificación por estrellas y métodos de pago) en `ModalNuevoExamen.jsx`, `Examenes.jsx` y `ModalNuevoTratamiento.jsx`.