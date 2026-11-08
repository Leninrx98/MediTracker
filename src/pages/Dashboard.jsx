import { useState, useEffect } from 'react';
import { Pill, Activity, ShieldCheck, ArrowRight } from 'lucide-react';
import { StorageService } from '../services/storage';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const [tratamientos, setTratamientos] = useState([]);

  useEffect(() => {
    const data = StorageService.getTratamientos();
    setTratamientos(data);
  }, []);

  return (
    <div className="space-y-6">
      {/* Saludo y Perfil */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 transition-colors">Resumen del Día</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Monitoreo activo para Lenin</p>
        </div>
        <div className="bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-400 p-2 rounded-xl flex items-center gap-1.5 text-xs font-bold transition-colors">
          <ShieldCheck size={16} /> Sistema Estable
        </div>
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
    </div>
  );
}