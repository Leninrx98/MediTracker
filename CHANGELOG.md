## [Bloque 5] - 2026-12-02
### Agregado y Mejorado
- **Safe Areas Nativas y StatusBar Android:** Configuración automática de `@capacitor/status-bar` en `src/main.jsx` sincronizada con el tema claro/oscuro, más utilidades `.safe-area-header` y `.safe-area-modal` en `src/index.css` para evitar colisiones con la barra de estado, notch, cámara frontal en horizontal y barra de gestos.
- **Escenario Fijo 100dvh en Layout y Modales:** Ajuste de `MainLayout.jsx`, `LegalDisclaimerModal.jsx` y `ModalEscanerPdf.jsx` dentro de `100dvh` sin scroll global ni desbordes verticales u horizontales.
- **Inicio Tipo Monopoly y Tasas BCV Síncronas:** Lectura síncrona inmediata de tasas USD/EUR BCV desde caché e historial local (sin parpadeo en `0,00`), tarjetas centradas por especialista con toma directa (verde/ámbar/rojo), despliegue tipo mapa conceptual y estadísticas acumuladas bajo demanda.
- **Cuadrícula Semanal de 7 Días:** Visualización por ciclos semanales (`SEMANA Nº 1`, `SEMANA Nº 2`, etc.) con columna fija de horarios, notas de contexto en retrasos y balance consolidado.

## [Bloque 5 — Blindaje Legal (Salud) y Seguridad de Datos] - 02/12/2026

### Agregado
- **Capa Centralizada de Sanitización y Seguridad (`src/core/security/sanitizer.js`):** Sanitización preventiva contra inyección XSS (eliminación de etiquetas HTML/scripts, manejadores de eventos inline y caracteres de control invisibles con límites de longitud por campo), bloqueo recursivo de *Prototype Pollution* (`__proto__`, `constructor`, `prototype`), validación anti *Zip-Slip* en rutas de archivos comprimidos e inspección de firma binaria (*magic bytes* y tamaño máximo) para documentos PDF e imágenes.
- **Consentimiento Médico Obligatorio en Primer Arranque (`src/features/legal/LegalDisclaimerModal.jsx`):** Modal bloqueante antes del acceso a la aplicación que informa sobre el carácter personal/organizativo de MediTracker, la exclusión de diagnóstico, prescripción o uso en emergencias médicas y el almacenamiento 100 % local, persistiendo `meditracker_legal_accepted` con versión (`1.0.0`) y marca de tiempo ISO.
- **Centro Legal Permanente (`src/core/legal/legalTexts.js` y `src/features/legal/LegalInfoModal.jsx`):** Accesos directos en el pie del menú lateral (*Aviso Médico*, *Política de Privacidad Offline* y *Términos de Uso*) con visor modal navegable por pestañas adaptado a modo claro y oscuro.

### Mejorado
- **Blindaje de Persistencia y Respaldos (`storage.js`, `examenesStorage.js`, `respaldoZipService.js`):** Sanitización automática al guardar o editar tratamientos, notas de bitácora, exámenes y perfiles familiares, junto con validación estricta de esquemas JSON, rutas `.zip` y archivos binarios antes de restaurar copias de seguridad en `localStorage` e `IndexedDB`.
- **Ficha Médica PDF (`src/core/reports/fichaClinicaService.js`):** Incorporación de cláusula legal al pie del documento exportable para especialistas y doble capa de sanitización/escape HTML sobre todos los campos clínicos.
