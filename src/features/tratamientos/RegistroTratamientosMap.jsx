import { useState, useRef } from 'react';
import {
  Bell,
  Trash2,
  ArrowLeft,
  Clock,
  Lock,
  ChevronLeft,
  ChevronRight,
  Award,
  BarChart3,
  Maximize2,
  Minimize2,
  Grid3X3,
  Stethoscope,
  Pill,
  MessageSquarePlus,
  Send,
  X
} from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import { AdherenciaService } from '../../core/db/adherenciaService';
import { AlarmService } from '../../core/alarms/alarmService';
import GraficosAdherencia from './GraficosAdherencia';

export default function RegistroTratamientosMap({
  doctoresAgrupados,
  doctorSeleccionado,
  onSeleccionarDoctor,
  tratamientoEnfocadoId,
  onSeleccionarTratamiento,
  paginaCicloPorTratamiento,
  onCambiarPaginaCiclo,
  tratamientoResumenId,
  onAbrirResumenFinal,
  onCerrarResumenFinal,
  onRefrescar,
  onIrANuevo
}) {
  // Vista interna bajo demanda en la tarjeta ampliada: 'matriz' | 'graficos' | 'balance'
  const [vistaInternaId, setVistaInternaId] = useState({});
  // Índices activos de carruseles horizontales para los indicadores de página
  const [indiceCarruselDoctores, setIndiceCarruselDoctores] = useState(0);
  const [indiceCarruselHijas, setIndiceCarruselHijas] = useState(0);
  const carruselDoctoresRef = useRef(null);
  const carruselHijasRef = useRef(null);

  // Estado inline de contexto de toma (para retrasos en ámbar u observaciones rápidas)
  const [notaCeldaActiva, setNotaCeldaActiva] = useState(null); // { tratamientoId, medicamento, medico, hora, fechaISO, texto }
  const [avisoCeldaBloqueada, setAvisoCeldaBloqueada] = useState(null);

  const getVistaInterna = (tratamientoId) => {
    if (tratamientoResumenId === tratamientoId) return 'balance';
    return vistaInternaId[tratamientoId] || 'matriz';
  };

  const cambiarVistaInterna = (tratamientoId, nuevaVista) => {
    if (tratamientoResumenId && tratamientoResumenId !== tratamientoId) {
      onCerrarResumenFinal();
    }
    if (nuevaVista === 'balance') {
      onAbrirResumenFinal(tratamientoId);
    } else if (tratamientoResumenId === tratamientoId) {
      onCerrarResumenFinal();
    }
    setVistaInternaId((prev) => ({ ...prev, [tratamientoId]: nuevaVista }));
  };

  const handleScrollCarrusel = (ref, setIndice) => {
    const el = ref.current;
    if (!el) return;
    const anchoPaso = el.firstElementChild?.clientWidth || 256;
    const idx = Math.round(el.scrollLeft / (anchoPaso + 12));
    setIndice(Math.max(0, idx));
  };

  const irASlide = (ref, idx, setIndice) => {
    const el = ref.current;
    if (!el) return;
    const anchoPaso = (el.firstElementChild?.clientWidth || 256) + 12;
    el.scrollTo({ left: idx * anchoPaso, behavior: 'smooth' });
    setIndice(idx);
  };

  const handleToggleCeldaMatriz = (tratamiento, hora, fechaISO, celda) => {
    if (celda.bloqueada) {
      setAvisoCeldaBloqueada(
        celda.estado === 'futura'
          ? `Disponible en la fecha y hora programada (${fechaISO} • ${hora})`
          : 'Este día ya cerró.'
      );
      setTimeout(() => setAvisoCeldaBloqueada(null), 3200);
      return;
    }

    const res = AdherenciaService.toggleToma(tratamiento.id, hora, fechaISO);
    if (res && !res.ok && res.bloqueada) {
      setAvisoCeldaBloqueada(res.mensaje);
      setTimeout(() => setAvisoCeldaBloqueada(null), 3200);
      return;
    }

    // Si se marcó con retraso (ámbar) o ya tenía nota, ofrecer edición rápida inline
    if (res?.ok && res.cumplida && !res.puntual) {
      const regActual = AdherenciaService.getRegistrosFecha(fechaISO)[`${tratamiento.id}_${hora}`];
      setNotaCeldaActiva({
        tratamientoId: tratamiento.id,
        medicamento: tratamiento.medicamento,
        medico: tratamiento.medico,
        hora,
        fechaISO,
        texto: regActual?.notaContexto || ''
      });
    } else if (
      res?.ok &&
      !res.cumplida &&
      notaCeldaActiva?.tratamientoId === tratamiento.id &&
      notaCeldaActiva?.hora === hora &&
      notaCeldaActiva?.fechaISO === fechaISO
    ) {
      setNotaCeldaActiva(null);
    }

    onRefrescar();
  };

  const handleGuardarNotaCelda = (e) => {
    e.preventDefault();
    if (!notaCeldaActiva) return;

    AdherenciaService.guardarContextoToma(
      notaCeldaActiva.tratamientoId,
      notaCeldaActiva.hora,
      notaCeldaActiva.fechaISO,
      notaCeldaActiva.texto
    );

    if (notaCeldaActiva.texto.trim()) {
      StorageService.saveNotaBitacora({
        tratamientoId: notaCeldaActiva.tratamientoId,
        medicamento: notaCeldaActiva.medicamento,
        medico: notaCeldaActiva.medico,
        categoria: 'General',
        titulo: `Retraso toma ${notaCeldaActiva.hora} (${notaCeldaActiva.fechaISO})`,
        descripcion: notaCeldaActiva.texto.trim()
      });
    }

    setNotaCeldaActiva(null);
    onRefrescar();
  };

  const handleEliminarTratamiento = (id) => {
    if (window.confirm('¿Eliminar este tratamiento y su historial?')) {
      StorageService.deleteTratamiento(id);
      if (tratamientoEnfocadoId === id) onSeleccionarTratamiento(null);
      if (tratamientoResumenId === id) onCerrarResumenFinal();
      onRefrescar();
    }
  };

  const getEstiloCuadroMatriz = (estado) => {
    switch (estado) {
      case 'verde':
        return 'bg-emerald-500 border-emerald-600 text-white shadow-xs';
      case 'amarillo':
        return 'bg-amber-400 border-amber-500 text-stone-950 shadow-xs';
      case 'rojo':
        return 'bg-red-500 border-red-600 text-white shadow-xs';
      case 'pendiente_hoy':
        return 'bg-white dark:bg-stone-900 border-amber-400 dark:border-amber-500 ring-1 ring-amber-400/40 text-amber-700 dark:text-amber-300';
      default:
        return 'bg-stone-100/70 dark:bg-stone-900/50 border-stone-200 dark:border-stone-800 text-stone-400 dark:text-stone-600 opacity-55 cursor-not-allowed';
    }
  };

  const itemAmpliado = (() => {
    if (!doctorSeleccionado) return null;
    if (doctorSeleccionado.items.length === 1) return doctorSeleccionado.items[0];
    return (
      doctorSeleccionado.items.find((i) => i.tratamiento.id === tratamientoEnfocadoId) || null
    );
  })();

  const renderTarjetaAmpliada = (item, mostrarBotonReducir = false) => {
    const t = item.tratamiento;
    const matriz = item.matriz;
    const vistaActual = getVistaInterna(t.id);

    const filasTotales = matriz.filas || [];
    const totalCiclos = Math.max(1, Math.ceil(filasTotales.length / 7));
    const cicloActual = Math.min(paginaCicloPorTratamiento[t.id] || 0, totalCiclos - 1);
    const filasCiclo = filasTotales.slice(cicloActual * 7, cicloActual * 7 + 7);
    const diaInicioCiclo = cicloActual * 7 + 1;
    const diaFinCiclo = diaInicioCiclo + Math.max(0, filasCiclo.length - 1);

    const tieneNotaEnEsteItem = notaCeldaActiva?.tratamientoId === t.id;

    return (
      <div
        key={t.id}
        className="animate-enfocar-carta w-full rounded-2xl border-2 border-amber-500/80 bg-white dark:bg-stone-900 shadow-xl overflow-hidden flex flex-col justify-between"
      >
        <div>
          {/* Cabecera compacta de la ficha del medicamento */}
          <div
            className={`px-3.5 py-2 border-b-2 flex items-center justify-between gap-2 ${
              item.finalizado
                ? 'bg-emerald-600 border-emerald-700 text-white'
                : 'bg-stone-800 border-stone-700 text-stone-100'
            }`}
          >
            <div className="min-w-0">
              <span className="block text-[9px] font-black uppercase tracking-widest opacity-80 truncate">
                {item.finalizado
                  ? 'TRATAMIENTO COMPLETADO'
                  : matriz.vigencia?.diasTotales
                  ? `DÍA ${matriz.vigencia.diaActual} DE ${matriz.vigencia.diasTotales}`
                  : 'TRATAMIENTO CONTINUO'}
              </span>
              <h4 className="text-sm font-black truncate">{t.medicamento}</h4>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => AlarmService.descargarAlarmasICS(t)}
                className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 transition"
                title="Descargar alarmas (.ics)"
              >
                <Bell size={13} />
              </button>
              <button
                type="button"
                onClick={() => handleEliminarTratamiento(t.id)}
                className="p-1.5 rounded-lg bg-black/25 hover:bg-red-600 transition"
                title="Eliminar tratamiento"
              >
                <Trash2 size={13} />
              </button>
              {mostrarBotonReducir && (
                <button
                  type="button"
                  onClick={() => onSeleccionarTratamiento(null)}
                  className="p-1.5 rounded-lg bg-amber-500 text-stone-950 hover:bg-amber-400 transition"
                  title="Volver a carrusel"
                >
                  <Minimize2 size={13} />
                </button>
              )}
            </div>
          </div>

          {/* VISTA 1: MATRIZ DE CICLOS DE 7 DÍAS */}
          {vistaActual === 'matriz' && (
            <div className="animate-voltear-ficha p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-stone-200/80 dark:border-stone-800">
                <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400 truncate">
                  {t.dosis || t.frecuencia || 'Según indicación'}
                </span>
                <span
                  className={`font-black shrink-0 ${
                    item.finalizado
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {item.porcentaje}% adherencia
                </span>
              </div>

              {/* Editor rápido inline si una toma se marcó con retraso (ámbar) */}
              {tieneNotaEnEsteItem && (
                <form
                  onSubmit={handleGuardarNotaCelda}
                  className="animate-emerger-carta p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-400/70 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                      <MessageSquarePlus size={12} /> Toma en ámbar ({notaCeldaActiva.hora}) • ¿Nota breve?
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotaCeldaActiva(null)}
                      className="text-stone-400 hover:text-stone-600"
                    >
                      <X size={13} />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Motivo del retraso..."
                      value={notaCeldaActiva.texto}
                      onChange={(e) =>
                        setNotaCeldaActiva((prev) => ({ ...prev, texto: e.target.value }))
                      }
                      className="flex-1 px-2 py-1 rounded-lg bg-white dark:bg-stone-900 border border-amber-300 dark:border-amber-700 text-[11px] text-stone-800 dark:text-stone-100 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
                    >
                      <Send size={11} />
                      <span>Guardar</span>
                    </button>
                  </div>
                </form>
              )}

              {matriz.horas.length === 0 ? (
                <p className="text-[11px] text-stone-400 italic py-3 text-center">
                  Tratamiento registrado sin horas programadas.
                </p>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between bg-stone-50 dark:bg-stone-800/80 px-2.5 py-1 rounded-xl border border-stone-200/80 dark:border-stone-700/70">
                    <button
                      type="button"
                      disabled={cicloActual === 0}
                      onClick={() =>
                        onCambiarPaginaCiclo(t.id, Math.max(0, cicloActual - 1))
                      }
                      className="p-1 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 disabled:opacity-30 transition"
                    >
                      <ChevronLeft size={14} />
                    </button>

                    <span className="text-[11px] font-extrabold text-stone-700 dark:text-stone-200">
                      Ciclo {cicloActual + 1}/{totalCiclos} • Días {diaInicioCiclo} al {diaFinCiclo}
                    </span>

                    <button
                      type="button"
                      disabled={cicloActual >= totalCiclos - 1}
                      onClick={() =>
                        onCambiarPaginaCiclo(t.id, Math.min(totalCiclos - 1, cicloActual + 1))
                      }
                      className="p-1 rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700 disabled:opacity-30 transition"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </div>

                  {/* Cuadrícula de ciclo (máx. 7 días) */}
                  <div className="overflow-x-auto no-scrollbar">
                    <table className="w-full border-collapse text-center">
                      <thead>
                        <tr>
                          <th className="py-1 px-1 text-left text-[10px] font-bold text-stone-400 uppercase w-12">
                            Hora
                          </th>
                          {filasCiclo.map((f) => (
                            <th
                              key={f.fechaISO}
                              className={`py-1 px-0.5 text-[10px] font-extrabold ${
                                f.esHoy
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-stone-500 dark:text-stone-400'
                              }`}
                            >
                              {f.etiquetaCorto}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {matriz.horas.map((hora, idxHora) => (
                          <tr
                            key={hora}
                            className="border-t border-stone-100 dark:border-stone-800/80"
                          >
                            <td className="py-1 px-1 text-left text-[11px] font-bold text-stone-700 dark:text-stone-300 whitespace-nowrap">
                              {hora}
                            </td>
                            {filasCiclo.map((fila) => {
                              const celda = fila.celdas[idxHora];
                              return (
                                <td key={`${fila.fechaISO}_${hora}`} className="py-1 px-0.5">
                                  <button
                                    type="button"
                                    aria-disabled={celda.bloqueada}
                                    onClick={() =>
                                      handleToggleCeldaMatriz(t, hora, fila.fechaISO, celda)
                                    }
                                    className={`w-7 h-7 mx-auto rounded-lg border text-[10px] font-extrabold flex items-center justify-center transition ${
                                      celda.bloqueada ? 'cursor-not-allowed' : 'active:scale-90'
                                    } ${getEstiloCuadroMatriz(celda.estado)}`}
                                    title={
                                      celda.bloqueada
                                        ? `${fila.etiquetaCorto} ${hora}: No disponible aún`
                                        : `${fila.etiquetaCorto} ${hora}${
                                            celda.horaReal ? ` (${celda.horaReal})` : ''
                                          }`
                                    }
                                  >
                                    {celda.estado === 'verde'
                                      ? '✓'
                                      : celda.estado === 'amarillo'
                                      ? '!'
                                      : celda.estado === 'rojo'
                                      ? '✕'
                                      : celda.estado === 'pendiente_hoy'
                                      ? '•'
                                      : ''}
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
          )}

          {/* VISTA 2: GRÁFICOS DE ADHERENCIA BAJO DEMANDA (MISMO VISOR) */}
          {vistaActual === 'graficos' && (
            <div className="animate-voltear-ficha p-3">
              <GraficosAdherencia
                tratamientos={[t]}
                medicoFiltro={doctorSeleccionado.medico}
              />
            </div>
          )}

          {/* VISTA 3: BALANCE CONSOLIDADO BAJO DEMANDA */}
          {vistaActual === 'balance' && (
            <div className="animate-voltear-ficha p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <Award size={13} /> Balance Consolidado
                </span>
                <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                  {item.porcentaje}%
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                  <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 block">
                    {item.verdes}
                  </span>
                  <span className="text-[9px] font-bold text-stone-500 dark:text-stone-400">
                    Puntuales
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60">
                  <span className="text-sm font-black text-amber-600 dark:text-amber-400 block">
                    {item.amarillas}
                  </span>
                  <span className="text-[9px] font-bold text-stone-500 dark:text-stone-400">
                    Retraso
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60">
                  <span className="text-sm font-black text-red-600 dark:text-red-400 block">
                    {item.rojas}
                  </span>
                  <span className="text-[9px] font-bold text-stone-500 dark:text-stone-400">
                    Omitidas
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-stone-200 dark:border-stone-800">
                <span className="text-stone-500 dark:text-stone-400">Tomas evaluadas:</span>
                <span className="font-bold text-stone-800 dark:text-stone-200">
                  {item.verdes + item.amarillas + item.rojas} dosis
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Barra inferior de conmutación rápida dentro de la misma ficha (sin generar scroll) */}
        <div className="px-2.5 py-1.5 bg-stone-50 dark:bg-stone-950/80 border-t border-stone-200 dark:border-stone-800 grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => cambiarVistaInterna(t.id, 'matriz')}
            className={`py-1 px-1.5 rounded-lg text-[10px] font-extrabold flex items-center justify-center gap-1 transition ${
              vistaActual === 'matriz'
                ? 'bg-amber-500 text-stone-950 shadow-xs'
                : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800'
            }`}
          >
            <Grid3X3 size={12} />
            <span>Ciclos</span>
          </button>

          <button
            type="button"
            onClick={() => cambiarVistaInterna(t.id, 'graficos')}
            className={`py-1 px-1.5 rounded-lg text-[10px] font-extrabold flex items-center justify-center gap-1 transition ${
              vistaActual === 'graficos'
                ? 'bg-amber-500 text-stone-950 shadow-xs'
                : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800'
            }`}
          >
            <BarChart3 size={12} />
            <span>Gráficos</span>
          </button>

          <button
            type="button"
            onClick={() => cambiarVistaInterna(t.id, 'balance')}
            className={`py-1 px-1.5 rounded-lg text-[10px] font-extrabold flex items-center justify-center gap-1 transition ${
              vistaActual === 'balance'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800'
            }`}
          >
            <Award size={12} />
            <span>Balance</span>
          </button>
        </div>
      </div>
    );
  };

  /* =========================================================================
     ESTADO VACÍO
  ========================================================================= */
  if (doctoresAgrupados.length === 0) {
    return (
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <div className="bg-white dark:bg-stone-800/90 p-7 rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 text-center space-y-2.5 max-w-xs">
          <Pill size={28} className="mx-auto text-amber-500" />
          <p className="text-xs text-stone-500 dark:text-stone-400">
            No tienes tratamientos registrados en este perfil.
          </p>
          <button
            type="button"
            onClick={onIrANuevo}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-extrabold transition"
          >
            Registrar tratamiento
          </button>
        </div>
      </div>
    );
  }

  /* =========================================================================
     NIVEL 1: CARRUSEL CENTRADO DE ESPECIALISTAS
  ========================================================================= */
  if (!doctorSeleccionado) {
    return (
      <div className="flex-1 min-h-0 flex flex-col justify-center gap-2 overflow-hidden">
        <div className="shrink-0 flex items-center justify-between px-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <Stethoscope size={15} className="text-amber-500 shrink-0" />
            <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100 truncate">
              Especialistas con Tratamiento
            </h3>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-stone-200/80 dark:bg-stone-800 text-[11px] font-extrabold text-stone-700 dark:text-stone-300 shrink-0">
            {doctoresAgrupados.length}
          </span>
        </div>

        <div
          ref={carruselDoctoresRef}
          onScroll={() => handleScrollCarrusel(carruselDoctoresRef, setIndiceCarruselDoctores)}
          className="flex-1 min-h-0 max-h-[345px] landscape:max-h-[220px] flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar items-stretch px-0.5"
        >
          {doctoresAgrupados.map((doc) => (
            <div
              key={doc.key}
              onClick={() => {
                setIndiceCarruselHijas(0);
                onSeleccionarDoctor(doc.key);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  setIndiceCarruselHijas(0);
                  onSeleccionarDoctor(doc.key);
                }
              }}
              className="snap-center shrink-0 w-64 landscape:w-72 h-full rounded-2xl border-2 border-stone-300 dark:border-stone-700/90 shadow-md hover:border-amber-500/70 text-left cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between overflow-hidden bg-white dark:bg-stone-900"
            >
              <div className="w-full min-h-0 flex-1 flex flex-col">
                <div
                  className={`shrink-0 px-3.5 py-2.5 landscape:py-1.5 text-center border-b-2 ${
                    doc.todosFinalizados
                      ? 'bg-emerald-600 border-emerald-700 text-white'
                      : 'bg-amber-500 border-amber-600 text-stone-950'
                  }`}
                >
                  <span className="block text-[9px] font-black uppercase tracking-widest opacity-85 truncate">
                    {doc.especialidad}
                  </span>
                  <h4 className="text-base landscape:text-sm font-black leading-tight truncate mt-0.5">
                    {doc.medico}
                  </h4>
                </div>

                <div className="p-3.5 landscape:p-2.5 flex-1 flex flex-col justify-between gap-2 text-xs overflow-hidden">
                  <div className="flex items-center justify-between pb-1.5 border-b border-stone-200/80 dark:border-stone-800">
                    <span className="text-stone-500 dark:text-stone-400 font-medium">
                      Adherencia Global:
                    </span>
                    <span
                      className={`font-black text-sm ${
                        doc.porcentajeGeneral >= 85
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {doc.porcentajeGeneral}%
                    </span>
                  </div>

                  <div className="space-y-1.5 overflow-hidden">
                    {doc.items.slice(0, 2).map((it) => (
                      <div
                        key={it.tratamiento.id}
                        className="flex items-center justify-between gap-2 text-[11px]"
                      >
                        <span className="font-bold text-stone-800 dark:text-stone-100 truncate">
                          • {it.tratamiento.medicamento}
                        </span>
                        <span
                          className={`shrink-0 font-extrabold ${
                            it.finalizado
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-stone-500 dark:text-stone-400'
                          }`}
                        >
                          {it.finalizado ? 'Listo' : `${it.porcentaje}%`}
                        </span>
                      </div>
                    ))}
                    {doc.items.length > 2 && (
                      <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">
                        +{doc.items.length - 2} medicamento(s) más
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="shrink-0 w-full px-3.5 py-2 landscape:py-1.5 bg-stone-50 dark:bg-stone-950/70 border-t border-stone-200 dark:border-stone-800 text-center">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 truncate block">
                  Tocar para abrir ciclos
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Indicadores de página */}
        {doctoresAgrupados.length > 1 && (
          <div className="shrink-0 flex items-center justify-center gap-1.5 pt-0.5">
            {doctoresAgrupados.map((doc, idx) => (
              <button
                key={doc.key}
                type="button"
                aria-label={`Ir a ${doc.medico}`}
                onClick={() => irASlide(carruselDoctoresRef, idx, setIndiceCarruselDoctores)}
                className={`h-1.5 rounded-full transition-all ${
                  indiceCarruselDoctores === idx
                    ? 'w-5 bg-amber-500'
                    : 'w-1.5 bg-stone-300 dark:bg-stone-700'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  /* =========================================================================
     NIVEL 2: MODO ENFOQUE AISLADO (MAPA CONCEPTUAL EN PORTRAIT / 2 COLUMNAS EN LANDSCAPE)
  ========================================================================= */
  return (
    <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
      <div className="shrink-0 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onSeleccionarDoctor(null)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 landscape:py-1 rounded-xl bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:text-amber-500 text-xs font-extrabold transition"
        >
          <ArrowLeft size={14} />
          <span>Especialistas</span>
        </button>

        <span className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400 truncate">
          {doctorSeleccionado.items.length} medicamento(s)
        </span>
      </div>

      {avisoCeldaBloqueada && (
        <div className="shrink-0 px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800 border border-amber-400/50 flex items-center gap-2 text-[11px] font-medium text-amber-800 dark:text-amber-300">
          <Lock size={13} className="shrink-0 text-amber-500" />
          <span className="truncate">{avisoCeldaBloqueada}</span>
        </div>
      )}

      {/* Escenario Central: 1 columna en Portrait | 2 columnas equilibradas en Landscape */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col landscape:grid landscape:grid-cols-12 landscape:gap-3 landscape:items-center justify-center">
        
        {/* NODO PADRE (DOCTOR) */}
        <div className="shrink-0 landscape:col-span-5 flex flex-col items-center justify-center">
          <div
            onClick={() => onSeleccionarDoctor(null)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onSeleccionarDoctor(null);
            }}
            className="animate-enfocar-carta w-full max-w-[275px] landscape:max-w-none rounded-2xl border-2 border-amber-500 ring-4 ring-amber-400/20 shadow-lg text-left overflow-hidden bg-white dark:bg-stone-900 cursor-pointer transition-transform active:scale-[0.99]"
          >
            <div
              className={`px-3.5 py-2 text-center border-b-2 ${
                doctorSeleccionado.todosFinalizados
                  ? 'bg-emerald-600 border-emerald-700 text-white'
                  : 'bg-amber-500 border-amber-600 text-stone-950'
              }`}
            >
              <span className="block text-[9px] font-black uppercase tracking-widest opacity-85 truncate">
                {doctorSeleccionado.especialidad}
              </span>
              <h3 className="text-base font-black leading-tight truncate mt-0.5">
                {doctorSeleccionado.medico}
              </h3>
            </div>

            <div className="p-2.5 flex items-center justify-between text-xs">
              <span className="text-stone-500 dark:text-stone-400 font-medium">
                Adherencia Global:
              </span>
              <span className="font-black text-amber-600 dark:text-amber-400">
                {doctorSeleccionado.porcentajeGeneral}%
              </span>
            </div>
          </div>

          {/* Conector en T animado (Portrait) */}
          <div className="animate-conector-t flex flex-col items-center landscape:hidden">
            <div className="w-0.5 h-3.5 bg-amber-500/80" />
            <div className="w-44 h-0.5 bg-amber-500/65 rounded-full" />
          </div>
        </div>

        {/* NODOS HIJOS (MEDICAMENTOS / MATRIZ / GRÁFICOS / BALANCE) */}
        <div className="flex-1 min-h-0 landscape:col-span-7 landscape:h-full flex flex-col justify-center overflow-hidden pt-2 landscape:pt-0">
          {!itemAmpliado ? (
            <div
              key={`${doctorSeleccionado.key}_carrusel_trat`}
              className="animate-emerger-carta flex flex-col justify-center gap-2 h-full max-h-[260px]"
            >
              <div
                ref={carruselHijasRef}
                onScroll={() => handleScrollCarrusel(carruselHijasRef, setIndiceCarruselHijas)}
                className="flex-1 min-h-0 flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar items-stretch px-1"
              >
                {doctorSeleccionado.items.map((item) => {
                  const t = item.tratamiento;

                  return (
                    <div
                      key={t.id}
                      onClick={() => onSeleccionarTratamiento(t.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') onSeleccionarTratamiento(t.id);
                      }}
                      className="snap-center shrink-0 w-60 h-full rounded-2xl border-2 border-stone-300 dark:border-stone-700 hover:border-amber-500 bg-white dark:bg-stone-900 shadow-md text-left cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between overflow-hidden"
                    >
                      <div className="w-full min-w-0">
                        <div
                          className={`px-3 py-2 text-center border-b-2 ${
                            item.finalizado
                              ? 'bg-emerald-600 border-emerald-700 text-white'
                              : 'bg-stone-800 border-stone-700 text-stone-100'
                          }`}
                        >
                          <span className="block text-[8px] font-black uppercase tracking-wider opacity-80 truncate">
                            {item.finalizado
                              ? 'FINALIZADO'
                              : item.matriz.vigencia?.diasTotales
                              ? `DÍA ${item.matriz.vigencia.diaActual}/${item.matriz.vigencia.diasTotales}`
                              : 'CONTINUO'}
                          </span>
                          <h4 className="text-xs font-black truncate mt-0.5">{t.medicamento}</h4>
                        </div>

                        <div className="p-2.5 space-y-2 text-[11px]">
                          <div className="flex items-center justify-between gap-1 pb-1.5 border-b border-stone-200/80 dark:border-stone-800">
                            <span className="text-stone-500 dark:text-stone-400">Adherencia:</span>
                            <span
                              className={`font-black ${
                                item.porcentaje >= 85
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }`}
                            >
                              {item.porcentaje}%
                            </span>
                          </div>

                          <div className="space-y-1">
                            <span className="text-stone-500 dark:text-stone-400 font-medium flex items-center gap-1">
                              <Clock size={11} className="text-amber-500 shrink-0" />
                              <span className="truncate">
                                {(t.horasProgramadas || []).join(', ') || 'Sin horario'}
                              </span>
                            </span>
                            <span className="text-stone-500 dark:text-stone-400 text-[10px] block truncate">
                              {t.dosis || t.frecuencia || 'Según indicación'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="w-full px-2 py-2 bg-stone-50 dark:bg-stone-950/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-center gap-1 text-[10px] font-black uppercase text-amber-600 dark:text-amber-400">
                        <Maximize2 size={11} />
                        <span className="truncate">Abrir ciclos y gráficos</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {doctorSeleccionado.items.length > 1 && (
                <div className="shrink-0 flex items-center justify-center gap-1.5">
                  {doctorSeleccionado.items.map((it, idx) => (
                    <button
                      key={it.tratamiento.id}
                      type="button"
                      aria-label={`Ver ${it.tratamiento.medicamento}`}
                      onClick={() => irASlide(carruselHijasRef, idx, setIndiceCarruselHijas)}
                      className={`h-1.5 rounded-full transition-all ${
                        indiceCarruselHijas === idx
                          ? 'w-5 bg-amber-500'
                          : 'w-1.5 bg-stone-300 dark:bg-stone-700'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2 max-w-sm mx-auto w-full">
              {doctorSeleccionado.items.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <button
                    type="button"
                    onClick={() => onSeleccionarTratamiento(null)}
                    className="shrink-0 px-2.5 py-1 rounded-xl bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-[11px] font-extrabold inline-flex items-center gap-1"
                  >
                    <Minimize2 size={12} />
                    <span>Carrusel ({doctorSeleccionado.items.length})</span>
                  </button>

                  {doctorSeleccionado.items.map((it) => {
                    const activo = it.tratamiento.id === itemAmpliado.tratamiento.id;
                    return (
                      <button
                        key={it.tratamiento.id}
                        type="button"
                        onClick={() => onSeleccionarTratamiento(it.tratamiento.id)}
                        className={`shrink-0 px-3 py-1 rounded-xl text-[11px] font-extrabold transition truncate max-w-[140px] ${
                          activo
                            ? 'bg-amber-500 text-stone-950 shadow-xs'
                            : 'bg-white dark:bg-stone-800/90 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700'
                        }`}
                      >
                        {it.tratamiento.medicamento}
                      </button>
                    );
                  })}
                </div>
              )}

              {renderTarjetaAmpliada(itemAmpliado, doctorSeleccionado.items.length > 1)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}