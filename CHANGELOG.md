## [0.4.1-bloque4] - 2026-12-01

### Agregado
- **Notificaciones Nativas en Segundo Plano (`src/core/alarms/alarmService.js`):** Integración de `@capacitor/local-notifications` (v8) con canal de alta importancia (`importance: 5`), acciones interactivas (*"Marcar tomada"* y *"Posponer 15 min"*), programación automática de tomas a 48 horas con `allowWhileIdle: true` y fallback compatible con navegador web.
- **Proyección de Inventario / Runway BCV (`src/core/inventory/inventarioService.js`):** Nuevo servicio puro para calcular los días reales de cobertura de cada fármaco activo (`diasRestantes = Math.floor(stockActual / dosisPorDia)`), alertas de reposición ($\le 3$ días) y costo estimado en Bolívares multiplicando el último precio USD/EUR registrado por la tasa BCV vigente.
- **Permisos Nativos Android (`android/app/src/main/AndroidManifest.xml`):** Incorporación de `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `SCHEDULE_EXACT_ALARM`, `USE_EXACT_ALARM`, `VIBRATE` y `WAKE_LOCK` para disparar recordatorios médicos con pantalla bloqueada.
- **Dependencias Nativas y Compresión (`package.json`):** Instalación de `jszip`, `@capacitor/local-notifications@^8.0.0`, `@capacitor/filesystem@^8.0.0` y `@capacitor/share@^8.0.0` alineados con `@capacitor/core@^8.6.2`.

### Mejorado
- **Auditoría Clínica y Control de Stock Multi-Perfil (`src/core/db/storage.js`):** Soporte para descuento/ajuste de inventario aislado por usuario desde acciones en segundo plano, registro automático de cambios de dosis/pauta en la bitácora clínica y emisión de eventos reactivos (`meditracker:datos-actualizados`).