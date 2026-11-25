import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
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
  Lock,
  AlertCircle,
  MessageSquarePlus,
  CalendarRange
} from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import { CurrencyService } from '../../core/currency/currencyService';
import { AlarmService } from '../../core/alarms/alarmService';
import { DocumentScannerService } from '../../core/documents/documentScannerService';
import { AdherenciaService, obtenerProgresoVigencia } from '../../core/db/adherenciaService';
import ModalNuevoTratamiento from './ModalNuevoTratamiento';
import ModalConfirmarBorrado from '../../shared/ui/ModalConfirmarBorrado';
import ModalGenerarQR from '../../shared/ui/ModalGenerarQR';

export default function Tratamientos() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tratamientos, setTratamientos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [bitacora, setBitacora] = useState([]);

  // Submódulos: 'dashboard' | 'timeline' | 'fichas' | 'historial'
  const [submodulo, setSubmodulo] = useState(() => searchParams.get('tab') || 'dashboard');
  // Filtro por Doctor ('TODOS' o nombre normalizado en minúsculas)
  const [filtroMedico, setFiltroMedico] = useState(() => searchParams.get('medico') || 'TODOS');

  // Hojas de cálculo del Dashboard colapsadas por defecto (se despliegan al tocarlas)
  const [matricesExpandidas, setMatricesExpandidas] = useState({});

  const [gruposExpandidos, setGruposExpandidos] = useState({});
  const [alertaAlarma, setAlertaAlarma] = useState(null);
  const [tickMatrices, setTickMatrices] = useState(0);

  // Editor de Contexto para Etiquetas Amarillas
  const [contextoEditando, setContextoEditando] = useState(null);

  // Estados para control de stock inline y observaciones por ficha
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

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    const medParam = searchParams.get('medico');
    if (tabParam) setSubmodulo(tabParam);
    if (medParam) setFiltroMedico(medParam);
  }, [searchParams]);

  const toggleMatrizExpandida = (id) => {
    setMatricesExpandidas((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const cambiarSubmodulo = (nuevoSub) => {
    setSubmodulo(nuevoSub);
    const next = new URLSearchParams(searchParams);
    next.set('tab', nuevoSub);
    setSearchParams(next, { replace: true });
  };

  const cambiarFiltroMedico = (medKey) => {
    setFiltroMedico(medKey);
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
  const matricesDashboard = useMemo(() => {
    return tratamientosFiltrados.map((t) => AdherenciaService.generarMatrizTratamiento(t));
  }, [tratamientosFiltrados, tickMatrices]);

  const resumenGlobalDashboard = useMemo(() => {
    const conHorario = matricesDashboard.filter((m) => m.resumen.evaluadas > 0);
    const verdes = matricesDashboard.reduce((acc, m) => acc + m.resumen.verdes, 0);
    const amarillas = matricesDashboard.reduce((acc, m) => acc + m.resumen.amarillas, 0);
    const rojas = matricesDashboard.reduce((acc, m) => acc + m.resumen.rojas, 0);
    const evaluadas = verdes + amarillas + rojas;
    const porcentaje =
      conHorario.length > 0 && evaluadas > 0
        ? Math.round(((verdes + amarillas * 0.5) / evaluadas) * 100)
        : 100;

    return { verdes, amarillas, rojas, faltantes: rojas + amarillas, evaluadas, porcentaje };
  }, [matricesDashboard]);

  const eventosTimeline = useMemo(() => {
    const eventos = [];

    tratamientosFiltrados.forEach((t) => {
      const vig = obtenerProgresoVigencia(t);
      eventos.push({
        id: `inicio_${t.id}`,
        fechaOrden: `${vig.inicioISO}T08:00:00`,
        fechaEtiqueta: vig.inicioISO,
        tipo: 'INICIO',
        titulo: `Inicio: ${t.medicamento}`,
        detalle: `${t.dosis || 'Dosis indicada'} • ${
          vig.diasTotales ? `Duración: ${vig.diasTotales} días (hasta ${vig.finISO})` : 'Tratamiento continuo'
        }`,
        medico: t.medico,
        especialidad: t.especialidad
      });

      if (vig.finISO) {
        eventos.push({
          id: `fin_${t.id}`,
          fechaOrden: `${vig.finISO}T23:59:00`,
          fechaEtiqueta: vig.finISO,
          tipo: vig.finalizado ? 'COMPLETADO' : 'META',
          titulo: vig.finalizado ? `Finalizado: ${t.medicamento}` : `Cierre programado: ${t.medicamento}`,
          detalle: `Día ${vig.diaActual} de ${vig.diasTotales} (${vig.porcentajeTiempo}% del calendario)`,
          medico: t.medico,
          especialidad: t.especialidad
        });
      }

      const matriz = AdherenciaService.generarMatrizTratamiento(t);
      matriz.etiquetasAmarillas.forEach((am, idx) => {
        eventos.push({
          id: `amarillo_${t.id}_${am.fechaISO}_${am.hora}_${idx}`,
          fechaOrden: `${am.fechaISO}T${am.hora}:00`,
          fechaEtiqueta: `${am.fechaISO} • ${am.hora}`,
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
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            })
          : '',
        tipo: 'OBSERVACION',
        titulo: nota.titulo || (nota.medicamento ? `Nota: ${nota.medicamento}` : 'Observación clínica'),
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
    StorageService.archivarTratamiento(tratamiento.id, 'Completado');
    setAlertaAlarma(`"${tratamiento.medicamento}" marcado como completado y movido al historial.`);
    setTimeout(() => setAlertaAlarma(null), 4000);
    cargarDatos();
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
    setGruposExpandidos((prev) => ({
      ...prev,
      [grupoKey]: !prev[grupoKey]
    }));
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
        return 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300';
      case 'amarillo':
        return 'bg-amber-500/20 border-amber-400/60 text-amber-300 cursor-pointer hover:bg-amber-500/30';
      case 'rojo':
        return 'bg-red-500/20 border-red-500/50 text-red-300';
      default:
        return 'bg-stone-800/80 border-stone-700 text-stone-400';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-stone-800 dark:text-stone-100 transition-colors">
            Tratamientos
          </h2>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            Cumplimiento, línea de tiempo y fichas clínicas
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
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/60 text-xs font-medium text-amber-800 dark:text-amber-300">
          {alertaAlarma}
        </div>
      )}

      {/* Submódulos de Navegación */}
      <div className="grid grid-cols-4 bg-stone-200/80 dark:bg-stone-800 p-1 rounded-xl text-[11px] font-bold border border-stone-300/50 dark:border-stone-700/70 gap-1">
        <button
          onClick={() => cambiarSubmodulo('dashboard')}
          className={`py-2 px-1 rounded-lg transition flex items-center justify-center gap-1 ${
            submodulo === 'dashboard'
              ? 'bg-white dark:bg-stone-700 text-amber-700 dark:text-amber-400 shadow-xs'
              : 'text-stone-600 dark:text-stone-400'
          }`}
        >
          <Table2 size={13} />
          <span>Dashboard</span>
        </button>
        <button
          onClick={() => cambiarSubmodulo('timeline')}
          className={`py-2 px-1 rounded-lg transition flex items-center justify-center gap-1 ${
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
          className={`py-2 px-1 rounded-lg transition flex items-center justify-center gap-1 ${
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
          className={`py-2 px-1 rounded-lg transition flex items-center justify-center gap-1 ${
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
            className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              filtroMedico === 'TODOS'
                ? 'bg-amber-500 text-stone-950 shadow-xs'
                : 'bg-white dark:bg-stone-800/90 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700/70'
            }`}
          >
            Dashboard General ({tratamientos.length})
          </button>
          {doctoresDisponibles.map((doc) => (
            <button
              key={doc.key}
              type="button"
              onClick={() => cambiarFiltroMedico(doc.key)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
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

      {/* =====================================================================
          SUBMÓDULO 1: DASHBOARD TIPO EXCEL COMPACTO Y COLAPSABLE POR DEFECTO
      ====================================================================== */}
      {submodulo === 'dashboard' && (
        <div className="space-y-3">
          {tratamientosFiltrados.length === 0 ? (
            <div className="bg-white dark:bg-stone-800/90 p-8 rounded-2xl text-center border border-stone-200 dark:border-stone-700/70">
              <p className="text-stone-500 dark:text-stone-400 text-sm">
                No hay tratamientos activos para este filtro.
              </p>
            </div>
          ) : (
            <>
              {/* Tarjeta Consolidada de Adherencia */}
              <div className="bg-white dark:bg-stone-800/90 p-3.5 rounded-2xl border border-stone-200 dark:border-stone-700/70 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
                      {filtroMedico === 'TODOS'
                        ? 'Cumplimiento General Activo'
                        : `Especialista: ${normalizarTexto(filtroMedico)}`}
                    </span>
                    <h3 className="text-xl font-extrabold text-stone-800 dark:text-stone-100 mt-0.5">
                      {resumenGlobalDashboard.porcentaje}% de cumplimiento
                    </h3>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-bold text-stone-400 bg-stone-100 dark:bg-stone-900 px-2.5 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700">
                    <Lock size={12} className="text-amber-500" />
                    <span>Inmutable</span>
                  </div>
                </div>

                {/* Semáforo Resumen Compacto */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="py-1.5 px-2 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50">
                    <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 block">
                      {resumenGlobalDashboard.verdes}
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      A tiempo (≤5m)
                    </span>
                  </div>
                  <div className="py-1.5 px-2 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/50">
                    <span className="text-sm font-extrabold text-amber-600 dark:text-amber-400 block">
                      {resumenGlobalDashboard.amarillas}
                    </span>
                    <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                      Fuera de hora
                    </span>
                  </div>
                  <div className="py-1.5 px-2 rounded-xl bg-red-50/80 dark:bg-red-950/40 border border-red-200/70 dark:border-red-800/50">
                    <span className="text-sm font-extrabold text-red-600 dark:text-red-400 block">
                      {resumenGlobalDashboard.rojas}
                    </span>
                    <span className="text-[10px] font-semibold text-red-700 dark:text-red-300">
                      No cumplidas
                    </span>
                  </div>
                </div>
              </div>

              {/* Hojas Tipo Excel Recogidas/Compactas por Defecto — Desplegables al Tocar */}
              {matricesDashboard.map((matriz) => {
                const { tratamiento: t, vigencia, horas, filas, etiquetasAmarillas, resumen } = matriz;
                const estaExpandida = Boolean(matricesExpandidas[t.id]);

                return (
                  <div
                    key={t.id}
                    className="bg-white dark:bg-stone-800/90 rounded-2xl border border-stone-200 dark:border-stone-700/70 border-l-4 border-l-amber-500 dark:border-l-amber-400 overflow-hidden shadow-sm transition-colors"
                  >
                    {/* Cabecera Táctil Compacta (Siempre visible y recogida) */}
                    <div
                      onClick={() => toggleMatrizExpandida(t.id)}
                      className="p-3 bg-stone-50 dark:bg-stone-800 flex items-center justify-between gap-2 cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-700/60 transition"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-sm font-extrabold text-stone-800 dark:text-stone-100 truncate">
                            {t.medicamento}
                          </h4>
                          <span className="px-1.5 py-0.5 rounded bg-amber-100/80 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold shrink-0">
                            {vigencia.diasTotales
                              ? `Día ${vigencia.diaActual}/${vigencia.diasTotales}`
                              : `Día ${vigencia.diaActual}`}
                          </span>
                          {horas.length > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-stone-200/70 dark:bg-stone-700 text-stone-600 dark:text-stone-300 text-[10px] font-bold shrink-0">
                              {horas.length} tomas/día
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                          <span className="truncate">{t.medico}</span>
                          <span>•</span>
                          <span className="font-bold text-emerald-500">🟢 {resumen.verdes}</span>
                          <span className="font-bold text-amber-400">🟡 {resumen.amarillas}</span>
                          <span className="font-bold text-red-400">🔴 {resumen.rojas}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 block">
                            {resumen.porcentajeCumplimiento}%
                          </span>
                        </div>
                        {estaExpandida ? (
                          <ChevronUp size={18} className="text-stone-400" />
                        ) : (
                          <ChevronDown size={18} className="text-stone-400" />
                        )}
                      </div>
                    </div>

                    {/* Contenido Desplegable Horizontal Tipo Excel al Tocar */}
                    {estaExpandida && (
                      <div className="border-t border-stone-200 dark:border-stone-700/70">
                        {/* Sub-barra de Vigencia y Desglose Horizontal */}
                        <div className="px-3 py-2 bg-stone-100/60 dark:bg-stone-900/60 flex items-center justify-between gap-2 text-[10px] text-stone-400">
                          <span>
                            Desde {vigencia.inicioISO}
                            {vigencia.finISO ? ` hasta ${vigencia.finISO}` : ' (Continuo)'}
                          </span>
                          <span>Desliza horizontalmente →</span>
                        </div>

                        {horas.length === 0 ? (
                          <div className="p-4 text-center text-xs text-stone-400">
                            Este tratamiento no tiene horarios programados para generar cuadrícula.
                          </div>
                        ) : (
                          <div className="overflow-x-auto no-scrollbar max-h-64">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead className="sticky top-0 z-20">
                                <tr className="bg-stone-100 dark:bg-stone-900 border-b border-stone-200 dark:border-stone-700 text-[10px] font-extrabold uppercase text-stone-500 dark:text-stone-400">
                                  <th className="py-1.5 px-2.5 sticky left-0 bg-stone-100 dark:bg-stone-900 z-30">
                                    Día
                                  </th>
                                  {horas.map((h) => (
                                    <th
                                      key={h}
                                      className="py-1.5 px-2 text-center whitespace-nowrap"
                                    >
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-stone-200/70 dark:divide-stone-700/70">
                                {[...filas].reverse().map((fila) => (
                                  <tr
                                    key={fila.fechaISO}
                                    className={
                                      fila.esHoy
                                        ? 'bg-amber-500/5'
                                        : 'hover:bg-stone-50/60 dark:hover:bg-stone-800/40'
                                    }
                                  >
                                    <td className="py-1.5 px-2.5 font-bold text-stone-700 dark:text-stone-200 whitespace-nowrap sticky left-0 bg-white dark:bg-stone-800 z-10 border-r border-stone-200/60 dark:border-stone-700/60 text-[11px]">
                                      <span className="text-[9px] text-amber-600 dark:text-amber-400 block">
                                        D{fila.diaNumero} {fila.esHoy ? '(Hoy)' : ''}
                                      </span>
                                      <span>{fila.fechaCorta}</span>
                                    </td>

                                    {fila.celdas.map((celda) => (
                                      <td key={celda.hora} className="py-1 px-1.5 text-center">
                                        <button
                                          type="button"
                                          disabled={celda.estado !== 'amarillo'}
                                          onClick={() => {
                                            if (celda.estado === 'amarillo') {
                                              setContextoEditando({
                                                tratamientoId: t.id,
                                                medicamento: t.medicamento,
                                                medico: t.medico,
                                                fechaISO: fila.fechaISO,
                                                hora: celda.hora,
                                                texto: celda.notaContexto || ''
                                              });
                                            }
                                          }}
                                          title={
                                            celda.estado === 'amarillo'
                                              ? 'Toca para añadir o editar contexto de esta etiqueta amarilla'
                                              : 'Registro inmutable'
                                          }
                                          className={`w-full min-w-[72px] px-1.5 py-1 rounded-lg border text-[10px] font-bold inline-flex items-center justify-center gap-1 whitespace-nowrap ${getEstiloCeldaExcel(
                                            celda.estado
                                          )}`}
                                        >
                                          <span>{celda.etiqueta}</span>
                                          {celda.estado === 'amarillo' && (
                                            <MessageSquarePlus size={10} className="shrink-0" />
                                          )}
                                        </button>
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {/* Sección de Etiquetas Amarillas / Contexto */}
                        {etiquetasAmarillas.length > 0 && (
                          <div className="p-3 bg-amber-950/20 border-t border-amber-500/30 space-y-2">
                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1">
                              <AlertCircle size={12} /> Etiquetas Amarillas — Contexto (
                              {etiquetasAmarillas.length})
                            </p>
                            <div className="space-y-1.5">
                              {etiquetasAmarillas.map((am, i) => (
                                <div
                                  key={`${am.fechaISO}_${am.hora}_${i}`}
                                  className="p-2 rounded-xl bg-stone-900/90 border border-amber-500/30 flex items-center justify-between gap-2 text-[11px]"
                                >
                                  <div className="min-w-0">
                                    <span className="font-bold text-amber-300">
                                      {am.fechaISO} • {am.hora}
                                    </span>
                                    <p className="text-stone-300 truncate">
                                      {am.notaContexto || 'Sin contexto registrado'}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setContextoEditando({
                                        tratamientoId: t.id,
                                        medicamento: t.medicamento,
                                        medico: t.medico,
                                        fechaISO: am.fechaISO,
                                        hora: am.hora,
                                        texto: am.notaContexto || ''
                                      })
                                    }
                                    className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[10px] font-bold shrink-0"
                                  >
                                    {am.notaContexto ? 'Editar' : '+ Contexto'}
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}

      {/* =====================================================================
          SUBMÓDULO 2: LÍNEA DE TIEMPO DEL TRATAMIENTO POR DOCTOR
      ====================================================================== */}
      {submodulo === 'timeline' && (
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
                      className={`absolute -left-[25px] top-1.5 w-3 h-3 rounded-full ring-4 ring-stone-900 ${colorPunto}`}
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
      )}

      {/* =====================================================================
          SUBMÓDULO 3: FICHAS CLÍNICAS COLAPSABLES POR MÉDICO
      ====================================================================== */}
      {submodulo === 'fichas' && (
        <div className="space-y-4">
          {tratamientosFiltrados.length === 0 ? (
            <div className="bg-white dark:bg-stone-800/90 p-8 rounded-2xl text-center border border-stone-200 dark:border-stone-700/70 transition-colors">
              <p className="text-stone-500 dark:text-stone-400 text-sm">
                No hay tratamientos activos.
              </p>
            </div>
          ) : (
            Object.keys(gruposActivos).map((key) => {
              const grupo = gruposActivos[key];
              const estaExpandido = Boolean(gruposExpandidos[key]);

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
                    <div className="p-3 space-y-3 border-t border-stone-100 dark:border-stone-700/70">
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
                                  title="Marcar tratamiento como completado"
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
                                  <strong className="text-stone-700 dark:text-stone-200">Pauta:</strong>{' '}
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

                            {/* Barra de Control de Stock / Inventario */}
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
        <div className="space-y-3">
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
                {contextoEditando.medicamento} ({contextoEditando.fechaISO} • {contextoEditando.hora})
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