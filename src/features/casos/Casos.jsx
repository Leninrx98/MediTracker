import { useState, useEffect } from 'react';
import { Plus, ClipboardList, Clock, Tag, User, Pill } from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import ModalNuevaObservacion from './ModalNuevaObservacion';

const FILTROS_CATEGORIA = [
  { key: 'TODAS', label: 'Todas' },
  { key: 'Soma / Síntoma', label: 'Síntomas' },
  { key: 'Efecto Secundario', label: 'Efectos Sec.' },
  { key: 'Indicación Médica', label: 'Indicaciones' },
  { key: 'General', label: 'General' }
];

export default function Casos() {
  const [bitacora, setBitacora] = useState([]);
  const [filtroCategoria, setFiltroCategoria] = useState('TODAS');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const cargarBitacora = () => {
    const data = StorageService.getBitacora();
    setBitacora(data);
  };

  useEffect(() => {
    cargarBitacora();
  }, []);

  const formatearFecha = (isoString) => {
    if (!isoString) return '';
    const fecha = new Date(isoString);
    return fecha.toLocaleString('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getBadgeStyle = (categoria) => {
    switch (categoria) {
      case 'Efecto Secundario':
        return 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300';
      case 'Indicación Médica':
        return 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300';
      case 'Soma / Síntoma':
        return 'bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300';
      default:
        return 'bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300';
    }
  };

  const notasFiltradas =
    filtroCategoria === 'TODAS'
      ? bitacora
      : bitacora.filter((nota) => nota.categoria === filtroCategoria);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 transition-colors">Casos y Bitácora</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">Historial inmutable de evolución y síntomas</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 dark:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium shadow-sm transition-colors flex items-center gap-1"
        >
          <Plus size={16} /> Nota
        </button>
      </div>

      {/* Filtros Rápidos */}
      {bitacora.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {FILTROS_CATEGORIA.map((f) => (
            <button
              key={f.key}
              onClick={() => setFiltroCategoria(f.key)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                filtroCategoria === f.key
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {notasFiltradas.length === 0 ? (
        <div className="bg-white dark:bg-gray-700 p-8 rounded-xl text-center border border-gray-100 dark:border-gray-600 transition-colors">
          <ClipboardList className="mx-auto text-gray-400 mb-2" size={32} />
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            {bitacora.length === 0
              ? 'No hay registros en la bitácora.'
              : 'No hay notas registradas en esta categoría.'}
          </p>
          {bitacora.length === 0 && (
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
              Presiona "+ Nota" para registrar síntomas u observaciones.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {notasFiltradas.map((nota) => (
            <div
              key={nota.id}
              className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 transition-colors"
            >
              <div className="flex justify-between items-start mb-2 border-b border-gray-100 dark:border-gray-700 pb-2 gap-2">
                <span
                  className={`${getBadgeStyle(
                    nota.categoria
                  )} text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider flex items-center gap-1`}
                >
                  <Tag size={10} /> {nota.categoria}
                </span>
                <span className="text-[11px] text-gray-400 flex items-center gap-1 shrink-0">
                  <Clock size={12} /> {formatearFecha(nota.fecha)}
                </span>
              </div>

              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100 mb-1">{nota.titulo}</h3>
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">{nota.descripcion}</p>

              {/* Vínculos Clínicos con Especialidad */}
              {(nota.medicamento || nota.medico) && (
                <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-700 flex flex-wrap gap-2">
                  {nota.medicamento && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-[11px] font-medium">
                      <Pill size={11} /> {nota.medicamento}
                    </span>
                  )}
                  {nota.medico && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-[11px] font-medium">
                      <User size={11} /> {nota.medico}
                      {nota.especialidad && nota.especialidad !== 'General' ? ` (${nota.especialidad})` : ''}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <ModalNuevaObservacion
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onObservacionAgregada={cargarBitacora}
      />
    </div>
  );
}