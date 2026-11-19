import { useState, useRef } from 'react';
import { X, Camera, ImagePlus, FileCheck2, Trash2, Sparkles, Loader2 } from 'lucide-react';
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
    setError(null);
    onClose();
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

      onPdfGenerado(referencia);
      limpiarYCerrar();
    } catch (err) {
      console.error(err);
      setError('No se pudo generar el PDF. Intenta con otra imagen.');
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 w-full max-w-sm rounded-2xl p-5 shadow-2xl border border-gray-200 dark:border-gray-700 space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">Escanear a PDF</h3>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">{etiquetaContexto}</p>
          </div>
          <button onClick={limpiarYCerrar} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X size={20} />
          </button>
        </div>

        {/* Botones de Captura: Cámara Trasera o Galería */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => camaraInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300 text-xs font-bold hover:bg-blue-100 transition"
          >
            <Camera size={20} />
            <span>Tomar Foto</span>
          </button>

          <button
            type="button"
            onClick={() => galeriaInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-1.5 py-3 px-2 rounded-xl bg-gray-50 dark:bg-gray-700/60 border border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-200 text-xs font-bold hover:bg-gray-100 transition"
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
          <div className="space-y-2">
            <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
              Páginas en el PDF ({paginas.length}):
            </p>
            <div className="grid grid-cols-3 gap-2">
              {paginas.map((p, idx) => (
                <div
                  key={idx}
                  className="relative rounded-lg overflow-hidden border border-gray-200 dark:border-gray-600 aspect-[3/4] bg-gray-900"
                >
                  <img
                    src={p.previewUrl}
                    alt={`Página ${idx + 1}`}
                    className={`w-full h-full object-cover ${modoDocumento ? 'contrast-125 brightness-105' : ''}`}
                  />
                  <span className="absolute bottom-1 left-1 bg-black/70 text-white text-[10px] font-bold px-1.5 py-0.2 rounded">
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

        {/* Opciones de Escaneo */}
        <div className="space-y-2 pt-1 border-t border-gray-100 dark:border-gray-700 text-xs">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 font-medium">
              <Sparkles size={14} className="text-amber-500" /> Mejorar contraste de texto (Modo Escáner)
            </span>
            <input
              type="checkbox"
              checked={modoDocumento}
              onChange={(e) => setModoDocumento(e.target.checked)}
              className="w-4 h-4 accent-blue-600 rounded"
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-gray-700 dark:text-gray-300 font-medium">
              Guardar copia PDF en Descargas del teléfono
            </span>
            <input
              type="checkbox"
              checked={descargarCopia}
              onChange={(e) => setDescargarCopia(e.target.checked)}
              className="w-4 h-4 accent-blue-600 rounded"
            />
          </label>
        </div>

        {error && (
          <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 p-2 rounded-lg text-center">
            {error}
          </p>
        )}

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={limpiarYCerrar}
            disabled={procesando}
            className="flex-1 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleGenerar}
            disabled={procesando || paginas.length === 0}
            className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition flex items-center justify-center gap-1.5"
          >
            {procesando ? <Loader2 size={15} className="animate-spin" /> : <FileCheck2 size={15} />}
            <span>{procesando ? 'Generando...' : 'Generar y Anexar PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}