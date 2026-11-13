import { useState, useEffect, useRef } from 'react';
import {
  Pill,
  Activity,
  ShieldCheck,
  ArrowRight,
  Download,
  Upload,
  Database,
  DollarSign,
  RefreshCw,
  Check
} from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import { BackupService } from '../../core/db/backupService';
import { CurrencyService } from '../../core/currency/currencyService';
import { Link } from 'react-router-dom';

export default function Dashboard({ usuario }) {
  const [tratamientos, setTratamientos] = useState([]);
  const [mensajeBackup, setMensajeBackup] = useState(null);
  const fileInputRef = useRef(null);

  // Estado para Motor Multimoneda / Tasa BCV
  const [tasaConfig, setTasaConfig] = useState(() => CurrencyService.getTasaConfig());
  const [inputTasa, setInputTasa] = useState(() => {
    const actual = CurrencyService.getTasaConfig().tasa;
    return actual > 0 ? actual.toString() : '';
  });
  const [sincronizandoTasa, setSincronizandoTasa] = useState(false);
  const [mensajeTasa, setMensajeTasa] = useState(null);

  useEffect(() => {
    const data = StorageService.getTratamientos();
    setTratamientos(data);
  }, []);

  const handleGuardarTasaManual = (e) => {
    e.preventDefault();
    const res = CurrencyService.setTasaManual(inputTasa);
    if (res.ok) {
      setTasaConfig(res.config);
      setInputTasa(res.config.tasa.toString());
      setMensajeTasa({ tipo: 'exito', texto: 'Tasa guardada localmente.' });
    } else {
      setMensajeTasa({ tipo: 'error', texto: res.error });
    }
    setTimeout(() => setMensajeTasa(null), 3500);
  };

  const handleSincronizarBCV = async () => {
    setSincronizandoTasa(true);
    setMensajeTasa(null);
    const res = await CurrencyService.sincronizarTasaBCV();
    setSincronizandoTasa(false);

    if (res.ok) {
      setTasaConfig(res.config);
      setInputTasa(res.config.tasa.toString());
      setMensajeTasa({ tipo: 'exito', texto: `Tasa BCV actualizada: Bs. ${CurrencyService.formatVes(res.config.tasa)}` });
    } else {
      setMensajeTasa({ tipo: 'error', texto: res.error });
    }
    setTimeout(() => setMensajeTasa(null), 4000);
  };

  const handleExportar = () => {
    const res = BackupService.exportarDatos();
    if (res.ok) {
      setMensajeBackup({ tipo: 'exito', texto: 'Copia de seguridad descargada correctamente.' });
    } else {
      setMensajeBackup({ tipo: 'error', texto: res.error });
    }
    setTimeout(() => setMensajeBackup(null), 4000);
  };

  const handleImportarClick = () => {
    fileInputRef.current?.click();
  };

  const handleArchivoSeleccionado = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;

    const res = await BackupService.importarDatos(archivo);
    if (res.ok) {
      setMensajeBackup({ tipo: 'exito', texto: 'Datos restaurados. Actualizando vista...' });
      setTimeout(() => {
        window.location.reload();
      }, 1200);
    } else {
      setMensajeBackup({ tipo: 'error', texto: res.error });
      setTimeout(() => setMensajeBackup(null), 4500);
    }
    e.target.value = '';
  };

  const nombreMostrar = usuario?.nombre || 'Lenin';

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

      {/* Tarjeta de Motor Multimoneda / Tasa BCV */}
      <div className="bg-white dark:bg-gray-700 p-5 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 transition-colors">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-50 dark:bg-gray-800 rounded-lg text-emerald-600 dark:text-emerald-400">
              <DollarSign size={20} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-700 dark:text-gray-200">Tasa Referencial BCV</h3>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {tasaConfig.fechaActualizacion
                  ? `${tasaConfig.origen} • ${new Date(tasaConfig.fechaActualizacion).toLocaleDateString()}`
                  : 'Sin tasa configurada'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSincronizarBCV}
            disabled={sincronizandoTasa}
            title="Sincronizar tasa BCV"
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-900/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 rounded-lg text-xs font-semibold transition disabled:opacity-50"
          >
            <RefreshCw size={14} className={sincronizandoTasa ? 'animate-spin' : ''} />
            <span>{sincronizandoTasa ? 'Buscando...' : 'Auto BCV'}</span>
          </button>
        </div>

        <form onSubmit={handleGuardarTasaManual} className="flex items-center gap-2 mt-3">
          <div className="relative flex-1">
            <span className="absolute left-3 top-2.5 text-xs font-bold text-gray-400">Bs.</span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="Ej. 45.50"
              value={inputTasa}
              onChange={(e) => setInputTasa(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-sm font-semibold text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <button
            type="submit"
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition shadow-sm"
          >
            <Check size={15} />
            <span>Fijar</span>
          </button>
        </form>

        {mensajeTasa && (
          <div
            className={`mt-3 p-2 rounded-lg text-xs font-medium text-center ${
              mensajeTasa.tipo === 'exito'
                ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                : 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
            }`}
          >
            {mensajeTasa.texto}
          </div>
        )}
      </div>

      {/* Tarjeta de Resumen de Tratamientos */}
      <div className="bg-white dark:bg-gray-700 p-5 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 transition-colors">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 dark:bg-gray-800 rounded-lg text-blue-600 dark:text-blue-400">
              <Pill size={20} />
            </div>
            <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-200">Tratamientos Activos</h3>
          </div>
          <span className="text-xl font-bold text-blue-600 dark:text-blue-400">
            {tratamientos.length}
          </span>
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

        <Link 
          to="/tratamientos" 
          className="mt-4 flex items-center justify-between text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline pt-2 border-t border-gray-100 dark:border-gray-600"
        >
          <span>Ver todos los tratamientos</span>
          <ArrowRight size={14} />
        </Link>
      </div>

      {/* Tarjeta de Estado General / Adherencia */}
      <div className="bg-white dark:bg-gray-700 p-5 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 transition-colors">
        <div className="flex items-center gap-2 mb-2">
          <div className="p-2 bg-green-50 dark:bg-gray-800 rounded-lg text-green-600 dark:text-green-400">
            <Activity size={20} />
          </div>
          <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-200">Adherencia Global</h3>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          El registro de tomas de hoy se encuentra al día. No hay alertas críticas reportadas.
        </p>
      </div>

      {/* Tarjeta de Privacidad y Respaldo Offline */}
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
          <button
            onClick={handleExportar}
            className="flex items-center justify-center gap-2 py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl transition shadow-sm"
          >
            <Download size={15} />
            <span>Exportar JSON</span>
          </button>

          <button
            onClick={handleImportarClick}
            className="flex items-center justify-center gap-2 py-2.5 px-3 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 text-xs font-semibold rounded-xl border border-gray-200 dark:border-gray-600 transition"
          >
            <Upload size={15} />
            <span>Restaurar</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleArchivoSeleccionado}
            className="hidden"
          />
        </div>

        {mensajeBackup && (
          <div
            className={`mt-3 p-2.5 rounded-lg text-xs font-medium text-center transition-all ${
              mensajeBackup.tipo === 'exito'
                ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800'
                : 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'
            }`}
          >
            {mensajeBackup.texto}
          </div>
        )}
      </div>
    </div>
  );
}