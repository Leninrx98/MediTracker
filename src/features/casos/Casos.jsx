import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Plus,
  ClipboardList,
  Clock,
  Tag,
  User,
  Pill,
  ArrowLeft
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
  const location = useLocation();
  const [bitacora, setBitacora] = useState([]);
  const [filtroCategoria, setFiltroCategoria] = useState('TODAS');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Nivel 2: nota enfocada en el mapa conceptual
  const [notaActivaId, setNotaActivaId] = useState(null);
  const [indiceCarrusel, setIndiceCarrusel] = useState(0);
  const carruselRef = useRef(null);

  const cargarBitacora = () => {
    const data = StorageService.getBitacora();
    setBitacora(data);
  };

  useEffect(() => {
    cargarBitacora();
  }, []);

  useEffect(() => {
    setNotaActivaId(null);
    setIndiceCarrusel(0);
  }, [location.pathname, location.key]);

  const handleScrollCarrusel = () => {
    const el = carruselRef.current;
    if (!el) return;
    const anchoPaso = (el.firstElementChild?.clientWidth || 272) + 12;
    const idx = Math.round(el.scrollLeft / anchoPaso);
    setIndiceCarrusel(Math.max(0, idx));
  };

  const irASlide = (idx) => {
    const el = carruselRef.current;
    if (!el) return;
    const anchoPaso = (el.firstElementChild?.clientWidth || 272) + 12;
    el.scrollTo({ left: idx * anchoPaso, behavior: 'smooth' });
    setIndiceCarrusel(idx);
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

  const getHeaderStyle = (categoria) => {
    switch (categoria) {
      case 'Efecto Secundario':
        return 'bg-amber-500 border-amber-600 text-stone-950';
      case 'Indicación Médica':
        return 'bg-emerald-600 border-emerald-700 text-white';
      case 'Soma / Síntoma':
        return 'bg-rose-600 border-rose-700 text-white';
      default:
        return 'bg-stone-800 border-stone-700 text-stone-100';
    }
  };

  const notasFiltradas = useMemo(() => {
    return filtroCategoria === 'TODAS'
      ? bitacora
      : bitacora.filter((nota) => (nota.categoria || 'General') === filtroCategoria);
  }, [bitacora, filtroCategoria]);

  const notaSeleccionada = useMemo(
    () => notasFiltradas.find((n) => n.id === notaActivaId) || null,
    [notasFiltradas, notaActivaId]
  );

  return (
    <div className="h-full min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
      {/* Cabecera Fija Compacta */}
      {!notaSeleccionada && (
        <div className="shrink-0 space-y-2 landscape:space-y-1.5">
          <div className="flex justify-between items-center gap-2">
            <div className="min-w-0">
              <h2 className="text-lg landscape:text-base font-bold text-stone-800 dark:text-stone-100 leading-tight transition-colors truncate">
                Casos y Bitácora
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                Historial inmutable de evolución y síntomas
              </p>
            </div>
            <button
              type="button"
              data-tour="casos-add"
              onClick={() => setIsModalOpen(true)}
              className="bg-amber-500 hover:bg-amber-600 text-stone-950 px-3 py-1.5 landscape:py-1 rounded-xl text-xs font-extrabold shadow-xs transition-colors flex items-center gap-1 shrink-0"
            >
              <Plus size={16} /> Nota
            </button>
          </div>

          {bitacora.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {FILTROS_CATEGORIA.map((f) => (
                <button
                  key={f.key}
                  onClick={() => {
                    setFiltroCategoria(f.key);
                    setIndiceCarrusel(0);
                    if (carruselRef.current) carruselRef.current.scrollTo({ left: 0 });
                  }}
                  className={`shrink-0 px-3 py-1 rounded-xl text-xs font-bold transition ${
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
        </div>
      )}

      {/* Escenario Central 100dvh */}
      <div className="flex-1 min-h-0 flex flex-col justify-center overflow-hidden">
        {notasFiltradas.length === 0 ? (
          <div className="bg-white dark:bg-stone-800/90 p-8 rounded-2xl text-center border border-stone-200 dark:border-stone-700/70 transition-colors my-auto">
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
        ) : !notaSeleccionada ? (
          /* NIVEL 1: CARRUSEL CENTRADO DE NOTAS DE BITÁCORA */
          <section className="flex-1 min-h-0 flex flex-col justify-center gap-2">
            <div className="shrink-0 flex items-center justify-between px-0.5">
              <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400 truncate">
                Toca una nota para leer el detalle y vínculos clínicos
              </span>
              <span className="px-2 py-0.5 rounded-full bg-stone-200/80 dark:bg-stone-800 text-[10px] font-extrabold text-amber-500 shrink-0 ml-2">
                {notasFiltradas.length}
              </span>
            </div>

            <div
              ref={carruselRef}
              onScroll={handleScrollCarrusel}
              className="flex-1 min-h-0 max-h-[325px] landscape:max-h-[205px] flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar items-stretch px-0.5"
            >
              {notasFiltradas.map((nota, idx) => {
                const categoriaMostrar = nota.categoria || 'General';
                const tituloMostrar =
                  nota.titulo ||
                  (nota.medicamento ? `Observación: ${nota.medicamento}` : 'Nota de seguimiento');
                const cuerpoMostrar = nota.descripcion || nota.texto || '';

                return (
                  <div
                    key={nota.id}
                    data-tour={idx === 0 ? 'casos-card' : undefined}
                    onClick={() => setNotaActivaId(nota.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setNotaActivaId(nota.id);
                    }}
                    className="snap-center shrink-0 w-72 landscape:w-80 h-full rounded-2xl border-2 border-stone-300 dark:border-stone-700/90 shadow-md hover:border-amber-500/70 cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between overflow-hidden bg-white dark:bg-stone-900"
                  >
                    <div className="w-full min-h-0 flex-1 flex flex-col">
                      <div
                        className={`shrink-0 px-3.5 py-2 landscape:py-1.5 text-center border-b-2 ${getHeaderStyle(
                          categoriaMostrar
                        )}`}
                      >
                        <span className="text-[9px] font-black uppercase tracking-widest block opacity-85 truncate">
                          {categoriaMostrar} • {formatearFechaCorta(nota.fecha)}
                        </span>
                        <h3 className="text-sm font-black leading-tight truncate mt-0.5">
                          {tituloMostrar}
                        </h3>
                      </div>

                      <div className="p-3.5 landscape:p-2.5 flex-1 flex flex-col justify-between gap-2 text-xs overflow-hidden">
                        {cuerpoMostrar ? (
                          <p className="text-stone-600 dark:text-stone-300 leading-relaxed line-clamp-4 landscape:line-clamp-2">
                            {cuerpoMostrar}
                          </p>
                        ) : (
                          <p className="text-stone-400 italic">Sin descripción adicional.</p>
                        )}

                        {(nota.medicamento || nota.medico) && (
                          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-stone-200/70 dark:border-stone-800">
                            {nota.medicamento && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-bold truncate max-w-full">
                                <Pill size={10} className="shrink-0" />
                                <span className="truncate">{nota.medicamento}</span>
                              </span>
                            )}
                            {nota.medico && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 text-[10px] font-semibold truncate max-w-full">
                                <User size={10} className="shrink-0" />
                                <span className="truncate">{nota.medico}</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 px-3.5 py-2 landscape:py-1.5 bg-stone-50 dark:bg-stone-950/70 border-t border-stone-200 dark:border-stone-800 text-center">
                      <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                        Tocar para leer completa
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {notasFiltradas.length > 1 && (
              <div className="shrink-0 flex items-center justify-center gap-1.5 pt-0.5">
                {notasFiltradas.map((n, idx) => (
                  <button
                    key={n.id}
                    type="button"
                    aria-label={`Ir a nota ${idx + 1}`}
                    onClick={() => irASlide(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      indiceCarrusel === idx
                        ? 'w-5 bg-amber-500'
                        : 'w-1.5 bg-stone-300 dark:bg-stone-700'
                    }`}
                  />
                ))}
              </div>
            )}
          </section>
        ) : (
          /* NIVEL 2: MODO ENFOQUE AISLADO (MAPA CONCEPTUAL EN PORTRAIT / 2 COLUMNAS EN LANDSCAPE) */
          (() => {
            const nota = notaSeleccionada;
            const categoriaMostrar = nota.categoria || 'General';
            const tituloMostrar =
              nota.titulo ||
              (nota.medicamento ? `Observación: ${nota.medicamento}` : 'Nota de seguimiento');
            const cuerpoMostrar = nota.descripcion || nota.texto || '';

            return (
              <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
                <div className="shrink-0 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setNotaActivaId(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 landscape:py-1 rounded-xl bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:text-amber-500 text-xs font-extrabold transition"
                  >
                    <ArrowLeft size={14} />
                    <span>Bitácora</span>
                  </button>

                  <span
                    className={`${getBadgeStyle(
                      categoriaMostrar
                    )} text-[10px] px-2.5 py-1 rounded-lg font-extrabold uppercase tracking-wider inline-flex items-center gap-1`}
                  >
                    <Tag size={10} /> {categoriaMostrar}
                  </span>
                </div>

                <div className="flex-1 min-h-0 overflow-hidden flex flex-col landscape:grid landscape:grid-cols-12 landscape:gap-3 landscape:items-stretch">
                  {/* NODO PADRE (CABECERA DE NOTA) */}
                  <div className="shrink-0 landscape:col-span-5 flex flex-col items-center justify-center">
                    <div
                      onClick={() => setNotaActivaId(null)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setNotaActivaId(null);
                      }}
                      className="animate-enfocar-carta w-full max-w-[285px] landscape:max-w-none rounded-2xl border-2 border-amber-500 ring-4 ring-amber-400/20 shadow-lg cursor-pointer overflow-hidden bg-white dark:bg-stone-900"
                    >
                      <div
                        className={`px-3.5 py-2.5 text-center border-b-2 ${getHeaderStyle(
                          categoriaMostrar
                        )}`}
                      >
                        <span className="text-[9px] font-black uppercase tracking-widest block opacity-85">
                          REGISTRO CLÍNICO
                        </span>
                        <h3 className="text-base font-black leading-tight mt-0.5 break-words">
                          {tituloMostrar}
                        </h3>
                      </div>

                      <div className="px-3.5 py-2 flex items-center justify-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400 font-semibold">
                        <Clock size={12} className="text-amber-500 shrink-0" />
                        <span>{formatearFecha(nota.fecha)}</span>
                      </div>
                    </div>

                    {/* Conector animado en T (Portrait) */}
                    <div className="animate-conector-t flex flex-col items-center landscape:hidden">
                      <div className="w-0.5 h-3.5 bg-amber-500/80" />
                      <div className="w-44 h-0.5 bg-amber-500/60 rounded-full" />
                    </div>
                  </div>

                  {/* NODO HIJO (RELATO COMPLETO Y VÍNCULOS) */}
                  <div className="flex-1 min-h-0 landscape:col-span-7 overflow-y-auto no-scrollbar pt-2 landscape:pt-0 pb-1">
                    <div className="animate-emerger-carta bg-white dark:bg-stone-900 p-4 rounded-2xl border-2 border-stone-200 dark:border-stone-700/80 shadow-sm space-y-3">
                      {cuerpoMostrar ? (
                        <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-200 leading-relaxed whitespace-pre-line">
                          {cuerpoMostrar}
                        </p>
                      ) : (
                        <p className="text-xs text-stone-400 italic">
                          Sin descripción registrada en esta entrada.
                        </p>
                      )}

                      {(nota.medicamento || nota.medico) && (
                        <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-wrap gap-2">
                          {nota.medicamento && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-500/30 text-xs font-bold">
                              <Pill size={13} /> {nota.medicamento}
                            </span>
                          )}
                          {nota.medico && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 text-xs font-semibold">
                              <User size={13} /> {nota.medico}
                              {nota.especialidad && nota.especialidad !== 'General'
                                ? ` (${nota.especialidad})`
                                : ''}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()
        )}
      </div>

      {/* Modal */}
      <ModalNuevaObservacion
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onObservacionAgregada={cargarBitacora}
      />
    </div>
  );
}