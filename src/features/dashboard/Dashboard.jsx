import { useState, useEffect, useRef } from 'react';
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
  Stethoscope
} from 'lucide-react';
import { FichaClinicaService } from '../../core/reports/fichaClinicaService';
import { StorageService } from '../../core/db/storage';
import { BackupService } from '../../core/db/backupService';
import { CurrencyService } from '../../core/currency/currencyService';
import { AlarmService } from '../../core/alarms/alarmService';
import { AdherenciaService } from '../../core/db/adherenciaService';
import { Link, useNavigate } from 'react-router-dom';
import ModalDetalleGastos from './ModalDetalleGastos';

export default function Dashboard({ usuario }) {
  const navigate = useNavigate();
  const [tratamientos, setTratamientos] = useState([]);
  const [mensajeBackup, setMensajeBackup] = useState(null);
  const fileInputRef = useRef(null);

  // Trigger reactivo para recalcular la cuadrícula de adherencia al marcar/desmarcar tomas
  const [tickAdherencia, setTickAdherencia] = useState(0);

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
    const data = StorageService.getTratamientos();
    setTratamientos(data);

    // Sincronización automática diaria en segundo plano si la tasa es de un día anterior
    if (CurrencyService.necesitaSincronizacionHoy('USD_BCV')) {
      CurrencyService.sincronizarTasas().then((res) => {
        if (res.ok) {
          setTasas(res.tasas);
        }
      });
    }
  }, []);

  // Refresca estados de atraso cada minuto para mantener las celdas al día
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

  const handleToggleToma = (tratamientoId, hora) => {
    AdherenciaService.toggleToma(tratamientoId, hora);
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
        className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700/60 last:border-0 gap-2"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-gray-700 dark:text-gray-200">{config.label}</span>
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500 font-medium">
              {config.origen}
            </span>
          </div>
          <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate">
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
              className="w-24 px-2 py-1 bg-gray-50 dark:bg-gray-800 border border-emerald-300 dark:border-emerald-600 rounded text-xs font-semibold text-gray-800 dark:text-gray-100 focus:outline-none"
            />
            <button type="submit" className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700">
              <Check size={13} />
            </button>
            <button
              type="button"
              onClick={() => setEditando(null)}
              className="p-1 bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-200 rounded"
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
              className="p-1 text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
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

  const getEstiloCelda = (estado) => {
    switch (estado) {
      case 'cumplida':
        return {
          contenedor:
            'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300',
          etiqueta: 'Cumplida',
          icono: <Check size={12} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
        };
      case 'atrasada':
        return {
          contenedor:
            'bg-amber-50 dark:bg-amber-900/30 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300',
          etiqueta: 'Atrasada',
          icono: <AlertCircle size={12} className="text-amber-600 dark:text-amber-400 shrink-0" />
        };
      case 'siguiente':
        return {
          contenedor:
            'bg-blue-50 dark:bg-blue-900/30 border-blue-400 dark:border-blue-600 ring-1 ring-blue-300/60 text-blue-800 dark:text-blue-200',
          etiqueta: 'Siguiente',
          icono: <Clock size={12} className="text-blue-600 dark:text-blue-400 shrink-0" />
        };
      default:
        return {
          contenedor:
            'bg-gray-50 dark:bg-gray-800/70 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300',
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
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 leading-tight transition-colors">
              Resumen del Día
            </h2>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Monitoreo clínico para {nombreMostrar}
            </p>
          </div>
          <div className="bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 px-2.5 py-1 rounded-xl flex items-center gap-1 text-[11px] font-bold">
            <ShieldCheck size={14} /> Offline-First
          </div>
        </div>

        {/* Banner Superior Delgado BCV (Compacto para dar protagonismo a la salud) */}
        <div className="bg-white dark:bg-gray-700/90 rounded-xl border border-emerald-100 dark:border-gray-600 shadow-xs overflow-hidden transition-colors">
          <div
            onClick={() => setBcvExpandido((prev) => !prev)}
            className="px-3 py-2 flex items-center justify-between gap-2 cursor-pointer hover:bg-emerald-50/40 dark:hover:bg-gray-700 transition"
          >
            <div className="flex items-center gap-2 min-w-0 overflow-x-auto no-scrollbar">
              <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold tracking-wide shrink-0">
                BCV
              </span>

              {Object.entries(tasas).map(([clave, config]) => {
                const esEur = clave.includes('EUR');
                return (
                  <div key={clave} className="flex items-center gap-1 text-xs shrink-0">
                    <span className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                      {esEur ? 'EUR:' : 'USD:'}
                    </span>
                    <span className="font-extrabold text-gray-800 dark:text-gray-100">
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
                className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition disabled:opacity-50"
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
                className="p-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:text-emerald-600 transition"
              >
                <Receipt size={13} />
              </button>
              <span className="p-1 text-gray-400">
                {bcvExpandido ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </span>
            </div>
          </div>

          {mensajeTasa && (
            <div
              className={`px-3 py-1.5 text-[11px] font-medium text-center border-t border-gray-100 dark:border-gray-600 ${
                mensajeTasa.tipo === 'exito'
                  ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
              }`}
            >
              {mensajeTasa.texto}
            </div>
          )}

          {/* Desplegable Opcional para Edición Manual y Vigencia BCV */}
          {bcvExpandido && (
            <div className="px-3 pb-2.5 pt-1 border-t border-gray-100 dark:border-gray-600 bg-gray-50/70 dark:bg-gray-800/50 space-y-2">
              {Object.entries(tasas).map(([clave, config]) => renderFilaTasaDetalle(clave, config))}
              <button
                type="button"
                onClick={() => setIsDetalleGastosOpen(true)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 rounded-lg text-[11px] font-bold transition"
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

      {/* 2. Viñeta Principal (Macro): Control de Tomas y Adherencia Diaria */}
      {evaluacionHoy.detallePorTratamiento.length > 0 && (
        <section className="bg-white dark:bg-gray-700 p-4 rounded-2xl shadow-sm border border-blue-100 dark:border-gray-600 transition-colors space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 dark:bg-gray-800 rounded-xl text-blue-600 dark:text-blue-400">
                  <CheckCircle2 size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">Control de Tomas Hoy</h3>
                  <p className="text-[10px] text-gray-400">
                    {evaluacionHoy.totalCumplidas} de {evaluacionHoy.totalProgramadas} dosis registradas
                  </p>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-xl text-xs font-extrabold ${
                  evaluacionHoy.porcentaje === 100
                    ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-blue-50 dark:bg-gray-800 text-blue-700 dark:text-blue-300'
                }`}
              >
                {evaluacionHoy.porcentaje}%
              </span>
            </div>

            <div className="w-full h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  evaluacionHoy.porcentaje === 100 ? 'bg-emerald-500' : 'bg-blue-600'
                }`}
                style={{ width: `${evaluacionHoy.porcentaje}%` }}
              />
            </div>
          </div>

          {/* Viñetas Interactivas por Medicamento Programado */}
          <div className="space-y-2">
            {evaluacionHoy.detallePorTratamiento.map((item) => {
              const t = item.tratamiento;
              const estaExpandido = Boolean(tratamientosExpandidos[t.id]);

              return (
                <div
                  key={t.id}
                  className={`rounded-xl border overflow-hidden transition-colors ${
                    item.completadoHoy
                      ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                      : 'bg-gray-50 dark:bg-gray-800/80 border-gray-200/80 dark:border-gray-600/70'
                  }`}
                >
                  <div
                    onClick={() => toggleExpandirTratamiento(t.id)}
                    className="flex items-center justify-between p-2.5 text-xs cursor-pointer hover:bg-gray-100/60 dark:hover:bg-gray-800 gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`px-2 py-1 rounded-lg font-extrabold text-[11px] shrink-0 ${
                          item.completadoHoy
                            ? 'bg-emerald-600 text-white'
                            : 'bg-blue-100 dark:bg-gray-700 text-blue-700 dark:text-blue-300'
                        }`}
                      >
                        {item.cumplidas}/{item.total}
                      </span>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="font-bold text-gray-800 dark:text-gray-100 truncate">
                            {t.medicamento}
                          </span>
                          {estaExpandido ? (
                            <ChevronUp size={13} className="text-gray-400 shrink-0" />
                          ) : (
                            <ChevronDown size={13} className="text-gray-400 shrink-0" />
                          )}
                        </div>
                        <span className="text-[10px] text-gray-500 dark:text-gray-400 block truncate">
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
                            handleToggleToma(t.id, item.tomaAccionable.hora);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 shadow-xs transition active:scale-95 ${
                            item.tomaAccionable.estado === 'atrasada'
                              ? 'bg-amber-500 hover:bg-amber-600 text-white'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                          title="Marcar esta toma como cumplida"
                        >
                          <Check size={12} />
                          <span>{item.tomaAccionable.hora}</span>
                        </button>
                      ) : (
                        <span className="px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                          Al día
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          AlarmService.descargarAlarmasICS(t);
                        }}
                        className="p-1.5 text-amber-500 hover:bg-amber-50 dark:hover:bg-gray-700 rounded-lg transition"
                        title={`Exportar alarmas (.ics) de ${t.medicamento}`}
                      >
                        <Bell size={14} />
                      </button>
                    </div>
                  </div>

                  {estaExpandido && (
                    <div className="px-3 pb-3 pt-2 border-t border-gray-200/70 dark:border-gray-700 bg-white/70 dark:bg-gray-900/40 space-y-2">
                      <div className="flex justify-between items-center text-[10px] text-gray-400">
                        <span>Toca una celda para registrar o desmarcar:</span>
                        <span>{AlarmService.formatearDias(t.diasSemana)}</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {item.celdas.map((celda) => {
                          const estilo = getEstiloCelda(celda.estado);
                          return (
                            <button
                              key={celda.hora}
                              type="button"
                              onClick={() => handleToggleToma(t.id, celda.hora)}
                              className={`p-2 rounded-xl border text-left transition active:scale-95 ${estilo.contenedor}`}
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

      {/* 3. Tarjeta Ejecutiva en Viñetas Interactivas: Tratamientos Activos */}
      <section className="bg-white dark:bg-gray-700 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-600 transition-colors space-y-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 dark:bg-gray-800 rounded-xl text-blue-600 dark:text-blue-400">
              <Pill size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">Tratamientos Activos</h3>
              <p className="text-[10px] text-gray-400">Toca una viñeta para gestionar recetas o dosis</p>
            </div>
          </div>

          <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-gray-800 text-xs font-extrabold text-blue-600 dark:text-blue-400">
            {tratamientos.length}
          </span>
        </div>

        {tratamientos.length === 0 ? (
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-dashed border-gray-200 dark:border-gray-600 text-center space-y-1.5">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Aún no has registrado ningún tratamiento activo.
            </p>
            <Link
              to="/tratamientos"
              className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
            >
              <span>Registrar primer tratamiento</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {tratamientos.slice(0, 4).map((t) => (
              <div
                key={t.id}
                onClick={() => navigate('/tratamientos')}
                className="group flex items-center justify-between p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800/70 hover:bg-blue-50/70 dark:hover:bg-gray-800 border border-gray-100 dark:border-gray-600/70 cursor-pointer transition active:scale-[0.99] gap-2"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-400 mt-1.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-gray-800 dark:text-gray-100 truncate">
                        {t.medicamento}
                      </span>
                      {t.dosis && (
                        <span className="px-1.5 py-0.5 rounded bg-white dark:bg-gray-700 text-[10px] font-semibold text-gray-600 dark:text-gray-300 border border-gray-200/70 dark:border-gray-600">
                          {t.dosis}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                      <Stethoscope size={11} className="text-blue-500 shrink-0" />
                      <span className="truncate">
                        {t.medico || 'General'} • {t.especialidad || 'General'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {t.horasCalculadas?.length > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-blue-100/80 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-[10px] font-bold">
                      {t.horasCalculadas.length}x día
                    </span>
                  )}
                  <ArrowRight
                    size={14}
                    className="text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition"
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        <Link
          to="/tratamientos"
          className="flex items-center justify-between text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline pt-2 border-t border-gray-100 dark:border-gray-600"
        >
          <span>Gestionar todos los tratamientos ({tratamientos.length})</span>
          <ArrowRight size={14} />
        </Link>
      </section>

      {/* 4. Viñeta Ejecutiva de Portabilidad Offline y Ficha Clínica */}
      <section className="bg-white dark:bg-gray-700 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-600 transition-colors space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-purple-50 dark:bg-gray-800 rounded-xl text-purple-600 dark:text-purple-400">
              <Database size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">Respaldo y Reporte Clínico</h3>
              <p className="text-[10px] text-gray-400">Datos locales 100% privados en tu dispositivo</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleExportar}
            className="flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition shadow-xs"
          >
            <Download size={14} />
            <span>Exportar JSON</span>
          </button>
          <button
            type="button"
            onClick={handleImportarClick}
            className="flex items-center justify-center gap-1.5 py-2 px-3 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-700 dark:text-gray-200 text-xs font-semibold rounded-xl transition border border-gray-200 dark:border-gray-600"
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
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition shadow-xs"
        >
          <Receipt size={14} />
          <span>Generar Ficha Clínica (Imprimir / PDF)</span>
        </button>

        {mensajeBackup && (
          <div
            className={`p-2 rounded-lg text-xs font-medium text-center ${
              mensajeBackup.tipo === 'exito' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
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