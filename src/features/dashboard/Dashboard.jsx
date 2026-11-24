import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Pill,
  ShieldCheck,
  ArrowRight,
  Download,
  Upload,
  Database,
  RefreshCw,
  Check,
  Edit2,
  X,
  Clock,
  Receipt,
  Bell,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  Stethoscope,
  Calendar,
  FileText,
  Lock
} from 'lucide-react';
import { FichaClinicaService } from '../../core/reports/fichaClinicaService';
import { StorageService } from '../../core/db/storage';
import { ConsultasStorageService } from '../../core/db/consultasStorage';
import { ExamenesStorageService } from '../../core/db/examenesStorage';
import { CatalogoService } from '../../core/db/catalogoService';
import { BackupService } from '../../core/db/backupService';
import { CurrencyService, getHoyISO } from '../../core/currency/currencyService';
import { AlarmService } from '../../core/alarms/alarmService';
import { AdherenciaService } from '../../core/db/adherenciaService';
import { Link, useNavigate } from 'react-router-dom';
import ModalDetalleGastos from './ModalDetalleGastos';

export default function Dashboard({ usuario }) {
  const navigate = useNavigate();
  const [tratamientos, setTratamientos] = useState([]);
  const [consultas, setConsultas] = useState([]);
  const [examenes, setExamenes] = useState([]);
  const [mensajeBackup, setMensajeBackup] = useState(null);
  const fileInputRef = useRef(null);

  // Trigger reactivo para recalcular la cuadrícula de adherencia al marcar/desmarcar tomas
  const [tickAdherencia, setTickAdherencia] = useState(0);
  const [avisoTomaBloqueada, setAvisoTomaBloqueada] = useState(null);

  // Key de la ficha seleccionada/expandida en el Carrusel Horizontal por Especialidad
  const [especialistaActivoKey, setEspecialistaActivoKey] = useState(null);

  const handleGenerarFichaPdf = () => {
    const res = FichaClinicaService.generarYImprimir(usuario);
    if (!res.ok) {
      setMensajeBackup({ tipo: 'error', texto: res.error });
      setTimeout(() => setMensajeBackup(null), 4500);
    }
  };

  const [tasas, setTasas] = useState(() => CurrencyService.getTasas());
  const [sincronizandoTasa, setSincronizandoTasa] = useState(false);
  const [mensajeTasa, setMensajeTasa] = useState(null);
  const [bcvExpandido, setBcvExpandido] = useState(false);
  const [editando, setEditando] = useState(null);
  const [valorTemp, setValorTemp] = useState('');
  const [isDetalleGastosOpen, setIsDetalleGastosOpen] = useState(false);

  // Almacena los IDs de tratamientos cuya cuadrícula de tomas del día está desplegada
  const [tratamientosExpandidos, setTratamientosExpandidos] = useState({});

  useEffect(() => {
    setTratamientos(StorageService.getTratamientos());
    setConsultas(ConsultasStorageService.getConsultas());
    setExamenes(ExamenesStorageService.getExamenes());

    if (CurrencyService.necesitaSincronizacionHoy('USD_BCV')) {
      CurrencyService.sincronizarTasas().then((res) => {
        if (res.ok) {
          setTasas(res.tasas);
        }
      });
    }
  }, []);

  // Refresca estados de atraso y desbloqueo de tomas cada minuto
  useEffect(() => {
    const timer = setInterval(() => setTickAdherencia((n) => n + 1), 60000);
    return () => clearInterval(timer);
  }, []);

  const toggleExpandirTratamiento = (id) => {
    setTratamientosExpandidos((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleToggleToma = (tratamientoId, hora, bloqueada = false) => {
    if (bloqueada) {
      setAvisoTomaBloqueada(`Disponible cerca de la hora programada (${hora})`);
      setTimeout(() => setAvisoTomaBloqueada(null), 3200);
      return;
    }

    const res = AdherenciaService.toggleToma(tratamientoId, hora);
    if (res && !res.ok && res.bloqueada) {
      setAvisoTomaBloqueada(res.mensaje);
      setTimeout(() => setAvisoTomaBloqueada(null), 3200);
      return;
    }

    setTickAdherencia((n) => n + 1);
  };

  const handleSincronizarTodas = async (e) => {
    e?.stopPropagation();
    setSincronizandoTasa(true);
    setMensajeTasa(null);
    const res = await CurrencyService.sincronizarTasas();
    setSincronizandoTasa(false);

    if (res.ok) {
      setTasas(res.tasas);
      setMensajeTasa({ tipo: 'exito', texto: res.mensaje });
    } else {
      setMensajeTasa({ tipo: 'error', texto: res.error });
    }
    setTimeout(() => setMensajeTasa(null), 4000);
  };

  const iniciarEdicion = (clave, valorActual) => {
    setEditando(clave);
    setValorTemp(valorActual > 0 ? valorActual.toString() : '');
  };

  const guardarEdicion = (e) => {
    e.preventDefault();
    if (!editando) return;

    const res = CurrencyService.setTasaManual(editando, valorTemp);
    if (res.ok) {
      setTasas(res.tasas);
      setMensajeTasa({ tipo: 'exito', texto: 'Tasa actualizada manualmente.' });
    } else {
      setMensajeTasa({ tipo: 'error', texto: res.error });
    }
    setEditando(null);
    setTimeout(() => setMensajeTasa(null), 2500);
  };

  const renderFilaTasaDetalle = (clave, config) => {
    const isEditing = editando === clave;

    const formatearFechaCorta = (isoString) => {
      if (!isoString) return null;
      const fechaObj = new Date(isoString);
      if (isNaN(fechaObj.getTime())) return null;
      return fechaObj.toLocaleDateString('es-VE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    };

    const vigenciaCorta = formatearFechaCorta(config.fechaVigencia);
    const capturaHora = config.fecha
      ? new Date(config.fecha).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        })
      : null;

    return (
      <div
        key={clave}
        className="flex items-center justify-between py-2 border-b border-stone-200 dark:border-stone-700/70 last:border-0 gap-2"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-stone-700 dark:text-stone-100">{config.label}</span>
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400 font-medium">
              {config.origen}
            </span>
          </div>
          <p className="text-[10px] text-stone-400 truncate">
            {vigenciaCorta ? `Valor BCV: ${vigenciaCorta}` : 'Sin fecha valor'}
            {capturaHora ? ` • Sync ${capturaHora}` : ''}
          </p>
        </div>

        {isEditing ? (
          <form onSubmit={guardarEdicion} className="flex items-center gap-1 shrink-0">
            <input
              type="number"
              step="any"
              min="0.0001"
              autoFocus
              value={valorTemp}
              onChange={(e) => setValorTemp(e.target.value)}
              className="w-24 px-2 py-1 bg-stone-50 dark:bg-stone-900 border border-emerald-400 dark:border-emerald-600 rounded text-xs font-semibold text-stone-800 dark:text-stone-100 focus:outline-none"
            />
            <button type="submit" className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700">
              <Check size={13} />
            </button>
            <button
              type="button"
              onClick={() => setEditando(null)}
              className="p-1 bg-stone-200 dark:bg-stone-700 text-stone-600 dark:text-stone-200 rounded"
            >
              <X size={13} />
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
              Bs. {CurrencyService.formatTasa(config.valor)}
            </span>
            <button
              type="button"
              onClick={() => iniciarEdicion(clave, config.valor)}
              className="p-1 text-stone-400 hover:text-amber-500 dark:hover:text-amber-400 transition"
              title="Editar tasa manual"
            >
              <Edit2 size={13} />
            </button>
          </div>
        )}
      </div>
    );
  };

  const handleExportar = () => {
    const res = BackupService.exportarDatos();
    if (res.ok) setMensajeBackup({ tipo: 'exito', texto: 'Copia descargada.' });
    else setMensajeBackup({ tipo: 'error', texto: res.error });
    setTimeout(() => setMensajeBackup(null), 4000);
  };

  const handleImportarClick = () => fileInputRef.current?.click();

  const handleArchivoSeleccionado = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    const res = await BackupService.importarDatos(archivo);
    if (res.ok) {
      setMensajeBackup({ tipo: 'exito', texto: 'Datos restaurados...' });
      setTimeout(() => window.location.reload(), 1200);
    } else {
      setMensajeBackup({ tipo: 'error', texto: res.error });
      setTimeout(() => setMensajeBackup(null), 4500);
    }
    e.target.value = '';
  };

  // Evaluación del cronograma y adherencia de HOY (tickAdherencia fuerza recálculo al marcar)
  void tickAdherencia;
  const evaluacionHoy = AdherenciaService.evaluarDia(tratamientos);
  const nombreMostrar = usuario?.nombre || 'Usuario';
  const hoyISO = getHoyISO();

  // Agrupación por Burbuja (Especialidad + Médico) para el Carrusel Horizontal
  const burbujasEspecialistas = useMemo(() => {
    const mapa = new Map();

    const obtenerOCrearGrupo = (medicoRaw, especialidadRaw) => {
      const medicoNorm = CatalogoService.normalizarTexto(medicoRaw) || 'General / Sin Médico';
      const especialidadNorm = CatalogoService.normalizarTexto(especialidadRaw) || 'General';
      const key = `${medicoNorm.toLowerCase()}__${especialidadNorm.toLowerCase()}`;

      if (!mapa.has(key)) {
        mapa.set(key, {
          key,
          medico: medicoNorm,
          especialidad: especialidadNorm,
          tratamientos: [],
          citas: [],
          examenes: []
        });
      }
      return mapa.get(key);
    };

    tratamientos.forEach((t) => {
      const grupo = obtenerOCrearGrupo(t.medico, t.especialidad);
      grupo.tratamientos.push(t);
    });

    consultas.forEach((c) => {
      const grupo = obtenerOCrearGrupo(c.medico, c.especialidad);
      grupo.citas.push(c);
    });

    examenes.forEach((ex) => {
      const med = ex.esControlPropio ? 'Control Propio' : ex.medico;
      const esp = ex.esControlPropio ? 'Chequeo Preventivo' : ex.especialidad;
      const grupo = obtenerOCrearGrupo(med, esp);
      grupo.examenes.push(ex);
    });

    return Array.from(mapa.values()).map((grupo) => {
      // Cita más cercana (priorizando de hoy en adelante; si no, la más reciente)
      const citasConFecha = [...grupo.citas].filter((c) => c.fecha);
      const futuras = citasConFecha
        .filter((c) => c.fecha >= hoyISO)
        .sort((a, b) => a.fecha.localeCompare(b.fecha));
      const pasadas = citasConFecha
        .filter((c) => c.fecha < hoyISO)
        .sort((a, b) => b.fecha.localeCompare(a.fecha));
      const citaProxima = futuras[0] || pasadas[0] || grupo.citas[0] || null;

      // Adherencia de HOY correspondiente únicamente a los tratamientos de este especialista
      const idsGrupo = new Set(grupo.tratamientos.map((t) => t.id));
      const itemsHoyGrupo = evaluacionHoy.detallePorTratamiento.filter((d) =>
        idsGrupo.has(d.tratamiento.id)
      );
      const progHoy = itemsHoyGrupo.reduce((acc, i) => acc + i.total, 0);
      const cumpHoy = itemsHoyGrupo.reduce((acc, i) => acc + i.cumplidas, 0);
      const pctHoy = progHoy > 0 ? Math.round((cumpHoy / progHoy) * 100) : null;

      return {
        ...grupo,
        citaProxima,
        tieneCitaProxima: futuras.length > 0,
        itemsHoyGrupo,
        progHoy,
        cumpHoy,
        pctHoy
      };
    });
  }, [tratamientos, consultas, examenes, evaluacionHoy, hoyISO]);

  const especialistaSeleccionado = useMemo(
    () => burbujasEspecialistas.find((b) => b.key === especialistaActivoKey) || null,
    [burbujasEspecialistas, especialistaActivoKey]
  );

  const getEstiloCelda = (estado) => {
    switch (estado) {
      case 'cumplida':
        return {
          contenedor:
            'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700/70 text-emerald-800 dark:text-emerald-300',
          etiqueta: 'Cumplida',
          icono: <Check size={12} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
        };
      case 'atrasada':
        return {
          contenedor:
            'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/70 text-amber-800 dark:text-amber-300',
          etiqueta: 'Atrasada',
          icono: <AlertCircle size={12} className="text-amber-600 dark:text-amber-400 shrink-0" />
        };
      case 'siguiente':
        return {
          contenedor:
            'bg-orange-50 dark:bg-amber-900/30 border-amber-400 dark:border-amber-500/70 ring-1 ring-amber-400/40 text-amber-900 dark:text-amber-200',
          etiqueta: 'Ahora / Próxima',
          icono: <Clock size={12} className="text-amber-600 dark:text-amber-400 shrink-0" />
        };
      case 'futura':
        return {
          contenedor:
            'bg-stone-100/70 dark:bg-stone-900/60 border-stone-200 dark:border-stone-800 text-stone-400 dark:text-stone-500 opacity-65 cursor-not-allowed',
          etiqueta: 'Bloqueada',
          icono: <Lock size={11} className="text-stone-400 dark:text-stone-500 shrink-0" />
        };
      default:
        return {
          contenedor:
            'bg-stone-50 dark:bg-stone-800/80 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300',
          etiqueta: 'Pendiente',
          icono: null
        };
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Cabecera Ejecutiva + Banner Superior Delgado BCV */}
      <div className="space-y-2.5">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-stone-800 dark:text-stone-100 leading-tight transition-colors">
              Resumen del Día
            </h2>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              Monitoreo clínico para {nombreMostrar}
            </p>
          </div>
          <div className="bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50 px-2.5 py-1 rounded-xl flex items-center gap-1 text-[11px] font-bold">
            <ShieldCheck size={14} /> Offline-First
          </div>
        </div>

        {/* Banner Superior Delgado BCV */}
        <div className="bg-white dark:bg-stone-800/90 rounded-xl border border-stone-200 dark:border-stone-700/70 shadow-xs overflow-hidden transition-colors">
          <div
            onClick={() => setBcvExpandido((prev) => !prev)}
            className="px-3 py-2 flex items-center justify-between gap-2 cursor-pointer hover:bg-stone-50 dark:hover:bg-stone-800 transition"
          >
            <div className="flex items-center gap-2.5 min-w-0 overflow-x-auto no-scrollbar">
              <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50 text-[10px] font-extrabold tracking-wide shrink-0">
                BCV
              </span>

              {Object.entries(tasas).map(([clave, config]) => {
                const esEur = clave.includes('EUR');
                return (
                  <div key={clave} className="flex items-center gap-1 text-xs shrink-0">
                    <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                      {esEur ? 'EUR:' : 'USD:'}
                    </span>
                    <span className="font-extrabold text-stone-800 dark:text-stone-100">
                      Bs. {CurrencyService.formatTasa(config.valor)}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleSincronizarTodas}
                disabled={sincronizandoTasa}
                title="Sincronizar tasas BCV (Requiere internet)"
                className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition disabled:opacity-50"
              >
                <RefreshCw size={13} className={sincronizandoTasa ? 'animate-spin' : ''} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsDetalleGastosOpen(true);
                }}
                title="Ver detalle administrativo de gastos"
                className="p-1.5 rounded-lg bg-stone-100 dark:bg-stone-700/80 text-stone-600 dark:text-stone-300 hover:text-amber-500 transition"
              >
                <Receipt size={13} />
              </button>
              <span className="p-1 text-stone-400">
                {bcvExpandido ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </span>
            </div>
          </div>

          {mensajeTasa && (
            <div
              className={`px-3 py-1.5 text-[11px] font-medium text-center border-t border-stone-200 dark:border-stone-700/70 ${
                mensajeTasa.tipo === 'exito'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
              }`}
            >
              {mensajeTasa.texto}
            </div>
          )}

          {bcvExpandido && (
            <div className="px-3 pb-2.5 pt-1 border-t border-stone-200 dark:border-stone-700/70 bg-stone-50/70 dark:bg-stone-900/60 space-y-2">
              {Object.entries(tasas).map(([clave, config]) => renderFilaTasaDetalle(clave, config))}
              <button
                type="button"
                onClick={() => setIsDetalleGastosOpen(true)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/40 rounded-lg text-[11px] font-bold transition"
              >
                <span className="flex items-center gap-1.5">
                  <Receipt size={13} />
                  Abrir resumen administrativo de gastos
                </span>
                <ArrowRight size={13} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 2. Control de Tomas Hoy (Con Bloqueo de Tomas Futuras) */}
      {evaluacionHoy.detallePorTratamiento.length > 0 && (
        <section className="bg-white dark:bg-stone-800/90 p-4 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700/70 transition-colors space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-50 dark:bg-amber-500/15 rounded-xl text-amber-600 dark:text-amber-400">
                  <CheckCircle2 size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100">Control de Tomas Hoy</h3>
                  <p className="text-[10px] text-stone-400">
                    {evaluacionHoy.totalCumplidas} de {evaluacionHoy.totalProgramadas} dosis registradas
                  </p>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-xl text-xs font-extrabold ${
                  evaluacionHoy.porcentaje === 100
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-100/80 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300'
                }`}
              >
                {evaluacionHoy.porcentaje}%
              </span>
            </div>

            <div className="w-full h-2 bg-stone-100 dark:bg-stone-900 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  evaluacionHoy.porcentaje === 100 ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                style={{ width: `${evaluacionHoy.porcentaje}%` }}
              />
            </div>
          </div>

          {avisoTomaBloqueada && (
            <div className="px-3 py-2 rounded-xl bg-stone-100 dark:bg-stone-900 border border-amber-300/60 dark:border-amber-500/40 flex items-center gap-2 text-[11px] font-medium text-amber-800 dark:text-amber-300">
              <Lock size={13} className="shrink-0 text-amber-500" />
              <span>{avisoTomaBloqueada}</span>
            </div>
          )}

          <div className="space-y-2">
            {evaluacionHoy.detallePorTratamiento.map((item) => {
              const t = item.tratamiento;
              const estaExpandido = Boolean(tratamientosExpandidos[t.id]);

              return (
                <div
                  key={t.id}
                  className={`rounded-xl border overflow-hidden transition-colors ${
                    item.completadoHoy
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
                      : 'bg-stone-50 dark:bg-stone-900/70 border-stone-200/80 dark:border-stone-700/70'
                  }`}
                >
                  <div
                    onClick={() => toggleExpandirTratamiento(t.id)}
                    className="flex items-center justify-between p-2.5 text-xs cursor-pointer hover:bg-stone-100/70 dark:hover:bg-stone-800/70 gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`px-2 py-1 rounded-lg font-extrabold text-[11px] shrink-0 ${
                          item.completadoHoy
                            ? 'bg-emerald-600 text-white'
                            : 'bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {item.cumplidas}/{item.total}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="font-bold text-stone-800 dark:text-stone-100 truncate">
                            {t.medicamento}
                          </span>
                          {estaExpandido ? (
                            <ChevronUp size={13} className="text-stone-400 shrink-0" />
                          ) : (
                            <ChevronDown size={13} className="text-stone-400 shrink-0" />
                          )}
                        </div>
                        <span className="text-[10px] text-stone-500 dark:text-stone-400 block truncate">
                          {t.dosis || 'Dosis indicada'}
                          {t.medico && t.medico !== 'General / Sin Médico' ? ` • ${t.medico}` : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.tomaAccionable ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleToma(t.id, item.tomaAccionable.hora, false);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-xs transition active:scale-95 ${
                            item.tomaAccionable.estado === 'atrasada'
                              ? 'bg-orange-500 hover:bg-orange-600 text-white'
                              : 'bg-amber-500 hover:bg-amber-600 text-stone-950'
                          }`}
                          title="Marcar esta toma como cumplida"
                        >
                          <Check size={12} />
                          <span>{item.tomaAccionable.hora}</span>
                        </button>
                      ) : item.completadoHoy ? (
                        <span className="px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                          Al día
                        </span>
                      ) : (
                        <span className="px-2 py-1 rounded-lg bg-stone-200/70 dark:bg-stone-800 text-stone-500 dark:text-stone-400 text-[10px] font-semibold flex items-center gap-1">
                          <Clock size={11} /> En espera
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          AlarmService.descargarAlarmasICS(t);
                        }}
                        className="p-1.5 text-amber-500 hover:bg-amber-500/10 rounded-lg transition"
                        title={`Exportar alarmas (.ics) de ${t.medicamento}`}
                      >
                        <Bell size={14} />
                      </button>
                    </div>
                  </div>

                  {estaExpandido && (
                    <div className="px-3 pb-3 pt-2 border-t border-stone-200/70 dark:border-stone-700/70 bg-white/60 dark:bg-stone-950/40 space-y-2">
                      <div className="flex justify-between items-center text-[10px] text-stone-400">
                        <span>Tomas disponibles hasta +{AdherenciaService.VENTANA_TOLERANCIA_MIN} min:</span>
                        <span>{AlarmService.formatearDias(t.diasSemana)}</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {item.celdas.map((celda) => {
                          const estilo = getEstiloCelda(celda.estado);
                          return (
                            <button
                              key={celda.hora}
                              type="button"
                              aria-disabled={celda.bloqueada}
                              onClick={() => handleToggleToma(t.id, celda.hora, celda.bloqueada)}
                              className={`p-2 rounded-xl border text-left transition ${
                                celda.bloqueada ? '' : 'active:scale-95'
                              } ${estilo.contenedor}`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-extrabold">{celda.hora}</span>
                                {estilo.icono}
                              </div>
                              <span className="text-[10px] font-medium block mt-0.5 truncate opacity-90">
                                {celda.estado === 'cumplida' ? `Tomada ${celda.horaReal}` : estilo.etiqueta}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Carrusel Horizontal por Especialidad / Médico con Revelación Progresiva */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div>
            <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100">
              Especialistas y Casos Activos
            </h3>
            <p className="text-[10px] text-stone-400">
              Desliza y toca una ficha para ver el resumen de hoy
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-stone-200/80 dark:bg-stone-800 text-[11px] font-bold text-stone-600 dark:text-stone-300 border border-stone-300/60 dark:border-stone-700">
            {burbujasEspecialistas.length}
          </span>
        </div>

        {burbujasEspecialistas.length === 0 ? (
          <div className="bg-white dark:bg-stone-800/90 p-5 rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 text-center space-y-2">
            <Stethoscope size={24} className="mx-auto text-amber-500" />
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Aún no tienes especialistas, tratamientos ni citas registradas.
            </p>
            <Link
              to="/tratamientos"
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
            >
              <span>Registrar primer tratamiento</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        ) : (
          <>
            {/* Tira Deslizante Horizontal (Modo Miniatura / Preview) */}
            <div className="flex gap-2.5 overflow-x-auto pb-1.5 snap-x snap-mandatory no-scrollbar">
              {burbujasEspecialistas.map((burbuja) => {
                const estaSeleccionada = especialistaActivoKey === burbuja.key;
                return (
                  <button
                    key={burbuja.key}
                    type="button"
                    onClick={() =>
                      setEspecialistaActivoKey((prev) => (prev === burbuja.key ? null : burbuja.key))
                    }
                    className={`snap-start shrink-0 w-56 p-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] flex flex-col justify-between gap-2.5 ${
                      estaSeleccionada
                        ? 'bg-stone-100 dark:bg-stone-800 border-amber-500 dark:border-amber-400 shadow-md ring-1 ring-amber-400/30'
                        : 'bg-white dark:bg-stone-800/90 border-stone-200 dark:border-stone-700/70 hover:border-stone-300 dark:hover:border-stone-600'
                    }`}
                  >
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded-md bg-amber-100/80 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wide mb-1.5">
                        {burbuja.especialidad}
                      </span>
                      <h4 className="text-sm font-bold text-stone-800 dark:text-stone-100 truncate">
                        {burbuja.medico}
                      </h4>
                    </div>

                    {/* Badges simples de actividad del caso */}
                    <div className="flex flex-wrap gap-1.5">
                      {burbuja.tratamientos.length > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50 text-[10px] font-semibold">
                          Tratamiento activo
                        </span>
                      )}
                      {burbuja.tieneCitaProxima && (
                        <span className="px-2 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border border-orange-200/60 dark:border-orange-800/40 text-[10px] font-semibold">
                          Cita próxima
                        </span>
                      )}
                      {burbuja.examenes.length > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-700/70 text-stone-600 dark:text-stone-300 text-[10px] font-semibold">
                          {burbuja.examenes.length} examen(es)
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Ficha Estructurada Vertical Expandida (Revelación Progresiva del Presente) */}
            {especialistaSeleccionado && (
              <div className="bg-white dark:bg-stone-800/95 p-4 rounded-2xl border border-amber-400/50 dark:border-amber-500/40 shadow-md space-y-3 transition-all">
                <div className="flex items-start justify-between gap-2 pb-2 border-b border-stone-200 dark:border-stone-700/70">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      {especialistaSeleccionado.especialidad}
                    </span>
                    <h4 className="text-base font-bold text-stone-800 dark:text-stone-100">
                      {especialistaSeleccionado.medico}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEspecialistaActivoKey(null)}
                    className="p-1.5 rounded-lg bg-stone-100 dark:bg-stone-700 text-stone-500 dark:text-stone-300 hover:text-stone-800"
                    aria-label="Cerrar detalle de especialista"
                  >
                    <X size={14} />
                  </button>
                </div>

                {/* Bloque 1: Próxima Cita */}
                <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/80 border border-stone-200/80 dark:border-stone-700/70 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-lg bg-orange-100/80 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 shrink-0">
                      <Calendar size={15} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-stone-400">Próxima Cita</p>
                      <p className="text-xs font-bold text-stone-800 dark:text-stone-100 truncate">
                        {especialistaSeleccionado.citaProxima?.fecha
                          ? `${especialistaSeleccionado.citaProxima.fecha}${
                              especialistaSeleccionado.citaProxima.hora
                                ? ` • ${especialistaSeleccionado.citaProxima.hora}`
                                : ''
                            }`
                          : 'Sin cita agendada'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/consultas')}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-200/70 dark:bg-stone-800 hover:bg-amber-500/20 text-stone-700 dark:text-amber-300 text-[11px] font-bold flex items-center gap-1 shrink-0 transition"
                  >
                    <span>Citas</span>
                    <ArrowRight size={12} />
                  </button>
                </div>

                {/* Bloque 2: Medicación y Cumplimiento de HOY */}
                <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/80 border border-stone-200/80 dark:border-stone-700/70 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="p-2 rounded-lg bg-emerald-100/80 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                        <Pill size={15} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase text-stone-400">
                          Medicación y Cumplimiento Hoy
                        </p>
                        <p className="text-xs font-bold text-stone-800 dark:text-stone-100">
                          {especialistaSeleccionado.progHoy > 0
                            ? `${especialistaSeleccionado.cumpHoy}/${especialistaSeleccionado.progHoy} tomas hoy (${especialistaSeleccionado.pctHoy}%)`
                            : `${especialistaSeleccionado.tratamientos.length} receta(s) activa(s)`}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate('/tratamientos')}
                      className="px-2.5 py-1.5 rounded-lg bg-stone-200/70 dark:bg-stone-800 hover:bg-emerald-500/20 text-stone-700 dark:text-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0 transition"
                    >
                      <span>Tratamientos</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>

                  {especialistaSeleccionado.itemsHoyGrupo.length > 0 && (
                    <div className="space-y-1 pt-1 border-t border-stone-200/60 dark:border-stone-800">
                      {especialistaSeleccionado.itemsHoyGrupo.map((it) => (
                        <div
                          key={it.tratamiento.id}
                          className="flex items-center justify-between text-[11px] px-1"
                        >
                          <span className="font-semibold text-stone-700 dark:text-stone-200 truncate">
                            • {it.tratamiento.medicamento}
                          </span>
                          <span className="text-stone-400 font-bold shrink-0">
                            {it.cumplidas}/{it.total} hoy
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bloque 3: Informes y Exámenes */}
                <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/80 border border-stone-200/80 dark:border-stone-700/70 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-lg bg-amber-100/80 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
                      <FileText size={15} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-stone-400">Informes / Exámenes</p>
                      <p className="text-xs font-bold text-stone-800 dark:text-stone-100 truncate">
                        {especialistaSeleccionado.examenes.length > 0
                          ? `${especialistaSeleccionado.examenes.length} estudio(s) asociado(s)`
                          : 'Sin estudios registrados'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/examenes')}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-200/70 dark:bg-stone-800 hover:bg-amber-500/20 text-stone-700 dark:text-amber-300 text-[11px] font-bold flex items-center gap-1 shrink-0 transition"
                  >
                    <span>Exámenes</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* 4. Respaldo Offline y Ficha Clínica */}
      <section className="bg-white dark:bg-stone-800/90 p-4 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700/70 transition-colors space-y-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-stone-100 dark:bg-stone-900 rounded-xl text-amber-600 dark:text-amber-400">
            <Database size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100">Respaldo y Reporte Clínico</h3>
            <p className="text-[10px] text-stone-400">Datos locales 100% privados en tu dispositivo</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExportar}
            className="flex items-center justify-center gap-1.5 py-2 px-3 bg-stone-800 dark:bg-stone-700 hover:bg-stone-700 dark:hover:bg-stone-600 text-stone-100 text-xs font-semibold rounded-xl transition shadow-xs"
          >
            <Download size={14} />
            <span>Exportar JSON</span>
          </button>
          <button
            type="button"
            onClick={handleImportarClick}
            className="flex items-center justify-center gap-1.5 py-2 px-3 bg-stone-100 dark:bg-stone-900 hover:bg-stone-200 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 text-xs font-semibold rounded-xl transition border border-stone-200 dark:border-stone-700"
          >
            <Upload size={14} />
            <span>Restaurar JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleArchivoSeleccionado}
            className="hidden"
          />
        </div>

        <button
          type="button"
          onClick={handleGenerarFichaPdf}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-extrabold rounded-xl transition shadow-xs"
        >
          <Receipt size={14} />
          <span>Generar Ficha Clínica (Imprimir / PDF)</span>
        </button>

        {mensajeBackup && (
          <div
            className={`p-2 rounded-lg text-xs font-medium text-center ${
              mensajeBackup.tipo === 'exito'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                : 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300'
            }`}
          >
            {mensajeBackup.texto}
          </div>
        )}
      </section>

      {/* Modal Administrativo de Gastos */}
      <ModalDetalleGastos
        isOpen={isDetalleGastosOpen}
        onClose={() => setIsDetalleGastosOpen(false)}
      />
    </div>
  );
}