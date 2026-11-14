import { AlertTriangle, X } from 'lucide-react';

export default function ModalConfirmarBorrado({ isOpen, onClose, onConfirm, medicamentoNombre }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 w-full max-w-sm rounded-2xl p-5 shadow-xl border border-gray-100 dark:border-gray-700 transition-colors">
        <div className="flex justify-between items-center mb-3">
          <div className="flex items-center gap-2 text-amber-500">
            <AlertTriangle size={22} />
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">¿Estás seguro?</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X size={20} />
          </button>
        </div>

        <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
          Estás a punto de archivar/eliminar el tratamiento de <strong className="text-gray-800 dark:text-gray-100">{medicamentoNombre}</strong>. Pasará al historial de la aplicación y dejará de estar activo.
        </p>

        <div className="flex gap-2">
          <button 
            type="button" 
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition"
          >
            Cancelar
          </button>
          <button 
            type="button" 
            onClick={onConfirm}
            className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition shadow-sm"
          >
            Sí, archivar
          </button>
        </div>
      </div>
    </div>
  );
}