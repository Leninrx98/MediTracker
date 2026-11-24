import { useState, useEffect } from 'react';
import {
  Plus,
  FileText,
  Building2,
  MapPin,
  Trash2,
  Edit2,
  Calendar,
  ExternalLink,
  ScanText,
  ChevronDown,
  ChevronUp,
  Check,
  X
} from 'lucide-react';
import { ExamenesStorageService } from '../../core/db/examenesStorage';
import { CurrencyService } from '../../core/currency/currencyService';
import { DocumentScannerService } from '../../core/documents/documentScannerService';
import ModalNuevoExamen from './ModalNuevoExamen';

export default function Examenes() {
  const [examenes, setExamenes] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [examenAEditar, setExamenAEditar] = useState(null);
  const [avisoDoc, setAvisoDoc] = useState(null);

  // Tarjetas colapsadas por defecto; se despliegan al tocarlas
  const [examenesExpandidos, setExamenesExpandidos] = useState({});

  // Control de desplegado del texto OCR revisado por examen
  const [ocrAbiertoId, setOcrAbiertoId] = useState(null);
  const [ocrEditandoId, setOcrEditandoId] = useState(null);
  const [ocrTextoTemp, setOcrTextoTemp] = useState('');

  const cargarExamenes = () => {
    setExamenes(ExamenesStorageService.getExamenes());
  };

  useEffect(() => {
    cargarExamenes();
  }, []);

  const toggleExamen = (id) => {
    setExamenesExpandidos((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const abrirNuevoExamen = () => {
    setExamenAEditar(null);
    setIsModalOpen(true);
  };

  const abrirEditarExamen = (examen) => {
    setExamenAEditar(examen);
    setIsModalOpen(true);
  };

  const handleEliminar = async (examen) => {
    if (examen.documentoRef?.docId) {
      await DocumentScannerService.eliminarPdfPorReferencia(examen.documentoRef.docId);
    }
    ExamenesStorageService.deleteExamen(examen.id);
    cargarExamenes();
  };

  const handleAbrirPdf = async (documentoRef) => {
    const res = await DocumentScannerService.abrirPdfPorReferencia(documentoRef);
    if (!res.ok) {
      setAvisoDoc(res.error);
      setTimeout(() => setAvisoDoc(null), 5000);
    }
  };

  const iniciarEdicionOcr = (examen) => {
    setOcrEditandoId(examen.id);
    setOcrTextoTemp(examen.documentoRef?.textoExtraido || '');
  };

  const guardarEdicionOcr = (examen) => {
    if (!examen.documentoRef) return;
    ExamenesStorageService.actualizarExamen(examen.id, {
      documentoRef: {
        ...examen.documentoRef,
        textoExtraido: ocrTextoTemp.trim() || null
      }
    });
    setOcrEditandoId(null);
    cargarExamenes();
  };

  const totalUsd = examenes.reduce((acc, e) => acc + (e.montoUsd || 0), 0);
  const totalBs = examenes.reduce((acc, e) => acc + (e.montoBs || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-stone-800 dark:text-stone-100 transition-colors">
            Exámenes y Estudios
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Radiografías, laboratorios y paraclínicos
          </p>
        </div>
        <button
          onClick={abrirNuevoExamen}
          className="bg-amber-500 hover:bg-amber-600 text-stone-950 px-3 py-1.5 rounded-xl text-xs font-extrabold shadow-xs transition-colors flex items-center gap-1"
        >
          <Plus size={16} /> Añadir
        </button>
      </div>

      {avisoDoc && (
        <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/60 text-xs text-amber-800 dark:text-amber-300">
          {avisoDoc}
        </div>
      )}

      {/* Resumen Financiero de Exámenes */}
      {examenes.length > 0 && (
        <div className="bg-white dark:bg-stone-800/90 border border-stone-200 dark:border-stone-700/70 p-4 rounded-2xl shadow-sm flex justify-between items-center">
          <div>
            <p className="text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
              Inversión Total en Estudios
            </p>
            <h3 className="text-2xl font-extrabold text-stone-800 dark:text-stone-100 mt-0.5">
              ${totalUsd.toFixed(2)}
            </h3>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-stone-400 block">Bs. Total Acumulado</span>
            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              Bs. {CurrencyService.formatVes(totalBs)}
            </span>
          </div>
        </div>
      )}

      {/* Lista de Exámenes Colapsables por Defecto */}
      {examenes.length === 0 ? (
        <div className="bg-white dark:bg-stone-800/90 p-8 rounded-2xl text-center border border-stone-200 dark:border-stone-700/70 transition-colors">
          <FileText className="mx-auto text-stone-400 mb-2" size={32} />
          <p className="text-stone-500 dark:text-stone-400 text-sm">
            No has registrado exámenes o laboratorios.
          </p>
          <p className="text-xs text-stone-400 dark:text-stone-500 mt-1">
            Presiona "+ Añadir" para ingresar un estudio.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {examenes.map((e) => {
            const esPropio =
              e.esControlPropio || e.medico === 'Control Propio' || e.medico === 'Sin Indicar';
            const tieneOcr = Boolean(e.documentoRef?.textoExtraido);
            const ocrDesplegado = ocrAbiertoId === e.id;
            const estaExpandido = Boolean(examenesExpandidos[e.id]);

            return (
              <div
                key={e.id}
                className="bg-white dark:bg-stone-800/90 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700/70 border-l-4 border-l-amber-500 dark:border-l-amber-400 overflow-hidden transition-colors"
              >
                {/* Cabecera Táctil Compacta */}
                <div
                  onClick={() => toggleExamen(e.id)}
                  className="p-3.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-stone-50 dark:hover:bg-stone-700/50 transition"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100 truncate">
                        {e.estudio}
                      </h3>
                      {e.documentoRef && (
                        <FileText size={13} className="text-amber-500 shrink-0" />
                      )}
                    </div>

                    {esPropio ? (
                      <span className="inline-block mt-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        Control Preventivo
                      </span>
                    ) : (
                      <p className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold truncate mt-0.5">
                        {e.medico}
                        {e.especialidad && e.especialidad !== 'General' ? ` (${e.especialidad})` : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {e.montoUsd > 0 && (
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/50 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                        ${e.montoUsd.toFixed(2)}
                      </span>
                    )}
                    {estaExpandido ? (
                      <ChevronUp size={18} className="text-stone-400" />
                    ) : (
                      <ChevronDown size={18} className="text-stone-400" />
                    )}
                  </div>
                </div>

                {/* Contenido Desplegable al Tocar */}
                {estaExpandido && (
                  <div className="px-3.5 pb-3.5 pt-2.5 border-t border-stone-100 dark:border-stone-700/70 space-y-2.5">
                    <div className="flex justify-between items-start gap-2">
                      <div className="space-y-1.5 text-xs text-stone-600 dark:text-stone-300 min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 font-medium text-stone-700 dark:text-stone-200">
                          <Building2 size={14} className="text-stone-400 shrink-0" /> {e.centro}
                        </p>

                        {e.direccion && (
                          <p className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400">
                            <MapPin size={14} className="text-stone-400 shrink-0" /> {e.direccion}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => abrirEditarExamen(e)}
                          className="text-stone-400 hover:text-amber-500 p-1.5 rounded-lg transition"
                          title="Editar estudio"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEliminar(e)}
                          className="text-stone-400 hover:text-red-500 p-1.5 rounded-lg transition"
                          title="Eliminar registro"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {e.documentoRef && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAbrirPdf(e.documentoRef)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-amber-700 dark:text-amber-300 text-[11px] font-bold hover:border-amber-400/60 transition"
                        >
                          <FileText size={13} />
                          <span>Ver PDF ({e.documentoRef.paginas} pág.)</span>
                          <ExternalLink size={11} />
                        </button>

                        {tieneOcr && (
                          <button
                            type="button"
                            onClick={() =>
                              setOcrAbiertoId((prev) => (prev === e.id ? null : e.id))
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold transition"
                          >
                            <ScanText size={13} />
                            <span>Texto OCR</span>
                            {ocrDesplegado ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Visor / Editor del Texto OCR Revisado */}
                    {tieneOcr && ocrDesplegado && (
                      <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/80 border border-stone-200 dark:border-stone-700 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                            Transcripción OCR del Estudio
                          </span>
                          {ocrEditandoId !== e.id && (
                            <button
                              type="button"
                              onClick={() => iniciarEdicionOcr(e)}
                              className="text-[10px] font-bold text-amber-600 dark:text-amber-400 hover:underline"
                            >
                              Corregir texto
                            </button>
                          )}
                        </div>

                        {ocrEditandoId === e.id ? (
                          <div className="space-y-1.5">
                            <textarea
                              rows={4}
                              value={ocrTextoTemp}
                              onChange={(ev) => setOcrTextoTemp(ev.target.value)}
                              className="w-full p-2 rounded-lg bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-600 text-xs text-stone-800 dark:text-stone-100"
                            />
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setOcrEditandoId(null)}
                                className="px-2 py-1 rounded-md bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 text-[11px] font-semibold flex items-center gap-1"
                              >
                                <X size={12} /> Cancelar
                              </button>
                              <button
                                type="button"
                                onClick={() => guardarEdicionOcr(e)}
                                className="px-2.5 py-1 rounded-md bg-amber-500 text-stone-950 text-[11px] font-extrabold flex items-center gap-1"
                              >
                                <Check size={12} /> Guardar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-[11px] text-stone-700 dark:text-stone-200 whitespace-pre-line leading-relaxed">
                            {e.documentoRef.textoExtraido}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Ficha Financiera y Fecha */}
                    <div className="pt-2 border-t border-stone-100 dark:border-stone-700/70 flex justify-between items-center bg-stone-50 dark:bg-stone-900/70 p-2.5 rounded-xl">
                      <div>
                        <span className="text-xs font-bold text-stone-700 dark:text-stone-200">
                          Bs. {CurrencyService.formatVes(e.montoBs)}
                        </span>
                        {e.tasaBcv > 0 && (
                          <span className="text-[10px] text-stone-400 block">
                            Tasa: Bs. {CurrencyService.formatTasa(e.tasaBcv)}
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                          ${e.montoUsd ? e.montoUsd.toFixed(2) : '0.00'}
                        </span>
                        <span className="text-[10px] text-stone-400 flex items-center gap-0.5 justify-end mt-0.5">
                          <Calendar size={10} /> {e.fechaRegistro}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ModalNuevoExamen
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onExamenAgregado={cargarExamenes}
        examenAEditar={examenAEditar}
      />
    </div>
  );
}