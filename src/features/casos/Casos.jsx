import { useState, useEffect } from 'react';
import {
  Plus,
  ClipboardList,
  Clock,
  Tag,
  User,
  Pill,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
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

  // Tarjetas colapsadas por defecto; se despliegan al tocarlas
  const [notasExpandidas, setNotasExpandidas] = useState({});

  const cargarBitacora = () => {
    const data = StorageService.getBitacora();
    setBitacora(data);
  };

  useEffect(() => {
    cargarBitacora();
  }, []);

  const toggleNota = (id) => {
    setNotasExpandidas((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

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

  const formatearFechaCorta = (isoString) => {
    if (!isoString) return '';
    const fecha = new Date(isoString);
    return fecha.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'short'
    });
  };

  const getBadgeStyle = (categoria) => {
    switch (categoria) {
      case 'Efecto Secundario':
        return 'bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/50';
      case 'Indicación Médica':
        return 'bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/50';
      case 'Soma / Síntoma':
        return 'bg-rose-100/80 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200/60 dark:border-rose-800/50';
      default:
        return 'bg-stone-100 dark:bg-stone-700/80 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-600/70';
    }
  };

  const notasFiltradas =
    filtroCategoria === 'TODAS'
      ? bitacora
      : bitacora.filter((nota) => (nota.categoria || 'General') === filtroCategoria);

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-stone-800 dark:text-stone-100 transition-colors">
            Casos y Bitácora
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Historial inmutable de evolución y síntomas
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-amber-500 hover:bg-amber-600 text-stone-950 px-3 py-1.5 rounded-xl text-xs font-extrabold shadow-xs transition-colors flex items-center gap-1"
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
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                filtroCategoria === f.key
                  ? 'bg-amber-500 text-stone-950 shadow-xs'
                  : 'bg-white dark:bg-stone-800/90 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700/70 hover:border-stone-300 dark:hover:border-stone-600'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {notasFiltradas.length === 0 ? (
        <div className="bg-white dark:bg-stone-800/90 p-8 rounded-2xl text-center border border-stone-200 dark:border-stone-700/70 transition-colors">
          <ClipboardList className="mx-auto text-stone-400 mb-2" size={32} />
          <p className="text-stone-500 dark:text-stone-400 text-sm">
            {bitacora.length === 0
              ? 'No hay registros en la bitácora.'
              : 'No hay notas registradas en esta categoría.'}
          </p>
          {bitacora.length === 0 && (
            <p className="text-xs text-stone-400 dark:text-stone-500 mt-1">
              Presiona "+ Nota" para registrar síntomas u observaciones.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {notasFiltradas.map((nota) => {
            const categoriaMostrar = nota.categoria || 'General';
            const tituloMostrar =
              nota.titulo ||
              (nota.medicamento ? `Observación: ${nota.medicamento}` : 'Nota de seguimiento');
            const cuerpoMostrar = nota.descripcion || nota.texto || '';
            const estaExpandida = Boolean(notasExpandidas[nota.id]);

            return (
              <div
                key={nota.id}
                className="bg-white dark:bg-stone-800/90 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700/70 border-l-4 border-l-amber-500 dark:border-l-amber-400 overflow-hidden transition-colors"
              >
                {/* Cabecera Táctil Compacta */}
                <div
                  onClick={() => toggleNota(nota.id)}
                  className="p-3.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-stone-50 dark:hover:bg-stone-700/50 transition"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`${getBadgeStyle(
                          categoriaMostrar
                        )} text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider inline-flex items-center gap-1`}
                      >
                        <Tag size={9} /> {categoriaMostrar}
                      </span>
                      <span className="text-[10px] text-stone-400">
                        • {formatearFechaCorta(nota.fecha)}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100 truncate mt-1">
                      {tituloMostrar}
                    </h3>
                  </div>

                  {estaExpandida ? (
                    <ChevronUp size={18} className="text-stone-400 shrink-0" />
                  ) : (
                    <ChevronDown size={18} className="text-stone-400 shrink-0" />
                  )}
                </div>

                {/* Contenido Desplegable al Tocar */}
                {estaExpandida && (
                  <div className="px-3.5 pb-3.5 pt-2.5 border-t border-stone-100 dark:border-stone-700/70 space-y-2.5">
                    <div className="flex items-center gap-1 text-[11px] text-stone-400">
                      <Clock size={12} />
                      <span>{formatearFecha(nota.fecha)}</span>
                    </div>

                    {cuerpoMostrar && (
                      <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                        {cuerpoMostrar}
                      </p>
                    )}

                    {/* Vínculos Clínicos con Especialidad */}
                    {(nota.medicamento || nota.medico) && (
                      <div className="pt-2 border-t border-stone-100 dark:border-stone-700/70 flex flex-wrap gap-2">
                        {nota.medicamento && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-500/30 text-[11px] font-semibold">
                            <Pill size={11} /> {nota.medicamento}
                          </span>
                        )}
                        {nota.medico && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-900/80 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 text-[11px] font-medium">
                            <User size={11} /> {nota.medico}
                            {nota.especialidad && nota.especialidad !== 'General'
                              ? ` (${nota.especialidad})`
                              : ''}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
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