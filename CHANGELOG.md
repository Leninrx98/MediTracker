## [Bloque 3 Completado] - 2026-11-30

### Agregado
- **Lectura Clínica 100% Local y Offline:** Procesamiento nativo de PDFs digitales (pdfjs-dist), OCR en español para documentos impresos (Tesseract.js) y analizador determinista (localClinicalParser.js) sin servidores externos ni claves API.
- **Vista Dividida de Verificación (VistaVerificacionEscaneo.jsx):** Revisión lado a lado del documento original contra los datos extraídos, con selector explícito de estado (Nuevo, En curso, Historial), configuración directa de tomas de 1 vez al día (24h) con hora y aviso preventivo para documentos digitales/impresos.
- **Escáner Prioritario y Registro Express:** Autocompletado de múltiples medicamentos y órdenes en ModalNuevoTratamiento, ModalNuevoExamen, Consultas y Tratamientos, más cuadrícula de llenado inicial retroactivo para tratamientos en curso.

### Corregido y Mejorado
- **Selectores Táctiles Responsivos (SelectorHoraTactil.jsx y SelectorFechaTactil.jsx):** Modales centrados adaptados a pantallas móviles con escritura numérica directa, reloj 12h (AM/PM) y calendario en formato venezolano (DD/MM/AAAA y año completo 2026).

---
## [v1.3.0] - 2026-11-29

### âœ¨ Novedades y Mejoras de Interfaz (UX / Mobile-First)
- **Sistema de Mapa Conceptual y Carruseles con Indicadores (`dots`):** UnificaciÃ³n visual en los mÃ³dulos principales (**Inicio**, **Tratamientos**, **Consultas**, **ExÃ¡menes** y **Casos**), sustituyendo listas largas con scroll infinito por carruseles horizontales centrados (`snap-x`) con indicadores de pÃ¡gina y navegaciÃ³n jerÃ¡rquica mediante conectores animados en `T`.
- **Soporte Nativo en OrientaciÃ³n Horizontal (`Landscape`):** DistribuciÃ³n responsiva en 2 columnas equilibradas (`grid-cols-12`) al girar el dispositivo en las vistas de enfoque de **Tratamientos**, **Consultas**, **ExÃ¡menes** y **Casos**, manteniendo la ficha padre fija a la izquierda y el detalle desplegable a la derecha dentro del alto fijo `100dvh`.
- **Tarjetas Resumen Limpias en Tratamientos (`RegistroTratamientosMap.jsx`):** ModularizaciÃ³n del submÃ³dulo *Registro* y simplificaciÃ³n de las tarjetas del carrusel principal mostrando Ãºnicamente los datos esenciales (**Especialista**, **Dosis / Pauta** y **Progreso**) centrados verticalmente, delegando los grÃ¡ficos circulares y el desglose estadÃ­stico al acceso bajo demanda **Resumen Final** para evitar recortes visuales.
- **Consultas y MÃ©dicos (`Consultas.jsx`):** AgrupaciÃ³n por especialista con vista rÃ¡pida de prÃ³ximas citas agendadas, historial cronolÃ³gico desplegable y conversiÃ³n dual de honorarios (`Bs.` / `USD` / `EUR` BCV y Binance).
- **ExÃ¡menes y Estudios (`Examenes.jsx`):** Resumen financiero acumulado en cabecera, carrusel de estudios paraclÃ­nicos y vista de enfoque con acceso directo a documentos PDF y transcripciÃ³n/ediciÃ³n de texto OCR.
- **Casos y BitÃ¡cora (`Casos.jsx`):** Filtros rÃ¡pidos por categorÃ­a clÃ­nica (*SÃ­ntomas*, *Efectos Sec.*, *Indicaciones*, *General*) y lectura enfocada de notas de evoluciÃ³n con vÃ­nculos a medicamentos y especialistas.
