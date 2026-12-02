import { useState, useMemo } from 'react';
import {
  CalendarRange,
  Pill,
  SlidersHorizontal,
  ClockAlert,
  CheckCircle2,
  FlaskConical,
  StickyNote,
  FileText,
  MessageSquarePlus
} from 'lucide-react';
import { AdherenciaService, obtenerProgresoVigencia } from '../../core/db/adherenciaService';

const DIAS_SEMANA_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function normalizarTexto(str) {
  if (!str) return '';
  return str
    .toLowerCase()
    .trim()
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function formatearFechaLegible(fechaISO) {
  if (!fechaISO || !/^\d{4}-\d{2}-\d{2}/.test(fechaISO)) return fechaISO || '';
  const soloFecha = fechaISO.slice(0, 10);
  const fecha = new Date(`${soloFecha}T12:00:00`);
  if (Number.isNaN(fecha.getTime())) return soloFecha;
  const diaSem = DIAS_SEMANA_CORTOS[fecha.getDay()];
  const diaNum = String(fecha.getDate()).padStart(2, '0');
  const mes = MESES_CORTOS[fecha.getMonth()];
  const anio = fecha.getFullYear();
  return `${diaSem} ${diaNum} ${mes} ${anio}`;
}

export default function LineaTiempoClinica({
  tratamientos = [],
  historial = [],
  bitacora = [],
  examenes = [],
  filtroMedico = 'TODOS',
  onEditarContextoAmarillo
}) {
  const [categoriaFiltro, setCategoriaFiltro] = useState('TODOS'); // 'TODOS' | 'TRATAMIENTOS' | 'DOSIS_TOMAS' | 'EXAMENES'

  const eventosUnificados = useMemo(() => {
    const eventos = [];

    // 1. Tratamientos activos (inicios, cierres programados y tomas fuera de horario)
    tratamientos.forEach((t) => {
      const vig = obtenerProgresoVigencia(t);
      const fechaInicioLegible = formatearFechaLegible(vig.inicioISO);

      eventos.push({
        id: `inicio_${t.id}`,
        grupo: 'TRATAMIENTOS',
        fechaOrden: `${vig.inicioISO}T08:00:00`,
        fechaEtiqueta: fechaInicioLegible,
        tipo: 'INICIO',
        badge: 'Inicio de tratamiento',
        titulo: `${t.medicamento}${t.dosis ? ` (${t.dosis})` : ''}`,
        detalle: [
          t.frecuencia || (t.intervaloHoras ? `Cada ${t.intervaloHoras} horas` : null),
          vig.diasTotales
            ? `Duración: ${vig.diasTotales} días (hasta ${formatearFechaLegible(vig.finISO)})`
            : 'Tratamiento continuo'
        ]
          .filter(Boolean)
          .join(' • '),
        medico: t.medico,
        especialidad: t.especialidad
      });

      if (vig.finISO) {
        eventos.push({
          id: `fin_${t.id}`,
          grupo: 'TRATAMIENTOS',
          fechaOrden: `${vig.finISO}T23:59:00`,
          fechaEtiqueta: formatearFechaLegible(vig.finISO),
          tipo: vig.finalizado ? 'COMPLETADO' : 'META',
          badge: vig.finalizado ? 'Tratamiento finalizado' : 'Cierre programado',
          titulo: t.medicamento,
          detalle: `Día ${vig.diaActual} de ${vig.diasTotales} (${vig.porcentajeTiempo}% del calendario)`,
          medico: t.medico,
          especialidad: t.especialidad
        });
      }

      const matriz = AdherenciaService.generarMatrizTratamiento(t);
      matriz.etiquetasAmarillas.forEach((am, idx) => {
        eventos.push({
          id: `amarillo_${t.id}_${am.fechaISO}_${am.hora}_${idx}`,
          grupo: 'DOSIS_TOMAS',
          fechaOrden: `${am.fechaISO}T${am.hora}:00`,
          fechaEtiqueta: `${formatearFechaLegible(am.fechaISO)} • ${am.hora}`,
          tipo: 'AMARILLO',
          badge: 'Toma fuera de horario',
          titulo: `${t.medicamento}${t.dosis ? ` (${t.dosis})` : ''}`,
          detalle: am.notaContexto?.trim()
            ? am.notaContexto.trim()
            : 'Sin explicación registrada aún.',
          sinNotaContexto: !am.notaContexto?.trim(),
          contextoPayload: {
            tratamientoId: t.id,
            medicamento: t.medicamento,
            medico: t.medico,
            fechaISO: am.fechaISO,
            hora: am.hora,
            texto: am.notaContexto || ''
          },
          medico: t.medico,
          especialidad: t.especialidad
        });
      });
    });

    // 2. Tratamientos archivados en historial
    historial.forEach((h) => {
      const medNorm = (normalizarTexto(h.medico) || 'General / Sin Médico').toLowerCase();
      if (filtroMedico !== 'TODOS' && medNorm !== filtroMedico) return;

      const fechaRef = h.fechaFinISO || h.fechaInicioISO || '';
      eventos.push({
        id: `hist_${h.id}`,
        grupo: 'TRATAMIENTOS',
        fechaOrden: fechaRef ? `${fechaRef}T18:00:00` : '',
        fechaEtiqueta: fechaRef
          ? formatearFechaLegible(fechaRef)
          : h.fechaCierre || 'Archivado',
        tipo: 'COMPLETADO',
        badge: h.estatus || 'Finalizado',
        titulo: `${h.medicamento}${h.dosis ? ` (${h.dosis})` : ''}`,
        detalle: h.frecuencia || 'Tratamiento cerrado en expediente',
        medico: h.medico,
        especialidad: h.especialidad
      });
    });

    // 3. Ajustes de dosis/pauta y observaciones clínicas de la bitácora
    bitacora.forEach((nota) => {
      const medNorm = (normalizarTexto(nota.medico) || '').toLowerCase();
      if (filtroMedico !== 'TODOS' && medNorm !== filtroMedico) return;

      const esCambioDosis = nota.categoria === 'Cambio de Dosis';
      const fechaObj = nota.fecha ? new Date(nota.fecha) : null;
      const fechaLegible =
        fechaObj && !Number.isNaN(fechaObj.getTime())
          ? fechaObj.toLocaleDateString('es-VE', {
              weekday: 'short',
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })
          : '';

      eventos.push({
        id: `nota_${nota.id}`,
        grupo: esCambioDosis ? 'DOSIS_TOMAS' : 'TRATAMIENTOS',
        fechaOrden: nota.fecha || '',
        fechaEtiqueta: fechaLegible,
        tipo: esCambioDosis ? 'CAMBIO_DOSIS' : 'OBSERVACION',
        badge: esCambioDosis ? 'Ajuste de dosis / pauta' : 'Observación clínica',
        titulo:
          nota.titulo || (nota.medicamento ? `Nota: ${nota.medicamento}` : 'Seguimiento médico'),
        detalle: nota.descripcion || nota.texto || '',
        medico: nota.medico,
        especialidad: nota.especialidad
      });
    });

    // 4. Exámenes y estudios clínicos
    examenes.forEach((ex) => {
      const medNorm = (normalizarTexto(ex.medico) || 'General / Sin Médico').toLowerCase();
      if (filtroMedico !== 'TODOS' && medNorm !== filtroMedico) return;

      const fechaEx = ex.fecha || '';
      const horaEx = ex.hora && /^\d{2}:\d{2}$/.test(ex.hora) ? ex.hora : '09:00';
      eventos.push({
        id: `examen_${ex.id}`,
        grupo: 'EXAMENES',
        fechaOrden: fechaEx ? `${fechaEx}T${horaEx}:00` : '',
        fechaEtiqueta: `${formatearFechaLegible(fechaEx)}${ex.hora ? ` • ${ex.hora}` : ''}`,
        tipo: 'EXAMEN',
        badge: ex.esControlPropio ? 'Control propio' : 'Examen / Estudio',
        titulo: ex.estudio || 'Estudio médico',
        detalle: [ex.centro, ex.direccion].filter(Boolean).join(' • '),
        tieneDocumento: Boolean(ex.documentoRef),
        medico: ex.medico,
        especialidad: ex.especialidad
      });
    });

    return eventos
      .filter((ev) => categoriaFiltro === 'TODOS' || ev.grupo === categoriaFiltro)
      .sort((a, b) => (b.fechaOrden || '').localeCompare(a.fechaOrden || ''));
  }, [tratamientos, historial, bitacora, examenes, filtroMedico, categoriaFiltro]);

  const filtrosCategoria = [
    { id: 'TODOS', label: 'Todo' },
    { id: 'TRATAMIENTOS', label: 'Tratamientos' },
    { id: 'DOSIS_TOMAS', label: 'Dosis y Tomas' },
    { id: 'EXAMENES', label: 'Exámenes' }
  ];

  const obtenerEstiloEvento = (tipo) => {
    switch (tipo) {
      case 'INICIO':
        return {
          punto: 'bg-emerald-500',
          badgeClass:
            'bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
          Icono: Pill
        };
      case 'CAMBIO_DOSIS':
        return {
          punto: 'bg-sky-500',
          badgeClass: 'bg-sky-100/80 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300',
          Icono: SlidersHorizontal
        };
      case 'AMARILLO':
        return {
          punto: 'bg-amber-400',
          badgeClass: 'bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300',
          Icono: ClockAlert
        };
      case 'EXAMEN':
        return {
          punto: 'bg-purple-500',
          badgeClass: 'bg-purple-100/80 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300',
          Icono: FlaskConical
        };
      case 'COMPLETADO':
      case 'META':
        return {
          punto: 'bg-emerald-400',
          badgeClass: 'bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300',
          Icono: CheckCircle2
        };
      default:
        return {
          punto: 'bg-stone-400',
          badgeClass: 'bg-stone-200/80 dark:bg-stone-800 text-stone-600 dark:text-stone-300',
          Icono: StickyNote
        };
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
      <div className="bg-white dark:bg-stone-800/90 p-4 rounded-2xl border border-stone-200 dark:border-stone-700/70 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100">
              Línea de Tiempo Clínica Unificada
            </h3>
            <p className="text-[11px] text-stone-400">
              {filtroMedico === 'TODOS'
                ? 'Evolución cronológica de tratamientos, dosis, tomas y exámenes'
                : `Seguimiento con ${normalizarTexto(filtroMedico)}`}
            </p>
          </div>
          <CalendarRange size={18} className="text-amber-500 shrink-0" />
        </div>

        {/* Filtros rápidos por tipo de hito */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {filtrosCategoria.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoriaFiltro(cat.id)}
              className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                categoriaFiltro === cat.id
                  ? 'bg-stone-800 dark:bg-amber-500 text-white dark:text-stone-950'
                  : 'bg-stone-100 dark:bg-stone-900 text-stone-600 dark:text-stone-400 border border-stone-200/80 dark:border-stone-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {eventosUnificados.length === 0 ? (
          <p className="text-xs text-stone-400 text-center py-6">
            Aún no hay registros clínicos para mostrar en esta vista.
          </p>
        ) : (
          <div className="relative pl-5 border-l-2 border-amber-500/40 space-y-3.5 ml-1">
            {eventosUnificados.map((ev) => {
              const { punto, badgeClass, Icono } = obtenerEstiloEvento(ev.tipo);

              return (
                <div key={ev.id} className="relative">
                  <span
                    className={`absolute -left-[25px] top-2 w-3 h-3 rounded-full ring-4 ring-white dark:ring-stone-800 ${punto}`}
                  />
                  <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-900/80 border border-stone-200/80 dark:border-stone-700/70 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold ${badgeClass}`}
                      >
                        <Icono size={11} />
                        <span>{ev.badge}</span>
                      </span>
                      <span className="text-[10px] font-bold text-stone-400">
                        {ev.fechaEtiqueta}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs font-bold text-stone-800 dark:text-stone-100 leading-snug">
                        {ev.titulo}
                      </h4>
                      {ev.medico && (
                        <span className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold shrink-0">
                          {ev.medico}
                        </span>
                      )}
                    </div>

                    {ev.detalle && (
                      <p
                        className={`text-[11px] leading-relaxed ${
                          ev.sinNotaContexto
                            ? 'text-stone-400 italic'
                            : 'text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {ev.detalle}
                      </p>
                    )}

                    <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                      {ev.tieneDocumento && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-600 dark:text-purple-400">
                          <FileText size={11} /> Informe adjunto
                        </span>
                      )}

                      {ev.tipo === 'AMARILLO' &&
                        ev.contextoPayload &&
                        typeof onEditarContextoAmarillo === 'function' && (
                          <button
                            type="button"
                            onClick={() => onEditarContextoAmarillo(ev.contextoPayload)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 text-[10px] font-extrabold transition"
                          >
                            <MessageSquarePlus size={11} />
                            <span>
                              {ev.sinNotaContexto ? 'Explicar motivo al médico' : 'Editar nota'}
                            </span>
                          </button>
                        )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}