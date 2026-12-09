import { useState, useRef } from 'react';
import {
  ArrowLeft,
  Award,
  Maximize2,
  Minimize2,
  MessageSquarePlus,
  CheckCircle2,
  Clock,
  XCircle,
  Edit3,
  X
} from 'lucide-react';
import { AdherenciaService, getHoyISO } from '../../core/db/adherenciaService';
import { StorageService } from '../../core/db/storage';

export function GraficoCumplimientoFicha({
  stats,
  titulo = 'Gráficos y Porcentaje de Cumplimiento',
  compacto = false
}) {
  const radio = compacto ? 16 : 22;
  const circunferencia = 2 * Math.PI * radio;

  const tieneGrises = (stats.grises || 0) > 0;
  const sinEvaluables = stats.evaluadas === 0;

  const arcoVerde = sinEvaluables ? 0 : (stats.pctVerde / 100) * circunferencia;
  const arcoAmarillo = sinEvaluables ? 0 : (stats.pctAmarillo / 100) * circunferencia;
  const arcoRojo = sinEvaluables ? 0 : (stats.pctRojo / 100) * circunferencia;
  const arcoGrisSolo = sinEvaluables && tieneGrises ? circunferencia : 0;

  const colorPrincipal = sinEvaluables
    ? 'text-stone-500 dark:text-stone-400'
    : stats.porcentajeCumplimiento >= 80
      ? 'text-emerald-600 dark:text-emerald-400'
      : stats.porcentajeCumplimiento >= 50
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600 dark:text-red-400';

  return (
    <div
      className={`${
        compacto ? 'p-2.5 space-y-1.5' : 'p-3 space-y-2.5'
      } rounded-xl bg-stone-50 dark:bg-stone-950/70 border border-stone-200 dark:border-stone-800`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[9px] font-extrabold uppercase tracking-wider text-stone-500 dark:text-stone-400 leading-tight truncate">
          {titulo}
        </span>
        <span className={`text-xs font-black shrink-0 ${colorPrincipal}`}>
          {!sinEvaluables
            ? `${stats.porcentajeCumplimiento}%`
            : tieneGrises
              ? 'Previo a la app'
              : 'Sin evaluar'}
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="relative shrink-0 flex items-center justify-center">
          <svg
            width={compacto ? 42 : 56}
            height={compacto ? 42 : 56}
            viewBox={compacto ? '0 0 42 42' : '0 0 56 56'}
            className="-rotate-90"
          >
            <circle
              cx={compacto ? 21 : 28}
              cy={compacto ? 21 : 28}
              r={radio}
              fill="transparent"
              stroke="currentColor"
              strokeWidth={compacto ? 4.5 : 6}
              className="text-stone-200 dark:text-stone-800"
            />
            {sinEvaluables && tieneGrises && (
              <circle
                cx={compacto ? 21 : 28}
                cy={compacto ? 21 : 28}
                r={radio}
                fill="transparent"
                stroke="#78716c"
                strokeWidth={compacto ? 4.5 : 6}
                strokeDasharray={`${arcoGrisSolo} ${circunferencia}`}
                strokeDashoffset={0}
              />
            )}
            {!sinEvaluables && (
              <>
                <circle
                  cx={compacto ? 21 : 28}
                  cy={compacto ? 21 : 28}
                  r={radio}
                  fill="transparent"
                  stroke="#10b981"
                  strokeWidth={compacto ? 4.5 : 6}
                  strokeDasharray={`${arcoVerde} ${circunferencia}`}
                  strokeDashoffset={0}
                />
                <circle
                  cx={compacto ? 21 : 28}
                  cy={compacto ? 21 : 28}
                  r={radio}
                  fill="transparent"
                  stroke="#f59e0b"
                  strokeWidth={compacto ? 4.5 : 6}
                  strokeDasharray={`${arcoAmarillo} ${circunferencia}`}
                  strokeDashoffset={-arcoVerde}
                />
                <circle
                  cx={compacto ? 21 : 28}
                  cy={compacto ? 21 : 28}
                  r={radio}
                  fill="transparent"
                  stroke="#ef4444"
                  strokeWidth={compacto ? 4.5 : 6}
                  strokeDasharray={`${arcoRojo} ${circunferencia}`}
                  strokeDashoffset={-(arcoVerde + arcoAmarillo)}
                />
              </>
            )}
          </svg>
          <span className="absolute text-[9px] font-black text-stone-800 dark:text-stone-100">
            {!sinEvaluables ? `${stats.porcentajeCumplimiento}%` : '—'}
          </span>
        </div>

        <div className={`flex-1 ${compacto ? 'space-y-1' : 'space-y-1.5'} min-w-0`}>
          <div className="space-y-0.5">
            <div className="flex justify-between text-[9px] font-bold">
              <span className="text-emerald-600 dark:text-emerald-400">A tiempo</span>
              <span className="text-stone-600 dark:text-stone-300">
                {stats.pctVerde}% ({stats.verdes})
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                style={{ width: `${stats.pctVerde}%` }}
              />
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between text-[9px] font-bold">
              <span className="text-amber-600 dark:text-amber-400">Retraso</span>
              <span className="text-stone-600 dark:text-stone-300">
                {stats.pctAmarillo}% ({stats.amarillas})
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-300"
                style={{ width: `${stats.pctAmarillo}%` }}
              />
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between text-[9px] font-bold">
              <span className="text-red-600 dark:text-red-400">No cumplida</span>
              <span className="text-stone-600 dark:text-stone-300">
                {stats.pctRojo}% ({stats.rojas})
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
              <div
                className="h-full bg-red-500 rounded-full transition-all duration-300"
                style={{ width: `${stats.pctRojo}%` }}
              />
            </div>
          </div>

          {tieneGrises && (
            <div className="space-y-0.5 pt-0.5">
              <div className="flex justify-between text-[9px] font-bold">
                <span className="text-stone-500 dark:text-stone-400">Previo a la app</span>
                <span className="text-stone-500 dark:text-stone-400">
                  {stats.pctGris ?? 100}% ({stats.grises})
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
                <div
                  className="h-full bg-stone-400 dark:bg-stone-500 rounded-full transition-all duration-300"
                  style={{ width: `${stats.pctGris ?? 100}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {sinEvaluables && tieneGrises && (
        <p className="text-[10px] text-stone-500 dark:text-stone-400 leading-snug pt-0.5">
          Tomas anteriores al registro en la app (estado neutro; no cuentan como omitidas).
        </p>
      )}
    </div>
  );
}

export default function RegistroTratamientosMap({
  fichasResumenDashboard,
  fichaSeleccionada,
  semanaAmpliada,
  resumenFinalItem,
  onSeleccionarFicha,
  onAbrirSemanaDetalle,
  onAbrirResumenFinal,
  onCerrarResumenFinal,
  onEditarContextoAmarillo,
  onActualizarTomaPrevia
}) {
  const [indiceCarruselFichas, setIndiceCarruselFichas] = useState(0);
  const carruselFichasRef = useRef(null);

  // Selector rápido de edición libre de cualquier celda en la Cuadrícula Diaria (Ticket B.2)
  const [celdaEditandoModal, setCeldaEditandoModal] = useState(null);

  const hoyISO = getHoyISO();

  const handleScrollCarrusel = () => {
    const el = carruselFichasRef.current;
    if (!el) return;
    const anchoPaso = (el.firstElementChild?.clientWidth || 300) + 12;
    const idx = Math.round(el.scrollLeft / anchoPaso);
    setIndiceCarruselFichas(Math.max(0, idx));
  };

  const irASlideFicha = (idx) => {
    const el = carruselFichasRef.current;
    if (!el) return;
    const anchoPaso = (el.firstElementChild?.clientWidth || 300) + 12;
    el.scrollTo({ left: idx * anchoPaso, behavior: 'smooth' });
    setIndiceCarruselFichas(idx);
  };

  const getEstiloCeldaExcel = (estado, esEditable = false) => {
    const cursorClase = esEditable
      ? 'cursor-pointer hover:ring-2 hover:ring-amber-400/70 active:scale-95 transition'
      : '';

    switch (estado) {
      case 'verde':
        return `bg-emerald-500/20 border-emerald-500/50 text-emerald-700 dark:text-emerald-300 ${cursorClase}`;
      case 'amarillo':
        return `bg-amber-400/25 border-amber-500/60 text-amber-800 dark:text-amber-300 ${cursorClase}`;
      case 'rojo':
        return `bg-red-500/20 border-red-500/50 text-red-700 dark:text-red-300 ${cursorClase}`;
      case 'gris':
        return `bg-stone-300/70 dark:bg-stone-800 border-stone-400/70 dark:border-stone-600 text-stone-700 dark:text-stone-300 ${cursorClase}`;
      default:
        return `bg-stone-200/70 dark:bg-stone-800/70 border-stone-300/70 dark:border-stone-700 text-stone-500 dark:text-stone-400 ${cursorClase}`;
    }
  };

  const abrirSelectorCeldaLibre = (tratamiento, dia, celda) => {
    if (!dia?.fechaISO || dia.fechaISO > hoyISO) return;

    const estadoInicial = ['verde', 'amarillo', 'rojo'].includes(celda.estado)
      ? celda.estado
      : 'verde';

    setCeldaEditandoModal({
      tratamiento,
      diaNumero: dia.diaNumero,
      etiquetaDiaFecha: dia.etiquetaDiaFecha,
      fechaISO: dia.fechaISO,
      hora: celda.hora,
      estadoActual: celda.estado,
      nuevoEstado: estadoInicial,
      notaContexto: celda.notaContexto || ''
    });
  };

  const guardarCambioCeldaLibre = (e) => {
    e.preventDefault();
    if (!celdaEditandoModal) return;

    const { tratamiento, fechaISO, hora, nuevoEstado, notaContexto } = celdaEditandoModal;
    AdherenciaService.establecerEstadoCeldaManual(
      tratamiento,
      fechaISO,
      hora,
      nuevoEstado,
      { notaContexto }
    );

    if (notaContexto && notaContexto.trim()) {
      StorageService.saveNotaBitacora({
        tratamientoId: tratamiento.id,
        medicamento: tratamiento.medicamento,
        medico: tratamiento.medico,
        categoria: 'General',
        titulo: `Registro manual ${hora} (${fechaISO})`,
        descripcion: notaContexto.trim()
      });
    }

    if (onActualizarTomaPrevia) {
      // Notificar al padre si escucha cambios adicionales
    }
    void onEditarContextoAmarillo;

    setCeldaEditandoModal(null);
  };

  const renderDetallePautaResumen = (item) => {
    const dosis = item?.tratamiento?.dosis || 'Dosis indicada';
    const horas = Array.isArray(item?.horas) ? item.horas : [];
    const frec = item?.tratamiento?.frecuencia || '';
    if (horas.length > 0) {
      return `${dosis} • ${horas.join(', ')}`;
    }
    return frec ? `${dosis} • ${frec}` : dosis;
  };

  const esUnicaFicha = fichasResumenDashboard.length === 1;

  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-1.5 overflow-hidden">
      {resumenFinalItem ? (
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar py-1 flex flex-col justify-center">
          <div className="animate-emerger-carta bg-white dark:bg-stone-900 rounded-2xl border-2 border-amber-500 shadow-xl overflow-hidden max-w-lg mx-auto w-full">
            <div className="bg-amber-500 border-b-2 border-amber-600 text-stone-950 px-4 py-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-black uppercase tracking-widest block opacity-85 truncate">
                  RESUMEN FINAL DEL TRATAMIENTO
                </span>
                <h3 className="text-lg font-black leading-tight truncate">
                  {resumenFinalItem.tratamiento.medicamento}
                </h3>
              </div>
              <Award size={22} className="shrink-0" />
            </div>

            <div className="p-4 space-y-3">
              <div className="divide-y divide-stone-200/80 dark:divide-stone-800 text-xs">
                <div className="pb-2 flex justify-between gap-2">
                  <span className="text-stone-500 dark:text-stone-400">Especialista</span>
                  <span className="font-bold text-stone-800 dark:text-stone-100 truncate">
                    {resumenFinalItem.tratamiento.medico || 'General'}
                  </span>
                </div>
                <div className="py-2 flex justify-between gap-2">
                  <span className="text-stone-500 dark:text-stone-400">Pauta</span>
                  <span className="font-bold text-stone-800 dark:text-stone-100 truncate">
                    {renderDetallePautaResumen(resumenFinalItem)}
                  </span>
                </div>
                <div className="pt-2 flex justify-between gap-2">
                  <span className="text-stone-500 dark:text-stone-400">Duración</span>
                  <span className="font-bold text-stone-800 dark:text-stone-100">
                    {resumenFinalItem.totalSemanas} semana(s) •{' '}
                    {resumenFinalItem.stats.totalConPrevios ?? resumenFinalItem.stats.evaluadas} tomas
                  </span>
                </div>
              </div>

              <GraficoCumplimientoFicha
                stats={resumenFinalItem.stats}
                titulo="Gráficos y Balance Final"
              />

              <button
                type="button"
                onClick={onCerrarResumenFinal}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-black uppercase tracking-wide flex items-center justify-center gap-2 transition"
              >
                <ArrowLeft size={15} />
                <span>Volver a Tratamientos</span>
              </button>
            </div>
          </div>
        </div>
      ) : fichasResumenDashboard.length === 0 ? (
        <div className="bg-white dark:bg-stone-800/90 p-8 rounded-2xl text-center border border-stone-200 dark:border-stone-700/70 my-auto">
          <p className="text-stone-500 dark:text-stone-400 text-sm">
            No hay tratamientos activos para este filtro.
          </p>
        </div>
      ) : !fichaSeleccionada ? (
        <section className="flex-1 min-h-0 flex flex-col justify-center gap-2">
          <div className="shrink-0 flex items-center justify-between px-0.5">
            <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400 truncate">
              Toca una ficha para enfocarla y desplegar sus semanas
            </span>
            <span className="px-2 py-0.5 rounded-full bg-stone-200/80 dark:bg-stone-800 text-[10px] font-extrabold text-amber-500 shrink-0 ml-2">
              {fichasResumenDashboard.length}
            </span>
          </div>

          <div
            ref={carruselFichasRef}
            onScroll={handleScrollCarrusel}
            className={`flex-1 min-h-0 max-h-[295px] landscape:max-h-[215px] flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar items-stretch ${
              esUnicaFicha ? 'justify-center px-1' : 'px-4'
            }`}
          >
            {fichasResumenDashboard.map((ficha) => {
              const { tratamiento: t, vigencia, stats, numero, esHistorial } = ficha;

              return (
                <div
                  key={t.id}
                  onClick={() => onSeleccionarFicha(t.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onSeleccionarFicha(t.id);
                  }}
                  className={`snap-center shrink-0 h-full rounded-2xl border-2 border-stone-300 dark:border-stone-700/90 shadow-md hover:border-amber-500/70 cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between overflow-hidden bg-white dark:bg-stone-900 ${
                    esUnicaFicha
                      ? 'w-full max-w-sm'
                      : 'w-[84%] max-w-[310px] landscape:w-80'
                  }`}
                >
                  <div className="w-full min-h-0 flex-1 flex flex-col">
                    <div
                      className={`shrink-0 px-3.5 py-2.5 landscape:py-1.5 text-center border-b-2 ${
                        esHistorial
                          ? 'bg-stone-700 border-stone-600 text-stone-100'
                          : vigencia.finalizado
                            ? 'bg-emerald-600 border-emerald-700 text-white'
                            : 'bg-amber-500 border-amber-600 text-stone-950'
                      }`}
                    >
                      <span className="text-[9px] font-black uppercase tracking-widest block opacity-85 truncate">
                        TRATAMIENTO Nº {numero} •{' '}
                        {esHistorial
                          ? 'HISTORIAL / EXPEDIENTE'
                          : vigencia.finalizado
                            ? 'COMPLETADO'
                            : 'FICHA RESUMEN'}
                      </span>
                      <h3 className="text-base landscape:text-sm font-black leading-tight truncate mt-0.5">
                        {t.medicamento}
                      </h3>
                    </div>

                    <div className="px-4 py-2.5 landscape:py-1.5 flex-1 min-h-0 flex flex-col justify-center">
                      <div className="divide-y divide-stone-200/80 dark:divide-stone-800 text-xs">
                        <div className="pb-2 landscape:pb-1 flex items-center justify-between gap-2">
                          <span className="text-stone-500 dark:text-stone-400">
                            Especialista
                          </span>
                          <span className="font-bold text-stone-800 dark:text-stone-100 truncate">
                            {t.medico || 'General'}
                          </span>
                        </div>

                        <div className="py-2 landscape:py-1 flex items-center justify-between gap-2">
                          <span className="text-stone-500 dark:text-stone-400">
                            Dosis / Pauta
                          </span>
                          <span className="font-bold text-stone-800 dark:text-stone-100 truncate">
                            {t.dosis || 'Indicada'} •{' '}
                            {ficha.horas.length > 0
                              ? ficha.horas.join(', ')
                              : t.frecuencia || 'Pauta'}
                          </span>
                        </div>

                        <div className="pt-2 landscape:pt-1 flex items-center justify-between gap-2">
                          <span className="text-stone-500 dark:text-stone-400">Progreso</span>
                          <span className="font-extrabold text-amber-600 dark:text-amber-400">
                            {vigencia.diasTotales
                              ? `Día ${vigencia.diaActual} de ${vigencia.diasTotales}`
                              : `Día ${vigencia.diaActual}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 px-3.5 py-2 landscape:py-1.5 bg-stone-50 dark:bg-stone-950/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider">
                    <span className="text-amber-600 dark:text-amber-400 truncate">
                      Tocar para enfocar
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAbrirResumenFinal({
                          tratamiento: t,
                          vigencia,
                          horas: ficha.horas,
                          stats,
                          totalSemanas: ficha.semanas.length
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-stone-200 dark:bg-stone-800 hover:bg-amber-500 hover:text-stone-950 text-stone-800 dark:text-stone-200 text-[10px] font-extrabold transition shrink-0"
                    >
                      Resumen Final
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {fichasResumenDashboard.length > 1 && (
            <div className="shrink-0 flex items-center justify-center gap-1.5 pt-0.5">
              {fichasResumenDashboard.map((f, idx) => (
                <button
                  key={f.tratamiento.id}
                  type="button"
                  aria-label={`Ir a ${f.tratamiento.medicamento}`}
                  onClick={() => irASlideFicha(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    indiceCarruselFichas === idx
                      ? 'w-5 bg-amber-500'
                      : 'w-1.5 bg-stone-300 dark:bg-stone-700'
                  }`}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
          <div className="shrink-0 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onSeleccionarFicha(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 landscape:py-1 rounded-xl bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:text-amber-500 text-xs font-extrabold transition"
            >
              <ArrowLeft size={14} />
              <span>Todas las fichas</span>
            </button>

            <span className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400">
              {fichaSeleccionada.semanas.length} semana(s)
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto landscape:overflow-hidden no-scrollbar space-y-2.5 landscape:space-y-0 py-1 landscape:py-0 landscape:grid landscape:grid-cols-12 landscape:gap-3 landscape:items-stretch">
            <div className="landscape:col-span-5 landscape:overflow-y-auto no-scrollbar flex flex-col items-center landscape:justify-between gap-2">
              <div className="w-full flex flex-col items-center">
                <div
                  onClick={() => onSeleccionarFicha(null)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onSeleccionarFicha(null);
                  }}
                  className="animate-enfocar-carta w-full max-w-[300px] landscape:max-w-none rounded-2xl border-2 border-amber-500 ring-4 ring-amber-400/20 shadow-lg cursor-pointer overflow-hidden bg-white dark:bg-stone-900"
                >
                  <div
                    className={`px-3.5 py-2 text-center border-b-2 ${
                      fichaSeleccionada.esHistorial
                        ? 'bg-stone-700 border-stone-600 text-stone-100'
                        : fichaSeleccionada.vigencia.finalizado
                          ? 'bg-emerald-600 border-emerald-700 text-white'
                          : 'bg-amber-500 border-amber-600 text-stone-950'
                    }`}
                  >
                    <span className="text-[9px] font-black uppercase tracking-widest block opacity-85 truncate">
                      TRATAMIENTO Nº {fichaSeleccionada.numero} •{' '}
                      {fichaSeleccionada.tratamiento.medico || 'General'}
                    </span>
                    <h3 className="text-base font-black leading-tight truncate mt-0.5">
                      {fichaSeleccionada.tratamiento.medicamento}
                    </h3>
                  </div>

                  <div className="px-3.5 py-1.5 flex items-center justify-between text-[11px]">
                    <span className="text-stone-500 dark:text-stone-400">Progreso:</span>
                    <span className="font-extrabold text-amber-600 dark:text-amber-400">
                      {fichaSeleccionada.vigencia.diasTotales
                        ? `Día ${fichaSeleccionada.vigencia.diaActual} de ${fichaSeleccionada.vigencia.diasTotales}`
                        : `Día ${fichaSeleccionada.vigencia.diaActual}`}
                    </span>
                  </div>
                </div>

                <div className="animate-conector-t flex flex-col items-center landscape:hidden">
                  <div className="w-0.5 h-3 bg-amber-500/80" />
                  <div className="w-40 h-0.5 bg-amber-500/60 rounded-full" />
                </div>
              </div>

              <div className="hidden landscape:block w-full bg-white dark:bg-stone-900 rounded-2xl border-2 border-stone-300 dark:border-stone-700/90 shadow-md overflow-hidden">
                <div className="px-3 py-1.5 bg-stone-100 dark:bg-stone-800 border-b border-stone-200 dark:border-stone-700 flex items-center justify-between">
                  <span className="text-[9px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400">
                    BALANCE CONSOLIDADO
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onAbrirResumenFinal({
                        tratamiento: fichaSeleccionada.tratamiento,
                        vigencia: fichaSeleccionada.vigencia,
                        horas: fichaSeleccionada.horas,
                        stats: fichaSeleccionada.stats,
                        totalSemanas: fichaSeleccionada.semanas.length
                      })
                    }
                    className="px-2 py-0.5 rounded-md bg-amber-500 text-stone-950 text-[9px] font-extrabold"
                  >
                    Ficha Final
                  </button>
                </div>
                <div className="p-2.5">
                  <GraficoCumplimientoFicha
                    stats={fichaSeleccionada.stats}
                    titulo="Porcentaje Total Acumulado"
                    compacto
                  />
                </div>
              </div>
            </div>

            <div className="landscape:col-span-7 landscape:overflow-y-auto no-scrollbar space-y-2.5">
              {!semanaAmpliada ? (
                <div
                  key={`${fichaSeleccionada.tratamiento.id}_semanas_grid`}
                  className={`animate-emerger-carta grid gap-2.5 ${
                    fichaSeleccionada.semanas.length > 1
                      ? 'grid-cols-2'
                      : 'grid-cols-1 max-w-xs mx-auto'
                  }`}
                >
                  {fichaSeleccionada.semanas.map((sem) => {
                    const claveSem = `${fichaSeleccionada.tratamiento.id}_sem_${sem.semanaNumero}`;

                    return (
                      <button
                        key={claveSem}
                        type="button"
                        onClick={() => onAbrirSemanaDetalle(claveSem)}
                        className={`w-full min-w-0 min-h-[185px] landscape:min-h-[155px] rounded-2xl border-2 text-left transition-all active:scale-[0.98] flex flex-col justify-between overflow-hidden bg-white dark:bg-stone-900 ${
                          sem.esActiva
                            ? 'border-amber-500/80 shadow-md'
                            : 'border-stone-300 dark:border-stone-700 shadow-sm opacity-95'
                        }`}
                      >
                        <div className="w-full min-w-0">
                          <div
                            className={`px-2.5 py-2 text-center border-b-2 ${
                              sem.esTodaPreviaApp
                                ? 'bg-stone-700 border-stone-600 text-stone-200'
                                : sem.esCompletada
                                  ? 'bg-amber-400 border-amber-500 text-stone-950'
                                  : 'bg-stone-800 border-stone-700 text-amber-400'
                            }`}
                          >
                            <span
                              className={`text-[8px] font-black uppercase tracking-wider block truncate ${
                                sem.esTodaPreviaApp
                                  ? 'text-stone-300'
                                  : sem.esCompletada
                                    ? 'text-stone-900/80'
                                    : 'text-stone-300'
                              }`}
                            >
                              {sem.esTodaPreviaApp
                                ? 'PREVIO APP'
                                : sem.esCompletada
                                  ? 'COMPLETADA'
                                  : 'ACTIVA'}{' '}
                              • {sem.rangoDias}
                            </span>
                            <h5 className="text-xs font-black tracking-wide mt-0.5 truncate">
                              SEMANA Nº {sem.semanaNumero}
                            </h5>
                          </div>

                          <div className="p-2.5 divide-y divide-stone-200/80 dark:divide-stone-800 text-[11px]">
                            <div className="pb-1.5 flex items-center justify-between gap-1">
                              <span className="text-stone-500 dark:text-stone-400">Cumplido:</span>
                              <span
                                className={`font-black ${
                                  sem.stats.evaluadas > 0
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-stone-500 dark:text-stone-400'
                                }`}
                              >
                                {sem.stats.evaluadas > 0
                                  ? `${sem.stats.porcentajeCumplimiento}%`
                                  : 'Previo app'}
                              </span>
                            </div>

                            <div className="py-1.5">
                              <span className="text-[10px] font-bold text-stone-700 dark:text-stone-200 block truncate">
                                {sem.rangoFechas}
                              </span>
                            </div>

                            <div className="pt-1.5 flex items-center justify-between gap-1">
                              <span className="text-stone-500 dark:text-stone-400">Notas:</span>
                              <span className="font-extrabold text-amber-600 dark:text-amber-400">
                                {sem.notasContexto.length}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="w-full px-2 py-2 bg-stone-50 dark:bg-stone-950/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-center gap-1 text-[10px] font-black uppercase text-amber-600 dark:text-amber-400">
                          <Maximize2 size={11} />
                          <span>Ampliar semana</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="animate-enfocar-carta space-y-2.5">
                  {fichaSeleccionada.semanas.length > 1 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      <button
                        type="button"
                        onClick={() => onAbrirSemanaDetalle(null)}
                        className="shrink-0 px-2.5 py-1.5 rounded-xl bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-[11px] font-extrabold inline-flex items-center gap-1"
                      >
                        <Minimize2 size={12} />
                        <span>Todas ({fichaSeleccionada.semanas.length})</span>
                      </button>

                      {fichaSeleccionada.semanas.map((s) => {
                        const keyS = `${fichaSeleccionada.tratamiento.id}_sem_${s.semanaNumero}`;
                        const esEsta = s.semanaNumero === semanaAmpliada.semanaNumero;
                        return (
                          <button
                            key={keyS}
                            type="button"
                            onClick={() => onAbrirSemanaDetalle(keyS)}
                            className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition ${
                              esEsta
                                ? 'bg-amber-500 text-stone-950 shadow-xs'
                                : 'bg-white dark:bg-stone-800/90 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700'
                            }`}
                          >
                            Semana Nº {s.semanaNumero} (
                            {s.stats.evaluadas > 0
                              ? `${s.stats.porcentajeCumplimiento}%`
                              : 'Previo app'}
                            )
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="rounded-2xl border-2 border-amber-500/80 bg-white dark:bg-stone-900 overflow-hidden shadow-xl">
                    <div
                      className={`px-4 py-2.5 flex items-center justify-between gap-2 border-b-2 ${
                        semanaAmpliada.esTodaPreviaApp
                          ? 'bg-stone-700 border-stone-600 text-stone-100'
                          : semanaAmpliada.esCompletada
                            ? 'bg-amber-400 border-amber-500 text-stone-950'
                            : 'bg-stone-800 border-stone-700 text-amber-400'
                      }`}
                    >
                      <div className="min-w-0">
                        <span
                          className={`text-[9px] font-black uppercase tracking-widest block truncate ${
                            semanaAmpliada.esTodaPreviaApp
                              ? 'text-stone-300'
                              : semanaAmpliada.esCompletada
                                ? 'text-stone-900/80'
                                : 'text-stone-300'
                          }`}
                        >
                          {semanaAmpliada.esTodaPreviaApp
                            ? 'PREVIO AL REGISTRO EN LA APP'
                            : semanaAmpliada.esCompletada
                              ? 'COMPLETADA'
                              : 'ACTIVA EN CURSO'}{' '}
                          • {semanaAmpliada.rangoFechas}
                        </span>
                        <h5 className="text-base font-black truncate">
                          SEMANA Nº {semanaAmpliada.semanaNumero}
                        </h5>
                      </div>

                      {fichaSeleccionada.semanas.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onAbrirSemanaDetalle(null)}
                          className="p-1.5 rounded-lg bg-black/20 hover:bg-black/30 transition shrink-0"
                          title="Reducir semana"
                        >
                          <Minimize2 size={14} />
                        </button>
                      )}
                    </div>

                    <div className="p-3 space-y-2.5">
                      <GraficoCumplimientoFicha
                        stats={semanaAmpliada.stats}
                        titulo="Cumplimiento de la Semana"
                        compacto
                      />

                      <div className="p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-700/50 space-y-1">
                        <span className="text-[9px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300 block">
                          Resumen Notas de Contexto ({semanaAmpliada.notasContexto.length})
                        </span>
                        {semanaAmpliada.notasContexto.length === 0 ? (
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 italic">
                            Sin novedades registradas en esta semana.
                          </p>
                        ) : (
                          <ul className="space-y-1">
                            {semanaAmpliada.notasContexto.map((nc, idx) => (
                              <li
                                key={idx}
                                className="text-[11px] text-stone-700 dark:text-stone-200 leading-snug"
                              >
                                <strong className="text-amber-700 dark:text-amber-400">
                                  {nc.fechaLabel} ({nc.hora}):
                                </strong>{' '}
                                {nc.texto}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      {fichaSeleccionada.horas.length > 0 && (
                        <div className="rounded-xl border border-stone-200 dark:border-stone-800 overflow-hidden">
                          <div className="px-3 py-1.5 bg-stone-100 dark:bg-stone-950 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 text-[10px] font-bold text-stone-500 dark:text-stone-400">
                            <span>Cuadrícula Diaria (7 días)</span>
                            <span className="truncate text-amber-600 dark:text-amber-400">
                              Toca cualquier celda para editar estado
                            </span>
                          </div>

                          <div className="overflow-x-auto no-scrollbar">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-stone-50 dark:bg-stone-950/70 border-b border-stone-200 dark:border-stone-800 text-[9px] font-extrabold uppercase text-stone-500 dark:text-stone-400">
                                  <th className="py-2 px-2.5 sticky left-0 bg-stone-50 dark:bg-stone-950 z-20 border-r border-stone-200 dark:border-stone-800 whitespace-nowrap">
                                    Hora / Toma
                                  </th>
                                  {semanaAmpliada.dias.map((dia) => (
                                    <th
                                      key={dia.diaNumero}
                                      className={`py-1.5 px-2 text-center whitespace-nowrap min-w-[78px] ${
                                        dia.esHoy
                                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                          : ''
                                      }`}
                                    >
                                      <span className="block font-black">
                                        Día {dia.diaNumero} {dia.esHoy ? '(Hoy)' : ''}
                                      </span>
                                      <span className="block text-[9px] font-semibold opacity-85">
                                        {dia.etiquetaDiaFecha}
                                      </span>
                                    </th>
                                  ))}
                                </tr>
                              </thead>

                              <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                                {fichaSeleccionada.horas.map((hora, horaIdx) => (
                                  <tr key={hora}>
                                    <td className="py-2 px-2.5 font-extrabold text-stone-800 dark:text-stone-100 whitespace-nowrap sticky left-0 bg-white dark:bg-stone-900 z-10 border-r border-stone-200 dark:border-stone-800 leading-tight">
                                      <span className="text-[9px] text-amber-600 dark:text-amber-400 block uppercase">
                                        Toma #{horaIdx + 1}
                                      </span>
                                      <span className="text-xs">{hora}</span>
                                    </td>

                                    {semanaAmpliada.dias.map((dia) => {
                                      const celda = dia.celdas[horaIdx] || {
                                        hora,
                                        estado: 'pendiente',
                                        etiqueta: '—',
                                        notaContexto: ''
                                      };
                                      const esEditable = Boolean(dia.fechaISO && dia.fechaISO <= hoyISO);

                                      return (
                                        <td
                                          key={`${dia.diaNumero}_${hora}`}
                                          className="py-1.5 px-1.5 text-center"
                                        >
                                          <button
                                            type="button"
                                            disabled={!esEditable}
                                            onClick={() =>
                                              abrirSelectorCeldaLibre(
                                                fichaSeleccionada.tratamiento,
                                                dia,
                                                celda
                                              )
                                            }
                                            title={
                                              esEditable
                                                ? 'Toca para cambiar estado (A tiempo / Tarde / Omitida) o añadir nota'
                                                : 'Fecha futura'
                                            }
                                            className={`w-full min-h-[32px] px-2 py-1 rounded-lg border text-[10px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap ${getEstiloCeldaExcel(
                                              celda.estado,
                                              esEditable
                                            )}`}
                                          >
                                            <span>{celda.etiqueta}</span>
                                            {celda.notaContexto ? (
                                              <MessageSquarePlus size={10} className="shrink-0" />
                                            ) : (
                                              esEditable && (
                                                <Edit3 size={9} className="opacity-45 shrink-0" />
                                              )
                                            )}
                                          </button>
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="landscape:hidden bg-white dark:bg-stone-900 rounded-2xl border-2 border-stone-300 dark:border-stone-700/90 shadow-md overflow-hidden">
                <div className="px-4 py-2 bg-stone-100 dark:bg-stone-800 border-b border-stone-200 dark:border-stone-700 flex items-center justify-between">
                  <div>
                    <span className="text-[9px] font-black uppercase tracking-widest text-amber-600 dark:text-amber-400 block">
                      BALANCE CONSOLIDADO
                    </span>
                    <h5 className="text-xs font-extrabold text-stone-800 dark:text-stone-100">
                      Resumen Cumplimiento Tratamiento en Total
                    </h5>
                  </div>
                  <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400">
                    {fichaSeleccionada.totalNotasContexto} nota(s)
                  </span>
                </div>

                <div className="p-3 space-y-2.5">
                  <GraficoCumplimientoFicha
                    stats={fichaSeleccionada.stats}
                    titulo="Porcentaje Total Acumulado"
                    compacto
                  />

                  <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                    <span>
                      Inicio:{' '}
                      <strong className="text-stone-700 dark:text-stone-200">
                        {fichaSeleccionada.vigencia.inicioISO}
                      </strong>
                      {fichaSeleccionada.vigencia.finISO
                        ? ` • Fin: ${fichaSeleccionada.vigencia.finISO}`
                        : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onAbrirResumenFinal({
                          tratamiento: fichaSeleccionada.tratamiento,
                          vigencia: fichaSeleccionada.vigencia,
                          horas: fichaSeleccionada.horas,
                          stats: fichaSeleccionada.stats,
                          totalSemanas: fichaSeleccionada.semanas.length
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 text-[10px] font-extrabold transition"
                    >
                      Ficha Final
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SELECTOR RÁPIDO DE EDICIÓN LIBRE DE CELDA EN CUADRÍCULA DIARIA (Ticket B.2) */}
      {celdaEditandoModal && (
        <div
          onClick={() => setCeldaEditandoModal(null)}
          className="fixed inset-0 bg-stone-950/75 backdrop-blur-[1px] z-[60] flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={guardarCambioCeldaLibre}
            className="animate-emerger-carta bg-white dark:bg-stone-900 w-full max-w-sm rounded-3xl border-2 border-amber-500 shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-stone-900 border-b border-stone-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 block">
                  Editar Registro de Dosis
                </span>
                <h4 className="text-sm font-black text-stone-100 truncate">
                  {celdaEditandoModal.tratamiento.medicamento} • {celdaEditandoModal.hora}
                </h4>
                <span className="text-[11px] text-stone-400 block">
                  Día {celdaEditandoModal.diaNumero} ({celdaEditandoModal.etiquetaDiaFecha})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCeldaEditandoModal(null)}
                className="p-1.5 rounded-xl bg-stone-800 text-stone-400 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="space-y-1.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-stone-500 dark:text-stone-400 block">
                  Selecciona el estado de esta toma:
                </span>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCeldaEditandoModal((prev) => ({ ...prev, nuevoEstado: 'verde' }))
                    }
                    className={`py-2.5 px-2 rounded-2xl border-2 text-xs font-black flex flex-col items-center justify-center gap-1 transition ${
                      celdaEditandoModal.nuevoEstado === 'verde'
                        ? 'bg-emerald-600 border-emerald-500 text-white shadow-md scale-[1.02]'
                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    <CheckCircle2 size={18} />
                    <span>A tiempo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setCeldaEditandoModal((prev) => ({ ...prev, nuevoEstado: 'amarillo' }))
                    }
                    className={`py-2.5 px-2 rounded-2xl border-2 text-xs font-black flex flex-col items-center justify-center gap-1 transition ${
                      celdaEditandoModal.nuevoEstado === 'amarillo'
                        ? 'bg-amber-500 border-amber-400 text-stone-950 shadow-md scale-[1.02]'
                        : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    <Clock size={18} />
                    <span>Tarde</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setCeldaEditandoModal((prev) => ({ ...prev, nuevoEstado: 'rojo' }))
                    }
                    className={`py-2.5 px-2 rounded-2xl border-2 text-xs font-black flex flex-col items-center justify-center gap-1 transition ${
                      celdaEditandoModal.nuevoEstado === 'rojo'
                        ? 'bg-red-600 border-red-500 text-white shadow-md scale-[1.02]'
                        : 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300'
                    }`}
                  >
                    <XCircle size={18} />
                    <span>Omitida</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-1">
                  Nota breve de contexto (Opcional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Ej. Tomada 35 min después por traslado..."
                  value={celdaEditandoModal.notaContexto}
                  onChange={(e) =>
                    setCeldaEditandoModal((prev) => ({ ...prev, notaContexto: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-xs text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="px-4 py-3 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-950/60 flex gap-2">
              <button
                type="button"
                onClick={() => setCeldaEditandoModal(null)}
                className="flex-1 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-bold text-stone-600 dark:text-stone-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-[1.3] py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-black uppercase tracking-wide"
              >
                Aplicar Cambio
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}