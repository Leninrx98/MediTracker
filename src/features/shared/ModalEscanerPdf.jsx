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
  AlertCircle
} from 'lucide-react';
import { createWorker } from 'tesseract.js';
import { DocumentScannerService } from '../../core/documents/documentScannerService';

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

  // Estados de OCR Seguro Local (Revisión Manual Obligatoria)
  const [ejecutandoOcr, setEjecutandoOcr] = useState(false);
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
    setError(null);
    onClose();
  };

  const handleExtraerTextoOcr = async () => {
    if (paginas.length === 0 || ejecutandoOcr) return;

    setEjecutandoOcr(true);
    setProgresoOcr(0);
    setError(null);

    let worker = null;
    try {
      worker = await createWorker('spa', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            setProgresoOcr(Math.round(m.progress * 100));
          }
        }
      });

      const fragmentos = [];
      for (let i = 0; i < paginas.length; i++) {
        const { data } = await worker.recognize(paginas[i].file);
        const limpio = (data?.text || '').trim();
        if (limpio) {
          fragmentos.push(paginas.length > 1 ? `[Pág. ${i + 1}]\n${limpio}` : limpio);
        }
      }

      setTextoOcr(fragmentos.join('\n\n'));
      setOcrEjecutado(true);
    } catch (err) {
      console.error('Error en OCR local:', err);
      setError('No se pudo leer el texto automáticamente (requiere descargar el idioma la 1ra vez). Puedes escribirlo o corregirlo manualmente.');
      setOcrEjecutado(true);
    } finally {
      if (worker) {
        await worker.terminate();
      }
      setEjecutandoOcr(false);
    }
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
        textoExtraido: textoOcr.trim() || null
      });
      limpiarYCerrar();
    } catch (err) {
      console.error(err);
      setError('No se pudo generar el PDF. Intenta con otra imagen.');
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-stone-950/70 backdrop-blur-[1px] z-[60] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-stone-800 w-full max-w-sm rounded-2xl p-5 shadow-2xl border border-stone-200 dark:border-stone-700 space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar transition-colors">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-base font-bold text-stone-800 dark:text-stone-100">Escanear a PDF</h3>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">{etiquetaContexto}</p>
          </div>
          <button
            onClick={limpiarYCerrar}
            className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
          >
            <X size={20} />
          </button>
        </div>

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

        {/* Vista Previa de Páginas Capturadas */}
        {paginas.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                Páginas en el PDF ({paginas.length}):
              </p>

              <button
                type="button"
                onClick={handleExtraerTextoOcr}
                disabled={ejecutandoOcr || procesando}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition disabled:opacity-50"
              >
                {ejecutandoOcr ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>Leyendo {progresoOcr}%</span>
                  </>
                ) : (
                  <>
                    <ScanText size={13} />
                    <span>Leer Texto (OCR)</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {paginas.map((p, idx) => (
                <div
                  key={idx}
                  className="relative rounded-lg overflow-hidden border border-stone-200 dark:border-stone-700 aspect-[3/4] bg-stone-950"
                >
                  <img
                    src={p.previewUrl}
                    alt={`Página ${idx + 1}`}
                    className={`w-full h-full object-cover ${modoDocumento ? 'contrast-125 brightness-105' : ''}`}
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
          </div>
        )}

        {/* Área de Revisión y Edición Manual del Texto OCR */}
        {(ocrEjecutado || textoOcr) && (
          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/80 border border-amber-300/60 dark:border-amber-500/30 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400 flex items-center gap-1">
                <AlertCircle size={12} /> Revisión Manual Obligatoria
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
              rows={4}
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
              <Sparkles size={14} className="text-amber-500" /> Mejorar contraste de texto (Modo Escáner)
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
          <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 p-2 rounded-lg text-center">
            {error}
          </p>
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