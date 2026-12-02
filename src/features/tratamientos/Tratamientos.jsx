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
  CalendarRange,
  BrainCircuit
} from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import { ExamenesStorageService } from '../../core/db/examenesStorage';
import { CurrencyService, getHoyISO } from '../../core/currency/currencyService';
import { AlarmService } from '../../core/alarms/alarmService';
import { DocumentScannerService } from '../../core/documents/documentScannerService';
import { InventarioService } from '../../core/inventory/inventarioService';
import {
  AdherenciaService,
  obtenerProgresoVigencia,
  sumarDiasISO
} from '../../core/db/adherenciaService';
import ModalNuevoTratamiento from './ModalNuevoTratamiento';
import ModalConfirmarBorrado from '../../shared/ui/ModalConfirmarBorrado';
import ModalGenerarQR from '../../shared/ui/ModalGenerarQR';
import ModalEscanerPdf from '../shared/ModalEscanerPdf';
import RegistroTratamientosMap from './RegistroTratamientosMap';

const DIAS_SEMANA_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function obtenerDiaSemanaCorto(fechaISO) {
  if (!fechaISO) return '';
  const fecha = new Date(`${fechaISO}T12:00:00`);
  if (Number.isNaN(fecha.getTime())) return '';
  return DIAS_SEMANA_CORTOS[fecha.getDay()] || '';
}

function sumarDiasFechaISO(fechaISO, diasASumar) {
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
  let grises = 0;

  filas.forEach((f) => {
    f.celdas.forEach((c) => {
      if (c.estado === 'verde') verdes += 1;
      else if (c.estado === 'amarillo') amarillas += 1;
      else if (c.estado === 'rojo') rojas += 1;
      else if (c.estado === 'gris') grises += 1;
    });
  });

  const evaluadas = verdes + amarillas + rojas;
  const totalConPrevios = evaluadas + grises;
  const pctVerde = evaluadas > 0 ? Math.round((verdes / evaluadas) * 100) : 0;
  const pctAmarillo = evaluadas > 0 ? Math.round((amarillas / evaluadas) * 100) : 0;
  const pctRojo = evaluadas > 0 ? Math.max(0, 100 - pctVerde - pctAmarillo) : 0;
  const pctGris = totalConPrevios > 0 ? Math.round((grises / totalConPrevios) * 100) : 0;
  const porcentajeCumplimiento =
    evaluadas > 0 ? Math.round(((verdes + amarillas * 0.5) / evaluadas) * 100) : null;

  return {
    verdes,
    amarillas,
    rojas,
    grises,
    evaluadas,
    totalConPrevios,
    pctVerde,
    pctAmarillo,
    pctRojo,
    pctGris,
    sinMetricasEvaluables: evaluadas === 0,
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
          esFuturoGris: false,
          esPrevioApp: Boolean(existente.esPrevioApp)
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
        const fechaFutISO = sumarDiasFechaISO(inicioBaseISO, d - 1);
        diasSemana.push({
          diaNumero: d,
          fechaISO: fechaFutISO,
          fechaCorta: formatearFechaConDia(fechaFutISO, `Día ${d}`),
          etiquetaDiaFecha: formatearFechaConDia(fechaFutISO, `Día ${d}`),
          esHoy: false,
          esFuturoGris: true,
          esPrevioApp: false,
          celdas: (horas || []).map((h) => ({
            fechaISO: fechaFutISO,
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
    const tieneDiasPrevios = stats.grises > 0;
    const esTodaPreviaApp =
      tieneDiasPrevios && stats.evaluadas === 0 && diasSemana.some((d) => d.esPrevioApp);

    semanas.push({
      semanaNumero: w,
      esCompletada,
      esActiva: w === semanaActivaNum && !vigencia?.finalizado,
      tieneDiasPrevios,
      esTodaPreviaApp,
      dias: diasSemana,
      stats,
      notasContexto: notasContextoSemana,
      rangoDias: `Día ${primerDia.diaNumero} – Día ${ultimoDia.diaNumero}`,
      rangoFechas: `${primerDia.etiquetaDiaFecha} al ${ultimoDia.etiquetaDiaFecha}`
    });
  }

  return semanas;
}

export default function Tratamientos() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const [tratamientos, setTratamientos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [bitacora, setBitacora] = useState([]);
  const [tasasActuales, setTasasActuales] = useState(() => CurrencyService.getTasas());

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
  const [isExpressOpen, setIsExpressOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);

  const [tratamientoAEditar, setTratamientoAEditar] = useState(null);
  const [tratamientoAEliminar, setTratamientoAEliminar] = useState(null);
  const [tratamientoSeleccionadoQR, setTratamientoSeleccionadoQR] = useState(null);

  const cargarDatos = () => {
    setTratamientos(StorageService.getTratamientos());
    setHistorial(StorageService.getHistorial());
    setBitacora(StorageService.getBitacora());
    setTasasActuales(CurrencyService.getTasas());
    setTickMatrices((n) => n + 1);
  };

  useEffect(() => {
    cargarDatos();

    const handleSyncExterno = () => cargarDatos();
    window.addEventListener('meditracker:datos-actualizados', handleSyncExterno);
    window.addEventListener('meditracker:adherencia-actualizada', handleSyncExterno);

    return () => {
      window.removeEventListener('meditracker:datos-actualizados', handleSyncExterno);
      window.removeEventListener('meditracker:adherencia-actualizada', handleSyncExterno);
    };
  }, []);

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

  const handleImportacionExpressRecipe = (ref) => {
    const est = ref?.datosEstructurados;
    if (!est) {
      setAlertaAlarma(`PDF "${ref.nombreArchivo}" guardado.`);
      setTimeout(() => setAlertaAlarma(null), 4000);
      return;
    }

    const hoy = getHoyISO();
    const medicoNorm = normalizarTexto(est.medico?.nombre) || 'General / Sin Médico';
    const espNorm = normalizarTexto(est.medico?.especialidad) || 'General';
    const fechaDoc = est.fecha_documento?.valor_iso || hoy;
    const modoElegido = est.modo_temporal || 'nuevo';
    const [y, m, d] = fechaDoc.split('-');

    const listaMed = est.tratamientos_detectados || [];
    const listaEx = est.examenes_detectados || [];

    listaMed.forEach((t) => {
      const interv = Number(t.intervalo_horas) || null;
      const horaToma = t.hora_inicio || (interv ? '08:00' : null);
      const horas =
        interv && horaToma
          ? AlarmService.calcularHorasToma(horaToma, interv)
          : horaToma
            ? [horaToma]
            : [];
      const finISO =
        t.duracion_dias && Number(t.duracion_dias) > 0
          ? sumarDiasISO(fechaDoc, Number(t.duracion_dias))
          : modoElegido === 'historial'
            ? hoy
            : null;

      StorageService.saveTratamiento({
        modoTemporal: modoElegido,
        esHistorialExpediente: modoElegido === 'historial',
        retroactivoCerrado: modoElegido === 'en_curso',
        fechaAltaAppISO: hoy,
        medicamento: t.medicamento,
        dosis: t.dosis || '',
        frecuencia: [t.frecuencia, t.indicaciones].filter(Boolean).join(' • ') || '',
        medico: medicoNorm,
        especialidad: espNorm,
        documentoRef: {
          docId: ref.docId,
          nombreArchivo: ref.nombreArchivo,
          paginas: ref.paginas,
          fecha: ref.fecha
        },
        horaInicio: horas.length > 0 ? horaToma : null,
        intervaloHoras: interv,
        diasSemana: horas.length > 0 ? ['LU', 'MA', 'MI', 'JU', 'VI', 'SA', 'DO'] : [],
        horasCalculadas: horas,
        fechaInicioISO: fechaDoc,
        fechaFinISO: finISO,
        duracionDias: t.duracion_dias ? Number(t.duracion_dias) : null,
        fechaRegistroISO: new Date().toISOString(),
        fechaInicio: `${d}/${m}/${y.slice(-2)}`
      });
    });

    listaEx.forEach((ex) => {
      ExamenesStorageService.saveExamen({
        estudio: ex.indicaciones
          ? `${ex.nombre_estudio} (${ex.indicaciones})`
          : ex.nombre_estudio,
        fecha: fechaDoc,
        hora: '',
        esControlPropio: false,
        medico: medicoNorm,
        especialidad: espNorm,
        centro: ex.centro_sugerido || 'Laboratorio / Centro Médico',
        direccion: '',
        documentoRef: {
          docId: ref.docId,
          nombreArchivo: ref.nombreArchivo,
          paginas: ref.paginas,
          fecha: ref.fecha
        }
      });
    });

    cargarDatos();
    setAlertaAlarma(
      `Importados ${listaMed.length} tratamiento(s)${
        listaEx.length > 0 ? ` y ${listaEx.length} examen(es)` : ''
      } (${d}/${m}/${y.slice(-2)}).`
    );
    setTimeout(() => setAlertaAlarma(null), 5000);
  };

  const handleActualizarTomaPrevia = (tratamiento, fechaISO, horaProgramada, nuevoEstado) => {
    const res = AdherenciaService.actualizarTomaPreviaApp(
      tratamiento,
      fechaISO,
      horaProgramada,
      nuevoEstado
    );
    if (!res.ok && res.mensaje) {
      setAlertaAlarma(res.mensaje);
      setTimeout(() => setAlertaAlarma(null), 4000);
      return;
    }
    cargarDatos();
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
        fechaAltaAppISO: matriz.fechaAltaAppISO,
        esHistorial: matriz.esHistorial,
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
          fechaAltaAppISO: encontrada.fechaAltaAppISO,
          esHistorial: encontrada.esHistorial,
          horas: encontrada.horas,
          filas: encontrada.filas,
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
      fechaAltaAppISO: matriz.fechaAltaAppISO,
      esHistorial: true,
      horas: matriz.horas,
      filas: matriz.filas,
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

  const enModoEnfoqueRegistro =
    submodulo === 'dashboard' && (Boolean(fichaSeleccionada) || Boolean(resumenFinalItem));

  return (
    <div className="h-full min-h-0 flex flex-col gap-2 overflow-hidden">
      {!enModoEnfoqueRegistro && (
        <div className="shrink-0 space-y-2 landscape:space-y-1.5">
          <div className="flex justify-between items-center gap-2">
            <div className="min-w-0">
              <h2 className="text-lg landscape:text-base font-bold text-stone-800 dark:text-stone-100 leading-tight transition-colors truncate">
                Tratamientos
              </h2>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                Fichas resumen, cumplimiento semanal y archivo
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsExpressOpen(true)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 landscape:py-1 rounded-xl text-xs font-extrabold shadow-xs transition flex items-center gap-1"
                title="Importar todos los medicamentos de un récipe PDF o foto"
              >
                <BrainCircuit size={15} />
                <span>Récipe IA</span>
              </button>
              <button
                type="button"
                onClick={abrirNuevoTratamiento}
                className="bg-amber-500 hover:bg-amber-600 text-stone-950 px-3 py-1.5 landscape:py-1 rounded-xl text-xs font-extrabold shadow-xs transition-colors flex items-center gap-1"
              >
                <Plus size={16} /> Añadir
              </button>
            </div>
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
              className={`py-1.5 landscape:py-1 px-1 rounded-lg transition flex items-center justify-center gap-1 ${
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
              className={`py-1.5 landscape:py-1 px-1 rounded-lg transition flex items-center justify-center gap-1 ${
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
              className={`py-1.5 landscape:py-1 px-1 rounded-lg transition flex items-center justify-center gap-1 ${
                submodulo === 'fichas'
                  ? 'bg-white dark:bg-stone-700 text-amber-700 dark:text-amber-400 shadow-xs'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              <Layers size={13} />
              <span className="truncate">Fichas ({tratamientos.length})</span>
            </button>
            <button
              onClick={() => cambiarSubmodulo('historial')}
              className={`py-1.5 landscape:py-1 px-1 rounded-lg transition flex items-center justify-center gap-1 ${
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
        {submodulo === 'dashboard' && (
          <RegistroTratamientosMap
            fichasResumenDashboard={fichasResumenDashboard}
            fichaSeleccionada={fichaSeleccionada}
            semanaAmpliada={semanaAmpliada}
            resumenFinalItem={resumenFinalItem}
            onSeleccionarFicha={(id) => {
              setTratamientoDashboardActivoId(id);
              setSemanaDetalleAbierta(null);
            }}
            onAbrirSemanaDetalle={setSemanaDetalleAbierta}
            onAbrirResumenFinal={setResumenFinalItem}
            onCerrarResumenFinal={() => {
              setResumenFinalItem(null);
              const next = new URLSearchParams(searchParams);
              next.delete('resumenFinal');
              setSearchParams(next, { replace: true });
            }}
            onEditarContextoAmarillo={setContextoEditando}
            onActualizarTomaPrevia={handleActualizarTomaPrevia}
          />
        )}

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
                const alertasGrupo = grupo.items.filter(
                  (item) =>
                    InventarioService.calcularRunwayMedicamento(item, tasasActuales)
                      .alertaReposicion
                ).length;

                return (
                  <div
                    key={key}
                    className="bg-white dark:bg-stone-800/90 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700/70 overflow-hidden transition-colors"
                  >
                    <div
                      onClick={() => toggleGrupo(key)}
                      className="bg-stone-50 dark:bg-stone-800 p-3 flex justify-between items-center cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-700/70 transition"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-2 rounded-xl bg-amber-100/80 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 shrink-0">
                          <Stethoscope size={17} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100 leading-tight capitalize truncate">
                              {grupo.medico}
                            </h3>
                            {alertasGrupo > 0 && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-950/70 text-orange-700 dark:text-orange-300 text-[9px] font-extrabold shrink-0">
                                <AlertTriangle size={10} /> {alertasGrupo} por reponer
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 font-medium">
                            {grupo.especialidad} •{' '}
                            <span className="text-amber-700 dark:text-amber-400 font-bold">
                              {grupo.items.length} ficha(s)
                            </span>
                          </p>
                        </div>
                      </div>
                      {estaExpandido ? (
                        <ChevronUp size={18} className="text-stone-400 shrink-0" />
                      ) : (
                        <ChevronDown size={18} className="text-stone-400 shrink-0" />
                      )}
                    </div>

                    {estaExpandido && (
                      <div className="animate-emerger-carta p-3 space-y-3 border-t border-stone-100 dark:border-stone-700/70">
                        {grupo.items.map((t) => {
                          const runway = InventarioService.calcularRunwayMedicamento(
                            t,
                            tasasActuales
                          );
                          const tieneStock = runway.tieneControlStock;
                          const stockBajo = runway.alertaReposicion;
                          const notasTratamiento = bitacora.filter((n) => n.tratamientoId === t.id);
                          const vig = obtenerProgresoVigencia(t);
                          const horasEfectivas = AdherenciaService.resolverHorasTratamiento(t);

                          return (
                            <div
                              key={t.id}
                              className={`bg-stone-50/80 dark:bg-stone-900/75 p-3.5 rounded-xl border border-stone-200/80 dark:border-stone-700/70 border-l-4 ${
                                vig.finalizado
                                  ? 'border-l-stone-500'
                                  : 'border-l-amber-500 dark:border-l-amber-400'
                              } space-y-2.5`}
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
                                    {vig.finalizado && (
                                      <span className="px-2 py-0.5 rounded-md bg-stone-200/80 dark:bg-stone-800 border border-stone-300/70 dark:border-stone-700 text-[10px] font-bold text-stone-600 dark:text-stone-400">
                                        Finalizado / Historial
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
                                  {horasEfectivas.length > 0 && !vig.finalizado && (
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
                                    {t.frecuencia ||
                                      (t.intervaloHoras === 24
                                        ? '1 vez al día'
                                        : t.intervaloHoras
                                          ? `Cada ${t.intervaloHoras} horas`
                                          : 'Sin indicaciones adicionales')}
                                  </span>
                                </li>

                                {horasEfectivas.length > 0 && (
                                  <li className="flex items-start gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                                    <div className="flex flex-wrap items-center gap-1">
                                      <strong className="text-stone-700 dark:text-stone-200 mr-1">
                                        Horario:
                                      </strong>
                                      {horasEfectivas.map((hora) => (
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

                              {/* Bloque de Inventario y Proyección Runway BCV */}
                              <div
                                className={`p-2 rounded-xl bg-white dark:bg-stone-800/90 border space-y-2 ${
                                  stockBajo
                                    ? 'border-orange-300 dark:border-orange-700/70'
                                    : 'border-stone-200/80 dark:border-stone-700/70'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => abrirConfigStock(t)}
                                    className="flex items-center gap-1.5 text-[11px] font-bold text-stone-700 dark:text-stone-200 hover:text-amber-600 dark:hover:text-amber-400 transition text-left min-w-0"
                                  >
                                    <Package
                                      size={14}
                                      className={`shrink-0 ${
                                        stockBajo ? 'text-orange-500' : 'text-emerald-500'
                                      }`}
                                    />
                                    {tieneStock ? (
                                      <span className="flex items-center gap-1.5 flex-wrap">
                                        <span>
                                          Stock: {runway.stockActual} {runway.unidadStock}
                                        </span>
                                        {runway.diasRestantes !== null && (
                                          <span
                                            className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                                              runway.agotado
                                                ? 'bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300'
                                                : stockBajo
                                                  ? 'bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300'
                                                  : 'bg-emerald-100/80 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                                            }`}
                                          >
                                            {runway.agotado
                                              ? 'Agotado (0d)'
                                              : `${runway.diasRestantes} día(s) cob.`}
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
                                    <div className="flex items-center gap-1 shrink-0">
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

                                {/* Alerta de Reposición <= 3 días con proyección de costo BCV */}
                                {tieneStock && stockBajo && (
                                  <div className="px-2.5 py-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/50 border border-orange-200/80 dark:border-orange-800/60 flex items-center justify-between gap-2 text-[10px]">
                                    <span className="inline-flex items-center gap-1 font-extrabold text-orange-700 dark:text-orange-300">
                                      <AlertTriangle size={12} className="shrink-0" />
                                      <span>
                                        {runway.agotado
                                          ? 'Stock agotado • Reponer hoy'
                                          : `Reponer pronto (${runway.diasRestantes}d)`}
                                      </span>
                                    </span>

                                    {runway.reposicion?.tienePrecio ? (
                                      <span className="font-extrabold text-emerald-700 dark:text-emerald-300 text-right">
                                        Est. Bs. {runway.reposicion.costoEstimadoVesFormateado}
                                        {runway.reposicion.montoDivisa > 0 && (
                                          <span className="font-semibold opacity-80 ml-1">
                                            ({runway.reposicion.simboloDivisa}{' '}
                                            {runway.reposicion.montoDivisa.toFixed(2)})
                                          </span>
                                        )}
                                      </span>
                                    ) : (
                                      <span className="text-stone-500 dark:text-stone-400 italic">
                                        Sin precio BCV
                                      </span>
                                    )}
                                  </div>
                                )}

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
                        h.estatus?.includes('Completado')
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

      <ModalEscanerPdf
        isOpen={isExpressOpen}
        onClose={() => setIsExpressOpen(false)}
        tituloSugerido="Recipe_Importado"
        etiquetaContexto="Importación rápida de récipe / orden médica"
        onPdfGenerado={handleImportacionExpressRecipe}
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