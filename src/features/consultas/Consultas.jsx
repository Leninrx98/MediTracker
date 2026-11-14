import { useState, useEffect } from 'react';
import { Plus, Calendar, Phone, Stethoscope, Trash2, Clock, Banknote } from 'lucide-react';
import { ConsultasStorageService } from '../../core/db/consultasStorage';
import { CurrencyService } from '../../core/currency/currencyService';
import ModalNuevaConsulta from './ModalNuevaConsulta';

export default function Consultas() {
  const [consultas, setConsultas] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const cargarConsultas = () => {
    setConsultas(ConsultasStorageService.getConsultas());
  };

  useEffect(() => {
    cargarConsultas();
  }, []);

  const handleEliminar = (id) => {
    ConsultasStorageService.deleteConsulta(id);
    cargarConsultas();
  };

  const renderCostoDual = (c) => {
    if (!c.costo || c.costo <= 0) return null;

    let montoPrincipal = '';
    let extraInfo = '';

    if (c.moneda === 'VES') {
      montoPrincipal = `Bs. ${CurrencyService.formatVes(c.costo)}`;
      const usd = c.montoUsd ?? CurrencyService.convertFromVes(c.costo, 'USD_BCV');
      if (usd > 0) extraInfo = `$ ${CurrencyService.formatVes(usd)} (Ref. BCV)`;
    } else {
      const isEur = c.moneda?.includes('EUR');
      const etiqueta = c.moneda?.includes('BIN') ? 'BIN' : 'BCV';
      montoPrincipal = `${isEur ? '€' : '$'} ${CurrencyService.formatVes(c.costo)} (${etiqueta})`;
      
      const ves = c.montoVes ?? CurrencyService.convertToVes(c.costo, c.moneda);
      if (ves > 0) extraInfo = `Bs. ${CurrencyService.formatVes(ves)}`;
    }

    return (
      <div className="flex items-center justify-between text-xs mt-2 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800/50 px-2.5 py-1.5 rounded-lg">
        <span className="flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
          <Banknote size={14} />
          {montoPrincipal}
        </span>
        {extraInfo && (
          <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-300">
            {extraInfo}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 transition-colors">Consultas y Médicos</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">Directorio de especialistas y próximas citas</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 dark:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium shadow-sm transition-colors flex items-center gap-1"
        >
          <Plus size={16} /> Cita
        </button>
      </div>

      {consultas.length === 0 ? (
        <div className="bg-white dark:bg-gray-700 p-8 rounded-xl text-center border border-gray-100 dark:border-gray-600 transition-colors">
          <Stethoscope className="mx-auto text-gray-400 mb-2" size={32} />
          <p className="text-gray-500 dark:text-gray-400 text-sm">No tienes citas o médicos registrados.</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Presiona "+ Cita" para agendar tu primera consulta.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {consultas.map((c) => (
            <div key={c.id} className="bg-white dark:bg-gray-700 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 transition-colors">
              <div className="flex justify-between items-start mb-2 border-b border-gray-100 dark:border-gray-600 pb-2">
                <div>
                  <h3 className="text-base font-bold text-gray-800 dark:text-gray-100">{c.medico}</h3>
                  <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold">{c.especialidad}</span>
                </div>
                <button onClick={() => handleEliminar(c.id)} className="text-gray-400 hover:text-red-500 p-1 rounded-lg transition" title="Eliminar registro">
                  <Trash2 size={16} />
                </button>
              </div>

              {c.fecha && (
                <div className="flex items-center gap-3 text-xs text-gray-600 dark:text-gray-300 mt-2 bg-blue-50 dark:bg-gray-800/60 p-2 rounded-lg">
                  <span className="flex items-center gap-1 font-medium"><Calendar size={14} className="text-blue-500" /> {c.fecha}</span>
                  {c.hora && <span className="flex items-center gap-1 font-medium"><Clock size={14} className="text-blue-500" /> {c.hora}</span>}
                </div>
              )}

              {renderCostoDual(c)}

              {c.telefono && <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-2"><Phone size={14} /> {c.telefono}</p>}
              {c.motivo && <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 italic">"{c.motivo}"</p>}
            </div>
          ))}
        </div>
      )}

      <ModalNuevaConsulta isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onConsultaAgregada={cargarConsultas} />
    </div>
  );
}