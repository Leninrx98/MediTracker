## [Bloque 6] - 02/12/2026 — Guía Interactiva Contextual con Mascota

### ✨ Nuevas Funcionalidades
- **Sistema de Onboarding y Recorrido Guiado:** Implementación de superposición interactiva con *spotlight* dinámico y mascota asistente con estados visuales contextuales (`scan`, `clipboard`, `celebrate`).
- **Cobertura por Módulo Clínico (`data-tour`):**
  - **Dashboard (`Aquí y Ahora`):** Anclajes en la barra de tasas BCV y gastos (`bcv-bar`) y en el carrusel de especialistas y tomas del día (`dashboard-specialists`).
  - **Tratamientos:** Anclajes en escaneo inteligente (`tratamientos-scan`), creación manual (`tratamientos-add`) y ficha clínica (`tratamientos-card`).
  - **Consultas:** Anclajes en registro rápido de informes (`consultas-scan`) y agendamiento de citas (`consultas-add`).
  - **Exámenes:** Anclajes en carga de estudios (`examenes-add`) y tarjetas del carrusel paraclínico (`examenes-card`).
  - **Casos y Bitácora:** Anclajes en registro de evolución (`casos-add`) y entradas de bitácora (`casos-card`).
- **Control desde Menú Lateral:** Botón dedicado en el menú (`☰`) para reiniciar y volver a reproducir la guía en cualquier momento.

### ⚙️ Mejoras de UX y Arquitectura
- **Persistencia Aislada por Perfil:** El progreso de visualización u omisión de cada módulo se guarda localmente por usuario en `localStorage`, respetando la arquitectura *offline-first*.
- **Adaptabilidad Responsive (`100dvh`):** Reposicionamiento automático de la mascota y las tarjetas de diálogo tanto en modo vertical (*portrait*) como horizontal (*landscape*) sin bloquear los botones de acción destacados.