import { useState, useRef } from 'react';
import {
  ShieldCheck,
  DownloadCloud,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  FileArchive
} from 'lucide-react';
import { RespaldoZipService } from '../../core/backup/respaldoZipService';

export default function PanelCopiaSeguridad({ onRestauracionCompletada }) {
  const [procesandoExport, setProcesandoExport] = useState(false);
  const [procesandoImport, setProcesandoImport] = useState(false);
  const [ultimoRespaldo, setUltimoRespaldo] = useState(() =>
    RespaldoZipService.obtenerFechaUltimoRespaldo()
  );
  const [archivoPendiente, setArchivoPendiente] = useState(null);
  const [estadoMensaje, setEstadoMensaje] = useState(null);

  const inputArchivoRef = useRef(null);

  const handleGuardarCopia = async () => {
    setEstadoMensaje(null);
    setProcesandoExport(true);

    const res = await RespaldoZipService.exportarCopiaSeguridad();
    setProcesandoExport(false);

    if (res.ok) {
      setUltimoRespaldo(res.fechaGuardado);
      setEstadoMensaje({
        tipo: 'exito',
        texto: res.mensaje
      });
    } else {
      setEstadoMensaje({
        tipo: 'error',
        texto: res.error
      });
    }
  };

  const handleSeleccionarArchivo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEstadoMensaje(null);
    setArchivoPendiente(file);
    e.target.value = '';
  };

  const handleConfirmarRestauracion = async () => {
    if (!archivoPendiente) return;
    setProcesandoImport(true);
    setEstadoMensaje(null);

    const res = await RespaldoZipService.restaurarCopiaSeguridad(archivoPendiente);
    setProcesandoImport(false);
    setArchivoPendiente(null);

    if (res.ok) {
      setEstadoMensaje({
        tipo: 'exito',
        texto: res.mensaje
      });
      if (typeof onRestauracionCompletada === 'function') {
        onRestauracionCompletada(res);
      }
    } else {
      setEstadoMensaje({
        tipo: 'error',
        texto: res.error
      });
    }
  };

  return (
    <section className="bg-white dark:bg-stone-800/90 p-4 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700/70 space-y-3.5 transition-colors">
      <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 shrink-0">
          <ShieldCheck size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100 leading-tight">
            Copia de Seguridad de tu Expediente
          </h3>
          <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5 leading-relaxed">
            Guarda o recupera tus tratamientos, registros de tomas, exámenes y récipes adjuntos en un
            solo archivo portátil de MediTracker.
          </p>
          {ultimoRespaldo && (
            <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 mt-1">
              Última copia guardada: {ultimoRespaldo}
            </p>
          )}
        </div>
      </div>

      {estadoMensaje && (
        <div
          className={`p-2.5 rounded-xl border text-xs font-semibold flex items-start gap-2 ${
            estadoMensaje.tipo === 'exito'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800/60 text-red-700 dark:text-red-300'
          }`}
        >
          {estadoMensaje.tipo === 'exito' ? (
            <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle size={15} className="shrink-0 mt-0.5" />
          )}
          <span>{estadoMensaje.texto}</span>
        </div>
      )}

      {archivoPendiente && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/70 space-y-2.5">
          <div className="flex items-start gap-2">
            <FileArchive size={16} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-stone-800 dark:text-stone-100 truncate">
                {archivoPendiente.name}
              </p>
              <p className="text-[11px] text-stone-600 dark:text-stone-300 mt-0.5">
                Al recuperar esta copia se actualizarán los datos de tu perfil actual con el
                contenido del respaldo.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={procesandoImport}
              onClick={() => setArchivoPendiente(null)}
              className="py-2 px-3 rounded-xl border border-stone-300 dark:border-stone-600 text-xs font-semibold text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700 transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={procesandoImport}
              onClick={handleConfirmarRestauracion}
              className="py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-extrabold transition"
            >
              {procesandoImport ? 'Recuperando...' : 'Confirmar y recuperar'}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          disabled={procesandoExport || procesandoImport}
          onClick={handleGuardarCopia}
          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-stone-950 text-xs font-extrabold shadow-xs transition"
        >
          <DownloadCloud size={16} />
          <span>{procesandoExport ? 'Preparando copia...' : 'Guardar copia de seguridad'}</span>
        </button>

        <button
          type="button"
          disabled={procesandoExport || procesandoImport}
          onClick={() => inputArchivoRef.current?.click()}
          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-stone-100 dark:bg-stone-900 hover:bg-stone-200/80 dark:hover:bg-stone-700 disabled:opacity-60 text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-stone-700 text-xs font-bold transition"
        >
          <UploadCloud size={16} className="text-amber-600 dark:text-amber-400" />
          <span>Recuperar copia de seguridad</span>
        </button>
      </div>

      <input
        ref={inputArchivoRef}
        type="file"
        accept=".zip,.json,application/zip,application/json"
        onChange={handleSeleccionarArchivo}
        className="hidden"
      />
    </section>
  );
}