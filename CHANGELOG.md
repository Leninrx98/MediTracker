## [2026-12-05] - Ícono Nativo Android, Splash Screens y Guías Contextuales Completas

### Añadido

- **Ícono adaptativo de Android y pantallas de carga (`assets/` y `android/app/src/main/res/`):** Generación automatizada con `@capacitor/assets` y `sharp` (`scripts/prepare-android-icon.mjs`) a partir de `public/mascot/base.png`, respetando la *Safe Zone* central (~68 %) en `icon-foreground.png` (`1024x1024 px`), fondo `icon-background.png` (`#1C1917`) y pantallas `splash.png` / `splash-dark.png` (`2732x2732 px`) para todas las densidades `mipmap-*` y `drawable-*`[cite: 34].
- **Favicon web oficial (`public/favicon.png` e `index.html`):** Nuevo ícono redondeado de la mascota (`512x512 px`) configurado como `icon` y `apple-touch-icon`[cite: 31, 34].
- **Autocompletado rápido en Exámenes (`Examenes.jsx`):** Nuevo botón superior `Autocompletar` conectado al escáner OCR/PDF (`tourScope="autocompletar-examenes"`) para registrar múltiples estudios detectados en lote con respaldo PDF[cite: 26].

### Mejorado

- **Recorridos guiados completos en formularios (`TourContext.jsx`):** Expansión de las guías manuales para cubrir todas las tarjetas funcionales de arriba hacia abajo sin omitir bloques opcionales: 8 pasos en Tratamientos (incluyendo el selector temporal `Nuevo` / `En curso` / `Historial`, `Duración`, `Médico Tratante`, `Control de Stock` y `Costo y Tasa BCV`), 5 pasos en Consultas y 5 pasos en Exámenes[cite: 22, 24, 25, 27].
- **Auto-centrado y salto inteligente en modales (`TourContext.jsx`):** Desplazamiento suave centrado (`block: 'center'`) con recálculo de posición en formularios con scroll y omisión automática de pasos ocultos cuando se selecciona el modo `Historial`[cite: 22].
- **Unificación de botones y flujo CI (`Consultas.jsx`, `build-apk.yml`):** Renombrado del acceso rápido en Consultas a `Autocompletar` y sincronización automática de `npx capacitor-assets generate --android` en el workflow de GitHub Actions antes de compilar el APK[cite: 23, 32].