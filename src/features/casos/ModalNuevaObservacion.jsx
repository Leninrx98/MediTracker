import { useState, useEffect } from 'react';
import { X, FileText, User, Pill, Lock } from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import { CatalogoService } from '../../core/db/catalogoService';

export default function ModalNuevaObservacion({ isOpen, onClose, onObservacionAgregada }) {
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoria, setCategoria] = useState('Soma / Síntoma');
  const [tratamientoSeleccionadoId, setTratamientoSeleccionadoId] = useState('');
  const [perfilMedicoKey, setPerfilMedicoKey] = useState('');
  const [medicoBloqueado, setMedicoBloqueado] = useState(false);

  const [perfilesMedicos, setPerfilesMedicos] = useState([]);
  const [tratamientosEnriquecidos, setTratamientosEnriquecidos] = useState([]);

  useEffect(() => {
    if (isOpen) {
      setPerfilesMedicos(CatalogoService.getPerfilesMedicos());
      setTratamientosEnriquecidos(CatalogoService.getTratamientosEnriquecidos());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Al elegir un tratamiento, amarra automáticamente al perfil exacto (Médico + Especialidad) que lo recetó
  const handleCambioTratamiento = (idSeleccionado) => {
    setTratamientoSeleccionadoId(idSeleccionado);

    if (!idSeleccionado) {
      setMedicoBloqueado(false);
      return;
    }

    const trat = tratamientosEnriquecidos.find((t) => String(t.id) === String(idSeleccionado));
    if (trat && trat.medicoNorm !== 'General / Sin Médico') {
      const keyCompuesta = `${trat.medicoNorm.toLowerCase()}__${trat.especialidadNorm.toLowerCase()}`;
      setPerfilMedicoKey(keyCompuesta);
      setMedicoBloqueado(true);
    } else {
      setMedicoBloqueado(false);
    }
  };

  // Al elegir un perfil (Médico + Especialidad) primero, filtra únicamente los tratamientos de ese especialista
  const handleCambioMedico = (keySeleccionada) => {
    setPerfilMedicoKey(keySeleccionada);

    if (tratamientoSeleccionadoId && keySeleccionada) {
      const tratActual = tratamientosEnriquecidos.find((t) => String(t.id) === String(tratamientoSeleccionadoId));
      if (tratActual) {
        const tratKey = `${tratActual.medicoNorm.toLowerCase()}__${tratActual.especialidadNorm.toLowerCase()}`;
        if (tratKey !== keySeleccionada) {
          setTratamientoSeleccionadoId('');
        }
      }
    }
  };

  const tratamientosDisponibles =
    perfilMedicoKey && !medicoBloqueado
      ? tratamientosEnriquecidos.filter(
          (t) => `${t.medicoNorm.toLowerCase()}__${t.especialidadNorm.toLowerCase()}` === perfilMedicoKey
        )
      : tratamientosEnriquecidos;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!titulo.trim() || !descripcion.trim()) return;

    const tratObj = tratamientosEnriquecidos.find((t) => String(t.id) === String(tratamientoSeleccionadoId));
    const perfilObj = perfilesMedicos.find((p) => p.key === perfilMedicoKey);

    const medicoFinal = tratObj && tratObj.medicoNorm !== 'General / Sin Médico'
      ? tratObj.medicoNorm
      : perfilObj?.medico || null;

    const especialidadFinal = tratObj && tratObj.medicoNorm !== 'General / Sin Médico'
      ? tratObj.especialidadNorm
      : perfilObj?.especialidad || null;

    StorageService.saveNotaBitacora({
      titulo: titulo.trim(),
      descripcion: descripcion.trim(),
      categoria,
      tratamientoId: tratObj ? tratObj.id : null,
      medicamento: tratObj ? tratObj.etiquetaMedicamento : null,
      medico: medicoFinal,
      especialidad: especialidadFinal
    });

    setTitulo('');
    setDescripcion('');
    setCategoria('Soma / Síntoma');
    setTratamientoSeleccionadoId('');
    setPerfilMedicoKey('');
    setMedicoBloqueado(false);
    onObservacionAgregada();
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 w-full max-w-sm rounded-2xl p-5 shadow-xl border border-gray-100 dark:border-gray-700 transition-colors max-h-[90vh] overflow-y-auto no-scrollbar">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
            <FileText size={20} />
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">Nueva Nota / Observación</h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Categoría</label>
            <select
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Soma / Síntoma">Síntoma / Malestar</option>
              <option value="Efecto Secundario">Efecto Secundario</option>
              <option value="Indicación Médica">Indicación Médica</option>
              <option value="General">Nota General</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Título corto *</label>
            <input
              type="text"
              placeholder="Ej. Mareos tras dosis matutina"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Detalle / Observación *</label>
            <textarea
              rows="3"
              placeholder="Describe lo ocurrido o la indicación del médico..."
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              required
            ></textarea>
          </div>

          {/* Vínculos Clínicos Deterministas con Contexto Completo */}
          {(perfilesMedicos.length > 0 || tratamientosEnriquecidos.length > 0) && (
            <div className="border-t border-gray-100 dark:border-gray-700 pt-2.5 space-y-2.5">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                Vincular Contexto Clínico (Opcional)
              </p>

              {tratamientosEnriquecidos.length > 0 && (
                <div>
                  <label className="flex items-center gap-1 text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-1">
                    <Pill size={12} /> Tratamiento / Medicamento asociado
                  </label>
                  <select
                    value={tratamientoSeleccionadoId}
                    onChange={(e) => handleCambioTratamiento(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Ninguno</option>
                    {tratamientosDisponibles.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.etiquetaCompleta}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {perfilesMedicos.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="flex items-center gap-1 text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                      <User size={12} /> Médico y Especialidad
                    </label>
                    {medicoBloqueado && (
                      <span className="flex items-center gap-1 text-[10px] text-blue-600 dark:text-blue-400 font-semibold">
                        <Lock size={10} /> Heredado de receta
                      </span>
                    )}
                  </div>
                  <select
                    value={perfilMedicoKey}
                    disabled={medicoBloqueado}
                    onChange={(e) => handleCambioMedico(e.target.value)}
                    className={`w-full px-2.5 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      medicoBloqueado
                        ? 'bg-gray-100 dark:bg-gray-700/70 opacity-85 cursor-not-allowed font-semibold'
                        : 'bg-white dark:bg-gray-800'
                    }`}
                  >
                    <option value="">Ninguno</option>
                    {perfilesMedicos.map((perfil) => (
                      <option key={perfil.key} value={perfil.key}>
                        {perfil.etiqueta}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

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
              Guardar Nota
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}