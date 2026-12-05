import { useState, useEffect, useRef } from 'react';
import {
  X,
  UserCheck,
  Phone,
  Stethoscope,
  FileText,
  FileUp,
  Trash2,
  ExternalLink,
  BrainCircuit
} from 'lucide-react';
import { ConsultasStorageService } from '../../core/db/consultasStorage';
import { CurrencyService, getHoyISO } from '../../core/currency/currencyService';
import { CatalogoService } from '../../core/db/catalogoService';
import { DocumentScannerService } from '../../core/documents/documentScannerService';
import ModalEscanerPdf from '../shared/ModalEscanerPdf';
import SelectorCostoBcv from '../shared/SelectorCostoBcv';
import SelectorFechaTactil from '../shared/SelectorFechaTactil';
import SelectorHoraTactil from '../shared/SelectorHoraTactil';

export default function ModalNuevaConsulta({ isOpen, onClose, onConsultaAgregada }) {
  const [medico, setMedico] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  const [telefono, setTelefono] = useState('');
  const [fecha, setFecha] = useState(getHoyISO());
  const [hora, setHora] = useState('');
  const [motivo, setMotivo] = useState('');

  // Documento PDF o informe escaneado para autocompletar consulta
  const [documentoRef, setDocumentoRef] = useState(null);
  const [isEscanerOpen, setIsEscanerOpen] = useState(false);

  // Autocompletado de médicos y especialidades registradas
  const [perfilesMedicos, setPerfilesMedicos] = useState([]);
  const [sugerenciasEspecialidades, setSugerenciasEspecialidades] = useState([]);
  const [mostrarMedicos, setMostrarMedicos] = useState(false);
  const [mostrarEspecialidades, setMostrarEspecialidades] = useState(false);
  const medicoRef = useRef(null);
  const especialidadRef = useRef(null);

  // Estados financieros con tasa histórica / diaria
  const [moneda, setMoneda] = useState('USD_BCV');
  const [montoBs, setMontoBs] = useState('');
  const [tasaBcv, setTasaBcv] = useState('');
  const [montoDivisa, setMontoDivisa] = useState('');

  useEffect(() => {
    if (isOpen) {
      const hoy = getHoyISO();
      setPerfilesMedicos(CatalogoService.getPerfilesMedicos());
      setSugerenciasEspecialidades(CatalogoService.getEspecialidades());
      setFecha(hoy);
      setHora('');
      setMoneda('USD_BCV');
      setMontoBs('');
      setMontoDivisa('');
      setDocumentoRef(null);
      const info = CurrencyService.getTasaParaFecha('USD_BCV', hoy);
      setTasaBcv(info.valor > 0 ? info.valor.toString() : '');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (medicoRef.current && !medicoRef.current.contains(e.target)) setMostrarMedicos(false);
      if (especialidadRef.current && !especialidadRef.current.contains(e.target)) {
        setMostrarEspecialidades(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isOpen) return null;

  const handleDocumentoGenerado = (ref) => {
    setDocumentoRef(ref);
    const est = ref?.datosEstructurados;
    if (!est) return;

    if (est.medico?.nombre) {
      setMedico(CatalogoService.normalizarTexto(est.medico.nombre));
    }
    if (est.medico?.especialidad) {
      setEspecialidad(CatalogoService.normalizarTexto(est.medico.especialidad));
    }
    if (est.fecha_documento?.valor_iso) {
      handleCambioFechaConsulta(est.fecha_documento.valor_iso);
    }

    if (!motivo.trim()) {
      const nMed = est.tratamientos_detectados?.length || 0;
      const nEx = est.examenes_detectados?.length || 0;
      const partes = [
        nMed > 0 ? `${nMed} medicamento(s)` : null,
        nEx > 0 ? `${nEx} examen(es)` : null
      ].filter(Boolean);

      if (partes.length > 0) {
        setMotivo(`Informe clínico (${partes.join(' • ')})`);
      }
    }
  };

  const handleQuitarDocumento = async () => {
    if (documentoRef?.docId) {
      await DocumentScannerService.eliminarPdfPorReferencia(documentoRef.docId);
    }
    setDocumentoRef(null);
  };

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

  const perfilesFiltrados = perfilesMedicos.filter(
    (p) =>
      p.medico.toLowerCase().includes(medico.toLowerCase()) ||
      p.especialidad.toLowerCase().includes(medico.toLowerCase())
  );

  const especialidadesFiltradas = sugerenciasEspecialidades.filter((e) =>
    e.toLowerCase().includes(especialidad.toLowerCase())
  );

  const handleTipoMonedaChange = (nuevaMoneda) => {
    setMoneda(nuevaMoneda);
    const info = CurrencyService.getTasaParaFecha(nuevaMoneda, fecha || getHoyISO());
    if (info.valor > 0) {
      setTasaBcv(info.valor.toString());
      if (montoDivisa && parseFloat(montoDivisa) > 0) {
        setMontoBs((parseFloat(montoDivisa) * info.valor).toFixed(2));
      } else if (montoBs && parseFloat(montoBs) > 0) {
        setMontoDivisa((parseFloat(montoBs) / info.valor).toFixed(2));
      }
    }
  };

  const handleBsChange = (val) => {
    setMontoBs(val);
    if (val && tasaBcv && parseFloat(tasaBcv) > 0) {
      setMontoDivisa((parseFloat(val) / parseFloat(tasaBcv)).toFixed(2));
    }
  };

  const handleTasaChange = (val) => {
    setTasaBcv(val);
    if (montoBs && val && parseFloat(val) > 0) {
      setMontoDivisa((parseFloat(montoBs) / parseFloat(val)).toFixed(2));
    } else if (montoDivisa && val && parseFloat(val) > 0) {
      setMontoBs((parseFloat(montoDivisa) * parseFloat(val)).toFixed(2));
    }
  };

  const handleDivisaChange = (val) => {
    setMontoDivisa(val);
    if (val && tasaBcv && parseFloat(tasaBcv) > 0) {
      setMontoBs((parseFloat(val) * parseFloat(tasaBcv)).toFixed(2));
    }
  };

  const handleCambioFechaConsulta = (nuevaFecha) => {
    setFecha(nuevaFecha);
    const info = CurrencyService.getTasaParaFecha(moneda, nuevaFecha || getHoyISO());
    if (info.valor > 0) handleTasaChange(info.valor.toString());
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!medico.trim() || !especialidad.trim()) return;

    const numDivisa = parseFloat(montoDivisa) || 0;
    const numBs = parseFloat(montoBs) || 0;
    const numTasa = parseFloat(tasaBcv) || 0;
    const tieneCosto = numDivisa > 0 || numBs > 0;

    if (tieneCosto && numTasa > 0) {
      CurrencyService.setTasaManual(moneda, numTasa, fecha || getHoyISO());
    }

    const montoUsd =
      moneda === 'USD_BCV'
        ? numDivisa
        : numTasa > 0 && numBs > 0
          ? CurrencyService.convertFromVes(numBs, 'USD_BCV')
          : numDivisa;

    ConsultasStorageService.saveConsulta({
      medico: CatalogoService.normalizarTexto(medico),
      especialidad: CatalogoService.normalizarTexto(especialidad),
      telefono: telefono.trim(),
      fecha,
      hora,
      motivo: motivo.trim(),
      documentoRef: documentoRef || null,
      costo: tieneCosto ? numDivisa : null,
      moneda: tieneCosto ? moneda : null,
      montoUsd: tieneCosto ? Number(montoUsd.toFixed(2)) : null,
      montoVes: tieneCosto ? Number(numBs.toFixed(2)) : null,
      tasaAplicada: tieneCosto && numTasa > 0 ? numTasa : null,
      fechaTasa: fecha || getHoyISO(),
      fechaRegistroISO: new Date().toISOString()
    });

    setMedico('');
    setEspecialidad('');
    setTelefono('');
    setHora('');
    setMotivo('');
    setMontoBs('');
    setMontoDivisa('');
    setDocumentoRef(null);

    onConsultaAgregada();
    onClose();
  };

  return (
    <>
      <div
        data-tour-scope="manual-consultas"
        className="fixed inset-0 bg-stone-950/65 backdrop-blur-[1px] z-50 flex items-center justify-center p-4"
      >
        <div className="bg-white dark:bg-stone-800 w-full max-w-sm rounded-2xl p-5 shadow-xl border border-stone-200 dark:border-stone-700 transition-colors max-h-[90vh] overflow-y-auto no-scrollbar">
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <Stethoscope size={20} />
              <h3 className="text-lg font-bold text-stone-800 dark:text-stone-100">Nueva Cita / Médico</h3>
            </div>
            <button onClick={onClose} className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Acceso prioritario: Subir informe médico o comprobante PDF */}
            <div
              data-tour="modal-cons-pdf"
              className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/15 via-emerald-500/10 to-stone-900/40 border border-amber-500/45"
            >
              {documentoRef ? (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => DocumentScannerService.abrirPdfPorReferencia(documentoRef)}
                    className="flex items-center gap-2 text-left min-w-0 flex-1 group"
                  >
                    <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-500 shrink-0">
                      <FileText size={16} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 truncate group-hover:underline flex items-center gap-1">
                        {documentoRef.nombreArchivo} <ExternalLink size={11} />
                      </p>
                      <p className="text-[10px] text-stone-500 dark:text-stone-400">
                        PDF anexado ({documentoRef.paginas} pág.)
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={handleQuitarDocumento}
                    className="p-1.5 text-stone-400 hover:text-red-500 rounded-lg transition shrink-0"
                    title="Quitar informe adjunto"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEscanerOpen(true)}
                  className="w-full flex items-center gap-3 text-left group"
                >
                  <div className="p-2.5 rounded-xl bg-amber-500 text-stone-950 shadow-sm shrink-0 group-hover:scale-105 transition-transform">
                    <BrainCircuit size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-extrabold text-stone-800 dark:text-stone-100 block leading-tight">
                      Subir Informe PDF o Foto (Autocompletar)
                    </span>
                    <span className="text-[10px] text-stone-600 dark:text-stone-300 block mt-0.5 leading-snug">
                      Autocompleta médico, fecha y anexa el respaldo en PDF.
                    </span>
                  </div>
                  <FileUp size={16} className="text-amber-500 shrink-0" />
                </button>
              )}
            </div>

            <div data-tour="modal-cons-medico" className="space-y-3">
              <div className="relative" ref={medicoRef}>
                <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Nombre del Médico
                </label>
                <div className="relative">
                  <UserCheck className="absolute left-3 top-2.5 text-stone-400" size={16} />
                  <input
                    type="text"
                    placeholder="Ej. Dr. Roberto Mendoza"
                    value={medico}
                    onFocus={() => setMostrarMedicos(true)}
                    onChange={(e) => handleCambioMedico(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-stone-300 dark:border-stone-600 rounded-xl text-sm bg-transparent text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    required
                  />
                </div>
                {mostrarMedicos && perfilesFiltrados.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-600 rounded-xl shadow-lg z-50 max-h-36 overflow-y-auto no-scrollbar">
                    {perfilesFiltrados.map((perfil) => (
                      <button
                        key={perfil.key}
                        type="button"
                        onClick={() => handleSeleccionarPerfilMedico(perfil)}
                        className="w-full text-left px-3 py-2 text-xs text-stone-700 dark:text-stone-200 hover:bg-amber-50 dark:hover:bg-stone-700 transition border-b border-stone-100 dark:border-stone-700/70 last:border-0"
                      >
                        <span className="font-semibold">{perfil.medico}</span>{' '}
                        <span className="text-amber-600 dark:text-amber-400 font-medium">
                          ({perfil.especialidad})
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative" ref={especialidadRef}>
                <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Especialidad
                </label>
                <input
                  type="text"
                  placeholder="Ej. Cardiología"
                  value={especialidad}
                  onFocus={() => setMostrarEspecialidades(true)}
                  onChange={(e) => {
                    setEspecialidad(e.target.value);
                    setMostrarEspecialidades(true);
                  }}
                  className="w-full px-3 py-2 border border-stone-300 dark:border-stone-600 rounded-xl text-sm bg-transparent text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  required
                />
                {mostrarEspecialidades && especialidadesFiltradas.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-600 rounded-xl shadow-lg z-50 max-h-36 overflow-y-auto no-scrollbar">
                    {especialidadesFiltradas.map((esp, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setEspecialidad(esp);
                          setMostrarEspecialidades(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-stone-700 dark:text-stone-200 hover:bg-amber-50 dark:hover:bg-stone-700 transition border-b border-stone-100 dark:border-stone-700/70 last:border-0"
                      >
                        {esp}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div data-tour="modal-cons-fecha" className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Fecha de Consulta
                </label>
                <SelectorFechaTactil
                  value={fecha}
                  onChange={handleCambioFechaConsulta}
                  placeholder="Seleccionar"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Hora
                </label>
                <SelectorHoraTactil
                  value={hora}
                  onChange={setHora}
                  placeholder="Opcional"
                  permitirLimpiar={true}
                />
              </div>
            </div>

            {/* Bloque Unificado de Costo, Fecha y Tasa BCV */}
            <div data-tour="modal-cons-costo">
              <SelectorCostoBcv
                tipoMoneda={moneda}
                onTipoMonedaChange={handleTipoMonedaChange}
                fechaReferencia={fecha}
                ocultarSelectorFecha={true}
                montoBs={montoBs}
                onMontoBsChange={handleBsChange}
                tasaBcv={tasaBcv}
                onTasaBcvChange={handleTasaChange}
                montoDivisa={montoDivisa}
                onMontoDivisaChange={handleDivisaChange}
              />
            </div>

            <div data-tour="modal-cons-motivo" className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Teléfono
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 text-stone-400" size={16} />
                  <input
                    type="tel"
                    placeholder="Ej. +58 412..."
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-stone-300 dark:border-stone-600 rounded-xl text-sm bg-transparent text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Motivo
                </label>
                <textarea
                  rows="2"
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 dark:border-stone-600 rounded-xl text-sm bg-transparent text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
                ></textarea>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-stone-300 dark:border-stone-600 text-stone-700 dark:text-stone-300 rounded-xl text-sm font-medium hover:bg-stone-50 dark:hover:bg-stone-700 transition"
              >
                Cancelar
              </button>
              <button
                type="submit"
                data-tour="modal-cons-guardar"
                className="flex-1 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-stone-950 rounded-xl text-sm font-extrabold transition shadow-sm"
              >
                Guardar
              </button>
            </div>
          </form>
        </div>
      </div>

      <ModalEscanerPdf
        isOpen={isEscanerOpen}
        onClose={() => setIsEscanerOpen(false)}
        tituloSugerido={medico ? `Consulta_${medico}` : 'Informe_Consulta'}
        etiquetaContexto="Informe médico para autocompletar consulta"
        onPdfGenerado={handleDocumentoGenerado}
      />
    </>
  );
}