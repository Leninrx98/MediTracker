import { useState, useEffect, useRef } from 'react';
import { X, Pill, User, Stethoscope, DollarSign } from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import { ConsultasStorageService } from '../../core/db/consultasStorage';
import { CurrencyService } from '../../core/currency/currencyService';

export default function ModalNuevoTratamiento({ isOpen, onClose, onTratamientoAgregado, tratamientoAEditar = null }) {
  const [medicamento, setMedicamento] = useState('');
  const [dosis, setDosis] = useState('');
  const [frecuencia, setFrecuencia] = useState('');
  const [medico, setMedico] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  const [costo, setCosto] = useState('');
  const [moneda, setMoneda] = useState('USD_BCV');
  
  const [sugerenciasMedicos, setSugerenciasMedicos] = useState([]);
  const [sugerenciasEspecialidades, setSugerenciasEspecialidades] = useState([]);
  const [mostrarMedicos, setMostrarMedicos] = useState(false);
  const [mostrarEspecialidades, setMostrarEspecialidades] = useState(false);

  const medicoRef = useRef(null);
  const especialidadRef = useRef(null);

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
      const consultas = ConsultasStorageService.getConsultas();
      const tratamientos = StorageService.getTratamientos();
      
      const medicosSet = new Set();
      const espSet = new Set();

      consultas.forEach(c => {
        if (c.medico) medicosSet.add(normalizarTexto(c.medico));
        if (c.especialidad) espSet.add(normalizarTexto(c.especialidad));
      });

      tratamientos.forEach(t => {
        if (t.medico) medicosSet.add(normalizarTexto(t.medico));
        if (t.especialidad) espSet.add(normalizarTexto(t.especialidad));
      });
      
      setSugerenciasMedicos(Array.from(medicosSet));
      setSugerenciasEspecialidades(Array.from(espSet));

      if (tratamientoAEditar) {
        setMedicamento(tratamientoAEditar.medicamento || '');
        setDosis(tratamientoAEditar.dosis || '');
        setFrecuencia(tratamientoAEditar.frecuencia || '');
        setMedico(normalizarTexto(tratamientoAEditar.medico) || '');
        setEspecialidad(normalizarTexto(tratamientoAEditar.especialidad) || '');
        setCosto(tratamientoAEditar.costo ? tratamientoAEditar.costo.toString() : '');
        setMoneda(tratamientoAEditar.moneda || 'USD_BCV');
      } else {
        setMedicamento('');
        setDosis('');
        setFrecuencia('');
        setMedico('');
        setEspecialidad('');
        setCosto('');
        setMoneda('USD_BCV');
      }
    }
  }, [isOpen, tratamientoAEditar]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (medicoRef.current && !medicoRef.current.contains(e.target)) {
        setMostrarMedicos(false);
      }
      if (especialidadRef.current && !especialidadRef.current.contains(e.target)) {
        setMostrarEspecialidades(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isOpen) return null;

  const medicosFiltrados = sugerenciasMedicos.filter(m => 
    m.toLowerCase().includes(medico.toLowerCase())
  );

  const especialidadesFiltradas = sugerenciasEspecialidades.filter(e => 
    e.toLowerCase().includes(especialidad.toLowerCase())
  );

  const montoNumerico = parseFloat(costo) || 0;
  let equivalente = null;

  if (montoNumerico > 0) {
    if (moneda === 'VES') {
      const usdRef = CurrencyService.convertFromVes(montoNumerico, 'USD_BCV');
      if (usdRef > 0) equivalente = `≈ $ ${CurrencyService.formatVes(usdRef)} (BCV)`;
    } else {
      const ves = CurrencyService.convertToVes(montoNumerico, moneda);
      if (ves > 0) equivalente = `≈ Bs. ${CurrencyService.formatVes(ves)}`;
    }
  }

 const handleSubmit = (e) => {
    e.preventDefault();
    if (!medicamento.trim()) return;

    const montoGuardar = montoNumerico > 0 ? montoNumerico : null;
    let montoUsd = null;
    let montoVes = null;
    let tasaAplicada = null;
    let fechaTasa = null;

    if (montoGuardar !== null) {
      const tasas = CurrencyService.getTasas();
      if (moneda === 'VES') {
        montoVes = montoGuardar;
        montoUsd = CurrencyService.convertFromVes(montoGuardar, 'USD_BCV');
        tasaAplicada = tasas.USD_BCV?.valor || null;
        fechaTasa = tasas.USD_BCV?.fecha || null;
      } else {
        montoVes = CurrencyService.convertToVes(montoGuardar, moneda);
        montoUsd = moneda === 'USD_BCV' ? montoGuardar : CurrencyService.convertFromVes(montoVes, 'USD_BCV');
        tasaAplicada = tasas[moneda]?.valor || null;
        fechaTasa = tasas[moneda]?.fecha || null;
      }
    }

    const datosTratamiento = {
      medicamento: medicamento.trim(),
      dosis: dosis.trim(),
      frecuencia: frecuencia.trim(),
      medico: normalizarTexto(medico) || 'General / Sin Médico',
      especialidad: normalizarTexto(especialidad) || 'General',
      costo: montoGuardar,
      moneda: montoGuardar !== null ? moneda : null,
      montoUsd,
      montoVes,
      tasaAplicada,
      fechaTasa,
      fechaRegistroISO: tratamientoAEditar?.fechaRegistroISO || new Date().toISOString(),
      fechaInicio: tratamientoAEditar ? tratamientoAEditar.fechaInicio : new Date().toLocaleDateString()
    };

    if (tratamientoAEditar) {
      StorageService.actualizarTratamiento(tratamientoAEditar.id, datosTratamiento);
    } else {
      StorageService.saveTratamiento(datosTratamiento);
    }

    onTratamientoAgregado();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 w-full max-w-sm rounded-2xl p-5 shadow-xl border border-gray-100 dark:border-gray-700 transition-colors max-h-[90vh] overflow-y-auto no-scrollbar">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            <Pill size={20} />
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">
              {tratamientoAEditar ? 'Editar Tratamiento' : 'Nuevo Tratamiento'}
            </h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Medicamento *</label>
            <input 
              type="text" 
              placeholder="Ej. Amoxicilina, Omeprazol"
              value={medicamento}
              onChange={(e) => setMedicamento(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Dosis</label>
              <input 
                type="text" 
                placeholder="Ej. 500mg, 20cc"
                value={dosis}
                onChange={(e) => setDosis(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Frecuencia</label>
              <input 
                type="text" 
                placeholder="Ej. C/ 8 horas"
                value={frecuencia}
                onChange={(e) => setFrecuencia(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Costo Opcional del Medicamento */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400">
                Costo Medicamento (Opcional)
              </label>
              {equivalente && (
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {equivalente}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <select
                value={moneda}
                onChange={(e) => setMoneda(e.target.value)}
                className="px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs font-bold bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 w-32"
              >
                <option value="USD_BCV">USD (BCV)</option>
                <option value="EUR_BCV">EUR (BCV)</option>
                <option value="VES">Bs. (VES)</option>
              </select>
              <div className="relative flex-1">
                <DollarSign className="absolute left-2.5 top-2.5 text-gray-400" size={15} />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={costo}
                  onChange={(e) => setCosto(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 dark:border-gray-700 pt-2">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Información Médica</p>
            
            <div className="space-y-2">
              <div className="relative" ref={medicoRef}>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 text-gray-400" size={16} />
                  <input 
                    type="text" 
                    placeholder="Médico (Ej. Dr. Roberto Mendoza)"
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

              <div className="relative" ref={especialidadRef}>
                <div className="relative">
                  <Stethoscope className="absolute left-3 top-2.5 text-gray-400" size={16} />
                  <input 
                    type="text" 
                    placeholder="Especialidad (Ej. Neumología, Internista)"
                    value={especialidad}
                    onFocus={() => setMostrarEspecialidades(true)}
                    onChange={(e) => {
                      setEspecialidad(e.target.value);
                      setMostrarEspecialidades(true);
                    }}
                    className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {mostrarEspecialidades && especialidadesFiltradas.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg z-50 max-h-36 overflow-y-auto no-scrollbar">
                    {especialidadesFiltradas.map((e, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setEspecialidad(e);
                          setMostrarEspecialidades(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-gray-700 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-gray-600 transition border-b border-gray-100 dark:border-gray-600/50 last:border-0"
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                )}
              </div>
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
              {tratamientoAEditar ? 'Actualizar' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}