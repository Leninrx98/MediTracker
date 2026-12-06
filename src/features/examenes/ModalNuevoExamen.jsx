import { useState, useEffect, useRef } from 'react';
import {
  X,
  FileText,
  User,
  Stethoscope,
  Building2,
  MapPin,
  Trash2,
  ExternalLink,
  BrainCircuit,
  FileUp,
  Sparkles
} from 'lucide-react';
import { ExamenesStorageService } from '../../core/db/examenesStorage';
import { CurrencyService, getHoyISO } from '../../core/currency/currencyService';
import { CatalogoService } from '../../core/db/catalogoService';
import { DocumentScannerService } from '../../core/documents/documentScannerService';
import ModalEscanerPdf from '../shared/ModalEscanerPdf';
import SelectorCostoBcv from '../shared/SelectorCostoBcv';
import SelectorFechaTactil from '../shared/SelectorFechaTactil';
import SelectorHoraTactil from '../shared/SelectorHoraTactil';

export default function ModalNuevoExamen({ isOpen, onClose, onExamenAgregado, examenAEditar = null }) {
  const [estudio, setEstudio] = useState('');
  const [fecha, setFecha] = useState(getHoyISO());
  const [hora, setHora] = useState('');
  const [esControlPropio, setEsControlPropio] = useState(false);
  const [medico, setMedico] = useState('');
  const [especialidad, setEspecialidad] = useState('');
  const [centro, setCentro] = useState('');
  const [direccion, setDireccion] = useState('');

  // Estados financieros con tasa histórica / diaria BCV
  const [tipoMoneda, setTipoMoneda] = useState('USD_BCV');
  const [fechaTasa, setFechaTasa] = useState(getHoyISO());
  const [montoBs, setMontoBs] = useState('');
  const [tasaBcv, setTasaBcv] = useState('');
  const [montoUsd, setMontoUsd] = useState('');

  // Referencia ligera al PDF de la orden médica o resultado escaneado + Exámenes extra IA
  const [documentoRef, setDocumentoRef] = useState(null);
  const [examenesExtraIA, setExamenesExtraIA] = useState([]);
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
      setExamenesExtraIA([]);

      if (examenAEditar) {
        const esPropio =
          examenAEditar.esControlPropio ||
          examenAEditar.medico === 'Control Propio' ||
          examenAEditar.medico === 'Sin Indicar';

        const monedaGuardada = examenAEditar.tipoMoneda === 'EUR_BCV' ? 'EUR_BCV' : 'USD_BCV';
        const fechaGuardada = examenAEditar.fechaTasa?.slice(0, 10) || getHoyISO();
        const infoTasa = CurrencyService.getTasaParaFecha(monedaGuardada, fechaGuardada);

        setEstudio(examenAEditar.estudio || '');
        setFecha(examenAEditar.fecha || getHoyISO());
        setHora(examenAEditar.hora || '');
        setEsControlPropio(esPropio);
        setMedico(esPropio ? '' : CatalogoService.normalizarTexto(examenAEditar.medico) || '');
        setEspecialidad(esPropio ? '' : CatalogoService.normalizarTexto(examenAEditar.especialidad) || '');
        setCentro(examenAEditar.centro || '');
        setDireccion(examenAEditar.direccion || '');
        setTipoMoneda(monedaGuardada);
        setFechaTasa(fechaGuardada);
        setMontoBs(examenAEditar.montoBs ? examenAEditar.montoBs.toString() : '');
        setTasaBcv(
          examenAEditar.tasaBcv
            ? examenAEditar.tasaBcv.toString()
            : infoTasa.valor > 0
              ? infoTasa.valor.toString()
              : ''
        );
        setMontoUsd(examenAEditar.montoUsd ? examenAEditar.montoUsd.toString() : '');
        setDocumentoRef(examenAEditar.documentoRef || null);
      } else {
        const hoy = getHoyISO();
        const infoTasa = CurrencyService.getTasaParaFecha('USD_BCV', hoy);

        setEstudio('');
        setFecha(hoy);
        setHora('');
        setEsControlPropio(false);
        setMedico('');
        setEspecialidad('');
        setCentro('');
        setDireccion('');
        setTipoMoneda('USD_BCV');
        setFechaTasa(hoy);
        setMontoBs('');
        setTasaBcv(infoTasa.valor > 0 ? infoTasa.valor.toString() : '');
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

  const handleDocumentoGenerado = (ref) => {
    setDocumentoRef(ref);
    const est = ref?.datosEstructurados;
    if (!est) return;

    const medicoDoc = est.medico;
    if (medicoDoc?.nombre) {
      setEsControlPropio(false);
      setMedico(CatalogoService.normalizarTexto(medicoDoc.nombre));
    }
    if (medicoDoc?.especialidad) {
      setEspecialidad(CatalogoService.normalizarTexto(medicoDoc.especialidad));
    }
    if (est.fecha_documento?.valor_iso) {
      setFecha(est.fecha_documento.valor_iso);
      setFechaTasa(est.fecha_documento.valor_iso);
    }

    const listaEx = est.examenes_detectados || [];
    if (listaEx.length > 0) {
      const primero = listaEx[0];
      const nombreCompleto = primero.indicaciones
        ? `${primero.nombre_estudio} (${primero.indicaciones})`
        : primero.nombre_estudio;
      setEstudio(nombreCompleto || '');
      if (primero.centro_sugerido && !centro.trim()) {
        setCentro(primero.centro_sugerido);
      }
      if (listaEx.length > 1) {
        setExamenesExtraIA(listaEx.slice(1));
      }
    }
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

  const handleTipoMonedaChange = (nuevaMoneda) => {
    setTipoMoneda(nuevaMoneda);
    const info = CurrencyService.getTasaParaFecha(nuevaMoneda, fechaTasa || getHoyISO());
    if (info.valor > 0) {
      setTasaBcv(info.valor.toString());
      if (montoUsd && parseFloat(montoUsd) > 0) {
        setMontoBs((parseFloat(montoUsd) * info.valor).toFixed(2));
      } else if (montoBs && parseFloat(montoBs) > 0) {
        setMontoUsd((parseFloat(montoBs) / info.valor).toFixed(2));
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
    setExamenesExtraIA([]);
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

    const numUsd = parseFloat(montoUsd) || 0;
    const numBs = parseFloat(montoBs) || 0;
    const numTasa = parseFloat(tasaBcv) || 0;

    if ((numUsd > 0 || numBs > 0) && numTasa > 0) {
      CurrencyService.setTasaManual(tipoMoneda, numTasa, fechaTasa || getHoyISO());
    }

    const medicoFinal = esControlPropio
      ? 'Control Propio'
      : CatalogoService.normalizarTexto(medico) || 'Control Propio';

    const especialidadFinal =
      medicoFinal === 'Control Propio'
        ? 'Chequeo Preventivo'
        : CatalogoService.normalizarTexto(especialidad) || 'General';

    const datosExamen = {
      estudio: estudio.trim(),
      fecha: fecha || getHoyISO(),
      hora: hora || '',
      esControlPropio: medicoFinal === 'Control Propio',
      medico: medicoFinal,
      especialidad: especialidadFinal,
      centro: centro.trim() || 'Laboratorio / Centro Médico',
      direccion: direccion.trim(),
      documentoRef: documentoRef || null,
      tipoMoneda,
      fechaTasa: fechaTasa || getHoyISO(),
      montoBs: numBs,
      tasaBcv: numTasa,
      montoUsd: numUsd
    };

    if (examenAEditar) {
      ExamenesStorageService.actualizarExamen(examenAEditar.id, datosExamen);
    } else {
      ExamenesStorageService.saveExamen(datosExamen);

      if (examenesExtraIA.length > 0) {
        examenesExtraIA.forEach((ex) => {
          const nombreEx = ex.indicaciones
            ? `${ex.nombre_estudio} (${ex.indicaciones})`
            : ex.nombre_estudio;
          ExamenesStorageService.saveExamen({
            estudio: nombreEx,
            fecha: fecha || getHoyISO(),
            hora: hora || '',
            esControlPropio: medicoFinal === 'Control Propio',
            medico: medicoFinal,
            especialidad: especialidadFinal,
            centro: ex.centro_sugerido || centro.trim() || 'Laboratorio / Centro Médico',
            direccion: direccion.trim(),
            documentoRef: documentoRef || null,
            tipoMoneda,
            fechaTasa: fechaTasa || getHoyISO(),
            montoBs: 0,
            tasaBcv: numTasa,
            montoUsd: 0
          });
        });
      }
    }

    onExamenAgregado();
    onClose();
  };

  return (
    <>
      <div
        data-tour-scope="manual-examenes"
        className="fixed inset-0 bg-stone-950/65 backdrop-blur-[1px] z-50 flex items-center justify-center p-4"
      >
        <div className="bg-white dark:bg-stone-800 w-full max-w-sm rounded-2xl p-5 shadow-xl border border-stone-200 dark:border-stone-700 transition-colors max-h-[90vh] overflow-y-auto no-scrollbar">
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <FileText size={20} />
              <h3 className="text-lg font-bold text-stone-800 dark:text-stone-100">
                {examenAEditar ? 'Editar Examen' : 'Nuevo Examen / Estudio'}
              </h3>
            </div>
            <button onClick={onClose} className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* 1. ACCESO PRIORITARIO ARRIBA: ESCANEAR / SUBIR ORDEN MÉDICA */}
            <div
              data-tour="modal-exam-pdf"
              className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/15 via-emerald-500/10 to-stone-900/40 border border-amber-500/45 space-y-2"
            >
              {documentoRef ? (
                <div className="space-y-2">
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
                      title="Quitar documento adjunto"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  {examenesExtraIA.length > 0 && (
                    <div className="p-2 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-[11px] text-emerald-300 space-y-1">
                      <p className="font-extrabold flex items-center gap-1">
                        <Sparkles size={12} /> +{examenesExtraIA.length} examen(es) adicionales
                        detectados:
                      </p>
                      <p className="text-[10px] opacity-90 truncate">
                        {examenesExtraIA.map((x) => x.nombre_estudio).join(', ')}
                      </p>
                    </div>
                  )}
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
                      Subir Orden PDF o Foto (Autocompletar)
                    </span>
                    <span className="text-[10px] text-stone-600 dark:text-stone-300 block mt-0.5 leading-snug">
                      Extrae los estudios solicitados y guarda el respaldo en PDF.
                    </span>
                  </div>
                  <FileUp size={16} className="text-amber-500 shrink-0" />
                </button>
              )}
            </div>

            {/* Paso 1: Nombre del estudio y fecha/hora */}
            <div data-tour="modal-exam-estudio" className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Nombre del Estudio / Examen *
                </label>
                <input
                  type="text"
                  placeholder="Ej. Perfil 20, Radiografía, Hematología"
                  value={estudio}
                  onChange={(e) => setEstudio(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-300 dark:border-stone-600 rounded-xl text-sm bg-transparent text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <SelectorFechaTactil
                  label="Fecha de Cita / Estudio"
                  value={fecha}
                  onChange={(nuevaFecha) => {
                    const val = nuevaFecha || getHoyISO();
                    setFecha(val);
                    setFechaTasa(val);
                    const info = CurrencyService.getTasaParaFecha(tipoMoneda, val);
                    if (info.valor > 0) {
                      setTasaBcv(info.valor.toString());
                    }
                  }}
                  permitirLimpiar={false}
                  required
                />
                <SelectorHoraTactil
                  label="Hora (Opcional)"
                  value={hora}
                  onChange={setHora}
                  placeholder="Sin hora"
                  permitirLimpiar={true}
                />
              </div>
            </div>

            {/* Paso 2: Origen (Orden Médica / Control Propio) */}
            <div
              data-tour="modal-exam-origen"
              className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-700 space-y-2"
            >
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setEsControlPropio(false)}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition ${
                    !esControlPropio
                      ? 'bg-amber-500 text-stone-950 shadow-xs'
                      : 'bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-300'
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
                      : 'bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  Control Propio
                </button>
              </div>

              {esControlPropio ? (
                <p className="text-[11px] text-stone-500 dark:text-stone-400 px-1">
                  Examen realizado por iniciativa propia o chequeo preventivo previo a consulta.
                </p>
              ) : (
                <div className="space-y-2 pt-1">
                  <div className="relative" ref={medicoRef}>
                    <div className="relative">
                      <User className="absolute left-3 top-2.5 text-stone-400" size={15} />
                      <input
                        type="text"
                        placeholder="Médico que lo indicó (Ej. Jorno)"
                        value={medico}
                        onFocus={() => setMostrarMedicos(true)}
                        onChange={(e) => handleCambioMedico(e.target.value)}
                        className="w-full pl-9 pr-3 py-1.5 border border-stone-300 dark:border-stone-600 rounded-xl text-xs bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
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
                    <div className="relative">
                      <Stethoscope className="absolute left-3 top-2.5 text-stone-400" size={15} />
                      <input
                        type="text"
                        placeholder="Especialidad (Ej. Cardiología, Internista)"
                        value={especialidad}
                        onFocus={() => setMostrarEspecialidades(true)}
                        onChange={(e) => {
                          setEspecialidad(e.target.value);
                          setMostrarEspecialidades(true);
                        }}
                        className="w-full pl-9 pr-3 py-1.5 border border-stone-300 dark:border-stone-600 rounded-xl text-xs bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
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
              )}
            </div>

            {/* Paso 3 (Opcional): Laboratorio / Centro Médico y Dirección */}
            <div data-tour="modal-exam-centro" className="space-y-2">
              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Laboratorio / Centro Médico
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-2.5 text-stone-400" size={16} />
                  <input
                    type="text"
                    placeholder="Ej. Centro Médico Docente, Laboratorio X"
                    value={centro}
                    onChange={(e) => setCentro(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-stone-300 dark:border-stone-600 rounded-xl text-xs bg-transparent text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 dark:text-stone-400 mb-1">
                  Dirección / Ubicación
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-2.5 text-stone-400" size={16} />
                  <input
                    type="text"
                    placeholder="Ej. Av. Principal, San Bernardino"
                    value={direccion}
                    onChange={(e) => setDireccion(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-stone-300 dark:border-stone-600 rounded-xl text-xs bg-transparent text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            </div>

            {/* Paso 4 (Opcional): Costo y Tasa BCV */}
            <div data-tour="modal-exam-costo">
              <SelectorCostoBcv
                tipoMoneda={tipoMoneda}
                onTipoMonedaChange={handleTipoMonedaChange}
                fechaReferencia={fechaTasa}
                onFechaReferenciaChange={setFechaTasa}
                montoBs={montoBs}
                onMontoBsChange={handleBsChange}
                tasaBcv={tasaBcv}
                onTasaBcvChange={handleTasaChange}
                montoDivisa={montoUsd}
                onMontoDivisaChange={handleUsdChange}
              />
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
                data-tour="modal-exam-guardar"
                className="flex-1 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-stone-950 rounded-xl text-sm font-extrabold transition shadow-sm"
              >
                {examenAEditar
                  ? 'Actualizar'
                  : examenesExtraIA.length > 0
                    ? `Guardar (${1 + examenesExtraIA.length})`
                    : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <ModalEscanerPdf
        isOpen={isEscanerOpen}
        onClose={() => setIsEscanerOpen(false)}
        tituloSugerido={estudio || 'Orden_Estudio'}
        etiquetaContexto="Orden médica para autocompletar examen(es)"
        onPdfGenerado={handleDocumentoGenerado}
      />
    </>
  );
}