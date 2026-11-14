import { QRCodeSVG } from 'qrcode.react';
import { X, QrCode } from 'lucide-react';

export default function ModalGenerarQR({ isOpen, onClose, tratamiento }) {
  if (!isOpen || !tratamiento) return null;

  // Estructura de datos en JSON para la ficha médica
  const qrData = JSON.stringify({
    app: "MediTracker",
    version: "1.0",
    medicamento: tratamiento.medicamento,
    dosis: tratamiento.dosis,
    frecuencia: tratamiento.frecuencia,
    fechaInicio: tratamiento.fechaInicio
  });

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 w-full max-w-sm rounded-2xl p-5 shadow-xl border border-gray-100 dark:border-gray-700 transition-colors text-center">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            <QrCode size={20} />
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">Ficha Médica QR</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X size={20} />
          </button>
        </div>

        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
          Escanea este código desde otro dispositivo para transferir la ficha del tratamiento.
        </p>

        {/* Generador de QR visual */}
        <div className="bg-white p-4 rounded-xl inline-block shadow-inner border border-gray-200 mb-4">
          <QRCodeSVG 
            value={qrData} 
            size={180}
            level="M"
            includeMargin={true}
          />
        </div>

        <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-xl border border-gray-100 dark:border-gray-600 mb-4 text-left">
          <p className="text-xs font-bold text-gray-800 dark:text-gray-200">{tratamiento.medicamento} <span className="font-normal text-gray-500">{tratamiento.dosis}</span></p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400">Frecuencia: {tratamiento.frecuencia}</p>
        </div>

        <button 
          onClick={onClose}
          className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition shadow-sm"
        >
          Cerrar
        </button>
      </div>
    </div>
  );
}