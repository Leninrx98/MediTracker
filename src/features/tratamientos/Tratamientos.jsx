import { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
import {
  Clock,
  Plus,
  Trash2,
  History,
  QrCode,
  Stethoscope,
  ChevronDown,
  ChevronUp,
  Edit2,
  Banknote,
  Bell,
  FileText,
  ExternalLink,
  Package,
  CheckCircle2,
  StickyNote,
  Send,
  AlertTriangle,
  Table2,
  GitCommitHorizontal,
  Layers,
  MessageSquarePlus,
  CalendarRange,
  ArrowLeft,
  Award,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import { CurrencyService } from '../../core/currency/currencyService';
import { AlarmService } from '../../core/alarms/alarmService';
import { DocumentScannerService } from '../../core/documents/documentScannerService';
import { AdherenciaService, obtenerProgresoVigencia } from '../../core/db/adherenciaService';
import ModalNuevoTratamiento from './ModalNuevoTratamiento';
import ModalConfirmarBorrado from '../../shared/ui/ModalConfirmarBorrado';
import ModalGenerarQR from '../../shared/ui/ModalGenerarQR';

const DIAS_SEMANA_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function obtenerDiaSemanaCorto(fechaISO) {
  if (!fechaISO) return '';
  const fecha = new Date(`${fechaISO}T12:00:00`);
  if (Number.isNaN(fecha.getTime())) return '';
  return DIAS_SEMANA_CORTOS[fecha.getDay()] || '';
}

function sumarDiasISO(fechaISO, diasASumar) {
  if (!fechaISO) return '';
  const fecha = new Date(`${fechaISO}T12:00:00`);
  if (Number.isNaN(fecha.getTime())) return '';
  fecha.setDate(fecha.getDate() + diasASumar);
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, '0');
  const d = String(fecha.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatearFechaConDia(fechaISO, fallbackCorta = '') {
  if (!fechaISO) return fallbackCorta;
  const fecha = new Date(`${fechaISO}T12:00:00`);
  if (Number.isNaN(fecha.getTime())) return fallbackCorta;
  const diaSem = DIAS_SEMANA_CORTOS[fecha.getDay()];
  const diaNum = fecha.getDate();
  const mes = MESES_CORTOS[fecha.getMonth()];
  return `${diaSem} ${diaNum} ${mes}`;
}

function calcularEstadisticasCeldas(filas) {
  let verdes = 0;
  let amarillas = 0;
  let rojas = 0;

  filas.forEach((f) => {
    f.celdas.forEach((c) => {
      if (c.estado === 'verde') verdes += 1;
      else if (c.estado === 'amarillo') amarillas += 1;
      else if (c.estado === 'rojo') rojas += 1;
    });
  });

  const evaluadas = verdes + amarillas + rojas;
  const pctVerde = evaluadas > 0 ? Math.round((verdes / evaluadas) * 100) : 0;
  const pctAmarillo = evaluadas > 0 ? Math.round((amarillas / evaluadas) * 100) : 0;
  const pctRojo = evaluadas > 0 ? Math.max(0, 100 - pctVerde - pctAmarillo) : 0;
  const porcentajeCumplimiento =
    evaluadas > 0 ? Math.round(((verdes + amarillas * 0.5) / evaluadas) * 100) : 100;

  return {
    verdes,
    amarillas,
    rojas,
    evaluadas,
    pctVerde,
    pctAmarillo,
    pctRojo,
    porcentajeCumplimiento
  };
}

function construirSemanasTratamiento(matriz) {
  const { filas, horas, vigencia } = matriz;
  if (!filas || filas.length === 0) return [];

  const maxDiaRegistrado = filas[filas.length - 1].diaNumero || 1;
  const semanaActivaNum = Math.floor((maxDiaRegistrado - 1) / 7) + 1;
  const mapaFilasPorDia = new Map(filas.map((f) => [f.diaNumero, f]));
  const inicioBaseISO = vigencia?.inicioISO || filas[0].fechaISO;

  const semanas = [];

  for (let w = 1; w <= semanaActivaNum; w += 1) {
    const diaInicio = (w - 1) * 7 + 1;
    const diaFinTeorico = w * 7;
    const diaFin = vigencia?.diasTotales
      ? Math.min(diaFinTeorico, vigencia.diasTotales)
      : diaFinTeorico;

    const diasSemana = [];
    const notasContextoSemana = [];

    for (let d = diaInicio; d <= diaFin; d += 1) {
      const existente = mapaFilasPorDia.get(d);
      if (existente) {
        diasSemana.push({
          ...existente,
          etiquetaDiaFecha: formatearFechaConDia(existente.fechaISO, existente.fechaCorta),
          esFuturoGris: false
        });

        existente.celdas.forEach((c) => {
          if (c.estado === 'amarillo' && c.notaContexto?.trim()) {
            notasContextoSemana.push({
              dia: d,
              fechaLabel: formatearFechaConDia(existente.fechaISO, existente.fechaCorta),
              hora: c.hora,
              texto: c.notaContexto.trim()
            });
          }
        });
      } else {
        const fechaFutISO = sumarDiasISO(inicioBaseISO, d - 1);
        diasSemana.push({
          diaNumero: d,
          fechaISO: fechaFutISO,
          fechaCorta: formatearFechaConDia(fechaFutISO, `Día ${d}`),
          etiquetaDiaFecha: formatearFechaConDia(fechaFutISO, `Día ${d}`),
          esHoy: false,
          esFuturoGris: true,
          celdas: (horas || []).map((h) => ({
            hora: h,
            estado: 'pendiente',
            etiqueta: '—',
            notaContexto: ''
          }))
        });
      }
    }

    const primerDia = diasSemana[0];
    const ultimoDia = diasSemana[diasSemana.length - 1];
    const stats = calcularEstadisticasCeldas(diasSemana);
    const esCompletada = w < semanaActivaNum || Boolean(vigencia?.finalizado);

    semanas.push({
      semanaNumero: w,
      esCompletada,
      esActiva: w === semanaActivaNum && !vigencia?.finalizado,
      dias: diasSemana,
      stats,
      notasContexto: notasContextoSemana,
      rangoDias: `Día ${primerDia.diaNumero} – Día ${ultimoDia.diaNumero}`,
      rangoFechas: `${primerDia.etiquetaDiaFecha} al ${ultimoDia.etiquetaDiaFecha}`
    });
  }

  return semanas;
}

function GraficoCumplimientoFicha({
  stats,
  titulo = 'Gráficos y Porcentaje de Cumplimiento',
  compacto = false
}) {
  const radio = compacto ? 16 : 22;
  const circunferencia = 2 * Math.PI * radio;

  const arcoVerde = (stats.pctVerde / 100) * circunferencia;
  const arcoAmarillo = (stats.pctAmarillo / 100) * circunferencia;
  const arcoRojo = (stats.pctRojo / 100) * circunferencia;

  const colorPrincipal =
    stats.evaluadas === 0
      ? 'text-stone-400'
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
        <span className="text-[9px] font-extrabold uppercase tracking-wider text-stone-500 dark:text-stone-400 leading-tight">
          {titulo}
        </span>
        <span className={`text-xs font-black shrink-0 ${colorPrincipal}`}>
          {stats.evaluadas > 0 ? `${stats.porcentajeCumplimiento}%` : 'Sin evaluar'}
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
            {stats.evaluadas > 0 && (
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
            {stats.evaluadas > 0 ? `${stats.porcentajeCumplimiento}%` : '—'}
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
        </div>
      </div>
    </div>
  );
}

export default function Tratamientos() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const [tratamientos, setTratamientos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [bitacora, setBitacora] = useState([]);

  const [submodulo, setSubmodulo] = useState(() => searchParams.get('tab') || 'dashboard');
  const [filtroMedico, setFiltroMedico] = useState(() => searchParams.get('medico') || 'TODOS');

  const [tratamientoDashboardActivoId, setTratamientoDashboardActivoId] = useState(null);
  const [semanaDetalleAbierta, setSemanaDetalleAbierta] = useState(null);
  const [resumenFinalItem, setResumenFinalItem] = useState(null);

  const [grupoActivoKey, setGrupoActivoKey] = useState(null);

  const [alertaAlarma, setAlertaAlarma] = useState(null);
  const [tickMatrices, setTickMatrices] = useState(0);

  const [contextoEditando, setContextoEditando] = useState(null);

  const [stockEditandoId, setStockEditandoId] = useState(null);
  const [stockForm, setStockForm] = useState({
    stockActual: '',
    stockMinimo: '3',
    unidadStock: 'tabletas'
  });
  const [notasAbiertasId, setNotasAbiertasId] = useState(null);
  const [textoNota, setTextoNota] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);

  const [tratamientoAEditar, setTratamientoAEditar] = useState(null);
  const [tratamientoAEliminar, setTratamientoAEliminar] = useState(null);
  const [tratamientoSeleccionadoQR, setTratamientoSeleccionadoQR] = useState(null);

  const cargarDatos = () => {
    setTratamientos(StorageService.getTratamientos());
    setHistorial(StorageService.getHistorial());
    setBitacora(StorageService.getBitacora());
    setTickMatrices((n) => n + 1);
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  // Auto-contracción al entrar o cambiar de ruta en la barra inferior
  useEffect(() => {
    setTratamientoDashboardActivoId(null);
    setSemanaDetalleAbierta(null);
    setGrupoActivoKey(null);
    setStockEditandoId(null);
    setNotasAbiertasId(null);
  }, [location.pathname, location.key]);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    const medParam = searchParams.get('medico');
    if (tabParam) setSubmodulo(tabParam);
    if (medParam) setFiltroMedico(medParam);
  }, [searchParams]);

  const cambiarSubmodulo = (nuevoSub) => {
    setSubmodulo(nuevoSub);
    setTratamientoDashboardActivoId(null);
    setSemanaDetalleAbierta(null);
    setResumenFinalItem(null);
    setGrupoActivoKey(null);
    setStockEditandoId(null);
    setNotasAbiertasId(null);

    const next = new URLSearchParams(searchParams);
    next.set('tab', nuevoSub);
    next.delete('resumenFinal');
    setSearchParams(next, { replace: true });
  };

  const cambiarFiltroMedico = (medKey) => {
    setFiltroMedico(medKey);
    setTratamientoDashboardActivoId(null);
    setSemanaDetalleAbierta(null);
    setResumenFinalItem(null);
    setGrupoActivoKey(null);
    setStockEditandoId(null);
    setNotasAbiertasId(null);

    const next = new URLSearchParams(searchParams);
    if (medKey === 'TODOS') next.delete('medico');
    else next.set('medico', medKey);
    setSearchParams(next, { replace: true });
  };

  const normalizarTexto = (str) => {
    if (!str) return '';
    return str
      .toLowerCase()
      .trim()
      .split(' ')
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const doctoresDisponibles = useMemo(() => {
    const mapa = new Map();
    tratamientos.forEach((t) => {
      const medNorm = normalizarTexto(t.medico) || 'General / Sin Médico';
      const espNorm = normalizarTexto(t.especialidad) || 'General';
      const key = medNorm.toLowerCase();
      if (!mapa.has(key)) {
        mapa.set(key, { key, medico: medNorm, especialidad: espNorm });
      }
    });
    return Array.from(mapa.values());
  }, [tratamientos]);

  const tratamientosFiltrados = useMemo(() => {
    if (filtroMedico === 'TODOS') return tratamientos;
    return tratamientos.filter(
      (t) => (normalizarTexto(t.medico) || 'General / Sin Médico').toLowerCase() === filtroMedico
    );
  }, [tratamientos, filtroMedico]);

  void tickMatrices;
  const fichasResumenDashboard = useMemo(() => {
    return tratamientosFiltrados.map((t, index) => {
      const matriz = AdherenciaService.generarMatrizTratamiento(t);
      const stats = calcularEstadisticasCeldas(matriz.filas);
      const semanas = construirSemanasTratamiento(matriz);
      const totalNotasContexto = semanas.reduce((acc, s) => acc + s.notasContexto.length, 0);

      return {
        numero: index + 1,
        tratamiento: t,
        vigencia: matriz.vigencia,
        horas: matriz.horas,
        filas: matriz.filas,
        stats,
        semanas,
        totalNotasContexto
      };
    });
  }, [tratamientosFiltrados, tickMatrices]);

  useEffect(() => {
    const idFinalParam = searchParams.get('resumenFinal');
    if (idFinalParam && fichasResumenDashboard.length > 0) {
      const encontrada = fichasResumenDashboard.find((f) => f.tratamiento.id === idFinalParam);
      if (encontrada) {
        setResumenFinalItem({
          tratamiento: encontrada.tratamiento,
          vigencia: encontrada.vigencia,
          stats: encontrada.stats,
          totalSemanas: encontrada.semanas.length
        });
      }
    }
  }, [searchParams, fichasResumenDashboard]);

  const fichaSeleccionada = useMemo(
    () =>
      fichasResumenDashboard.find((f) => f.tratamiento.id === tratamientoDashboardActivoId) ||
      null,
    [fichasResumenDashboard, tratamientoDashboardActivoId]
  );

  const semanaAmpliada = useMemo(() => {
    if (!fichaSeleccionada) return null;
    if (fichaSeleccionada.semanas.length === 1) return fichaSeleccionada.semanas[0];
    return (
      fichaSeleccionada.semanas.find(
        (s) => `${fichaSeleccionada.tratamiento.id}_sem_${s.semanaNumero}` === semanaDetalleAbierta
      ) || null
    );
  }, [fichaSeleccionada, semanaDetalleAbierta]);

  const eventosTimeline = useMemo(() => {
    const eventos = [];

    tratamientosFiltrados.forEach((t) => {
      const vig = obtenerProgresoVigencia(t);
      const diaSemInicio = obtenerDiaSemanaCorto(vig.inicioISO);
      eventos.push({
        id: `inicio_${t.id}`,
        fechaOrden: `${vig.inicioISO}T08:00:00`,
        fechaEtiqueta: `${diaSemInicio ? `${diaSemInicio} ` : ''}${vig.inicioISO}`,
        tipo: 'INICIO',
        titulo: `Inicio: ${t.medicamento}`,
        detalle: `${t.dosis || 'Dosis indicada'} • ${
          vig.diasTotales
            ? `Duración: ${vig.diasTotales} días (hasta ${vig.finISO})`
            : 'Tratamiento continuo'
        }`,
        medico: t.medico,
        especialidad: t.especialidad
      });

      if (vig.finISO) {
        const diaSemFin = obtenerDiaSemanaCorto(vig.finISO);
        eventos.push({
          id: `fin_${t.id}`,
          fechaOrden: `${vig.finISO}T23:59:00`,
          fechaEtiqueta: `${diaSemFin ? `${diaSemFin} ` : ''}${vig.finISO}`,
          tipo: vig.finalizado ? 'COMPLETADO' : 'META',
          titulo: vig.finalizado
            ? `Finalizado: ${t.medicamento}`
            : `Cierre programado: ${t.medicamento}`,
          detalle: `Día ${vig.diaActual} de ${vig.diasTotales} (${vig.porcentajeTiempo}% del calendario)`,
          medico: t.medico,
          especialidad: t.especialidad
        });
      }

      const matriz = AdherenciaService.generarMatrizTratamiento(t);
      matriz.etiquetasAmarillas.forEach((am, idx) => {
        const diaSemAm = obtenerDiaSemanaCorto(am.fechaISO);
        eventos.push({
          id: `amarillo_${t.id}_${am.fechaISO}_${am.hora}_${idx}`,
          fechaOrden: `${am.fechaISO}T${am.hora}:00`,
          fechaEtiqueta: `${diaSemAm ? `${diaSemAm} ` : ''}${am.fechaISO} • ${am.hora}`,
          tipo: 'AMARILLO',
          titulo: `Toma fuera de hora (+5m): ${t.medicamento}`,
          detalle: am.notaContexto || 'Sin nota de contexto registrada aún.',
          medico: t.medico,
          especialidad: t.especialidad
        });
      });
    });

    bitacora.forEach((nota) => {
      const medNorm = (normalizarTexto(nota.medico) || '').toLowerCase();
      if (filtroMedico !== 'TODOS' && medNorm !== filtroMedico) return;
      eventos.push({
        id: `nota_${nota.id}`,
        fechaOrden: nota.fecha || '',
        fechaEtiqueta: nota.fecha
          ? new Date(nota.fecha).toLocaleDateString('es-VE', {
              weekday: 'short',
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            })
          : '',
        tipo: 'OBSERVACION',
        titulo:
          nota.titulo || (nota.medicamento ? `Nota: ${nota.medicamento}` : 'Observación clínica'),
        detalle: nota.descripcion || nota.texto || '',
        medico: nota.medico,
        especialidad: nota.especialidad
      });
    });

    return eventos.sort((a, b) => (b.fechaOrden || '').localeCompare(a.fechaOrden || ''));
  }, [tratamientosFiltrados, bitacora, filtroMedico, tickMatrices]);

  const handleGuardarContextoAmarillo = (e) => {
    e.preventDefault();
    if (!contextoEditando) return;

    AdherenciaService.guardarContextoToma(
      contextoEditando.tratamientoId,
      contextoEditando.hora,
      contextoEditando.fechaISO,
      contextoEditando.texto
    );

    if (contextoEditando.texto.trim()) {
      StorageService.saveNotaBitacora({
        tratamientoId: contextoEditando.tratamientoId,
        medicamento: contextoEditando.medicamento,
        medico: contextoEditando.medico,
        categoria: 'General',
        titulo: `Contexto toma ${contextoEditando.hora} (${contextoEditando.fechaISO})`,
        descripcion: contextoEditando.texto.trim()
      });
    }

    setContextoEditando(null);
    cargarDatos();
  };

  const abrirNuevoTratamiento = () => {
    setTratamientoAEditar(null);
    setIsModalOpen(true);
  };

  const abrirEditarTratamiento = (tratamiento) => {
    setTratamientoAEditar(tratamiento);
    setIsModalOpen(true);
  };

  const abrirConfirmacionBorrado = (tratamiento) => {
    setTratamientoAEliminar(tratamiento);
    setIsDeleteModalOpen(true);
  };

  const abrirGeneradorQR = (tratamiento) => {
    setTratamientoSeleccionadoQR(tratamiento);
    setIsQRModalOpen(true);
  };

  const handleCompletarTratamiento = (tratamiento) => {
    const matriz = AdherenciaService.generarMatrizTratamiento(tratamiento);
    const statsFinal = calcularEstadisticasCeldas(matriz.filas);
    const semanasFinal = construirSemanasTratamiento(matriz);

    StorageService.archivarTratamiento(tratamiento.id, 'Completado');
    setAlertaAlarma(`"${tratamiento.medicamento}" finalizado. Mostrando Resumen Final.`);
    setTimeout(() => setAlertaAlarma(null), 4000);
    cargarDatos();

    setTratamientoDashboardActivoId(null);
    setResumenFinalItem({
      tratamiento: tratamiento,
      vigencia: matriz.vigencia,
      stats: statsFinal,
      totalSemanas: semanasFinal.length
    });
  };

  const handleExportarAlarma = (tratamiento) => {
    const res = AlarmService.descargarAlarmasICS(tratamiento);
    if (res.ok) {
      setAlertaAlarma(
        `Archivo de alarmas generado para ${tratamiento.medicamento}. Ábrelo para añadirlo al calendario/reloj de tu teléfono.`
      );
    } else {
      setAlertaAlarma(res.error);
    }
    setTimeout(() => setAlertaAlarma(null), 5000);
  };

  const handleAbrirRecipePdf = async (documentoRef) => {
    const res = await DocumentScannerService.abrirPdfPorReferencia(documentoRef);
    if (!res.ok) {
      setAlertaAlarma(res.error);
      setTimeout(() => setAlertaAlarma(null), 5500);
    }
  };

  const confirmarBorrado = () => {
    if (tratamientoAEliminar) {
      StorageService.archivarTratamiento(tratamientoAEliminar.id, 'Eliminado / Suspendido');
      setIsDeleteModalOpen(false);
      setTratamientoAEliminar(null);
      cargarDatos();
    }
  };

  const toggleGrupo = (grupoKey) => {
    setStockEditandoId(null);
    setNotasAbiertasId(null);
    setGrupoActivoKey((prev) => (prev === grupoKey ? null : grupoKey));
  };

  const abrirConfigStock = (t) => {
    if (stockEditandoId === t.id) {
      setStockEditandoId(null);
      return;
    }
    setStockEditandoId(t.id);
    setStockForm({
      stockActual:
        t.stockActual !== null && t.stockActual !== undefined ? String(t.stockActual) : '',
      stockMinimo:
        t.stockMinimo !== null && t.stockMinimo !== undefined ? String(t.stockMinimo) : '3',
      unidadStock: t.unidadStock || 'tabletas'
    });
  };

  const guardarConfigStock = (e, tratamientoId) => {
    e.preventDefault();
    StorageService.establecerStockTratamiento(tratamientoId, stockForm);
    setStockEditandoId(null);
    cargarDatos();
  };

  const handleAjustarStock = (tratamientoId, delta) => {
    StorageService.ajustarStockTratamiento(tratamientoId, delta);
    cargarDatos();
  };

  const toggleNotasFicha = (tratamientoId) => {
    setNotasAbiertasId((prev) => (prev === tratamientoId ? null : tratamientoId));
    setTextoNota('');
  };

  const handleGuardarObservacion = (e, t) => {
    e.preventDefault();
    if (!textoNota.trim()) return;
    StorageService.saveNotaBitacora({
      tratamientoId: t.id,
      medicamento: t.medicamento,
      medico: t.medico,
      texto: textoNota.trim()
    });
    setTextoNota('');
    cargarDatos();
  };

  const agruparTratamientos = (lista) => {
    return lista.reduce((acc, t) => {
      const medicoNom = normalizarTexto(t.medico) || 'General / Sin Médico';
      const especialidadNom = normalizarTexto(t.especialidad) || 'General';
      const normalizedKey = `${medicoNom.toLowerCase()}_${especialidadNom.toLowerCase()}`;

      if (!acc[normalizedKey]) {
        acc[normalizedKey] = {
          medico: medicoNom,
          especialidad: especialidadNom,
          items: []
        };
      }
      acc[normalizedKey].items.push(t);
      return acc;
    }, {});
  };

  const renderCostoTratamiento = (t) => {
    if (!t.costo || t.costo <= 0) return null;

    let montoPrincipal = '';
    let extraInfo = '';

    if (t.moneda === 'VES') {
      montoPrincipal = `Bs. ${CurrencyService.formatVes(t.costo)}`;
      const usd = t.montoUsd ?? CurrencyService.convertFromVes(t.costo, 'USD_BCV');
      if (usd > 0) extraInfo = `$ ${CurrencyService.formatVes(usd)} (BCV)`;
    } else {
      const isEur = t.moneda === 'EUR_BCV';
      montoPrincipal = `${isEur ? '€' : '$'} ${CurrencyService.formatVes(t.costo)} (BCV)`;
      const ves = t.montoVes ?? CurrencyService.convertToVes(t.costo, t.moneda || 'USD_BCV');
      if (ves > 0) extraInfo = `Bs. ${CurrencyService.formatVes(ves)}`;
    }

    return (
      <div className="flex items-center justify-between text-[11px] bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 px-2.5 py-1.5 rounded-lg">
        <span className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
          <Banknote size={13} />
          {montoPrincipal}
        </span>
        {extraInfo && (
          <span className="font-medium text-emerald-600 dark:text-emerald-300">{extraInfo}</span>
        )}
      </div>
    );
  };

  const gruposActivos = agruparTratamientos(tratamientosFiltrados);

  const getEstiloCeldaExcel = (estado) => {
    switch (estado) {
      case 'verde':
        return 'bg-emerald-500/20 border-emerald-500/50 text-emerald-700 dark:text-emerald-300';
      case 'amarillo':
        return 'bg-amber-400/25 border-amber-500/60 text-amber-800 dark:text-amber-300 cursor-pointer hover:bg-amber-400/40 active:scale-95';
      case 'rojo':
        return 'bg-red-500/20 border-red-500/50 text-red-700 dark:text-red-300';
      default:
        return 'bg-stone-200/70 dark:bg-stone-800/70 border-stone-300/70 dark:border-stone-700 text-stone-400 dark:text-stone-500';
    }
  };

  const enModoEnfoqueRegistro =
    submodulo === 'dashboard' && (Boolean(fichaSeleccionada) || Boolean(resumenFinalItem));

  return (
    <div className="h-full min-h-0 flex flex-col gap-2 overflow-hidden">
      {!enModoEnfoqueRegistro && (
        <div className="shrink-0 space-y-2">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg font-bold text-stone-800 dark:text-stone-100 leading-tight transition-colors">
                Tratamientos
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                Fichas resumen, cumplimiento semanal y archivo
              </p>
            </div>
            <button
              onClick={abrirNuevoTratamiento}
              className="bg-amber-500 hover:bg-amber-600 text-stone-950 px-3 py-1.5 rounded-xl text-xs font-extrabold shadow-xs transition-colors flex items-center gap-1"
            >
              <Plus size={16} /> Añadir
            </button>
          </div>

          {alertaAlarma && (
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/60 text-xs font-medium text-amber-800 dark:text-amber-300">
              {alertaAlarma}
            </div>
          )}

          {/* Submódulos de Navegación */}
          <div className="grid grid-cols-4 bg-stone-200/80 dark:bg-stone-800 p-1 rounded-xl text-[11px] font-bold border border-stone-300/50 dark:border-stone-700/70 gap-1">
            <button
              onClick={() => cambiarSubmodulo('dashboard')}
              className={`py-1.5 px-1 rounded-lg transition flex items-center justify-center gap-1 ${
                submodulo === 'dashboard'
                  ? 'bg-white dark:bg-stone-700 text-amber-700 dark:text-amber-400 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              <Table2 size={13} />
              <span>Registro</span>
            </button>
            <button
              onClick={() => cambiarSubmodulo('timeline')}
              className={`py-1.5 px-1 rounded-lg transition flex items-center justify-center gap-1 ${
                submodulo === 'timeline'
                  ? 'bg-white dark:bg-stone-700 text-amber-700 dark:text-amber-400 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              <GitCommitHorizontal size={13} />
              <span>Línea</span>
            </button>
            <button
              onClick={() => cambiarSubmodulo('fichas')}
              className={`py-1.5 px-1 rounded-lg transition flex items-center justify-center gap-1 ${
                submodulo === 'fichas'
                  ? 'bg-white dark:bg-stone-700 text-amber-700 dark:text-amber-400 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              <Layers size={13} />
              <span>Fichas ({tratamientos.length})</span>
            </button>
            <button
              onClick={() => cambiarSubmodulo('historial')}
              className={`py-1.5 px-1 rounded-lg transition flex items-center justify-center gap-1 ${
                submodulo === 'historial'
                  ? 'bg-white dark:bg-stone-700 text-amber-700 dark:text-amber-400 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              <History size={13} />
              <span>Archivo</span>
            </button>
          </div>

          {/* Filtro por Doctor */}
          {submodulo !== 'historial' && doctoresDisponibles.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => cambiarFiltroMedico('TODOS')}
                className={`shrink-0 px-3 py-1 rounded-xl text-xs font-bold transition ${
                  filtroMedico === 'TODOS'
                    ? 'bg-amber-500 text-stone-950 shadow-xs'
                    : 'bg-white dark:bg-stone-800/90 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700/70'
                }`}
              >
                Todos ({tratamientos.length})
              </button>
              {doctoresDisponibles.map((doc) => (
                <button
                  key={doc.key}
                  type="button"
                  onClick={() => cambiarFiltroMedico(doc.key)}
                  className={`shrink-0 px-3 py-1 rounded-xl text-xs font-bold transition ${
                    filtroMedico === doc.key
                      ? 'bg-amber-500 text-stone-950 shadow-xs'
                      : 'bg-white dark:bg-stone-800/90 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700/70'
                  }`}
                >
                  {doc.medico}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Área útil ajustable al escenario fijo 100dvh */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {/* =====================================================================
            SUBMÓDULO 1: REGISTRO (MAPA CONCEPTUAL AJUSTADO A PANTALLA + AMPLIACIÓN)
        ====================================================================== */}
        {submodulo === 'dashboard' && (
          <div className="flex-1 min-h-0 flex flex-col justify-between gap-1.5 overflow-hidden">
            {resumenFinalItem ? (
              <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar py-1 flex flex-col justify-center">
                <div className="animate-emerger-carta bg-white dark:bg-stone-900 rounded-2xl border-2 border-amber-500 shadow-xl overflow-hidden">
                  <div className="bg-amber-500 border-b-2 border-amber-600 text-stone-950 px-4 py-3 flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-widest block opacity-85">
                        RESUMEN FINAL DEL TRATAMIENTO
                      </span>
                      <h3 className="text-lg font-black leading-tight">
                        {resumenFinalItem.tratamiento.medicamento}
                      </h3>
                    </div>
                    <Award size={22} className="shrink-0" />
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="divide-y divide-stone-200/80 dark:divide-stone-800 text-xs">
                      <div className="pb-2 flex justify-between">
                        <span className="text-stone-500 dark:text-stone-400">Especialista</span>
                        <span className="font-bold text-stone-800 dark:text-stone-100">
                          {resumenFinalItem.tratamiento.medico || 'General'}
                        </span>
                      </div>
                      <div className="py-2 flex justify-between">
                        <span className="text-stone-500 dark:text-stone-400">Pauta</span>
                        <span className="font-bold text-stone-800 dark:text-stone-100">
                          {resumenFinalItem.tratamiento.dosis || 'Dosis indicada'}
                        </span>
                      </div>
                      <div className="pt-2 flex justify-between">
                        <span className="text-stone-500 dark:text-stone-400">Duración</span>
                        <span className="font-bold text-stone-800 dark:text-stone-100">
                          {resumenFinalItem.totalSemanas} semana(s) •{' '}
                          {resumenFinalItem.stats.evaluadas} tomas
                        </span>
                      </div>
                    </div>

                    <GraficoCumplimientoFicha
                      stats={resumenFinalItem.stats}
                      titulo="Gráficos y Balance Final"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        setResumenFinalItem(null);
                        const next = new URLSearchParams(searchParams);
                        next.delete('resumenFinal');
                        setSearchParams(next, { replace: true });
                      }}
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
              /* ESTADO INICIAL DEL MÓDULO: TODAS LAS FICHAS RESUMEN 100% ENCAJADAS */
              <section className="flex-1 min-h-0 flex flex-col justify-center gap-1.5">
                <div className="shrink-0 flex items-center justify-between px-0.5">
                  <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400 truncate">
                    Toca una ficha para enfocarla y desplegar sus semanas
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-stone-200/80 dark:bg-stone-800 text-[10px] font-extrabold text-amber-500 shrink-0 ml-2">
                    {fichasResumenDashboard.length}
                  </span>
                </div>

                <div className="flex-1 min-h-0 max-h-[365px] flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar items-stretch">
                  {fichasResumenDashboard.map((ficha) => {
                    const { tratamiento: t, vigencia, stats, numero } = ficha;

                    return (
                      <div
                        key={t.id}
                        onClick={() => {
                          setTratamientoDashboardActivoId(t.id);
                          setSemanaDetalleAbierta(null);
                        }}
                        className="snap-start shrink-0 w-72 h-full rounded-2xl border-2 border-stone-300 dark:border-stone-700/90 shadow-md hover:border-amber-500/70 cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between overflow-hidden bg-white dark:bg-stone-900"
                      >
                        <div className="w-full min-h-0 flex-1 flex flex-col">
                          <div
                            className={`shrink-0 px-3.5 py-2 text-center border-b-2 ${
                              vigencia.finalizado
                                ? 'bg-emerald-600 border-emerald-700 text-white'
                                : 'bg-amber-500 border-amber-600 text-stone-950'
                            }`}
                          >
                            <span className="text-[9px] font-black uppercase tracking-widest block opacity-85">
                              TRATAMIENTO Nº {numero} •{' '}
                              {vigencia.finalizado ? 'COMPLETADO' : 'FICHA RESUMEN'}
                            </span>
                            <h3 className="text-base font-black leading-tight truncate mt-0.5">
                              {t.medicamento}
                            </h3>
                          </div>

                          <div className="p-3 flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
                            <div className="divide-y divide-stone-200/80 dark:divide-stone-800 text-xs">
                              <div className="pb-1.5 flex items-center justify-between gap-2">
                                <span className="text-stone-500 dark:text-stone-400">
                                  Especialista
                                </span>
                                <span className="font-bold text-stone-800 dark:text-stone-100 truncate">
                                  {t.medico || 'General'}
                                </span>
                              </div>

                              <div className="py-1.5 flex items-center justify-between gap-2">
                                <span className="text-stone-500 dark:text-stone-400">
                                  Dosis / Frecuencia
                                </span>
                                <span className="font-bold text-stone-800 dark:text-stone-100 truncate">
                                  {t.dosis || 'Indicada'} •{' '}
                                  {ficha.horas.length > 0
                                    ? `${ficha.horas.length}/día`
                                    : t.frecuencia || 'Pauta'}
                                </span>
                              </div>

                              <div className="pt-1.5 flex items-center justify-between gap-2">
                                <span className="text-stone-500 dark:text-stone-400">Progreso</span>
                                <span className="font-extrabold text-amber-600 dark:text-amber-400">
                                  {vigencia.diasTotales
                                    ? `Día ${vigencia.diaActual} de ${vigencia.diasTotales}`
                                    : `Día ${vigencia.diaActual}`}
                                </span>
                              </div>
                            </div>

                            <GraficoCumplimientoFicha
                              stats={stats}
                              titulo="Gráficos y Porcentaje de Cumplimiento"
                              compacto
                            />
                          </div>
                        </div>

                        <div className="shrink-0 px-3.5 py-2 bg-stone-50 dark:bg-stone-950/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between text-[10px] font-black uppercase tracking-wider">
                          <span className="text-amber-600 dark:text-amber-400">
                            Tocar para enfocar
                          </span>

                          {(vigencia.finalizado || stats.evaluadas > 0) && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setResumenFinalItem({
                                  tratamiento: t,
                                  vigencia,
                                  stats,
                                  totalSemanas: ficha.semanas.length
                                });
                              }}
                              className="px-2.5 py-1 rounded-lg bg-stone-200 dark:bg-stone-800 hover:bg-stone-300 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 text-[10px] font-extrabold transition"
                            >
                              Resumen Final
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : (
              /* MODO ENFOQUE AISLADO: FICHA CENTRADA + SEMANAS AJUSTADAS A PANTALLA */
              <div className="flex-1 min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
                <div className="shrink-0 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setTratamientoDashboardActivoId(null);
                      setSemanaDetalleAbierta(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:text-amber-500 text-xs font-extrabold transition"
                  >
                    <ArrowLeft size={14} />
                    <span>Todas las fichas</span>
                  </button>

                  <span className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400">
                    {fichaSeleccionada.semanas.length} semana(s)
                  </span>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-2.5 py-1">
                  {/* Carta de Tratamiento Centrada */}
                  <div className="flex flex-col items-center">
                    <div
                      onClick={() => {
                        setTratamientoDashboardActivoId(null);
                        setSemanaDetalleAbierta(null);
                      }}
                      className="animate-enfocar-carta w-full max-w-[270px] rounded-2xl border-2 border-amber-500 ring-4 ring-amber-400/20 shadow-lg cursor-pointer overflow-hidden bg-white dark:bg-stone-900"
                    >
                      <div
                        className={`px-3.5 py-2 text-center border-b-2 ${
                          fichaSeleccionada.vigencia.finalizado
                            ? 'bg-emerald-600 border-emerald-700 text-white'
                            : 'bg-amber-500 border-amber-600 text-stone-950'
                        }`}
                      >
                        <span className="text-[9px] font-black uppercase tracking-widest block opacity-85">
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

                    {/* Conector de mapa conceptual */}
                    <div className="w-0.5 h-3 bg-amber-500/75" />
                    <div className="w-40 h-0.5 bg-amber-500/55 rounded-full" />
                  </div>

                  {/* Nodos Hijos Semanales */}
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
                            onClick={() => setSemanaDetalleAbierta(claveSem)}
                            className={`w-full min-w-0 min-h-[185px] rounded-2xl border-2 text-left transition-all active:scale-[0.98] flex flex-col justify-between overflow-hidden bg-white dark:bg-stone-900 ${
                              sem.esActiva
                                ? 'border-amber-500/80 shadow-md'
                                : 'border-stone-300 dark:border-stone-700 shadow-sm opacity-95'
                            }`}
                          >
                            <div className="w-full min-w-0">
                              <div
                                className={`px-2.5 py-2 text-center border-b-2 ${
                                  sem.esCompletada
                                    ? 'bg-amber-400 border-amber-500 text-stone-950'
                                    : 'bg-stone-800 border-stone-700 text-amber-400'
                                }`}
                              >
                                <span
                                  className={`text-[8px] font-black uppercase tracking-wider block truncate ${
                                    sem.esCompletada ? 'text-stone-900/80' : 'text-stone-300'
                                  }`}
                                >
                                  {sem.esCompletada ? 'COMPLETADA' : 'ACTIVA'} • {sem.rangoDias}
                                </span>
                                <h5 className="text-xs font-black tracking-wide mt-0.5 truncate">
                                  SEMANA Nº {sem.semanaNumero}
                                </h5>
                              </div>

                              <div className="p-2.5 divide-y divide-stone-200/80 dark:divide-stone-800 text-[11px]">
                                <div className="pb-1.5 flex items-center justify-between gap-1">
                                  <span className="text-stone-500 dark:text-stone-400">Cumplido:</span>
                                  <span className="font-black text-emerald-600 dark:text-emerald-400">
                                    {sem.stats.evaluadas > 0
                                      ? `${sem.stats.porcentajeCumplimiento}%`
                                      : '—'}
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
                    /* Vista Ampliada de la Semana Seleccionada */
                    <div className="animate-enfocar-carta space-y-2.5">
                      {fichaSeleccionada.semanas.length > 1 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                          <button
                            type="button"
                            onClick={() => setSemanaDetalleAbierta(null)}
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
                                onClick={() => setSemanaDetalleAbierta(keyS)}
                                className={`shrink-0 px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition ${
                                  esEsta
                                    ? 'bg-amber-500 text-stone-950 shadow-xs'
                                    : 'bg-white dark:bg-stone-800/90 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700'
                                }`}
                              >
                                Semana Nº {s.semanaNumero} ({s.stats.porcentajeCumplimiento}%)
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Ficha Ampliada de la Semana */}
                      <div className="rounded-2xl border-2 border-amber-500/80 bg-white dark:bg-stone-900 overflow-hidden shadow-xl">
                        <div
                          className={`px-4 py-2.5 flex items-center justify-between gap-2 border-b-2 ${
                            semanaAmpliada.esCompletada
                              ? 'bg-amber-400 border-amber-500 text-stone-950'
                              : 'bg-stone-800 border-stone-700 text-amber-400'
                          }`}
                        >
                          <div>
                            <span
                              className={`text-[9px] font-black uppercase tracking-widest block ${
                                semanaAmpliada.esCompletada ? 'text-stone-900/80' : 'text-stone-300'
                              }`}
                            >
                              {semanaAmpliada.esCompletada ? 'COMPLETADA' : 'ACTIVA EN CURSO'} •{' '}
                              {semanaAmpliada.rangoFechas}
                            </span>
                            <h5 className="text-base font-black">
                              SEMANA Nº {semanaAmpliada.semanaNumero}
                            </h5>
                          </div>

                          {fichaSeleccionada.semanas.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setSemanaDetalleAbierta(null)}
                              className="p-1.5 rounded-lg bg-black/20 hover:bg-black/30 transition"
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

                          {/* Cuadrícula transpuesta (Horas verticales / Días horizontales) */}
                          {fichaSeleccionada.horas.length > 0 && (
                            <div className="rounded-xl border border-stone-200 dark:border-stone-800 overflow-hidden">
                              <div className="px-3 py-1.5 bg-stone-100 dark:bg-stone-950 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between text-[10px] font-bold text-stone-500 dark:text-stone-400">
                                <span>Cuadrícula Diaria</span>
                                <span>Toca celda amarilla para nota</span>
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
                                            etiqueta: '—'
                                          };
                                          const esAmarilla = celda.estado === 'amarillo';

                                          return (
                                            <td
                                              key={`${dia.diaNumero}_${hora}`}
                                              className="py-1.5 px-1.5 text-center"
                                            >
                                              <button
                                                type="button"
                                                disabled={!esAmarilla}
                                                onClick={() => {
                                                  if (esAmarilla) {
                                                    setContextoEditando({
                                                      tratamientoId:
                                                        fichaSeleccionada.tratamiento.id,
                                                      medicamento:
                                                        fichaSeleccionada.tratamiento.medicamento,
                                                      medico: fichaSeleccionada.tratamiento.medico,
                                                      fechaISO: dia.fechaISO,
                                                      hora: celda.hora,
                                                      texto: celda.notaContexto || ''
                                                    });
                                                  }
                                                }}
                                                className={`w-full px-2 py-1 rounded-lg border text-[10px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap ${getEstiloCeldaExcel(
                                                  celda.estado
                                                )}`}
                                              >
                                                <span>{celda.etiqueta}</span>
                                                {esAmarilla && (
                                                  <MessageSquarePlus size={10} className="shrink-0" />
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

                  {/* Resumen Cumplimiento Total en la parte inferior */}
                  <div className="bg-white dark:bg-stone-900 rounded-2xl border-2 border-stone-300 dark:border-stone-700/90 shadow-md overflow-hidden">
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
                            setResumenFinalItem({
                              tratamiento: fichaSeleccionada.tratamiento,
                              vigencia: fichaSeleccionada.vigencia,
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
            )}
          </div>
        )}

        {/* =====================================================================
            SUBMÓDULO 2: LÍNEA DE TIEMPO DEL TRATAMIENTO POR DOCTOR
        ====================================================================== */}
        {submodulo === 'timeline' && (
          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
            <div className="bg-white dark:bg-stone-800/90 p-4 rounded-2xl border border-stone-200 dark:border-stone-700/70 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100">
                    Línea de Tiempo Clínica
                  </h3>
                  <p className="text-[11px] text-stone-400">
                    {filtroMedico === 'TODOS'
                      ? 'Evolución cronológica de todos los especialistas'
                      : `Seguimiento con ${normalizarTexto(filtroMedico)}`}
                  </p>
                </div>
                <CalendarRange size={18} className="text-amber-500" />
              </div>

              {eventosTimeline.length === 0 ? (
                <p className="text-xs text-stone-400 text-center py-6">
                  Aún no hay hitos registrados en la línea de tiempo.
                </p>
              ) : (
                <div className="relative pl-5 border-l-2 border-amber-500/40 space-y-4 ml-1">
                  {eventosTimeline.map((ev) => {
                    const colorPunto =
                      ev.tipo === 'INICIO'
                        ? 'bg-emerald-500'
                        : ev.tipo === 'AMARILLO'
                          ? 'bg-amber-400'
                          : ev.tipo === 'COMPLETADO'
                            ? 'bg-emerald-400'
                            : 'bg-stone-400';

                    return (
                      <div key={ev.id} className="relative">
                        <span
                          className={`absolute -left-[25px] top-1.5 w-3 h-3 rounded-full ring-4 ring-stone-100 dark:ring-stone-900 ${colorPunto}`}
                        />
                        <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-900/80 border border-stone-200/80 dark:border-stone-700/70 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <span className="font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                              {ev.fechaEtiqueta}
                            </span>
                            {ev.medico && (
                              <span className="text-stone-400 font-semibold truncate">{ev.medico}</span>
                            )}
                          </div>
                          <h4 className="text-xs font-bold text-stone-800 dark:text-stone-100">
                            {ev.titulo}
                          </h4>
                          {ev.detalle && (
                            <p className="text-[11px] text-stone-600 dark:text-stone-300 leading-relaxed">
                              {ev.detalle}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =====================================================================
            SUBMÓDULO 3: FICHAS CLÍNICAS (ACORDEÓN ÚNICO AUTO-CONTRAÍBLE)
        ====================================================================== */}
        {submodulo === 'fichas' && (
          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-3">
            {tratamientosFiltrados.length === 0 ? (
              <div className="bg-white dark:bg-stone-800/90 p-8 rounded-2xl text-center border border-stone-200 dark:border-stone-700/70 transition-colors">
                <p className="text-stone-500 dark:text-stone-400 text-sm">
                  No hay tratamientos activos.
                </p>
              </div>
            ) : (
              Object.keys(gruposActivos).map((key) => {
                const grupo = gruposActivos[key];
                const estaExpandido = grupoActivoKey === key;

                return (
                  <div
                    key={key}
                    className="bg-white dark:bg-stone-800/90 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700/70 overflow-hidden transition-colors"
                  >
                    <div
                      onClick={() => toggleGrupo(key)}
                      className="bg-stone-50 dark:bg-stone-800 p-3 flex justify-between items-center cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-700/70 transition"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400">
                          <Stethoscope size={17} />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100 leading-tight capitalize">
                            {grupo.medico}
                          </h3>
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 font-medium">
                            {grupo.especialidad} •{' '}
                            <span className="text-amber-700 dark:text-amber-400 font-bold">
                              {grupo.items.length} ficha(s)
                            </span>
                          </p>
                        </div>
                      </div>
                      {estaExpandido ? (
                        <ChevronUp size={18} className="text-stone-400" />
                      ) : (
                        <ChevronDown size={18} className="text-stone-400" />
                      )}
                    </div>

                    {estaExpandido && (
                      <div className="animate-emerger-carta p-3 space-y-3 border-t border-stone-100 dark:border-stone-700/70">
                        {grupo.items.map((t) => {
                          const tieneStock = t.stockActual !== null && t.stockActual !== undefined;
                          const stockBajo =
                            tieneStock && Number(t.stockActual) <= Number(t.stockMinimo ?? 3);
                          const notasTratamiento = bitacora.filter((n) => n.tratamientoId === t.id);
                          const vig = obtenerProgresoVigencia(t);

                          return (
                            <div
                              key={t.id}
                              className="bg-stone-50/80 dark:bg-stone-900/75 p-3.5 rounded-xl border border-stone-200/80 dark:border-stone-700/70 border-l-4 border-l-amber-500 dark:border-l-amber-400 space-y-2.5"
                            >
                              <div className="flex justify-between items-start gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <h4 className="text-base font-bold text-stone-800 dark:text-stone-100 leading-tight">
                                      {t.medicamento}
                                    </h4>
                                    {t.dosis && (
                                      <span className="px-2 py-0.5 rounded-md bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                                        {t.dosis}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[10px] text-stone-400 mt-0.5">
                                    Vigencia: {vig.inicioISO}
                                    {vig.finISO
                                      ? ` → ${vig.finISO} (Día ${vig.diaActual}/${vig.diasTotales})`
                                      : ' • Continuo'}
                                  </p>
                                </div>

                                <div className="flex items-center gap-0.5 shrink-0">
                                  {t.horasCalculadas?.length > 0 && (
                                    <button
                                      onClick={() => handleExportarAlarma(t)}
                                      className="text-amber-500 hover:bg-amber-500/10 p-1.5 rounded-lg transition"
                                      title="Exportar alarmas al teléfono (.ics)"
                                    >
                                      <Bell size={15} />
                                    </button>
                                  )}
                                  <button
                                    onClick={() => abrirEditarTratamiento(t)}
                                    className="text-stone-400 hover:text-amber-500 p-1.5 rounded-lg transition"
                                    title="Editar tratamiento"
                                  >
                                    <Edit2 size={15} />
                                  </button>
                                  <button
                                    onClick={() => abrirGeneradorQR(t)}
                                    className="text-stone-400 hover:text-amber-500 p-1.5 rounded-lg transition"
                                    title="Generar código QR"
                                  >
                                    <QrCode size={15} />
                                  </button>
                                  <button
                                    onClick={() => handleCompletarTratamiento(t)}
                                    className="text-stone-400 hover:text-emerald-500 p-1.5 rounded-lg transition"
                                    title="Completar y ver Resumen Final"
                                  >
                                    <CheckCircle2 size={15} />
                                  </button>
                                  <button
                                    onClick={() => abrirConfirmacionBorrado(t)}
                                    className="text-stone-400 hover:text-red-500 p-1.5 rounded-lg transition"
                                    title="Archivar / Eliminar"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </div>

                              <ul className="space-y-1.5 text-xs text-stone-600 dark:text-stone-300 pl-1">
                                <li className="flex items-start gap-2">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                                  <span>
                                    <strong className="text-stone-700 dark:text-stone-200">
                                      Pauta:
                                    </strong>{' '}
                                    {t.frecuencia || 'Sin indicaciones adicionales'}
                                  </span>
                                </li>

                                {t.horasCalculadas?.length > 0 && (
                                  <li className="flex items-start gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                                    <div className="flex flex-wrap items-center gap-1">
                                      <strong className="text-stone-700 dark:text-stone-200 mr-1">
                                        Horario:
                                      </strong>
                                      {t.horasCalculadas.map((hora) => (
                                        <span
                                          key={hora}
                                          className="px-1.5 py-0.5 rounded bg-amber-100/80 dark:bg-amber-500/15 border border-amber-300/50 dark:border-amber-500/30 text-[10px] font-bold text-amber-800 dark:text-amber-300"
                                        >
                                          {hora}
                                        </span>
                                      ))}
                                      <span className="text-[10px] text-stone-400 ml-1">
                                        ({AlarmService.formatearDias(t.diasSemana)})
                                      </span>
                                    </div>
                                  </li>
                                )}
                              </ul>

                              <div className="p-2 rounded-xl bg-white dark:bg-stone-800/90 border border-stone-200/80 dark:border-stone-700/70 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => abrirConfigStock(t)}
                                    className="flex items-center gap-1.5 text-[11px] font-bold text-stone-700 dark:text-stone-200 hover:text-amber-600 dark:hover:text-amber-400 transition"
                                  >
                                    <Package
                                      size={14}
                                      className={stockBajo ? 'text-orange-500' : 'text-emerald-500'}
                                    />
                                    {tieneStock ? (
                                      <span className="flex items-center gap-1.5">
                                        <span>
                                          Stock: {t.stockActual} {t.unidadStock || 'unidades'}
                                        </span>
                                        {stockBajo && (
                                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 text-[9px] font-extrabold">
                                            <AlertTriangle size={10} /> Reponer
                                          </span>
                                        )}
                                      </span>
                                    ) : (
                                      <span className="text-stone-400 font-semibold">
                                        + Configurar stock disponible
                                      </span>
                                    )}
                                  </button>

                                  {tieneStock && (
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleAjustarStock(t.id, -1)}
                                        className="w-6 h-6 rounded-lg bg-stone-100 dark:bg-stone-700 hover:bg-orange-500/20 text-stone-700 dark:text-stone-200 text-xs font-extrabold transition"
                                        title="Descontar 1 unidad"
                                      >
                                        -1
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleAjustarStock(t.id, 1)}
                                        className="w-6 h-6 rounded-lg bg-stone-100 dark:bg-stone-700 hover:bg-emerald-500/20 text-stone-700 dark:text-stone-200 text-xs font-extrabold transition"
                                        title="Sumar 1 unidad"
                                      >
                                        +1
                                      </button>
                                    </div>
                                  )}
                                </div>

                                {stockEditandoId === t.id && (
                                  <form
                                    onSubmit={(e) => guardarConfigStock(e, t.id)}
                                    className="pt-2 border-t border-stone-100 dark:border-stone-700 grid grid-cols-3 gap-1.5"
                                  >
                                    <div>
                                      <label className="block text-[9px] font-bold text-stone-400 uppercase mb-0.5">
                                        Disponible
                                      </label>
                                      <input
                                        type="number"
                                        min="0"
                                        placeholder="Ej. 20"
                                        value={stockForm.stockActual}
                                        onChange={(e) =>
                                          setStockForm((s) => ({ ...s, stockActual: e.target.value }))
                                        }
                                        className="w-full px-2 py-1 rounded-lg bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-xs font-bold text-stone-800 dark:text-stone-100"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[9px] font-bold text-stone-400 uppercase mb-0.5">
                                        Alerta en
                                      </label>
                                      <input
                                        type="number"
                                        min="0"
                                        placeholder="3"
                                        value={stockForm.stockMinimo}
                                        onChange={(e) =>
                                          setStockForm((s) => ({ ...s, stockMinimo: e.target.value }))
                                        }
                                        className="w-full px-2 py-1 rounded-lg bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-xs font-bold text-stone-800 dark:text-stone-100"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[9px] font-bold text-stone-400 uppercase mb-0.5">
                                        Unidad
                                      </label>
                                      <select
                                        value={stockForm.unidadStock}
                                        onChange={(e) =>
                                          setStockForm((s) => ({ ...s, unidadStock: e.target.value }))
                                        }
                                        className="w-full px-1.5 py-1 rounded-lg bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-xs font-semibold text-stone-800 dark:text-stone-100"
                                      >
                                        <option value="tabletas">tabletas</option>
                                        <option value="cápsulas">cápsulas</option>
                                        <option value="ml">ml</option>
                                        <option value="gotas">gotas</option>
                                        <option value="unidades">unidades</option>
                                      </select>
                                    </div>
                                    <button
                                      type="submit"
                                      className="col-span-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 text-[11px] font-extrabold transition"
                                    >
                                      Guardar Inventario
                                    </button>
                                  </form>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {t.documentoRef && (
                                  <button
                                    type="button"
                                    onClick={() => handleAbrirRecipePdf(t.documentoRef)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-amber-700 dark:text-amber-300 text-[11px] font-bold hover:bg-stone-200/70 dark:hover:bg-stone-700 transition"
                                  >
                                    <FileText size={13} />
                                    <span>Récipe PDF ({t.documentoRef.paginas} pág.)</span>
                                    <ExternalLink size={11} />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => toggleNotasFicha(t.id)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 text-[11px] font-semibold hover:border-amber-400/60 transition"
                                >
                                  <StickyNote size={13} className="text-amber-500" />
                                  <span>Observaciones ({notasTratamiento.length})</span>
                                </button>
                              </div>

                              {notasAbiertasId === t.id && (
                                <div className="p-2.5 rounded-xl bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 space-y-2">
                                  <form
                                    onSubmit={(e) => handleGuardarObservacion(e, t)}
                                    className="flex items-center gap-1.5"
                                  >
                                    <input
                                      type="text"
                                      placeholder="Anotar evolución, síntoma o ajuste..."
                                      value={textoNota}
                                      onChange={(e) => setTextoNota(e.target.value)}
                                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-xs text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                                    />
                                    <button
                                      type="submit"
                                      className="p-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 transition"
                                      title="Guardar observación"
                                    >
                                      <Send size={14} />
                                    </button>
                                  </form>

                                  {notasTratamiento.length === 0 ? (
                                    <p className="text-[11px] text-stone-400 text-center py-1">
                                      Sin observaciones registradas para esta ficha.
                                    </p>
                                  ) : (
                                    <ul className="space-y-1.5 max-h-32 overflow-y-auto no-scrollbar">
                                      {notasTratamiento.map((nota) => (
                                        <li
                                          key={nota.id}
                                          className="p-2 rounded-lg bg-stone-50 dark:bg-stone-900/80 text-[11px] border border-stone-100 dark:border-stone-800"
                                        >
                                          <p className="text-stone-700 dark:text-stone-200">
                                            {nota.descripcion || nota.texto}
                                          </p>
                                          <span className="text-[9px] text-stone-400 block mt-0.5">
                                            {new Date(nota.fecha).toLocaleString('es-VE', {
                                              day: '2-digit',
                                              month: 'short',
                                              hour: '2-digit',
                                              minute: '2-digit'
                                            })}
                                          </span>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              )}

                              {renderCostoTratamiento(t)}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* =====================================================================
            SUBMÓDULO 4: HISTORIAL / ARCHIVO
        ====================================================================== */}
        {submodulo === 'historial' && (
          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar space-y-3">
            {historial.length === 0 ? (
              <div className="bg-white dark:bg-stone-800/90 p-8 rounded-2xl text-center border border-stone-200 dark:border-stone-700/70 transition-colors">
                <p className="text-stone-500 dark:text-stone-400 text-sm">El historial está vacío.</p>
              </div>
            ) : (
              historial.map((h) => (
                <div
                  key={h.id}
                  className="bg-white dark:bg-stone-800/90 p-4 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700/70 space-y-2 transition-colors"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100">
                        {h.medicamento}{' '}
                        <span className="text-xs font-normal text-stone-500 dark:text-stone-400">
                          {h.dosis}
                        </span>
                      </h3>
                      <p className="text-[11px] text-stone-400">
                        {h.medico} ({h.especialidad}) • Cierre: {h.fechaCierre || 'Archivado'}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-md font-bold uppercase shrink-0 ${
                        h.estatus === 'Completado'
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : 'bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300'
                      }`}
                    >
                      {h.estatus}
                    </span>
                  </div>
                  {h.frecuencia && (
                    <p className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-1">
                      <Clock size={12} /> {h.frecuencia}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Modal de Contexto para Etiquetas Amarillas */}
      {contextoEditando && (
        <div
          onClick={() => setContextoEditando(null)}
          className="fixed inset-0 bg-stone-950/70 backdrop-blur-[1px] z-[60] flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleGuardarContextoAmarillo}
            className="bg-white dark:bg-stone-800 w-full max-w-sm rounded-2xl p-4 shadow-2xl border border-amber-400/50 space-y-3"
          >
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-500">
                Etiqueta Amarilla • Contexto Clínico
              </span>
              <h4 className="text-sm font-bold text-stone-800 dark:text-stone-100 mt-0.5">
                {contextoEditando.medicamento} ({obtenerDiaSemanaCorto(contextoEditando.fechaISO)}{' '}
                {contextoEditando.fechaISO} • {contextoEditando.hora})
              </h4>
            </div>

            <textarea
              rows={3}
              autoFocus
              placeholder="Ej. Estaba en la calle sin el medicamento, lo apliqué 20 min después..."
              value={contextoEditando.texto}
              onChange={(e) =>
                setContextoEditando((prev) => ({ ...prev, texto: e.target.value }))
              }
              className="w-full p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-600 text-xs text-stone-800 dark:text-stone-100 focus:outline-none focus:border-amber-500"
            />

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setContextoEditando(null)}
                className="flex-1 py-2 rounded-xl border border-stone-300 dark:border-stone-600 text-xs font-semibold text-stone-600 dark:text-stone-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-extrabold"
              >
                Guardar Contexto
              </button>
            </div>
          </form>
        </div>
      )}

      <ModalNuevoTratamiento
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onTratamientoAgregado={cargarDatos}
        tratamientoAEditar={tratamientoAEditar}
      />

      <ModalConfirmarBorrado
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmarBorrado}
        medicamentoNombre={tratamientoAEliminar?.medicamento}
      />

      <ModalGenerarQR
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        tratamiento={tratamientoSeleccionadoQR}
      />
    </div>
  );
}