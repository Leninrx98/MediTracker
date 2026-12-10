import { useState, useRef } from 'react';
import {
  X,
  Camera,
  FileUp,
  FileCheck2,
  Trash2,
  Sparkles,
  Loader2,
  ScanText,
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Info
} from 'lucide-react';
import { DocumentScannerService, esArchivoPdf } from '../../core/documents/documentScannerService';
import VistaVerificacionEscaneo from './VistaVerificacionEscaneo';

export default function ModalEscanerPdf({
  isOpen,
  onClose,
  tituloSugerido = 'Recipe_Medico',
  etiquetaContexto = 'Récipe / Orden Médica',
  tourScope = 'modal-escaner',
  onPdfGenerado
}) {
  const [paginas, setPaginas] = useState([]); // [{ file, previewUrl, esPdf, nombre, tamanoKB }]
  const [modoDocumento, setModoDocumento] = useState(true);
  const [descargarCopia, setDescargarCopia] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState(null);

  const [analizandoLocal, setAnalizandoLocal] = useState(false);
  const [progresoLectura, setProgresoLectura] = useState(0);
  const [datosDetectados, setDatosDetectados] = useState(null);
  const [vistaVerificacionAbierta, setVistaVerificacionAbierta] = useState(false);
  const [datosVerificadosConfirmados, setDatosVerificadosConfirmados] = useState(null);
  const [textoResumen, setTextoResumen] = useState('');

  const camaraInputRef = useRef(null);
  const archivoInputRef = useRef(null);

  if (!isOpen) return null;

  const agregarArchivos = (fileList) => {
    setError(null);
    const seleccionados = Array.from(fileList || []);
    if (seleccionados.length === 0) return;

    const validos = seleccionados
      .filter((f) => f.type.startsWith('image/') || esArchivoPdf(f))
      .map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
        esPdf: esArchivoPdf(file),
        nombre: file.name || 'Documento',
        tamanoKB: Math.max(1, Math.round(file.size / 1024))
      }));

    if (validos.length === 0) {
      setError('Formato no soportado. Selecciona una foto (JPG/PNG) o un archivo PDF.');
      return;
    }

    const incluyePdf = validos.some((v) => v.esPdf);
    if (incluyePdf) {
      paginas.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setPaginas([validos[0]]);
    } else {
      setPaginas((prev) => {
        const sinPdfsPrevios = prev.filter((p) => {
          if (p.esPdf) URL.revokeObjectURL(p.previewUrl);
          return !p.esPdf;
        });
        return [...sinPdfsPrevios, ...validos];
      });
    }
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
    setTextoResumen('');
    setProgresoLectura(0);
    setDatosDetectados(null);
    setDatosVerificadosConfirmados(null);
    setVistaVerificacionAbierta(false);
    setError(null);
    onClose();
  };

  const handleLeerYAutocompletarLocal = async () => {
    if (paginas.length === 0 || analizandoLocal) return;

    setAnalizandoLocal(true);
    setProgresoLectura(0);
    setError(null);

    try {
      const res = await DocumentScannerService.analizarDocumentoLocal({
        archivos: paginas.map((p) => p.file),
        modoDocumento,
        onProgreso: (pct) => setProgresoLectura(pct)
      });

      if (res.ok) {
        setDatosDetectados(res.resultado);
        setTextoResumen(res.textoExtraido || '');
        setVistaVerificacionAbierta(true);
        return;
      }

      setError(res.error);
    } catch (err) {
      console.error('Error al analizar documento localmente:', err);
      setError('No se pudo leer el texto del documento. Puedes anexar el PDF y llenar manual.');
    } finally {
      setAnalizandoLocal(false);
    }
  };

  const guardarDocumentoConDatos = async (datosEstructuradosFinal, resumenTextoFinal) => {
    if (paginas.length === 0) {
      setError('Toma una foto o selecciona una imagen / PDF del documento.');
      return false;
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
        textoExtraido: (resumenTextoFinal || '').trim() || null,
        datosEstructurados: datosEstructuradosFinal || null
      });
      limpiarYCerrar();
      return true;
    } catch (err) {
      console.error(err);
      setError(err?.message || 'No se pudo procesar el PDF. Intenta con otro archivo.');
      return false;
    } finally {
      setProcesando(false);
    }
  };

  const handleConfirmarVistaDividida = async ({ datosVerificados, textoResumen: resumenFinal }) => {
    const resumenActualizado = resumenFinal || textoResumen;
    setDatosVerificadosConfirmados(datosVerificados);
    if (resumenFinal) {
      setTextoResumen(resumenFinal);
    }

    const guardadoExitoso = await guardarDocumentoConDatos(datosVerificados, resumenActualizado);
    if (!guardadoExitoso) {
      setVistaVerificacionAbierta(false);
    }
  };

  const handleGenerar = async () => {
    await guardarDocumentoConDatos(datosVerificadosConfirmados, textoResumen);
  };

  if (vistaVerificacionAbierta && datosDetectados) {
    return (
      <div data-tour-scope={tourScope} className="contents">
        <VistaVerificacionEscaneo
          paginas={paginas}
          datosIniciales={datosDetectados}
          modoDocumento={modoDocumento}
          onToggleModoDocumento={() => setModoDocumento((m) => !m)}
          onVolverACaptura={() => setVistaVerificacionAbierta(false)}
          onConfirmarVerificacion={handleConfirmarVistaDividida}
        />
      </div>
    );
  }

  const contienePdf = paginas.some((p) => p.esPdf);

  return (
    <div
      data-tour-scope={tourScope}
      className="fixed inset-0 h-dvh max-h-dvh bg-stone-950/75 backdrop-blur-[1px] z-[60] flex items-center justify-center safe-area-modal overflow-hidden"
    >
      <div className="bg-white dark:bg-stone-800 w-full max-w-sm rounded-2xl p-4 sm:p-5 shadow-2xl border border-stone-200 dark:border-stone-700 space-y-3.5 max-h-full overflow-y-auto no-scrollbar transition-colors">
        <div className="flex justify-between items-start gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-bold text-stone-800 dark:text-stone-100 truncate">
              Escanear o Subir Documento
            </h3>
            <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
              {etiquetaContexto}
            </p>
          </div>

          <button
            type="button"
            onClick={limpiarYCerrar}
            className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 p-1 shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        {/* Aviso informativo no intrusivo: Privacidad Offline + Documentos Impresos/Digitales */}
        <div
          data-tour="escaner-aviso"
          className="p-2.5 rounded-xl bg-amber-50/80 dark:bg-stone-900/90 border border-amber-300/60 dark:border-amber-500/35 space-y-1"
        >
          <div className="flex items-start gap-2 text-[11px] text-stone-700 dark:text-stone-200">
            <Info size={14} className="text-amber-500 shrink-0 mt-0.5" />
            <p className="leading-snug">
              <strong>Autocompletado para documentos digitales o impresos</strong> (PDFs de correos,
              informes y récipes impresos). No se recomienda para letra manuscrita de doctor.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 pl-5">
            <ShieldCheck size={12} className="shrink-0" />
            <span>100% privado y offline: tus documentos nunca salen de tu dispositivo.</span>
          </div>
        </div>

        {/* Botones de Captura: Cámara Trasera o Subir PDF / Imagen */}
        <div data-tour="escaner-fuente" className="grid grid-cols-2 gap-2.5">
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
            onClick={() => archivoInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl bg-stone-50 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-200 text-xs font-bold hover:bg-stone-100 dark:hover:bg-stone-700/70 transition"
          >
            <FileUp size={20} />
            <span>Subir PDF / Imagen</span>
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
            ref={archivoInputRef}
            type="file"
            accept="image/*,.pdf,application/pdf"
            multiple
            onChange={(e) => {
              agregarArchivos(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>

        {/* Vista Previa de Archivos Cargados + Botón de Lectura Local */}
        {paginas.length > 0 && (
          <div className="animate-emerger-carta space-y-2.5">
            {contienePdf ? (
              <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-400/50 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 shrink-0">
                    <FileText size={20} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block">
                      Archivo PDF Listo ({paginas[0].tamanoKB} KB)
                    </span>
                    <p className="text-xs font-bold text-stone-800 dark:text-stone-100 truncate">
                      {paginas[0].nombre}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => quitarPagina(0)}
                  className="p-1.5 rounded-lg bg-red-500/15 text-red-500 hover:bg-red-500/25 shrink-0"
                  title="Quitar PDF"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ) : (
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
            )}

            <button
              type="button"
              data-tour="escaner-ocr"
              onClick={handleLeerYAutocompletarLocal}
              disabled={analizandoLocal || procesando}
              className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-xs transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {analizandoLocal ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>
                    Leyendo documento localmente
                    {progresoLectura > 0 ? ` (${progresoLectura}%)` : '...'}
                  </span>
                </>
              ) : (
                <>
                  <ScanText size={15} />
                  <span>Leer y Autocompletar (Offline)</span>
                </>
              )}
            </button>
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

        {/* Opciones de Escaneo */}
        <div className="space-y-2 pt-1 border-t border-stone-200 dark:border-stone-700 text-xs">
          {!contienePdf && (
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
          )}

          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-stone-700 dark:text-stone-300 font-medium">
              Guardar copia PDF en Descargas del dispositivo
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
            data-tour="escaner-procesar"
            onClick={handleGenerar}
            disabled={procesando || paginas.length === 0}
            className="flex-1 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-stone-950 rounded-xl text-xs font-extrabold shadow-sm transition flex items-center justify-center gap-1.5"
          >
            {procesando ? <Loader2 size={15} className="animate-spin" /> : <FileCheck2 size={15} />}
            <span>
              {procesando
                ? 'Guardando...'
                : contienePdf
                  ? 'Anexar PDF y Datos'
                  : 'Generar y Anexar PDF'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}