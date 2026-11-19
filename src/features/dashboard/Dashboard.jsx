import { useState, useEffect, useRef } from 'react';
import {
  Pill,
  ShieldCheck,
  ArrowRight,
  Download,
  Upload,
  Database,
  DollarSign,
  RefreshCw,
  Check,
  Edit2,
  X,
  Clock,
  Receipt,
  Bell,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { FichaClinicaService } from '../../core/reports/fichaClinicaService';
import { StorageService } from '../../core/db/storage';
import { BackupService } from '../../core/db/backupService';
import { CurrencyService } from '../../core/currency/currencyService';
import { AlarmService } from '../../core/alarms/alarmService';
import { Link } from 'react-router-dom';
import ModalDetalleGastos from './ModalDetalleGastos';

export default function Dashboard({ usuario }) {
  const [tratamientos, setTratamientos] = useState([]);
  const [mensajeBackup, setMensajeBackup] = useState(null);
  const fileInputRef = useRef(null);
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
  const [editando, setEditando] = useState(null);
  const [valorTemp, setValorTemp] = useState('');
  const [isDetalleGastosOpen, setIsDetalleGastosOpen] = useState(false);

  // Almacena los IDs de tratamientos cuya lista de horas del día está desplegada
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

  const toggleExpandirTratamiento = (id) => {
    setTratamientosExpandidos((prev) => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleSincronizarTodas = async () => {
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

  const renderFilaTasa = (clave, config) => {
    const isEditing = editando === clave;

    const formatearFechaLarga = (isoString) => {
      if (!isoString) return null;
      const fechaObj = new Date(isoString);
      if (isNaN(fechaObj.getTime())) return null;
      const texto = fechaObj.toLocaleDateString('es-VE', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
      return texto.charAt(0).toUpperCase() + texto.slice(1);
    };

    const vigenciaLarga = formatearFechaLarga(config.fechaVigencia);
    const capturaFechaLarga = formatearFechaLarga(config.fecha);
    const capturaHora = config.fecha
      ? new Date(config.fecha).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        })
      : null;

    return (
      <div key={clave} className="flex items-center justify-between py-2.5 border-b border-gray-100 dark:border-gray-700/50 last:border-0 gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-1.5">
            <p className="text-xs font-bold text-gray-700 dark:text-gray-200">{config.label}</p>
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500 font-medium">
              {config.origen}
            </span>
          </div>

          {vigenciaLarga && (
            <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              Fecha valor BCV: {vigenciaLarga}
            </p>
          )}

          <p className="text-[10px] text-gray-400 dark:text-gray-500 flex items-center gap-1">
            <Clock size={10} className="shrink-0" />
            <span>
              {capturaFechaLarga
                ? `Sincronizado: ${capturaFechaLarga} • ${capturaHora}`
                : 'Sin sincronizar'}
            </span>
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
              <Check size={14} />
            </button>
            <button type="button" onClick={() => setEditando(null)} className="p-1 bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-200 rounded">
              <X size={14} />
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              Bs. {CurrencyService.formatTasa(config.valor)}
            </span>
            <button onClick={() => iniciarEdicion(clave, config.valor)} className="text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition" title="Editar tasa manual">
              <Edit2 size={14} />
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

  // Agrupar agenda de hoy por medicamento: muestra la próxima toma de cada medicamento y permite expandir sus horas
  const ahora = new Date();
  const horaActualStr = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;

  const agendaPorMedicamento = tratamientos
    .filter((t) => t.horasCalculadas?.length > 0 && AlarmService.tocaHoy(t.diasSemana))
    .map((t) => {
      const horasOrdenadas = [...t.horasCalculadas].sort((a, b) => a.localeCompare(b));
      const proximaHora = horasOrdenadas.find((h) => h >= horaActualStr) || horasOrdenadas[0];
      return {
        id: t.id,
        medicamento: t.medicamento,
        dosis: t.dosis,
        proximaHora,
        todasLasHoras: horasOrdenadas,
        tratamientoCompleto: t
      };
    })
    .sort((a, b) => a.proximaHora.localeCompare(b.proximaHora));

  const nombreMostrar = usuario?.nombre || 'Usuario';

  return (
    <div className="space-y-6">
      {/* Saludo y Perfil */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 transition-colors">Resumen del Día</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Monitoreo activo para {nombreMostrar}</p>
        </div>
        <div className="bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-400 p-2 rounded-xl flex items-center gap-1.5 text-xs font-bold transition-colors">
          <ShieldCheck size={16} /> Sistema Estable
        </div>
      </div>

      {/* Próximas Tomas Agrupadas por Medicamento (Desplegable Individual) */}
      {agendaPorMedicamento.length > 0 && (
        <div className="bg-white dark:bg-gray-700 p-4 rounded-xl shadow-sm border border-blue-100 dark:border-gray-600 transition-colors">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-2 bg-amber-50 dark:bg-gray-800 rounded-lg text-amber-500">
              <Bell size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100">Próximas Tomas Hoy</h3>
              <p className="text-[10px] text-gray-400">
                Toca un tratamiento para ver todas sus horas • Campana para exportar (.ics)
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {agendaPorMedicamento.map((item) => {
              const estaExpandido = Boolean(tratamientosExpandidos[item.id]);
              const tieneVariasTomas = item.todasLasHoras.length > 1;

              return (
                <div
                  key={item.id}
                  className="rounded-xl bg-gray-50 dark:bg-gray-800/80 border border-gray-200/80 dark:border-gray-600/70 overflow-hidden transition-colors"
                >
                  {/* Fila Principal: Próxima Toma de Este Medicamento */}
                  <div
                    onClick={() => tieneVariasTomas && toggleExpandirTratamiento(item.id)}
                    className={`flex items-center justify-between p-2.5 text-xs ${
                      tieneVariasTomas ? 'cursor-pointer hover:bg-gray-100/70 dark:hover:bg-gray-800' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="px-2 py-1 rounded-md bg-blue-600 text-white font-extrabold text-[11px] shrink-0">
                        {item.proximaHora}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-gray-800 dark:text-gray-100 truncate">
                            {item.medicamento}
                          </span>
                          {tieneVariasTomas && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 dark:bg-gray-700 text-blue-600 dark:text-blue-400 font-semibold shrink-0 flex items-center gap-0.5">
                              {item.todasLasHoras.length} tomas
                              {estaExpandido ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                            </span>
                          )}
                        </div>
                        {item.dosis && (
                          <span className="text-[10px] text-gray-500 dark:text-gray-400 block truncate">
                            {item.dosis}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        AlarmService.descargarAlarmasICS(item.tratamientoCompleto);
                      }}
                      className="p-1.5 text-amber-500 hover:bg-amber-50 dark:hover:bg-gray-700 rounded-lg transition shrink-0"
                      title={`Descargar alarmas (.ics) de ${item.medicamento}`}
                    >
                      <Bell size={15} />
                    </button>
                  </div>

                  {/* Despliegue Individual de Todas las Horas de Este Medicamento */}
                  {estaExpandido && tieneVariasTomas && (
                    <div className="px-3 pb-3 pt-2 border-t border-gray-200/70 dark:border-gray-700 bg-white/60 dark:bg-gray-900/40">
                      <span className="text-[10px] font-semibold text-gray-400 block mb-1.5">
                        Horario completo de hoy ({item.todasLasHoras.length} aplicaciones):
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {item.todasLasHoras.map((hora) => {
                          const esSiguiente = hora === item.proximaHora;
                          return (
                            <span
                              key={hora}
                              className={`px-2 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 ${
                                esSiguiente
                                  ? 'bg-blue-600 text-white shadow-xs'
                                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700'
                              }`}
                            >
                              {hora}
                              {esSiguiente && <span className="text-[9px] font-normal opacity-90">(Próx)</span>}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tarjeta de Tasas Oficiales BCV */}
      <div className="bg-white dark:bg-gray-700 p-5 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 transition-colors">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-50 dark:bg-gray-800 rounded-lg text-emerald-600 dark:text-emerald-400">
              <DollarSign size={20} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-700 dark:text-gray-200">Tasas de Cambio</h3>
              <p className="text-[10px] text-gray-400">Referencia oficial Banco Central de Venezuela</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSincronizarTodas}
            disabled={sincronizandoTasa}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-900/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 rounded-lg text-xs font-semibold transition disabled:opacity-50"
          >
            <RefreshCw size={14} className={sincronizandoTasa ? 'animate-spin' : ''} />
            <span>{sincronizandoTasa ? 'Sincronizando...' : 'Sincronizar'}</span>
          </button>
        </div>

        <div className="mt-3 bg-gray-50/50 dark:bg-gray-800/30 rounded-lg p-3">
          {Object.entries(tasas).map(([clave, config]) => renderFilaTasa(clave, config))}
        </div>

        {mensajeTasa && (
          <div className={`mt-3 p-2 rounded-lg text-xs font-medium text-center ${mensajeTasa.tipo === 'exito' ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' : 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'}`}>
            {mensajeTasa.texto}
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsDetalleGastosOpen(true)}
          className="mt-3 w-full flex items-center justify-between px-3 py-2 bg-emerald-50/70 dark:bg-gray-800/70 hover:bg-emerald-100/70 dark:hover:bg-gray-800 text-emerald-700 dark:text-emerald-400 rounded-lg text-xs font-semibold border border-emerald-100 dark:border-gray-600 transition"
        >
          <span className="flex items-center gap-1.5">
            <Receipt size={14} />
            Ver detalle administrativo de gastos
          </span>
          <ArrowRight size={14} />
        </button>
      </div>

      {/* Tratamientos Activos */}
      <div className="bg-white dark:bg-gray-700 p-5 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 transition-colors">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 dark:bg-gray-800 rounded-lg text-blue-600 dark:text-blue-400">
              <Pill size={20} />
            </div>
            <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-200">Tratamientos Activos</h3>
          </div>
          <span className="text-xl font-bold text-blue-600 dark:text-blue-400">{tratamientos.length}</span>
        </div>
        {tratamientos.length === 0 ? (
          <p className="text-gray-500 dark:text-gray-400 text-sm py-2">Aún no has registrado ningún tratamiento.</p>
        ) : (
          <div className="space-y-2 mt-3">
            {tratamientos.slice(0, 2).map((t) => (
              <div key={t.id} className="flex justify-between items-center p-2.5 bg-gray-50 dark:bg-gray-800/60 rounded-lg text-sm">
                <span className="font-bold text-gray-800 dark:text-gray-200">{t.medicamento}</span>
                <span className="text-xs text-gray-500 dark:text-gray-400">{t.dosis || 'Dosis estándar'}</span>
              </div>
            ))}
          </div>
        )}
        <Link to="/tratamientos" className="mt-4 flex items-center justify-between text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline pt-2 border-t border-gray-100 dark:border-gray-600">
          <span>Ver todos los tratamientos</span><ArrowRight size={14} />
        </Link>
      </div>

      {/* Respaldo Offline */}
      <div className="bg-white dark:bg-gray-700 p-5 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 transition-colors">
        <div className="flex items-center gap-2 mb-2">
          <div className="p-2 bg-purple-50 dark:bg-gray-800 rounded-lg text-purple-600 dark:text-purple-400">
            <Database size={20} />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-200">Respaldo Offline</h3>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">Tus datos nunca salen de este dispositivo</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 mt-4">
          <button onClick={handleExportar} className="flex items-center justify-center gap-2 py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition shadow-sm"><Download size={15} /><span>Exportar JSON</span></button>
          <button onClick={handleImportarClick} className="flex items-center justify-center gap-2 py-2.5 px-3 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-700 dark:text-gray-200 text-xs font-semibold rounded-xl transition border border-gray-200 dark:border-gray-600"><Upload size={15} /><span>Restaurar</span></button>
          <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleArchivoSeleccionado} className="hidden" />
        </div>
        <button
          type="button"
          onClick={handleGenerarFichaPdf}
          className="mt-2.5 w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition shadow-sm"
        >
          <Receipt size={15} />
          <span>Generar Ficha Clínica (Imprimir / PDF)</span>
        </button>
        {mensajeBackup && <div className={`mt-3 p-2.5 rounded-lg text-xs font-medium text-center ${mensajeBackup.tipo === 'exito' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{mensajeBackup.texto}</div>}
      </div>

      {/* Modal Administrativo de Gastos */}
      <ModalDetalleGastos
        isOpen={isDetalleGastosOpen}
        onClose={() => setIsDetalleGastosOpen(false)}
      />
    </div>
  );
}