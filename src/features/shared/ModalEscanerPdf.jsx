import { useState, useRef } from 'react';
import {
  X,
  Camera,
  ImagePlus,
  FileCheck2,
  Trash2,
  Sparkles,
  Loader2,
  ScanText,
  AlertCircle,
  KeyRound,
  WifiOff,
  BrainCircuit,
  CheckCircle2
} from 'lucide-react';
import { DocumentScannerService } from '../../core/documents/documentScannerService';
import VistaVerificacionEscaneo from './VistaVerificacionEscaneo';

export default function ModalEscanerPdf({
  isOpen,
  onClose,
  tituloSugerido = 'Recipe_Medico',
  etiquetaContexto = 'Récipe / Orden Médica',
  onPdfGenerado
}) {
  const [paginas, setPaginas] = useState([]); // [{ file, previewUrl }]
  const [modoDocumento, setModoDocumento] = useState(true);
  const [descargarCopia, setDescargarCopia] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState(null);

  // Estados de Análisis Inteligente IA Vision (Online) + Verificación Human-in-the-Loop
  const [analizandoIA, setAnalizandoIA] = useState(false);
  const [datosIA, setDatosIA] = useState(null);
  const [vistaVerificacionAbierta, setVistaVerificacionAbierta] = useState(false);
  const [datosVerificadosConfirmados, setDatosVerificadosConfirmados] = useState(null);

  // Configuración opcional de clave API Gemini en el dispositivo
  const [mostrarConfigApiKey, setMostrarConfigApiKey] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(() =>
    DocumentScannerService.getGeminiApiKey()
  );

  // Estados de Respaldo OCR Local Offline (Tesseract.js)
  const [ejecutandoOcrOffline, setEjecutandoOcrOffline] = useState(false);
  const [progresoOcr, setProgresoOcr] = useState(0);
  const [textoOcr, setTextoOcr] = useState('');
  const [ocrEjecutado, setOcrEjecutado] = useState(false);

  const camaraInputRef = useRef(null);
  const galeriaInputRef = useRef(null);

  if (!isOpen) return null;

  const agregarArchivos = (fileList) => {
    setError(null);
    const nuevos = Array.from(fileList || [])
      .filter((f) => f.type.startsWith('image/'))
      .map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file)
      }));

    if (nuevos.length === 0) return;
    setPaginas((prev) => [...prev, ...nuevos]);
  };

  const quitarPagina = (idx) => {
    setPaginas((prev) => {
      const copia = [...prev];
      URL.revokeObjectURL(copia[idx].previewUrl);
      copia.splice(idx, 1);
      return copia;
    });
  };

  const limpiarYCerrar = () => {
    paginas.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setPaginas([]);
    setTextoOcr('');
    setOcrEjecutado(false);
    setProgresoOcr(0);
    setDatosIA(null);
    setDatosVerificadosConfirmados(null);
    setVistaVerificacionAbierta(false);
    setError(null);
    onClose();
  };

  const handleGuardarApiKey = () => {
    DocumentScannerService.setGeminiApiKey(apiKeyInput);
    setMostrarConfigApiKey(false);
    setError(null);
  };

  // Flujo Principal: IA Vision Estructurada + Apertura de Vista Dividida HITL
  const handleAnalizarConIA = async () => {
    if (paginas.length === 0 || analizandoIA) return;

    setAnalizandoIA(true);
    setError(null);

    try {
      const res = await DocumentScannerService.analizarDocumentoConIA({
        archivos: paginas.map((p) => p.file),
        modoDocumento,
        apiKeyOverride: apiKeyInput
      });

      if (res.ok) {
        setDatosIA(res.resultado);
        setVistaVerificacionAbierta(true);
        return;
      }

      if (res.sinApiKey) {
        setMostrarConfigApiKey(true);
        setError(res.error);
        return;
      }

      if (res.offline) {
        setError('Sin conexión a internet. Activando lectura offline local...');
        await handleExtraerTextoOcrOffline();
        return;
      }

      setError(
        `${res.error} Puedes usar "OCR Offline" o corregir los datos manualmente.`
      );
    } catch (err) {
      console.error('Error al analizar documento con IA:', err);
      setError('No se pudo conectar con el servicio de IA. Puedes usar el modo Offline.');
    } finally {
      setAnalizandoIA(false);
    }
  };

  // Flujo Respaldo Offline (Tesseract.js local)
  const handleExtraerTextoOcrOffline = async () => {
    if (paginas.length === 0 || ejecutandoOcrOffline) return;

    setEjecutandoOcrOffline(true);
    setProgresoOcr(0);
    setError(null);

    try {
      const texto = await DocumentScannerService.extraerTextoOfflineTesseract(
        paginas.map((p) => p.file),
        (pct) => setProgresoOcr(pct)
      );
      setTextoOcr(texto);
      setOcrEjecutado(true);
    } catch {
      setError('No se pudo leer el texto offline. Escríbelo o adjunta el PDF directamente.');
      setOcrEjecutado(true);
    } finally {
      setEjecutandoOcrOffline(false);
    }
  };

  const handleConfirmarVistaDividida = ({ datosVerificados, textoResumen }) => {
    setDatosVerificadosConfirmados(datosVerificados);
    if (textoResumen) {
      setTextoOcr(textoResumen);
    }
    setVistaVerificacionAbierta(false);
  };

  const handleGenerar = async () => {
    if (paginas.length === 0) {
      setError('Toma una foto o selecciona una imagen del récipe/orden.');
      return;
    }

    setProcesando(true);
    setError(null);
    try {
      const referencia = await DocumentScannerService.crearYGuardarPdf({
        archivos: paginas.map((p) => p.file),
        tituloDocumento: tituloSugerido,
        modoDocumento,
        descargarAlDispositivo: descargarCopia
      });

      onPdfGenerado({
        ...referencia,
        textoExtraido: textoOcr.trim() || null,
        datosEstructurados: datosVerificadosConfirmados || null
      });
      limpiarYCerrar();
    } catch (err) {
      console.error(err);
      setError('No se pudo generar el PDF. Intenta con otra imagen.');
    } finally {
      setProcesando(false);
    }
  };

  // Pantalla Intermedia Human-in-the-Loop en Vista Dividida
  if (vistaVerificacionAbierta && datosIA) {
    return (
      <VistaVerificacionEscaneo
        paginas={paginas}
        datosIniciales={datosIA}
        modoDocumento={modoDocumento}
        onToggleModoDocumento={() => setModoDocumento((m) => !m)}
        onVolverACaptura={() => setVistaVerificacionAbierta(false)}
        onConfirmarVerificacion={handleConfirmarVistaDividida}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-stone-950/75 backdrop-blur-[1px] z-[60] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-stone-800 w-full max-w-sm rounded-2xl p-5 shadow-2xl border border-stone-200 dark:border-stone-700 space-y-3.5 max-h-[92vh] overflow-y-auto no-scrollbar transition-colors">
        <div className="flex justify-between items-center gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-stone-800 dark:text-stone-100 truncate">
              Escanear Documento Clínico
            </h3>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
              {etiquetaContexto}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setMostrarConfigApiKey((v) => !v)}
              className={`p-1.5 rounded-lg transition ${
                apiKeyInput
                  ? 'text-emerald-500 hover:bg-emerald-500/10'
                  : 'text-amber-500 hover:bg-amber-500/10'
              }`}
              title="Configurar clave API de Gemini Vision"
            >
              <KeyRound size={16} />
            </button>
            <button
              type="button"
              onClick={limpiarYCerrar}
              className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 p-1"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Configuración colapsable de API Key Gemini */}
        {mostrarConfigApiKey && (
          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-amber-400/50 space-y-2">
            <p className="text-[10px] font-bold text-stone-600 dark:text-stone-300">
              Clave API Gemini (para lectura de manuscritos y récipes):
            </p>
            <div className="flex gap-1.5">
              <input
                type="password"
                placeholder="AIzaSy..."
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-xs text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={handleGuardarApiKey}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-extrabold"
              >
                Guardar
              </button>
            </div>
          </div>
        )}

        {/* Botones de Captura: Cámara Trasera o Galería */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => camaraInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-bold hover:bg-amber-100 dark:hover:bg-amber-500/25 transition"
          >
            <Camera size={20} />
            <span>Tomar Foto</span>
          </button>

          <button
            type="button"
            onClick={() => galeriaInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl bg-stone-50 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 text-xs font-bold hover:bg-stone-100 dark:hover:bg-stone-700/70 transition"
          >
            <ImagePlus size={20} />
            <span>Subir Imagen</span>
          </button>

          <input
            ref={camaraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => {
              agregarArchivos(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          <input
            ref={galeriaInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              agregarArchivos(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>

        {/* Vista Previa de Páginas Capturadas + Acciones Híbridas IA / Offline */}
        {paginas.length > 0 && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              {paginas.map((p, idx) => (
                <div
                  key={idx}
                  className="relative rounded-lg overflow-hidden border border-stone-200 dark:border-stone-700 aspect-[3/4] bg-stone-950"
                >
                  <img
                    src={p.previewUrl}
                    alt={`Página ${idx + 1}`}
                    className={`w-full h-full object-cover ${
                      modoDocumento ? 'contrast-125 brightness-105' : ''
                    }`}
                  />
                  <span className="absolute bottom-1 left-1 bg-stone-950/80 text-stone-100 text-[10px] font-bold px-1.5 py-0.2 rounded">
                    Pág {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => quitarPagina(idx)}
                    className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-md shadow"
                    title="Eliminar página"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>

            {/* Botonera Híbrida: IA Vision (Online) vs Respaldo OCR (Offline) */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleAnalizarConIA}
                disabled={analizandoIA || ejecutandoOcrOffline || procesando}
                className="py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold shadow-xs transition flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {analizandoIA ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Analizando IA...</span>
                  </>
                ) : (
                  <>
                    <BrainCircuit size={14} />
                    <span>Leer con IA</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleExtraerTextoOcrOffline}
                disabled={analizandoIA || ejecutandoOcrOffline || procesando}
                className="py-2 px-2.5 rounded-xl bg-stone-100 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-200 text-[11px] font-bold hover:border-amber-500 transition flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {ejecutandoOcrOffline ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>OCR {progresoOcr}%</span>
                  </>
                ) : (
                  <>
                    <WifiOff size={13} className="text-amber-500" />
                    <span>OCR Offline</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Indicador de Datos Estructurados Verificados por el Usuario */}
        {datosVerificadosConfirmados && (
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-400/60 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <CheckCircle2 size={13} />
                <span>Datos verificados listos</span>
              </span>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-400 truncate">
                {datosVerificadosConfirmados.tratamientos_detectados.length} medic. •{' '}
                {datosVerificadosConfirmados.examenes_detectados.length} examen(es)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setVistaVerificacionAbierta(true)}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-extrabold shrink-0"
            >
              Editar
            </button>
          </div>
        )}

        {/* Área de Revisión Manual del Texto OCR Offline (cuando se usa respaldo local) */}
        {!datosVerificadosConfirmados && (ocrEjecutado || textoOcr) && (
          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/80 border border-amber-300/60 dark:border-amber-500/30 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400 flex items-center gap-1">
                <ScanText size={12} /> Revisión Manual Obligatoria
              </span>
              {textoOcr && (
                <button
                  type="button"
                  onClick={() => setTextoOcr('')}
                  className="text-[10px] text-stone-400 hover:text-red-400"
                >
                  Limpiar
                </button>
              )}
            </div>
            <textarea
              rows={3}
              value={textoOcr}
              onChange={(e) => setTextoOcr(e.target.value)}
              placeholder="Verifica y corrige aquí las dosis, valores o indicaciones detectadas..."
              className="w-full p-2 rounded-lg bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
            />
          </div>
        )}

        {/* Opciones de Escaneo */}
        <div className="space-y-2 pt-1 border-t border-stone-200 dark:border-stone-700 text-xs">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="flex items-center gap-1.5 text-stone-700 dark:text-stone-300 font-medium">
              <Sparkles size={14} className="text-amber-500" /> Mejorar contraste de texto (Modo
              Escáner)
            </span>
            <input
              type="checkbox"
              checked={modoDocumento}
              onChange={(e) => setModoDocumento(e.target.checked)}
              className="w-4 h-4 accent-amber-500 rounded"
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-stone-700 dark:text-stone-300 font-medium">
              Guardar copia PDF en Descargas del teléfono
            </span>
            <input
              type="checkbox"
              checked={descargarCopia}
              onChange={(e) => setDescargarCopia(e.target.checked)}
              className="w-4 h-4 accent-amber-500 rounded"
            />
          </label>
        </div>

        {error && (
          <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 p-2 rounded-lg flex items-start gap-1.5">
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={limpiarYCerrar}
            disabled={procesando}
            className="flex-1 py-2 border border-stone-300 dark:border-stone-600 text-stone-700 dark:text-stone-300 rounded-xl text-xs font-semibold hover:bg-stone-50 dark:hover:bg-stone-700 transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleGenerar}
            disabled={procesando || paginas.length === 0}
            className="flex-1 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-stone-950 rounded-xl text-xs font-extrabold shadow-sm transition flex items-center justify-center gap-1.5"
          >
            {procesando ? <Loader2 size={15} className="animate-spin" /> : <FileCheck2 size={15} />}
            <span>{procesando ? 'Generando...' : 'Generar y Anexar PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}