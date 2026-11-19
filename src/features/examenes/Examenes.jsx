import { useState, useEffect } from 'react';
import { Plus, FileText, Building2, MapPin, Trash2, Edit2, Calendar, ExternalLink } from 'lucide-react';
import { ExamenesStorageService } from '../../core/db/examenesStorage';
import { CurrencyService } from '../../core/currency/currencyService';
import { DocumentScannerService } from '../../core/documents/documentScannerService';
import ModalNuevoExamen from './ModalNuevoExamen';

export default function Examenes() {
  const [examenes, setExamenes] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [examenAEditar, setExamenAEditar] = useState(null);
  const [avisoDoc, setAvisoDoc] = useState(null);

  const cargarExamenes = () => {
    setExamenes(ExamenesStorageService.getExamenes());
  };

  useEffect(() => {
    cargarExamenes();
  }, []);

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

  const totalUsd = examenes.reduce((acc, e) => acc + (e.montoUsd || 0), 0);
  const totalBs = examenes.reduce((acc, e) => acc + (e.montoBs || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 transition-colors">Exámenes y Estudios</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">Radiografías, laboratorios y paraclínicos</p>
        </div>
        <button
          onClick={abrirNuevoExamen}
          className="bg-blue-600 dark:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium shadow-sm transition-colors flex items-center gap-1"
        >
          <Plus size={16} /> Añadir
        </button>
      </div>

      {avisoDoc && (
        <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 text-xs text-amber-800 dark:text-amber-300">
          {avisoDoc}
        </div>
      )}

      {/* Resumen Financiero de Exámenes */}
      {examenes.length > 0 && (
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 dark:from-blue-800 dark:to-indigo-900 text-white p-4 rounded-xl shadow-md flex justify-between items-center">
          <div>
            <p className="text-[11px] font-semibold text-blue-100 uppercase tracking-wider">Inversión Total en Estudios</p>
            <h3 className="text-2xl font-extrabold mt-0.5">${totalUsd.toFixed(2)}</h3>
          </div>
          <div className="text-right">
            <span className="text-xs text-blue-200 block">Bs. Total Acumulado</span>
            <span className="text-sm font-bold">Bs. {CurrencyService.formatVes(totalBs)}</span>
          </div>
        </div>
      )}

      {/* Lista de Exámenes */}
      {examenes.length === 0 ? (
        <div className="bg-white dark:bg-gray-700 p-8 rounded-xl text-center border border-gray-100 dark:border-gray-600 transition-colors">
          <FileText className="mx-auto text-gray-400 mb-2" size={32} />
          <p className="text-gray-500 dark:text-gray-400 text-sm">No has registrado exámenes o laboratorios.</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Presiona "+ Añadir" para ingresar un estudio.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {examenes.map((e) => {
            const esPropio = e.esControlPropio || e.medico === 'Control Propio' || e.medico === 'Sin Indicar';

            return (
              <div
                key={e.id}
                className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 transition-colors"
              >
                <div className="flex justify-between items-start mb-2 border-b border-gray-100 dark:border-gray-700 pb-2">
                  <div>
                    <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">{e.estudio}</h3>
                    {esPropio ? (
                      <span className="inline-block mt-0.5 text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400">
                        Control Preventivo / Iniciativa Propia
                      </span>
                    ) : (
                      <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold">
                        Indicado por: {e.medico}{' '}
                        {e.especialidad && e.especialidad !== 'General' ? `(${e.especialidad})` : ''}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => abrirEditarExamen(e)}
                      className="text-gray-400 hover:text-blue-500 p-1 rounded-lg transition"
                      title="Editar estudio"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleEliminar(e)}
                      className="text-gray-400 hover:text-red-500 p-1 rounded-lg transition"
                      title="Eliminar registro"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                  <p className="flex items-center gap-1 font-medium text-gray-700 dark:text-gray-200">
                    <Building2 size={14} className="text-gray-400" /> {e.centro}
                  </p>

                  {e.direccion && (
                    <p className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                      <MapPin size={14} className="text-gray-400" /> {e.direccion}
                    </p>
                  )}

                  {e.documentoRef && (
                    <button
                      type="button"
                      onClick={() => handleAbrirPdf(e.documentoRef)}
                      className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-[11px] font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition"
                    >
                      <FileText size={13} />
                      <span>Ver Documento PDF ({e.documentoRef.paginas} pág.)</span>
                      <ExternalLink size={11} />
                    </button>
                  )}
                </div>

                {/* Ficha Financiera y Fecha */}
                <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center bg-gray-50 dark:bg-gray-700/50 p-2 rounded-lg">
                  <div>
                    <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
                      Bs. {CurrencyService.formatVes(e.montoBs)}
                    </span>
                    {e.tasaBcv > 0 && (
                      <span className="text-[10px] text-gray-400 block">
                        Tasa: Bs. {CurrencyService.formatTasa(e.tasaBcv)}
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-extrabold text-blue-600 dark:text-blue-400">
                      ${e.montoUsd ? e.montoUsd.toFixed(2) : '0.00'}
                    </span>
                    <span className="text-[10px] text-gray-400 block flex items-center gap-0.5 justify-end mt-0.5">
                      <Calendar size={10} /> {e.fechaRegistro}
                    </span>
                  </div>
                </div>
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