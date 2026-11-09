import { useState, useEffect } from 'react';
import { Clock, Plus, Trash2, History, QrCode } from 'lucide-react';
import { StorageService } from '../services/storage';
import ModalNuevoTratamiento from '../components/ModalNuevoTratamiento';
import ModalConfirmarBorrado from '../components/ModalConfirmarBorrado';
import ModalGenerarQR from '../components/ModalGenerarQR';

export default function Tratamientos() {
  const [tratamientos, setTratamientos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [tabActiva, setTabActiva] = useState('activos');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  
  const [tratamientoAEliminar, setTratamientoAEliminar] = useState(null);
  const [tratamientoSeleccionadoQR, setTratamientoSeleccionadoQR] = useState(null);

  const cargarDatos = () => {
    setTratamientos(StorageService.getTratamientos());
    setHistorial(StorageService.getHistorial());
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const abrirConfirmacionBorrado = (tratamiento) => {
    setTratamientoAEliminar(tratamiento);
    setIsDeleteModalOpen(true);
  };

  const abrirGeneradorQR = (tratamiento) => {
    setTratamientoSeleccionadoQR(tratamiento);
    setIsQRModalOpen(true);
  };

  const confirmarBorrado = () => {
    if (tratamientoAEliminar) {
      StorageService.archivarTratamiento(tratamientoAEliminar.id, 'Eliminado / Suspendido');
      setIsDeleteModalOpen(false);
      setTratamientoAEliminar(null);
      cargarDatos();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 transition-colors">Tratamientos</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-blue-600 dark:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm font-medium shadow-sm transition-colors flex items-center gap-1"
        >
          <Plus size={16} /> Añadir
        </button>
      </div>

      {/* Pestañas de Navegación Interna */}
      <div className="flex bg-gray-200 dark:bg-gray-700 p-1 rounded-xl text-xs font-semibold">
        <button 
          onClick={() => setTabActiva('activos')}
          className={`flex-1 py-2 rounded-lg transition ${tabActiva === 'activos' ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-600 dark:text-gray-400'}`}
        >
          Activos ({tratamientos.length})
        </button>
        <button 
          onClick={() => setTabActiva('historial')}
          className={`flex-1 py-2 rounded-lg transition flex items-center justify-center gap-1 ${tabActiva === 'historial' ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-gray-600 dark:text-gray-400'}`}
        >
          <History size={14} /> Historial ({historial.length})
        </button>
      </div>

      {/* Lista de tratamientos */}
      {tabActiva === 'activos' ? (
        <div className="space-y-3">
          {tratamientos.length === 0 ? (
            <div className="bg-white dark:bg-gray-700 p-8 rounded-xl text-center border border-gray-100 dark:border-gray-600 transition-colors">
              <p className="text-gray-500 dark:text-gray-400 text-sm">No hay tratamientos activos.</p>
            </div>
          ) : (
            tratamientos.map((t) => (
              <div key={t.id} className="bg-white dark:bg-gray-700 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 transition-colors relative">
                <div className="flex justify-between items-start mb-3 border-b border-gray-100 dark:border-gray-600 pb-3">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100 leading-tight">
                      {t.medicamento} <span className="text-sm font-normal text-gray-500 dark:text-gray-400">{t.dosis}</span>
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400 text-sm flex items-center gap-1 mt-1">
                      <Clock size={14} /> {t.frecuencia || 'Sin frecuencia especificada'}
                    </p>
                  </div>
                  
                  {/* Acciones: Generar QR y Borrar */}
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => abrirGeneradorQR(t)}
                      className="text-gray-400 hover:text-blue-500 p-1.5 rounded-lg transition"
                      title="Generar código QR"
                    >
                      <QrCode size={18} />
                    </button>
                    <button 
                      onClick={() => abrirConfirmacionBorrado(t)}
                      className="text-gray-400 hover:text-red-500 p-1.5 rounded-lg transition"
                      title="Archivar / Eliminar"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center text-xs text-gray-500 dark:text-gray-400">
                  <span>Iniciado: {t.fechaInicio}</span>
                  <span className="bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-0.5 rounded font-semibold">
                    En curso
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {historial.length === 0 ? (
            <div className="bg-white dark:bg-gray-700 p-8 rounded-xl text-center border border-gray-100 dark:border-gray-600 transition-colors">
              <p className="text-gray-500 dark:text-gray-400 text-sm">El historial está vacío.</p>
            </div>
          ) : (
            historial.map((h) => (
              <div key={h.id} className="bg-white dark:bg-gray-700 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-gray-600 opacity-80 transition-colors">
                <div className="flex justify-between items-start mb-2 border-b border-gray-100 dark:border-gray-600 pb-2">
                  <div>
                    <h3 className="text-base font-bold text-gray-800 dark:text-gray-100 line-through">
                      {h.medicamento} <span className="text-xs font-normal text-gray-500">{h.dosis}</span>
                    </h3>
                  </div>
                  <span className="bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300 text-[10px] px-2 py-0.5 rounded font-bold uppercase">
                    {h.estatus}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modales */}
      <ModalNuevoTratamiento 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onTratamientoAgregado={cargarDatos}
      />

      <ModalConfirmarBorrado 
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={confirmarBorrado}
        medicamentoNombre={tratamientoAEliminar?.medicamento}
      />

      <ModalGenerarQR
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        tratamiento={tratamientoSeleccionadoQR}
      />
    </div>
  );
}