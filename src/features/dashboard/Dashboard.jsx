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
  Lock,
  XCircle
} from 'lucide-react';
import { FichaClinicaService } from '../../core/reports/fichaClinicaService';
import { StorageService } from '../../core/db/storage';
import { ConsultasStorageService } from '../../core/db/consultasStorage';
import { ExamenesStorageService } from '../../core/db/examenesStorage';
import { CatalogoService } from '../../core/db/catalogoService';
import { BackupService } from '../../core/db/backupService';
import { CurrencyService, getHoyISO } from '../../core/currency/currencyService';
import { AlarmService } from '../../core/alarms/alarmService';
import { AdherenciaService, obtenerProgresoVigencia } from '../../core/db/adherenciaService';
import { Link, useNavigate } from 'react-router-dom';
import ModalDetalleGastos from './ModalDetalleGastos';

export default function Dashboard({ usuario }) {
  const navigate = useNavigate();
  const [tratamientos, setTratamientos] = useState([]);
  const [consultas, setConsultas] = useState([]);
  const [examenes, setExamenes] = useState([]);
  const [mensajeBackup, setMensajeBackup] = useState(null);
  const fileInputRef = useRef(null);

  const [tickAdherencia, setTickAdherencia] = useState(0);
  const [avisoTomaBloqueada, setAvisoTomaBloqueada] = useState(null);

  // Doctor seleccionado en el Carrusel Horizontal de "Control de Tomas Hoy" (Ficha Monopoly)
  const [doctorTomasActivoKey, setDoctorTomasActivoKey] = useState(null);

  // Doctor seleccionado en el Carrusel Horizontal de "Especialistas y Casos Activos" (Ficha Monopoly)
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

  useEffect(() => {
    const timer = setInterval(() => setTickAdherencia((n) => n + 1), 30000);
    return () => clearInterval(timer);
  }, []);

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

  const handleMarcarNoCumplida = (tratamientoId, hora) => {
    AdherenciaService.marcarNoCumplida(tratamientoId, hora);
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

  void tickAdherencia;
  const evaluacionHoy = AdherenciaService.evaluarDia(tratamientos);
  const nombreMostrar = usuario?.nombre || 'Usuario';
  const hoyISO = getHoyISO();

  // Agrupación por Doctor + Especialidad para el Carrusel Horizontal de "Control de Tomas Hoy"
  const gruposTomasHoyPorDoctor = useMemo(() => {
    const mapa = new Map();

    evaluacionHoy.detallePorTratamiento.forEach((item) => {
      const t = item.tratamiento;
      const medicoNorm = CatalogoService.normalizarTexto(t.medico) || 'General / Sin Médico';
      const especialidadNorm = CatalogoService.normalizarTexto(t.especialidad) || 'General';
      const key = `${medicoNorm.toLowerCase()}_${especialidadNorm.toLowerCase()}`;

      if (!mapa.has(key)) {
        mapa.set(key, {
          key,
          medico: medicoNorm,
          especialidad: especialidadNorm,
          items: [],
          cumplidas: 0,
          total: 0
        });
      }

      const g = mapa.get(key);
      g.items.push(item);
      g.cumplidas += item.cumplidas;
      g.total += item.total;
    });

    return Array.from(mapa.values()).map((g) => ({
      ...g,
      porcentaje: g.total > 0 ? Math.round((g.cumplidas / g.total) * 100) : 0,
      completadoHoy: g.items.every((i) => i.completadoHoy),
      siguienteToma: g.items.map((i) => i.tomaAccionable).find(Boolean) || null
    }));
  }, [evaluacionHoy]);

  const doctorTomasSeleccionado = useMemo(
    () => gruposTomasHoyPorDoctor.find((g) => g.key === doctorTomasActivoKey) || null,
    [gruposTomasHoyPorDoctor, doctorTomasActivoKey]
  );

  // Agrupación por Doctor + Especialidad para el Carrusel Horizontal de "Especialistas y Casos Activos"
  const burbujasEspecialistas = useMemo(() => {
    const mapa = new Map();

    const obtenerOCrearGrupo = (medicoRaw, especialidadRaw) => {
      const medicoNorm = CatalogoService.normalizarTexto(medicoRaw) || 'General / Sin Médico';
      const especialidadNorm = CatalogoService.normalizarTexto(especialidadRaw) || 'General';
      const key = `${medicoNorm.toLowerCase()}_${especialidadNorm.toLowerCase()}`;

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
      const citasConFecha = [...grupo.citas].filter((c) => c.fecha);
      const futuras = citasConFecha
        .filter((c) => c.fecha >= hoyISO)
        .sort((a, b) => a.fecha.localeCompare(b.fecha));
      const pasadas = citasConFecha
        .filter((c) => c.fecha < hoyISO)
        .sort((a, b) => b.fecha.localeCompare(a.fecha));
      const citaProxima = futuras[0] || pasadas[0] || grupo.citas[0] || null;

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
          etiqueta: 'A tiempo',
          icono: <Check size={12} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
        };
      case 'cumplida_tarde':
        return {
          contenedor:
            'bg-amber-50 dark:bg-amber-950/50 border-amber-400 dark:border-amber-600/70 text-amber-800 dark:text-amber-300',
          etiqueta: 'Fuera de hora',
          icono: <AlertCircle size={12} className="text-amber-500 shrink-0" />
        };
      case 'atrasada':
        return {
          contenedor:
            'bg-amber-100/80 dark:bg-amber-950/60 border-amber-400 dark:border-amber-500/80 text-amber-900 dark:text-amber-300',
          etiqueta: '+5m atrasada',
          icono: <AlertCircle size={12} className="text-amber-500 shrink-0" />
        };
      case 'no_cumplida':
        return {
          contenedor:
            'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-800/70 text-red-700 dark:text-red-300',
          etiqueta: 'No cumplida',
          icono: <XCircle size={12} className="text-red-500 shrink-0" />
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

      {/* 2. Control de Tomas Hoy — Carrusel Horizontal por Doctor + Ficha Monopoly */}
      {gruposTomasHoyPorDoctor.length > 0 && (
        <section className="bg-white dark:bg-stone-800/90 p-4 rounded-2xl shadow-sm border border-stone-200 dark:border-stone-700/70 transition-colors space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-50 dark:bg-amber-500/15 rounded-xl text-amber-600 dark:text-amber-400">
                  <CheckCircle2 size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100">
                    Control de Tomas Hoy
                  </h3>
                  <p className="text-[10px] text-stone-400">
                    {evaluacionHoy.totalCumplidas} de {evaluacionHoy.totalProgramadas} dosis • Toca un doctor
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

          {/* Carrusel Horizontal Rectangular por Doctor para Tomas de Hoy */}
          <div className="flex gap-3 overflow-x-auto pb-1.5 snap-x snap-mandatory no-scrollbar">
            {gruposTomasHoyPorDoctor.map((grupo) => {
              const estaSeleccionado = doctorTomasActivoKey === grupo.key;

              return (
                <button
                  key={grupo.key}
                  type="button"
                  onClick={() =>
                    setDoctorTomasActivoKey((prev) => (prev === grupo.key ? null : grupo.key))
                  }
                  className={`snap-start shrink-0 w-64 p-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] flex flex-col justify-between gap-2.5 ${
                    estaSeleccionado
                      ? 'bg-stone-100 dark:bg-stone-900 border-amber-500 dark:border-amber-400 shadow-lg ring-2 ring-amber-400/30'
                      : 'bg-stone-50 dark:bg-stone-900/75 border-stone-200 dark:border-stone-700/70 hover:border-stone-300 dark:hover:border-stone-600'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-amber-100/80 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold uppercase tracking-wider mb-1">
                        {grupo.especialidad}
                      </span>
                      <h4 className="text-sm font-extrabold text-stone-800 dark:text-stone-100 truncate">
                        {grupo.medico}
                      </h4>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold shrink-0 ${
                        grupo.completadoHoy
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300'
                      }`}
                    >
                      {grupo.cumplidas}/{grupo.total}
                    </span>
                  </div>

                  <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                    💊 {grupo.items.map((i) => i.tratamiento.medicamento).join(' • ')}
                  </p>

                  <div className="flex items-center justify-between text-[10px] font-bold">
                    {grupo.siguienteToma ? (
                      <span
                        className={
                          grupo.siguienteToma.estado === 'atrasada'
                            ? 'text-amber-500'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }
                      >
                        {grupo.siguienteToma.estado === 'atrasada'
                          ? `⚠ Atrasada (${grupo.siguienteToma.hora})`
                          : `⏰ Próxima: ${grupo.siguienteToma.hora}`}
                      </span>
                    ) : grupo.completadoHoy ? (
                      <span className="text-emerald-600 dark:text-emerald-400">✓ Al día hoy</span>
                    ) : (
                      <span className="text-stone-400">En espera de hora</span>
                    )}
                    <span className="text-amber-600 dark:text-amber-400">
                      {estaSeleccionado ? 'Cerrar ▲' : 'Ver tomas ▼'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Ficha Estilo Monopoly de Tomas del Día del Doctor Seleccionado */}
          {doctorTomasSeleccionado && (
            <div className="bg-stone-50 dark:bg-stone-900 rounded-2xl border-2 border-stone-800 dark:border-amber-500/70 shadow-xl overflow-hidden transition-all">
              {/* Franja Superior Estilo Título de Propiedad Monopoly */}
              <div className="bg-amber-500 text-stone-950 px-4 py-2.5 flex items-center justify-between gap-2 border-b-2 border-stone-800 dark:border-amber-400">
                <div className="min-w-0">
                  <span className="block text-[9px] font-black uppercase tracking-widest opacity-85">
                    TOMAS DE HOY • {doctorTomasSeleccionado.especialidad}
                  </span>
                  <h4 className="text-base font-black leading-tight truncate">
                    {doctorTomasSeleccionado.medico} ({doctorTomasSeleccionado.cumplidas}/
                    {doctorTomasSeleccionado.total})
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setDoctorTomasActivoKey(null)}
                  className="p-1.5 rounded-lg bg-stone-950/15 hover:bg-stone-950/25 text-stone-950 transition shrink-0"
                  aria-label="Cerrar ficha de tomas"
                >
                  <X size={15} />
                </button>
              </div>

              {/* Cuerpo Tabular de Medicamentos y Tomas del Doctor */}
              <div className="p-3.5 space-y-3">
                {doctorTomasSeleccionado.items.map((item) => {
                  const t = item.tratamiento;

                  return (
                    <div
                      key={t.id}
                      className="p-3 rounded-xl bg-white dark:bg-stone-800/90 border border-stone-200 dark:border-stone-700/80 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-extrabold text-stone-800 dark:text-stone-100">
                              • {t.medicamento}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                              {item.vigencia?.diasTotales
                                ? `Día ${item.vigencia.diaActual}/${item.vigencia.diasTotales}`
                                : 'Continuo'}
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                            {t.dosis || t.frecuencia || 'Pauta indicada'} • {item.cumplidas}/
                            {item.total} hoy
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => AlarmService.descargarAlarmasICS(t)}
                          className="p-1.5 text-amber-500 hover:bg-amber-500/10 rounded-lg transition shrink-0"
                          title={`Exportar alarmas (.ics) de ${t.medicamento}`}
                        >
                          <Bell size={14} />
                        </button>
                      </div>

                      {/* Celdas de Horarios del Día (Verde / Amarillo / No Cumplida Rojo) */}
                      <div className="grid grid-cols-3 gap-2">
                        {item.celdas.map((celda) => {
                          const estilo = getEstiloCelda(celda.estado);
                          const puedeMarcarNoCumplida =
                            celda.estado === 'atrasada' || celda.estado === 'siguiente';

                          return (
                            <div key={celda.hora} className="space-y-1">
                              <button
                                type="button"
                                aria-disabled={celda.bloqueada}
                                onClick={() => handleToggleToma(t.id, celda.hora, celda.bloqueada)}
                                className={`w-full p-2 rounded-xl border text-left transition ${
                                  celda.bloqueada ? '' : 'active:scale-95'
                                } ${estilo.contenedor}`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-xs font-extrabold">{celda.hora}</span>
                                  {estilo.icono}
                                </div>
                                <span className="text-[10px] font-medium block mt-0.5 truncate opacity-90">
                                  {celda.estado === 'cumplida' || celda.estado === 'cumplida_tarde'
                                    ? `${estilo.etiqueta} (${celda.horaReal})`
                                    : estilo.etiqueta}
                                </span>
                              </button>

                              {puedeMarcarNoCumplida && (
                                <button
                                  type="button"
                                  onClick={() => handleMarcarNoCumplida(t.id, celda.hora)}
                                  className="w-full py-0.5 text-[10px] font-extrabold text-red-500 hover:text-red-400 hover:bg-red-950/30 rounded transition text-center"
                                >
                                  No cumplida
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/tratamientos?medico=${encodeURIComponent(
                        doctorTomasSeleccionado.medico.toLowerCase()
                      )}&tab=dashboard`
                    )
                  }
                  className="w-full py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
                >
                  <span>Ver Dashboard de {doctorTomasSeleccionado.medico}</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3. Carrusel Horizontal por Especialista + Ficha Estilo Monopoly */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div>
            <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100">
              Especialistas y Casos Activos
            </h3>
            <p className="text-[10px] text-stone-400">
              Desliza horizontalmente y toca una ficha para ver la tarjeta clínica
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
            <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar">
              {burbujasEspecialistas.map((burbuja) => {
                const estaSeleccionada = especialistaActivoKey === burbuja.key;
                return (
                  <button
                    key={burbuja.key}
                    type="button"
                    onClick={() =>
                      setEspecialistaActivoKey((prev) =>
                        prev === burbuja.key ? null : burbuja.key
                      )
                    }
                    className={`snap-start shrink-0 w-64 p-4 rounded-2xl border text-left transition-all active:scale-[0.98] flex flex-col justify-between gap-3 ${
                      estaSeleccionada
                        ? 'bg-stone-100 dark:bg-stone-800 border-amber-500 dark:border-amber-400 shadow-lg ring-2 ring-amber-400/30'
                        : 'bg-white dark:bg-stone-800/90 border-stone-200 dark:border-stone-700/70 hover:border-stone-300 dark:hover:border-stone-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-amber-100/80 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold uppercase tracking-wider mb-1">
                          {burbuja.especialidad}
                        </span>
                        <h4 className="text-base font-extrabold text-stone-800 dark:text-stone-100 truncate">
                          {burbuja.medico}
                        </h4>
                      </div>
                      {burbuja.pctHoy !== null && (
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50 text-[11px] font-extrabold shrink-0">
                          {burbuja.pctHoy}% hoy
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      {burbuja.tratamientos.length > 0 && (
                        <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                          💊 {burbuja.tratamientos.map((t) => t.medicamento).join(' • ')}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {burbuja.tratamientos.length > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50 text-[10px] font-semibold">
                            {burbuja.tratamientos.length} receta(s)
                          </span>
                        )}
                        {burbuja.tieneCitaProxima && (
                          <span className="px-2 py-0.5 rounded-md bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border border-orange-200/60 dark:border-orange-800/40 text-[10px] font-semibold">
                            Cita {burbuja.citaProxima.fecha}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {especialistaSeleccionado && (
              <div className="bg-white dark:bg-stone-900 rounded-2xl border-2 border-stone-800 dark:border-amber-500/70 shadow-xl overflow-hidden transition-all">
                <div className="bg-amber-500 text-stone-950 px-4 py-3 flex items-center justify-between gap-2 border-b-2 border-stone-800 dark:border-amber-400">
                  <div className="min-w-0">
                    <span className="block text-[10px] font-black uppercase tracking-widest opacity-80">
                      TARJETA DE ESPECIALISTA • {especialistaSeleccionado.especialidad}
                    </span>
                    <h4 className="text-lg font-black leading-tight truncate">
                      {especialistaSeleccionado.medico}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEspecialistaActivoKey(null)}
                    className="p-1.5 rounded-lg bg-stone-950/15 hover:bg-stone-950/25 text-stone-950 transition shrink-0"
                    aria-label="Cerrar tarjeta"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="p-4 space-y-3">
                  <div className="space-y-2">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-stone-400">
                      Tratamientos Prescritos ({especialistaSeleccionado.tratamientos.length})
                    </p>

                    {especialistaSeleccionado.tratamientos.length === 0 ? (
                      <p className="text-xs text-stone-500 dark:text-stone-400 italic">
                        Sin tratamientos activos con este especialista.
                      </p>
                    ) : (
                      <div className="divide-y divide-stone-200 dark:divide-stone-800 border border-stone-200 dark:border-stone-700/80 rounded-xl bg-stone-50/70 dark:bg-stone-800/70">
                        {especialistaSeleccionado.tratamientos.map((t) => {
                          const vig = obtenerProgresoVigencia(t, hoyISO);
                          const itemHoy = especialistaSeleccionado.itemsHoyGrupo.find(
                            (i) => i.tratamiento.id === t.id
                          );

                          return (
                            <div key={t.id} className="p-2.5 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-extrabold text-stone-800 dark:text-stone-100">
                                  • {t.medicamento}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-bold shrink-0">
                                  {vig.diasTotales
                                    ? `Día ${vig.diaActual} de ${vig.diasTotales}`
                                    : 'Continuo'}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-stone-500 dark:text-stone-400">
                                <span>{t.dosis || t.frecuencia || 'Pauta indicada'}</span>
                                {itemHoy && (
                                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                    Hoy: {itemHoy.cumplidas}/{itemHoy.total}
                                  </span>
                                )}
                              </div>

                              {t.horasCalculadas?.length > 0 && (
                                <div className="flex flex-wrap gap-1 pt-0.5">
                                  {t.horasCalculadas.map((h) => (
                                    <span
                                      key={h}
                                      className="px-1.5 py-0.5 rounded bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 text-[10px] font-bold text-stone-700 dark:text-stone-300"
                                    >
                                      {h}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/70 border border-stone-200 dark:border-stone-700/80">
                      <span className="text-[9px] font-bold uppercase text-stone-400 block">
                        Próxima Cita
                      </span>
                      <span className="font-bold text-stone-800 dark:text-stone-100 flex items-center gap-1 mt-0.5 truncate">
                        <Calendar size={12} className="text-amber-500 shrink-0" />
                        {especialistaSeleccionado.citaProxima?.fecha || 'Sin agendar'}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/70 border border-stone-200 dark:border-stone-700/80">
                      <span className="text-[9px] font-bold uppercase text-stone-400 block">
                        Exámenes
                      </span>
                      <span className="font-bold text-stone-800 dark:text-stone-100 flex items-center gap-1 mt-0.5 truncate">
                        <FileText size={12} className="text-amber-500 shrink-0" />
                        {especialistaSeleccionado.examenes.length} estudio(s)
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/tratamientos?medico=${encodeURIComponent(
                          especialistaSeleccionado.medico.toLowerCase()
                        )}&tab=dashboard`
                      )
                    }
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 text-xs font-black uppercase tracking-wide flex items-center justify-center gap-2 shadow-sm transition"
                  >
                    <span>Ir al Dashboard de Cumplimiento</span>
                    <ArrowRight size={15} />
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
            <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100">
              Respaldo y Reporte Clínico
            </h3>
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

      <ModalDetalleGastos
        isOpen={isDetalleGastosOpen}
        onClose={() => setIsDetalleGastosOpen(false)}
      />
    </div>
  );
}