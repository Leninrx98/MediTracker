import { useState, useEffect, useRef } from 'react';
import {
  X,
  Pill,
  User,
  Stethoscope,
  Bell,
  AlertTriangle,
  FileText,
  Camera,
  Trash2,
  ExternalLink,
  Banknote,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import { CurrencyService, getHoyISO } from '../../core/currency/currencyService';
import { AlarmService } from '../../core/alarms/alarmService';
import { CatalogoService } from '../../core/db/catalogoService';
import { DocumentScannerService } from '../../core/documents/documentScannerService';
import ModalEscanerPdf from '../shared/ModalEscanerPdf';
import SelectorCostoBcv from '../shared/SelectorCostoBcv';
import SelectorHoraTactil from '../shared/SelectorHoraTactil';

const INTERVALOS_PREDEFINIDOS = ['0.5', '1', '2', '4', '6', '8', '12', '24'];

export default function ModalNuevoTratamiento({ isOpen, onClose, onTratamientoAgregado, tratamientoAEditar = null }) {
  const [medicamento, setMedicamento] = useState('');
  const [dosis, setDosis] = useState('');
  const [frecuencia, setFrecuencia] = useState('');
  const [medico, setMedico] = useState('');
  const [especialidad, setEspecialidad] = useState('');

  // Estados financieros con tasa histórica / diaria BCV (Acordeón Opcional)
  const [costoAbierto, setCostoAbierto] = useState(false);
  const [moneda, setMoneda] = useState('USD_BCV');
  const [fechaTasa, setFechaTasa] = useState(getHoyISO());
  const [montoBs, setMontoBs] = useState('');
  const [tasaBcv, setTasaBcv] = useState('');
  const [montoDivisa, setMontoDivisa] = useState('');

  // Referencia ligera al Récipe PDF anexado
  const [documentoRef, setDocumentoRef] = useState(null);
  const [isEscanerOpen, setIsEscanerOpen] = useState(false);

  // Estados de Horario y Alarmas
  const [programarHorario, setProgramarHorario] = useState(false);
  const [horaInicio, setHoraInicio] = useState('08:00');
  const [intervaloSelect, setIntervaloSelect] = useState('8');
  const [intervaloPersonalizado, setIntervaloPersonalizado] = useState('3');
  const [diasSemana, setDiasSemana] = useState(['LU', 'MA', 'MI', 'JU', 'VI', 'SA', 'DO']);

  // Directorio Vinculado Médico + Especialidad desde CatalogoService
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

      if (tratamientoAEditar) {
        const monedaGuardada = tratamientoAEditar.moneda === 'EUR_BCV' ? 'EUR_BCV' : 'USD_BCV';
        const fechaGuardada = tratamientoAEditar.fechaTasa?.slice(0, 10) || getHoyISO();
        const infoTasa = CurrencyService.getTasaParaFecha(monedaGuardada, fechaGuardada);

        const tieneCostoPrevio =
          (parseFloat(tratamientoAEditar.costo) || 0) > 0 ||
          (parseFloat(tratamientoAEditar.montoVes) || 0) > 0;

        setMedicamento(tratamientoAEditar.medicamento || '');
        setDosis(tratamientoAEditar.dosis || '');
        setFrecuencia(tratamientoAEditar.frecuencia || '');
        setMedico(CatalogoService.normalizarTexto(tratamientoAEditar.medico) || '');
        setEspecialidad(CatalogoService.normalizarTexto(tratamientoAEditar.especialidad) || '');

        setCostoAbierto(tieneCostoPrevio);
        setMoneda(monedaGuardada);
        setFechaTasa(fechaGuardada);
        setTasaBcv(
          tratamientoAEditar.tasaAplicada
            ? tratamientoAEditar.tasaAplicada.toString()
            : infoTasa.valor > 0
              ? infoTasa.valor.toString()
              : ''
        );
        setMontoBs(tratamientoAEditar.montoVes ? tratamientoAEditar.montoVes.toString() : '');
        setMontoDivisa(
          tratamientoAEditar.moneda === 'VES'
            ? tratamientoAEditar.montoUsd
              ? tratamientoAEditar.montoUsd.toString()
              : ''
            : tratamientoAEditar.costo
              ? tratamientoAEditar.costo.toString()
              : ''
        );

        setDocumentoRef(tratamientoAEditar.documentoRef || null);

        const tieneHorario = Boolean(tratamientoAEditar.horaInicio && tratamientoAEditar.intervaloHoras);
        setProgramarHorario(tieneHorario);
        setHoraInicio(tratamientoAEditar.horaInicio || '08:00');

        const intervStr = tratamientoAEditar.intervaloHoras ? String(tratamientoAEditar.intervaloHoras) : '8';
        if (INTERVALOS_PREDEFINIDOS.includes(intervStr)) {
          setIntervaloSelect(intervStr);
          setIntervaloPersonalizado('3');
        } else {
          setIntervaloSelect('CUSTOM');
          setIntervaloPersonalizado(intervStr);
        }

        setDiasSemana(
          Array.isArray(tratamientoAEditar.diasSemana) && tratamientoAEditar.diasSemana.length > 0
            ? tratamientoAEditar.diasSemana
            : ['LU', 'MA', 'MI', 'JU', 'VI', 'SA', 'DO']
        );
      } else {
        const hoy = getHoyISO();
        const infoTasa = CurrencyService.getTasaParaFecha('USD_BCV', hoy);

        setMedicamento('');
        setDosis('');
        setFrecuencia('');
        setMedico('');
        setEspecialidad('');
        setCostoAbierto(false);
        setMoneda('USD_BCV');
        setFechaTasa(hoy);
        setTasaBcv(infoTasa.valor > 0 ? infoTasa.valor.toString() : '');
        setMontoBs('');
        setMontoDivisa('');
        setDocumentoRef(null);
        setProgramarHorario(false);
        setHoraInicio('08:00');
        setIntervaloSelect('8');
        setIntervaloPersonalizado('3');
        setDiasSemana(['LU', 'MA', 'MI', 'JU', 'VI', 'SA', 'DO']);
      }
    }
  }, [isOpen, tratamientoAEditar]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (medicoRef.current && !medicoRef.current.contains(e.target)) setMostrarMedicos(false);
      if (especialidadRef.current && !especialidadRef.current.contains(e.target)) setMostrarEspecialidades(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isOpen) return null;

  const handleTipoMonedaChange = (nuevaMoneda) => {
    setMoneda(nuevaMoneda);
    const info = CurrencyService.getTasaParaFecha(nuevaMoneda, fechaTasa || getHoyISO());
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

  const toggleDia = (diaKey) => {
    setDiasSemana((prev) =>
      prev.includes(diaKey) ? (prev.length > 1 ? prev.filter((d) => d !== diaKey) : prev) : [...prev, diaKey]
    );
  };

  const intervaloEfectivo =
    intervaloSelect === 'CUSTOM'
      ? Math.min(24, Math.max(0.5, parseFloat(intervaloPersonalizado) || 1))
      : Number(intervaloSelect);

  const horasCalculadas = programarHorario ? AlarmService.calcularHorasToma(horaInicio, intervaloEfectivo) : [];

  const formatearIntervaloLegible = (horas) => {
    if (horas === 0.5) return 'Cada 30 min';
    if (horas === 1) return 'Cada 1 hora';
    return `Cada ${horas}h`;
  };

  const handleQuitarDocumento = async () => {
    if (documentoRef?.docId) {
      await DocumentScannerService.eliminarPdfPorReferencia(documentoRef.docId);
    }
    setDocumentoRef(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!medicamento.trim()) return;

    const numDivisa = parseFloat(montoDivisa) || 0;
    const numBs = parseFloat(montoBs) || 0;
    const numTasa = parseFloat(tasaBcv) || 0;
    const tieneCosto = numDivisa > 0 || numBs > 0;

    if (tieneCosto && numTasa > 0) {
      CurrencyService.setTasaManual(moneda, numTasa, fechaTasa || getHoyISO());
    }

    const montoUsd =
      moneda === 'USD_BCV'
        ? numDivisa
        : numTasa > 0 && numBs > 0
          ? CurrencyService.convertFromVes(numBs, 'USD_BCV')
          : numDivisa;

    const frecuenciaFinal =
      frecuencia.trim() ||
      (programarHorario ? `${formatearIntervaloLegible(intervaloEfectivo)} (${AlarmService.formatearDias(diasSemana)})` : '');

    const datosTratamiento = {
      medicamento: medicamento.trim(),
      dosis: dosis.trim(),
      frecuencia: frecuenciaFinal,
      medico: CatalogoService.normalizarTexto(medico) || 'General / Sin Médico',
      especialidad: CatalogoService.normalizarTexto(especialidad) || 'General',
      documentoRef: documentoRef || null,
      costo: tieneCosto ? numDivisa : null,
      moneda: tieneCosto ? moneda : null,
      montoUsd: tieneCosto ? Number(montoUsd.toFixed(2)) : null,
      montoVes: tieneCosto ? Number(numBs.toFixed(2)) : null,
      tasaAplicada: tieneCosto && numTasa > 0 ? numTasa : null,
      fechaTasa: fechaTasa || getHoyISO(),
      horaInicio: programarHorario ? horaInicio : null,
      intervaloHoras: programarHorario ? intervaloEfectivo : null,
      diasSemana: programarHorario ? diasSemana : [],
      horasCalculadas,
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

  const numDivisaPreview = parseFloat(montoDivisa) || 0;
  const simboloPreview = moneda === 'EUR_BCV' ? '€' : '$';

  return (
    <>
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

          {tratamientoAEditar && tratamientoAEditar.horasCalculadas?.length > 0 && (
            <div className="mb-3 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700/60 flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-300">
              <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <p>
                <strong>Aviso de Alarmas:</strong> Si modificas el horario, recuerda <strong>eliminar manualmente las alarmas antiguas</strong> en el calendario/reloj de tu teléfono antes de exportar las nuevas.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* 1. Núcleo Clínico Prioritario */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">
                Tratamiento / Medicamento / Terapia *
              </label>
              <input
                type="text"
                placeholder="Ej. Lágrimas artificiales, Tachipirín, Fisioterapia"
                value={medicamento}
                onChange={(e) => setMedicamento(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Dosis / Aplicación</label>
                <input
                  type="text"
                  placeholder="Ej. 1 gota por ojo"
                  value={dosis}
                  onChange={(e) => setDosis(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Indicaciones</label>
                <input
                  type="text"
                  placeholder="Ej. Con comidas"
                  value={frecuencia}
                  onChange={(e) => setFrecuencia(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Configurador de Horarios y Alarmas */}
            <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-gray-700/40 border border-blue-100 dark:border-gray-600 space-y-2.5">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-300">
                  <Bell size={14} /> Programar Horario y Alarmas
                </span>
                <input
                  type="checkbox"
                  checked={programarHorario}
                  onChange={(e) => setProgramarHorario(e.target.checked)}
                  className="w-4 h-4 accent-blue-600 rounded"
                />
              </label>

              {programarHorario && (
                <div className="space-y-2.5 pt-1 border-t border-blue-100 dark:border-gray-600">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-300 mb-1">
                        1ra Toma / Sesión
                      </label>
                      <SelectorHoraTactil
                        value={horaInicio}
                        onChange={(nuevaHora) => setHoraInicio(nuevaHora)}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-gray-600 dark:text-gray-300 mb-1">
                        Repetir Cada
                      </label>
                      <select
                        value={intervaloSelect}
                        onChange={(e) => setIntervaloSelect(e.target.value)}
                        className="w-full px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-xl text-xs bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
                      >
                        <option value="0.5">Cada 30 min</option>
                        <option value="1">Cada 1 hora</option>
                        <option value="2">Cada 2 horas</option>
                        <option value="4">Cada 4 horas</option>
                        <option value="6">Cada 6 horas</option>
                        <option value="8">Cada 8 horas</option>
                        <option value="12">Cada 12 horas</option>
                        <option value="24">1 vez al día (24h)</option>
                        <option value="CUSTOM">Personalizado...</option>
                      </select>
                    </div>
                  </div>

                  {intervaloSelect === 'CUSTOM' && (
                    <div className="flex items-center justify-between gap-2 bg-white dark:bg-gray-800 p-2 rounded-lg border border-blue-200 dark:border-gray-600">
                      <label className="text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                        Intervalo en horas (0.5 a 24):
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        max="24"
                        value={intervaloPersonalizado}
                        onChange={(e) => setIntervaloPersonalizado(e.target.value)}
                        className="w-20 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-xs font-bold text-center bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-100"
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] font-semibold text-gray-600 dark:text-gray-300">Días de aplicación</span>
                      <div className="flex gap-1.5 text-[10px] font-bold">
                        <button
                          type="button"
                          onClick={() => setDiasSemana(['LU', 'MA', 'MI', 'JU', 'VI'])}
                          className="text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Lun-Vie
                        </button>
                        <span className="text-gray-400">•</span>
                        <button
                          type="button"
                          onClick={() => setDiasSemana(['LU', 'MA', 'MI', 'JU', 'VI', 'SA', 'DO'])}
                          className="text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Todos
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {AlarmService.DIAS_SEMANA.map((dia) => {
                        const activo = diasSemana.includes(dia.key);
                        return (
                          <button
                            key={dia.key}
                            type="button"
                            onClick={() => toggleDia(dia.key)}
                            className={`py-1 rounded text-[10px] font-bold transition ${
                              activo
                                ? 'bg-blue-600 text-white'
                                : 'bg-white dark:bg-gray-800 text-gray-500 border border-gray-200 dark:border-gray-600'
                            }`}
                          >
                            {dia.label.slice(0, 2)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {horasCalculadas.length > 0 && (
                    <div className="bg-white dark:bg-gray-800 p-2 rounded-lg border border-blue-100 dark:border-gray-600">
                      <span className="text-[10px] text-gray-400 block mb-1">
                        Horas generadas ({horasCalculadas.length} toma{horasCalculadas.length > 1 ? 's' : ''}/día):
                      </span>
                      <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto no-scrollbar">
                        {horasCalculadas.map((h) => (
                          <span
                            key={h}
                            className="px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-[11px] font-bold"
                          >
                            {h}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 2. Contexto del Especialista ("Burbuja" Médico + Especialidad) */}
            <div className="border-t border-gray-100 dark:border-gray-700 pt-2">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Médico Tratante</p>
              <div className="space-y-2">
                <div className="relative" ref={medicoRef}>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 text-gray-400" size={16} />
                    <input
                      type="text"
                      placeholder="Médico (Ej. Dr. Carlos Gómez)"
                      value={medico}
                      onFocus={() => setMostrarMedicos(true)}
                      onChange={(e) => handleCambioMedico(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-xs bg-transparent text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                    <Stethoscope className="absolute left-3 top-2.5 text-gray-400" size={16} />
                    <input
                      type="text"
                      placeholder="Especialidad (Ej. Cardiología, Fisiatría)"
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

            {/* 3. Récipe / Orden Médica Escaneada (Referencia PDF Ligera) */}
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
                    title="Quitar récipe adjunto"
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
                  <span>Escanear / Anexar Récipe (PDF)</span>
                </button>
              )}
            </div>

            {/* 4. Acordeón Opcional de Costo y Tasa BCV (Desacoplado del flujo clínico) */}
            <div className="rounded-xl border border-emerald-200/80 dark:border-gray-600 bg-emerald-50/30 dark:bg-gray-700/30 overflow-hidden">
              <button
                type="button"
                onClick={() => setCostoAbierto((prev) => !prev)}
                className="w-full px-3 py-2.5 flex items-center justify-between text-left hover:bg-emerald-50/60 dark:hover:bg-gray-700/60 transition"
              >
                <span className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  <Banknote size={15} />
                  <span>Costo y Tasa BCV (Opcional)</span>
                </span>
                <div className="flex items-center gap-1.5">
                  {numDivisaPreview > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold">
                      {simboloPreview} {numDivisaPreview.toFixed(2)}
                    </span>
                  )}
                  {costoAbierto ? (
                    <ChevronUp size={15} className="text-gray-400" />
                  ) : (
                    <ChevronDown size={15} className="text-gray-400" />
                  )}
                </div>
              </button>

              {costoAbierto && (
                <div className="px-3 pb-3 pt-1">
                  <SelectorCostoBcv
                    tipoMoneda={moneda}
                    onTipoMonedaChange={handleTipoMonedaChange}
                    fechaReferencia={fechaTasa}
                    onFechaReferenciaChange={setFechaTasa}
                    montoBs={montoBs}
                    onMontoBsChange={handleBsChange}
                    tasaBcv={tasaBcv}
                    onTasaBcvChange={handleTasaChange}
                    montoDivisa={montoDivisa}
                    onMontoDivisaChange={handleDivisaChange}
                  />
                </div>
              )}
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

      <ModalEscanerPdf
        isOpen={isEscanerOpen}
        onClose={() => setIsEscanerOpen(false)}
        tituloSugerido={medicamento || 'Recipe_Medico'}
        etiquetaContexto={`Récipe para: ${medicamento || 'Tratamiento'}`}
        onPdfGenerado={(ref) => setDocumentoRef(ref)}
      />
    </>
  );
}