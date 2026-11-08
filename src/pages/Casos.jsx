import { ChevronDown, Pill, Activity, FileText, TestTube } from 'lucide-react';

export default function Casos() {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 transition-colors">
          Neumonología
        </h2>
        <span className="bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-400 text-xs px-2 py-1 rounded font-bold uppercase tracking-wide">
          Activo
        </span>
      </div>
      
      {/* Ficha 1: Esquema */}
      <div className="bg-white dark:bg-gray-700 rounded-xl shadow-sm border border-gray-200 dark:border-gray-600 transition-colors">
        <button className="w-full flex items-center justify-between p-4 text-left">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 dark:bg-gray-800 rounded-lg">
              <Pill className="text-blue-500" size={20} />
            </div>
            <span className="font-semibold text-gray-800 dark:text-gray-100">Esquema de Medicación</span>
          </div>
          <ChevronDown className="text-gray-400" size={20} />
        </button>
      </div>

      {/* Ficha 2: Adherencia */}
      <div className="bg-white dark:bg-gray-700 rounded-xl shadow-sm border border-gray-200 dark:border-gray-600 transition-colors">
        <button className="w-full flex items-center justify-between p-4 text-left">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-50 dark:bg-gray-800 rounded-lg">
              <Activity className="text-green-500" size={20} />
            </div>
            <span className="font-semibold text-gray-800 dark:text-gray-100">Mapa de Adherencia</span>
          </div>
          <ChevronDown className="text-gray-400" size={20} />
        </button>
      </div>

      {/* Ficha 3: Observaciones (Abierta para demostración) */}
      <div className="bg-white dark:bg-gray-700 rounded-xl shadow-sm border border-yellow-200 dark:border-yellow-700/50 overflow-hidden transition-colors">
        <button className="w-full flex items-center justify-between p-4 text-left bg-yellow-50/50 dark:bg-gray-800/50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-100 dark:bg-gray-800 rounded-lg">
              <FileText className="text-yellow-600 dark:text-yellow-500" size={20} />
            </div>
            <span className="font-semibold text-yellow-900 dark:text-yellow-100">Observaciones y Bitácora</span>
          </div>
          {/* Ícono rotado simulando estado abierto */}
          <ChevronDown className="text-yellow-600 dark:text-yellow-500 transform rotate-180 transition-transform" size={20} />
        </button>
        
        {/* Contenido desplegado */}
        <div className="p-4 border-t border-gray-100 dark:border-gray-600">
          <ul className="space-y-4">
            <li className="relative pl-4 border-l-2 border-yellow-400 dark:border-yellow-600">
              <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-0.5 tracking-wide uppercase">Jue 05 Nov - 04:00 PM</p>
              <p className="text-sm text-gray-700 dark:text-gray-200 font-medium">"Fuerte dolor de cabeza. Dr. ordenó subir a 2 pastillas"</p>
            </li>
            <li className="relative pl-4 border-l-2 border-yellow-400 dark:border-yellow-600">
              <p className="text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-0.5 tracking-wide uppercase">Mar 03 Nov - 08:00 AM</p>
              <p className="text-sm text-gray-700 dark:text-gray-200 font-medium">"Presenté náuseas leves tras la toma en ayunas."</p>
            </li>
          </ul>
        </div>
      </div>

      {/* Ficha 4: Laboratorios */}
      <div className="bg-white dark:bg-gray-700 rounded-xl shadow-sm border border-gray-200 dark:border-gray-600 transition-colors">
        <button className="w-full flex items-center justify-between p-4 text-left">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-50 dark:bg-gray-800 rounded-lg">
              <TestTube className="text-purple-500" size={20} />
            </div>
            <span className="font-semibold text-gray-800 dark:text-gray-100">Valores de Laboratorio</span>
          </div>
          <ChevronDown className="text-gray-400" size={20} />
        </button>
      </div>
    </div>
  );
}