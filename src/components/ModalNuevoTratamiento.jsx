import { useState, useEffect, useRef } from 'react';
import { X, Pill, User, Stethoscope } from 'lucide-react';
import { StorageService } from '../services/storage';
import { ConsultasStorageService } from '../services/consultasStorage';

export default function ModalNuevoTratamiento({ isOpen, onClose, onTratamientoAgregado, tratamientoAEditar = null }) {
  const [medicamento, setMedicamento] = useState('');
  const [dosis, setDosis] = useState('');
  const [frecuencia, setFrecuencia] = useState('');
  const [medico, setMedico] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  
  const [sugerenciasMedicos, setSugerenciasMedicos] = useState([]);
  const [sugerenciasEspecialidades, setSugerenciasEspecialidades] = useState([]);
  const [mostrarMedicos, setMostrarMedicos] = useState(false);
  const [mostrarEspecialidades, setMostrarEspecialidades] = useState(false);

  const medicoRef = useRef(null);
  const especialidadRef = useRef(null);

  // Normalizar texto a Title Case (Ej: "internista" -> "Internista")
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
      } else {
        setMedicamento('');
        setDosis('');
        setFrecuencia('');
        setMedico('');
        setEspecialidad('');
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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!medicamento.trim()) return;

    const datosTratamiento = {
      medicamento: medicamento.trim(),
      dosis: dosis.trim(),
      frecuencia: frecuencia.trim(),
      medico: normalizarTexto(medico) || 'General / Sin Médico',
      especialidad: normalizarTexto(especialidad) || 'General',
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
      <div className="bg-white dark:bg-gray-800 w-full max-w-sm rounded-2xl p-5 shadow-xl border border-gray-100 dark:border-gray-700 transition-colors">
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

          <div className="border-t border-gray-100 dark:border-gray-700 pt-2">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Información Médica</p>
            
            <div className="space-y-2">
              {/* Médico */}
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

              {/* Especialidad */}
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