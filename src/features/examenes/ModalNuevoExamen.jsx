import { useState, useEffect, useRef } from 'react';
import { X, FileText, User, Stethoscope, Building2, MapPin, Camera, Trash2, ExternalLink } from 'lucide-react';
import { ExamenesStorageService } from '../../core/db/examenesStorage';
import { CurrencyService } from '../../core/currency/currencyService';
import { CatalogoService } from '../../core/db/catalogoService';
import { DocumentScannerService } from '../../core/documents/documentScannerService';
import ModalEscanerPdf from '../shared/ModalEscanerPdf';

export default function ModalNuevoExamen({ isOpen, onClose, onExamenAgregado, examenAEditar = null }) {
  const [estudio, setEstudio] = useState('');
  const [esControlPropio, setEsControlPropio] = useState(false);
  const [medico, setMedico] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  const [centro, setCentro] = useState('');
  const [direccion, setDireccion] = useState('');
  const [tipoMoneda, setTipoMoneda] = useState('USD_BCV');
  const [montoBs, setMontoBs] = useState('');
  const [tasaBcv, setTasaBcv] = useState('');
  const [montoUsd, setMontoUsd] = useState('');

  // Referencia ligera al PDF de la orden médica o resultado escaneado
  const [documentoRef, setDocumentoRef] = useState(null);
  const [isEscanerOpen, setIsEscanerOpen] = useState(false);

  const [perfilesMedicos, setPerfilesMedicos] = useState([]);
  const [sugerenciasEspecialidades, setSugerenciasEspecialidades] = useState([]);
  const [mostrarMedicos, setMostrarMedicos] = useState(false);
  const [mostrarEspecialidades, setMostrarEspecialidades] = useState(false);

  const medicoRef = useRef(null);
  const especialidadRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setPerfilesMedicos(CatalogoService.getPerfilesMedicos());
      setSugerenciasEspecialidades(CatalogoService.getEspecialidades());

      const tasasGuardadas = CurrencyService.getTasas();

      if (examenAEditar) {
        const esPropio =
          examenAEditar.esControlPropio ||
          examenAEditar.medico === 'Control Propio' ||
          examenAEditar.medico === 'Sin Indicar';

        setEstudio(examenAEditar.estudio || '');
        setEsControlPropio(esPropio);
        setMedico(esPropio ? '' : CatalogoService.normalizarTexto(examenAEditar.medico) || '');
        setEspecialidad(esPropio ? '' : CatalogoService.normalizarTexto(examenAEditar.especialidad) || '');
        setCentro(examenAEditar.centro || '');
        setDireccion(examenAEditar.direccion || '');
        setTipoMoneda(examenAEditar.tipoMoneda || 'USD_BCV');
        setMontoBs(examenAEditar.montoBs || '');
        setTasaBcv(examenAEditar.tasaBcv || (tasasGuardadas.USD_BCV?.valor > 0 ? tasasGuardadas.USD_BCV.valor : ''));
        setMontoUsd(examenAEditar.montoUsd || '');
        setDocumentoRef(examenAEditar.documentoRef || null);
      } else {
        const tasaDefault = tasasGuardadas.USD_BCV?.valor > 0 ? tasasGuardadas.USD_BCV.valor.toString() : '';
        setEstudio('');
        setEsControlPropio(false);
        setMedico('');
        setEspecialidad('');
        setCentro('');
        setDireccion('');
        setTipoMoneda('USD_BCV');
        setMontoBs('');
        setTasaBcv(tasaDefault);
        setMontoUsd('');
        setDocumentoRef(null);
      }
    }
  }, [isOpen, examenAEditar]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (medicoRef.current && !medicoRef.current.contains(e.target)) setMostrarMedicos(false);
      if (especialidadRef.current && !especialidadRef.current.contains(e.target)) setMostrarEspecialidades(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCambioMedico = (valor) => {
    setMedico(valor);
    setMostrarMedicos(true);

    const coincidencias = perfilesMedicos.filter(
      (p) => p.medico.toLowerCase() === valor.trim().toLowerCase()
    );
    if (coincidencias.length === 1 && coincidencias[0].especialidad !== 'General') {
      setEspecialidad(coincidencias[0].especialidad);
    }
  };

  const handleSeleccionarPerfilMedico = (perfil) => {
    setMedico(perfil.medico);
    if (perfil.especialidad && perfil.especialidad !== 'General') {
      setEspecialidad(perfil.especialidad);
    }
    setMostrarMedicos(false);
  };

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

  const handleQuitarDocumento = async () => {
    if (documentoRef?.docId) {
      await DocumentScannerService.eliminarPdfPorReferencia(documentoRef.docId);
    }
    setDocumentoRef(null);
  };

  if (!isOpen) return null;

  const perfilesFiltrados = perfilesMedicos.filter(
    (p) =>
      p.medico.toLowerCase().includes(medico.toLowerCase()) ||
      p.especialidad.toLowerCase().includes(medico.toLowerCase())
  );

  const especialidadesFiltradas = sugerenciasEspecialidades.filter((e) =>
    e.toLowerCase().includes(especialidad.toLowerCase())
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!estudio.trim()) return;

    const medicoFinal = esControlPropio
      ? 'Control Propio'
      : CatalogoService.normalizarTexto(medico) || 'Control Propio';

    const especialidadFinal =
      medicoFinal === 'Control Propio'
        ? 'Chequeo Preventivo'
        : CatalogoService.normalizarTexto(especialidad) || 'General';

    const datosExamen = {
      estudio: estudio.trim(),
      esControlPropio: medicoFinal === 'Control Propio',
      medico: medicoFinal,
      especialidad: especialidadFinal,
      centro: centro.trim() || 'Laboratorio / Centro Médico',
      direccion: direccion.trim(),
      documentoRef: documentoRef || null,
      tipoMoneda,
      montoBs: montoBs ? parseFloat(montoBs) : 0,
      tasaBcv: tasaBcv ? parseFloat(tasaBcv) : 0,
      montoUsd: montoUsd ? parseFloat(montoUsd) : 0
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
    <>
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
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                Nombre del Estudio / Examen *
              </label>
              <input
                type="text"
                placeholder="Ej. Perfil 20, Radiografía, Hematología"
                value={estudio}
                onChange={(e) => setEstudio(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            {/* Selector de Origen Clínico: Orden Médica vs Control Propio */}
            <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-700/40 border border-gray-200 dark:border-gray-600 space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setEsControlPropio(false)}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition ${
                    !esControlPropio
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  Orden Médica
                </button>
                <button
                  type="button"
                  onClick={() => setEsControlPropio(true)}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition ${
                    esControlPropio
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                  }`}
                >
                  Control Propio
                </button>
              </div>

              {esControlPropio ? (
                <p className="text-[11px] text-gray-500 dark:text-gray-400 px-1">
                  Examen realizado por iniciativa propia o chequeo preventivo previo a consulta.
                </p>
              ) : (
                <div className="space-y-2 pt-1">
                  <div className="relative" ref={medicoRef}>
                    <div className="relative">
                      <User className="absolute left-3 top-2.5 text-gray-400" size={15} />
                      <input
                        type="text"
                        placeholder="Médico que lo indicó (Ej. Jorno)"
                        value={medico}
                        onFocus={() => setMostrarMedicos(true)}
                        onChange={(e) => handleCambioMedico(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    {mostrarMedicos && perfilesFiltrados.length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg z-50 max-h-36 overflow-y-auto no-scrollbar">
                        {perfilesFiltrados.map((perfil) => (
                          <button
                            key={perfil.key}
                            type="button"
                            onClick={() => handleSeleccionarPerfilMedico(perfil)}
                            className="w-full text-left px-3 py-2 text-xs text-gray-700 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-gray-600 transition border-b border-gray-100 dark:border-gray-600/50 last:border-0"
                          >
                            <span className="font-semibold">{perfil.medico}</span>{' '}
                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                              ({perfil.especialidad})
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative" ref={especialidadRef}>
                    <div className="relative">
                      <Stethoscope className="absolute left-3 top-2.5 text-gray-400" size={15} />
                      <input
                        type="text"
                        placeholder="Especialidad (Ej. Cardiología, Internista)"
                        value={especialidad}
                        onFocus={() => setMostrarEspecialidades(true)}
                        onChange={(e) => {
                          setEspecialidad(e.target.value);
                          setMostrarEspecialidades(true);
                        }}
                        className="w-full pl-9 pr-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    {mostrarEspecialidades && especialidadesFiltradas.length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg z-50 max-h-36 overflow-y-auto no-scrollbar">
                        {especialidadesFiltradas.map((esp, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setEspecialidad(esp);
                              setMostrarEspecialidades(false);
                            }}
                            className="w-full text-left px-3 py-2 text-xs text-gray-700 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-gray-600 transition border-b border-gray-100 dark:border-gray-600/50 last:border-0"
                          >
                            {esp}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Orden Médica o Resultado Escaneado (Referencia PDF Ligera) */}
            <div className="p-2.5 rounded-xl bg-gray-50 dark:bg-gray-700/40 border border-gray-200 dark:border-gray-600">
              {documentoRef ? (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => DocumentScannerService.abrirPdfPorReferencia(documentoRef)}
                    className="flex items-center gap-2 text-left min-w-0 flex-1 group"
                  >
                    <div className="p-1.5 rounded-lg bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 shrink-0">
                      <FileText size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-blue-600 dark:text-blue-400 truncate group-hover:underline flex items-center gap-1">
                        {documentoRef.nombreArchivo} <ExternalLink size={11} />
                      </p>
                      <p className="text-[10px] text-gray-400">
                        {documentoRef.paginas} pág. • Guardado en Descargas
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={handleQuitarDocumento}
                    className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg transition shrink-0"
                    title="Quitar documento adjunto"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEscanerOpen(true)}
                  className="w-full flex items-center justify-center gap-2 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 transition"
                >
                  <Camera size={15} />
                  <span>Escanear Orden / Resultado (PDF)</span>
                </button>
              )}
            </div>

            <div className="space-y-2 pt-1">
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  Laboratorio / Centro Médico
                </label>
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
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                  Dirección / Ubicación
                </label>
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

            <div className="border-t border-gray-100 dark:border-gray-700 pt-2 space-y-2">
              <div className="flex justify-between items-center">
                <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Costo y Moneda (Opcional)</p>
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
                    step="any"
                    placeholder="Ej. 915.7476"
                    value={tasaBcv}
                    onChange={(e) => handleTasaChange(e.target.value)}
                    className="w-full px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-gray-500 dark:text-gray-400 mb-1">
                    Monto ({simboloMoneda})
                  </label>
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

      <ModalEscanerPdf
        isOpen={isEscanerOpen}
        onClose={() => setIsEscanerOpen(false)}
        tituloSugerido={estudio || 'Orden_Estudio'}
        etiquetaContexto={`Documento para: ${estudio || 'Examen / Estudio'}`}
        onPdfGenerado={(ref) => setDocumentoRef(ref)}
      />
    </>
  );
}