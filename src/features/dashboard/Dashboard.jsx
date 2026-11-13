import { useState, useEffect, useRef } from 'react';
import { Pill, Activity, ShieldCheck, ArrowRight, Download, Upload, Database, DollarSign, RefreshCw, Check, Edit2, X } from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import { BackupService } from '../../core/db/backupService';
import { CurrencyService } from '../../core/currency/currencyService';
import { Link } from 'react-router-dom';

export default function Dashboard({ usuario }) {
  const [tratamientos, setTratamientos] = useState([]);
  const [mensajeBackup, setMensajeBackup] = useState(null);
  const fileInputRef = useRef(null);

  // Estados de Tasa Múltiple
  const [tasas, setTasas] = useState(() => CurrencyService.getTasas());
  const [sincronizandoTasa, setSincronizandoTasa] = useState(false);
  const [mensajeTasa, setMensajeTasa] = useState(null);
  const [editando, setEditando] = useState(null); // 'USD_BCV', 'EUR_BCV' o 'USDT_BIN'
  const [valorTemp, setValorTemp] = useState('');

  useEffect(() => {
    const data = StorageService.getTratamientos();
    setTratamientos(data);
  }, []);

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
    setTimeout(() => setMensajeTasa(null), 3500);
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
      setMensajeTasa({ tipo: 'exito', texto: 'Tasa actualizada.' });
    } else {
      setMensajeTasa({ tipo: 'error', texto: res.error });
    }
    setEditando(null);
    setTimeout(() => setMensajeTasa(null), 2500);
  };

  const renderFilaTasa = (clave, config) => {
    const isEditing = editando === clave;

    return (
      <div key={clave} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700/50 last:border-0">
        <div>
          <p className="text-xs font-bold text-gray-700 dark:text-gray-200">{config.label}</p>
          <p className="text-[10px] text-gray-500 dark:text-gray-400">
            {config.fecha ? new Date(config.fecha).toLocaleDateString() : 'Sin registrar'}
          </p>
        </div>
        
        {isEditing ? (
          <form onSubmit={guardarEdicion} className="flex items-center gap-1">
            <input
              type="number"
              step="0.01"
              min="0.01"
              autoFocus
              value={valorTemp}
              onChange={(e) => setValorTemp(e.target.value)}
              className="w-20 px-2 py-1 bg-gray-50 dark:bg-gray-800 border border-emerald-300 dark:border-emerald-600 rounded text-xs font-semibold text-gray-800 dark:text-gray-100 focus:outline-none"
            />
            <button type="submit" className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700">
              <Check size={14} />
            </button>
            <button type="button" onClick={() => setEditando(null)} className="p-1 bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-200 rounded">
              <X size={14} />
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              Bs. {CurrencyService.formatVes(config.valor)}
            </span>
            <button onClick={() => iniciarEdicion(clave, config.valor)} className="text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition">
              <Edit2 size={14} />
            </button>
          </div>
        )}
      </div>
    );
  };

  // ... (El resto del código de exportar, importar y const nombreMostrar se mantiene igual)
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

  const nombreMostrar = usuario?.nombre || 'Usuario';

  return (
    <div className="space-y-6">
      {/* Saludo y Perfil (Mantiene su estructura intacta) */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 transition-colors">Resumen del Día</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Monitoreo activo para {nombreMostrar}</p>
        </div>
        <div className="bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-400 p-2 rounded-xl flex items-center gap-1.5 text-xs font-bold transition-colors">
          <ShieldCheck size={16} /> Sistema Estable
        </div>
      </div>

      {/* NUEVA Tarjeta de Tasas de Cambio Múltiples */}
      <div className="bg-white dark:bg-gray-700 p-5 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 transition-colors">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-50 dark:bg-gray-800 rounded-lg text-emerald-600 dark:text-emerald-400">
              <DollarSign size={20} />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-700 dark:text-gray-200">Tasas de Cambio</h3>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSincronizarTodas}
            disabled={sincronizandoTasa}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-900/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 rounded-lg text-xs font-semibold transition disabled:opacity-50"
          >
            <RefreshCw size={14} className={sincronizandoTasa ? 'animate-spin' : ''} />
            <span>{sincronizandoTasa ? 'Buscando...' : 'Sincronizar'}</span>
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
      </div>

      {/* Tarjetas de Tratamientos, Adherencia y Respaldo... (Mantenlas exactamente igual que en tu archivo original para no omitirlas) */}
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

      {/* Tarjeta Respaldo */}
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
        {mensajeBackup && <div className={`mt-3 p-2.5 rounded-lg text-xs font-medium text-center ${mensajeBackup.tipo === 'exito' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{mensajeBackup.texto}</div>}
      </div>
    </div>
  );
}