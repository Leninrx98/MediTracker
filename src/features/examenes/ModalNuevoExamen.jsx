import { useState, useEffect, useRef } from 'react';
import { X, FileText, User, Building2, MapPin, Star } from 'lucide-react';
import { ExamenesStorageService } from '../../core/db/examenesStorage';
import { ConsultasStorageService } from '../../core/db/consultasStorage';
import { StorageService } from '../../core/db/storage';
import { CurrencyService } from '../../core/currency/currencyService';

export default function ModalNuevoExamen({ isOpen, onClose, onExamenAgregado, examenAEditar = null }) {
  const [estudio, setEstudio] = useState('');
  const [medico, setMedico] = useState('');
  const [centro, setCentro] = useState('');
  const [direccion, setDireccion] = useState('');
  const [calificacion, setCalificacion] = useState(5);
  const [tipoMoneda, setTipoMoneda] = useState('USD_BCV');
  const [montoBs, setMontoBs] = useState('');
  const [tasaBcv, setTasaBcv] = useState('');
  const [montoUsd, setMontoUsd] = useState('');
  const [metodoPago, setMetodoPago] = useState('Efectivo USD');

  const [sugerenciasMedicos, setSugerenciasMedicos] = useState([]);
  const [mostrarMedicos, setMostrarMedicos] = useState(false);
  const medicoRef = useRef(null);

  const normalizarTexto = (str) => {
    if (!str) return '';
    return str
      .toLowerCase()
      .trim()
      .split(' ')
      .filter(Boolean)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  useEffect(() => {
    if (isOpen) {
      const consultas = ConsultasStorageService.getConsultas ? ConsultasStorageService.getConsultas() : [];
      const tratamientos = StorageService.getTratamientos ? StorageService.getTratamientos() : [];
      const medicosSet = new Set();

      consultas.forEach(c => c.medico && medicosSet.add(normalizarTexto(c.medico)));
      tratamientos.forEach(t => t.medico && medicosSet.add(normalizarTexto(t.medico)));
      setSugerenciasMedicos(Array.from(medicosSet));

      const tasasGuardadas = CurrencyService.getTasas();

      if (examenAEditar) {
        setEstudio(examenAEditar.estudio || '');
        setMedico(normalizarTexto(examenAEditar.medico) || '');
        setCentro(examenAEditar.centro || '');
        setDireccion(examenAEditar.direccion || '');
        setCalificacion(examenAEditar.calificacion || 5);
        setTipoMoneda(examenAEditar.tipoMoneda || 'USD_BCV');
        setMontoBs(examenAEditar.montoBs || '');
        setTasaBcv(examenAEditar.tasaBcv || (tasasGuardadas.USD_BCV?.valor > 0 ? tasasGuardadas.USD_BCV.valor : ''));
        setMontoUsd(examenAEditar.montoUsd || '');
        setMetodoPago(examenAEditar.metodoPago || 'Efectivo USD');
      } else {
        const tasaDefault = tasasGuardadas.USD_BCV?.valor > 0 ? tasasGuardadas.USD_BCV.valor.toString() : '';
        setEstudio('');
        setMedico('');
        setCentro('');
        setDireccion('');
        setCalificacion(5);
        setTipoMoneda('USD_BCV');
        setMontoBs('');
        setTasaBcv(tasaDefault);
        setMontoUsd('');
        setMetodoPago('Efectivo USD');
      }
    }
  }, [isOpen, examenAEditar]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (medicoRef.current && !medicoRef.current.contains(e.target)) {
        setMostrarMedicos(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleTipoMonedaChange = (nuevaMoneda) => {
    setTipoMoneda(nuevaMoneda);
    const tasas = CurrencyService.getTasas();
    const valorTasa = tasas[nuevaMoneda]?.valor || 0;
    if (valorTasa > 0) {
      setTasaBcv(valorTasa.toString());
      if (montoUsd && parseFloat(montoUsd) > 0) {
        setMontoBs((parseFloat(montoUsd) * valorTasa).toFixed(2));
      } else if (montoBs && parseFloat(montoBs) > 0) {
        setMontoUsd((parseFloat(montoBs) / valorTasa).toFixed(2));
      }
    }
  };

  const handleBsChange = (val) => {
    setMontoBs(val);
    if (val && tasaBcv && parseFloat(tasaBcv) > 0) {
      setMontoUsd((parseFloat(val) / parseFloat(tasaBcv)).toFixed(2));
    }
  };

  const handleTasaChange = (val) => {
    setTasaBcv(val);
    if (montoBs && val && parseFloat(val) > 0) {
      setMontoUsd((parseFloat(montoBs) / parseFloat(val)).toFixed(2));
    } else if (montoUsd && val && parseFloat(val) > 0) {
      setMontoBs((parseFloat(montoUsd) * parseFloat(val)).toFixed(2));
    }
  };

  const handleUsdChange = (val) => {
    setMontoUsd(val);
    if (val && tasaBcv && parseFloat(tasaBcv) > 0) {
      setMontoBs((parseFloat(val) * parseFloat(tasaBcv)).toFixed(2));
    }
  };

  if (!isOpen) return null;

  const medicosFiltrados = sugerenciasMedicos.filter(m => 
    m.toLowerCase().includes(medico.toLowerCase())
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!estudio.trim()) return;

    const datosExamen = {
      estudio: estudio.trim(),
      medico: normalizarTexto(medico) || 'Sin Indicar',
      centro: centro.trim() || 'Laboratorio / Centro Médico',
      direccion: direccion.trim(),
      calificacion: Number(calificacion),
      tipoMoneda,
      montoBs: montoBs ? parseFloat(montoBs) : 0,
      tasaBcv: tasaBcv ? parseFloat(tasaBcv) : 0,
      montoUsd: montoUsd ? parseFloat(montoUsd) : 0,
      metodoPago
    };

    if (examenAEditar) {
      ExamenesStorageService.actualizarExamen(examenAEditar.id, datosExamen);
    } else {
      ExamenesStorageService.saveExamen(datosExamen);
    }

    onExamenAgregado();
    onClose();
  };

  const simboloMoneda = tipoMoneda === 'EUR_BCV' ? '€' : '$';

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 w-full max-w-sm rounded-2xl p-5 shadow-xl border border-gray-100 dark:border-gray-700 transition-colors max-h-[90vh] overflow-y-auto no-scrollbar">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            <FileText size={20} />
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">
              {examenAEditar ? 'Editar Examen' : 'Nuevo Examen / Estudio'}
            </h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Nombre del Estudio / Examen *</label>
            <input 
              type="text" 
              placeholder="Ej. BK de Esputo, Radiografía, Perfil 20"
              value={estudio}
              onChange={(e) => setEstudio(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="relative" ref={medicoRef}>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Doctor que lo indicó</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 text-gray-400" size={16} />
              <input 
                type="text" 
                placeholder="Ej. Dr. Luis Barreto"
                value={medico}
                onFocus={() => setMostrarMedicos(true)}
                onChange={(e) => {
                  setMedico(e.target.value);
                  setMostrarMedicos(true);
                }}
                className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {mostrarMedicos && medicosFiltrados.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg z-50 max-h-36 overflow-y-auto no-scrollbar">
                {medicosFiltrados.map((m, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setMedico(m);
                      setMostrarMedicos(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-gray-700 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-gray-600 transition border-b border-gray-100 dark:border-gray-600/50 last:border-0"
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2 pt-1">
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Laboratorio / Centro Médico</label>
              <div className="relative">
                <Building2 className="absolute left-3 top-2.5 text-gray-400" size={16} />
                <input 
                  type="text" 
                  placeholder="Ej. Centro Médico Docente, Laboratorio X"
                  value={centro}
                  onChange={(e) => setCentro(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Dirección / Ubicación</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-2.5 text-gray-400" size={16} />
                <input 
                  type="text" 
                  placeholder="Ej. Av. Principal, San Bernardino"
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Calificación de la Atención/Servicio</label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setCalificacion(star)}
                  className="p-1 transition focus:outline-none"
                >
                  <Star 
                    size={20} 
                    className={star <= calificacion ? "text-amber-400 fill-amber-400" : "text-gray-300 dark:text-gray-600"} 
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-gray-100 dark:border-gray-700 pt-2 space-y-2">
            <div className="flex justify-between items-center">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Costo y Moneda</p>
              <select
                value={tipoMoneda}
                onChange={(e) => handleTipoMonedaChange(e.target.value)}
                className="px-2 py-0.5 border border-gray-300 dark:border-gray-600 rounded text-[11px] font-bold bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-200 focus:outline-none"
              >
                <option value="USD_BCV">Tasa USD (BCV)</option>
                <option value="EUR_BCV">Tasa EUR (BCV)</option>
              </select>
            </div>
            
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 mb-1">Monto (Bs)</label>
                <input 
                  type="number" 
                  step="0.01"
                  placeholder="0.00"
                  value={montoBs}
                  onChange={(e) => handleBsChange(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 mb-1">Tasa BCV</label>
                <input 
                  type="number" 
                  step="0.01"
                  placeholder="Ej. 36.5"
                  value={tasaBcv}
                  onChange={(e) => handleTasaChange(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 mb-1">Monto ({simboloMoneda})</label>
                <input 
                  type="number" 
                  step="0.01"
                  placeholder="0.00"
                  value={montoUsd}
                  onChange={(e) => handleUsdChange(e.target.value)}
                  className="w-full px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Método de Pago</label>
              <select
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="Efectivo USD">Efectivo USD</option>
                <option value="Zelle">Zelle</option>
                <option value="Pago Móvil">Pago Móvil (Bs)</option>
                <option value="Punto de Venta">Punto de Venta (Bs)</option>
                <option value="Efectivo Bs">Efectivo Bs</option>
                <option value="A Cuotas / Crédito">A Cuotas / Crédito</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex gap-2">
            <button 
              type="button" 
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition"
            >
              Cancelar
            </button>
            <button 
              type="submit" 
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition shadow-sm"
            >
              {examenAEditar ? 'Actualizar' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}