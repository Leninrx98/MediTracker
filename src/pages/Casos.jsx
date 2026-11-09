import { useState, useEffect } from 'react';
import { Plus, ClipboardList, Clock, Tag } from 'lucide-react';
import { StorageService } from '../services/storage';
import ModalNuevaObservacion from '../components/ModalNuevaObservacion';

export default function Casos() {
  const [bitacora, setBitacora] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const cargarBitacora = () => {
    const data = StorageService.getBitacora();
    setBitacora(data);
  };

  useEffect(() => {
    cargarBitacora();
  }, []);

  const formatearFecha = (isoString) => {
    if (!isoString) return '';
    const fecha = new Date(isoString);
    return fecha.toLocaleString('es-ES', { 
      day: '2-digit', 
      month: 'short', 
      year: 'numeric',
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 transition-colors">Casos y Bitácora</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">Historial inmutable de observaciones</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 dark:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium shadow-sm transition-colors flex items-center gap-1"
        >
          <Plus size={16} /> Nota
        </button>
      </div>

      {bitacora.length === 0 ? (
        <div className="bg-white dark:bg-gray-700 p-8 rounded-xl text-center border border-gray-100 dark:border-gray-600 transition-colors">
          <ClipboardList className="mx-auto text-gray-400 mb-2" size={32} />
          <p className="text-gray-500 dark:text-gray-400 text-sm">No hay registros en la bitácora.</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Presiona "+ Nota" para registrar síntomas u observaciones.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {bitacora.map((nota) => (
            <div key={nota.id} className="bg-white dark:bg-gray-700 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 transition-colors">
              <div className="flex justify-between items-start mb-2 border-b border-gray-100 dark:border-gray-600 pb-2">
                <span className="bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300 text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider flex items-center gap-1">
                  <Tag size={10} /> {nota.categoria}
                </span>
                <span className="text-[11px] text-gray-400 flex items-center gap-1">
                  <Clock size={12} /> {formatearFecha(nota.fecha)}
                </span>
              </div>
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-100 mb-1">{nota.titulo}</h3>
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">{nota.descripcion}</p>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <ModalNuevaObservacion 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onObservacionAgregada={cargarBitacora}
      />
    </div>
  );
}