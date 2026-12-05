import { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Pill,
  User,
  Stethoscope,
  Bell,
  AlertTriangle,
  FileText,
  FileUp,
  Trash2,
  ExternalLink,
  Banknote,
  ChevronDown,
  ChevronUp,
  Package,
  CalendarRange,
  BrainCircuit,
  CheckCircle2,
  XCircle,
  History,
  Sparkles,
  Link2
} from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import { CurrencyService, getHoyISO } from '../../core/currency/currencyService';
import { AlarmService } from '../../core/alarms/alarmService';
import { CatalogoService } from '../../core/db/catalogoService';
import { DocumentScannerService } from '../../core/documents/documentScannerService';
import {
  AdherenciaService,
  resolverInicioTratamientoISO,
  sumarDiasISO,
  diferenciaDiasISO
} from '../../core/db/adherenciaService';
import ModalEscanerPdf from '../shared/ModalEscanerPdf';
import { formatearFechaLargaVE } from '../shared/VistaVerificacionEscaneo';
import SelectorCostoBcv from '../shared/SelectorCostoBcv';
import SelectorHoraTactil from '../shared/SelectorHoraTactil';
import SelectorFechaTactil from '../shared/SelectorFechaTactil';

const OPCIONES_FRECUENCIA = [
  { value: '24', label: '1x día', desc: 'Cada 24h' },
  { value: '12', label: 'c/12h', desc: '2 tomas/día' },
  { value: '8', label: 'c/8h', desc: '3 tomas/día' },
  { value: '6', label: 'c/6h', desc: '4 tomas/día' },
  { value: '4', label: 'c/4h', desc: '6 tomas/día' },
  { value: '2', label: 'c/2h', desc: '12 tomas/día' },
  { value: '1', label: 'c/1h', desc: '24 tomas/día' },
  { value: '0.5', label: 'c/30m', desc: 'Cada 30 min' },
  { value: 'CUSTOM', label: 'Otra', desc: 'Personalizada' }
];

const INTERVALOS_PREDEFINIDOS = ['0.5', '1', '2', '4', '6', '8', '12', '24'];

const UNIDADES_STOCK = ['tabletas', 'cápsulas', 'ml', 'gotas', 'unidades'];

const PRESETS_DURACION = [
  { dias: 7, label: '7 días' },
  { dias: 10, label: '10 días' },
  { dias: 15, label: '15 días' },
  { dias: 30, label: '30 días' },
  { dias: null, label: 'Continuo' }
];

const MODOS_TEMPORALES = [
  { key: 'nuevo', label: 'Nuevo', desc: 'Inicia hoy o a futuro' },
  { key: 'en_curso', label: 'En curso', desc: 'Inició días atrás' },
  { key: 'historial', label: 'Historial', desc: 'Ya finalizado (Expediente)' }
];

export default function ModalNuevoTratamiento({
  isOpen,
  onClose,
  onTratamientoAgregado,
  tratamientoAEditar = null
}) {
  const [modoTemporal, setModoTemporal] = useState('nuevo');

  const [medicamento, setMedicamento] = useState('');
  const [dosis, setDosis] = useState('');
  const [frecuencia, setFrecuencia] = useState('');
  const [medico, setMedico] = useState('');
  const [especialidad, setEspecialidad] = useState('');

  const [fechaInicioISO, setFechaInicioISO] = useState(getHoyISO());
  const [fechaFinISO, setFechaFinISO] = useState('');

  const [stockAbierto, setStockAbierto] = useState(false);
  const [stockActual, setStockActual] = useState('');
  const [stockMinimo, setStockMinimo] = useState('3');
  const [unidadStock, setUnidadStock] = useState('tabletas');

  const [costoAbierto, setCostoAbierto] = useState(false);
  const [moneda, setMoneda] = useState('USD_BCV');
  const [fechaTasa, setFechaTasa] = useState(getHoyISO());
  const [montoBs, setMontoBs] = useState('');
  const [tasaBcv, setTasaBcv] = useState('');
  const [montoDivisa, setMontoDivisa] = useState('');

  const [documentoRef, setDocumentoRef] = useState(null);
  const [registrosVinculados, setRegistrosVinculados] = useState([]);
  const [tratamientosExtraIA, setTratamientosExtraIA] = useState([]);
  const [isEscanerOpen, setIsEscanerOpen] = useState(false);

  const [programarHorario, setProgramarHorario] = useState(false);
  const [horaInicio, setHoraInicio] = useState('08:00');
  const [intervaloSelect, setIntervaloSelect] = useState('8');
  const [intervaloPersonalizado, setIntervaloPersonalizado] = useState('3');
  const [diasSemana, setDiasSemana] = useState(['LU', 'MA', 'MI', 'JU', 'VI', 'SA', 'DO']);

  const [celdasRetroactivas, setCeldasRetroactivas] = useState({});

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
      setTratamientosExtraIA([]);
      setCeldasRetroactivas({});

      if (tratamientoAEditar) {
        const monedaGuardada = tratamientoAEditar.moneda === 'EUR_BCV' ? 'EUR_BCV' : 'USD_BCV';
        const fechaGuardada = tratamientoAEditar.fechaTasa?.slice(0, 10) || getHoyISO();
        const infoTasa = CurrencyService.getTasaParaFecha(monedaGuardada, fechaGuardada);

        const tieneCostoPrevio =
          (parseFloat(tratamientoAEditar.costo) || 0) > 0 ||
          (parseFloat(tratamientoAEditar.montoVes) || 0) > 0;

        const tieneStockPrevio =
          tratamientoAEditar.stockActual !== null &&
          tratamientoAEditar.stockActual !== undefined &&
          tratamientoAEditar.stockActual !== '';

        const inicioPrevio = resolverInicioTratamientoISO(tratamientoAEditar);

        setModoTemporal(tratamientoAEditar.modoTemporal || 'nuevo');
        setMedicamento(tratamientoAEditar.medicamento || '');
        setDosis(tratamientoAEditar.dosis || '');
        setFrecuencia(tratamientoAEditar.frecuencia || '');
        setMedico(CatalogoService.normalizarTexto(tratamientoAEditar.medico) || '');
        setEspecialidad(CatalogoService.normalizarTexto(tratamientoAEditar.especialidad) || '');

        setFechaInicioISO(inicioPrevio);
        setFechaFinISO(tratamientoAEditar.fechaFinISO || '');

        setStockAbierto(tieneStockPrevio);
        setStockActual(tieneStockPrevio ? String(tratamientoAEditar.stockActual) : '');
        setStockMinimo(
          tratamientoAEditar.stockMinimo !== null && tratamientoAEditar.stockMinimo !== undefined
            ? String(tratamientoAEditar.stockMinimo)
            : '3'
        );
        setUnidadStock(tratamientoAEditar.unidadStock || 'tabletas');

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
        setRegistrosVinculados(tratamientoAEditar.registrosVinculados || []);

        const tieneHorario = Boolean(
          tratamientoAEditar.horaInicio && tratamientoAEditar.intervaloHoras
        );
        setProgramarHorario(tieneHorario);
        setHoraInicio(tratamientoAEditar.horaInicio || '08:00');

        const intervStr = tratamientoAEditar.intervaloHoras
          ? String(tratamientoAEditar.intervaloHoras)
          : '8';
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

        setModoTemporal('nuevo');
        setMedicamento('');
        setDosis('');
        setFrecuencia('');
        setMedico('');
        setEspecialidad('');
        setFechaInicioISO(hoy);
        setFechaFinISO('');
        setStockAbierto(false);
        setStockActual('');
        setStockMinimo('3');
        setUnidadStock('tabletas');
        setCostoAbierto(false);
        setMoneda('USD_BCV');
        setFechaTasa(hoy);
        setTasaBcv(infoTasa.valor > 0 ? infoTasa.valor.toString() : '');
        setMontoBs('');
        setMontoDivisa('');
        setDocumentoRef(null);
        setRegistrosVinculados([]);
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
      if (especialidadRef.current && !especialidadRef.current.contains(e.target))
        setMostrarEspecialidades(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const intervaloEfectivo =
    intervaloSelect === 'CUSTOM'
      ? Math.min(24, Math.max(0.5, parseFloat(intervaloPersonalizado) || 1))
      : Number(intervaloSelect);

  const horasCalculadas = useMemo(() => {
    if (!programarHorario || modoTemporal === 'historial') return [];
    return AlarmService.calcularHorasToma(horaInicio, intervaloEfectivo);
  }, [programarHorario, modoTemporal, horaInicio, intervaloEfectivo]);

  const diasRetroactivosPrevios = useMemo(() => {
    if (tratamientoAEditar || modoTemporal !== 'en_curso') return [];
    return AdherenciaService.generarDiasRetroactivosPrevios(fechaInicioISO, diasSemana);
  }, [tratamientoAEditar, modoTemporal, fechaInicioISO, diasSemana]);

  if (!isOpen) return null;

  const aplicarDatosTratamientoIA = (item, fechaDocISO = null, medicoDoc = null, modoElegido = null) => {
    const hoy = getHoyISO();
    const modoFinal = modoElegido || modoTemporal || 'nuevo';
    const inicioBase = fechaDocISO || fechaInicioISO || hoy;

    if (!tratamientoAEditar && modoElegido) {
      setModoTemporal(modoElegido);
    }

    setMedicamento(item.medicamento || '');
    setDosis(item.dosis || '');
    setFrecuencia(
      [item.frecuencia, item.indicaciones].filter(Boolean).join(' • ') || ''
    );

    if (medicoDoc?.nombre) {
      setMedico(CatalogoService.normalizarTexto(medicoDoc.nombre));
    }
    if (medicoDoc?.especialidad) {
      setEspecialidad(CatalogoService.normalizarTexto(medicoDoc.especialidad));
    }

    if (fechaDocISO) {
      setFechaInicioISO(fechaDocISO);
    } else if (modoFinal === 'en_curso' && inicioBase >= hoy) {
      setFechaInicioISO(sumarDiasISO(hoy, -1));
    }

    if (item.duracion_dias && Number(item.duracion_dias) > 0) {
      setFechaFinISO(sumarDiasISO(inicioBase, Number(item.duracion_dias)));
    } else if (modoFinal === 'historial' && !fechaFinISO) {
      setFechaFinISO(hoy);
    }

    if (item.intervalo_horas && Number(item.intervalo_horas) > 0 && modoFinal !== 'historial') {
      setProgramarHorario(true);
      if (item.hora_inicio) {
        setHoraInicio(item.hora_inicio);
      }
      const intervStr = String(item.intervalo_horas);
      if (INTERVALOS_PREDEFINIDOS.includes(intervStr)) {
        setIntervaloSelect(intervStr);
      } else {
        setIntervaloSelect('CUSTOM');
        setIntervaloPersonalizado(intervStr);
      }
    } else if (modoFinal === 'historial') {
      setProgramarHorario(false);
    }
  };

  const handleDocumentoGenerado = (ref) => {
    setDocumentoRef(ref);
    const est = ref?.datosEstructurados;
    if (!est) return;

    const fechaDoc = est.fecha_documento?.valor_iso || null;
    const medicoDoc = est.medico || null;
    const modoElegido = est.modo_temporal || modoTemporal;

    if (Array.isArray(est.registros_vinculados) && est.registros_vinculados.length > 0) {
      setRegistrosVinculados(est.registros_vinculados);
    }

    if (medicoDoc?.nombre) {
      setMedico(CatalogoService.normalizarTexto(medicoDoc.nombre));
    }
    if (medicoDoc?.especialidad) {
      setEspecialidad(CatalogoService.normalizarTexto(medicoDoc.especialidad));
    }

    const listaMed = est.tratamientos_detectados || [];
    if (listaMed.length > 0) {
      aplicarDatosTratamientoIA(listaMed[0], fechaDoc, medicoDoc, modoElegido);
      if (listaMed.length > 1) {
        setTratamientosExtraIA(
          listaMed.slice(1).map((m) => ({
            ...m,
            fechaDocISO: fechaDoc,
            medicoDoc
          }))
        );
      }
    } else if (!tratamientoAEditar && est.modo_temporal) {
      setModoTemporal(est.modo_temporal);
    }
  };

  const handleCambiarModoTemporal = (nuevoModo) => {
    setModoTemporal(nuevoModo);
    const hoy = getHoyISO();
    if (nuevoModo === 'en_curso' && fechaInicioISO >= hoy) {
      setFechaInicioISO(sumarDiasISO(hoy, -1));
    } else if (nuevoModo === 'nuevo' && fechaInicioISO < hoy) {
      setFechaInicioISO(hoy);
    } else if (nuevoModo === 'historial') {
      setProgramarHorario(false);
      if (!fechaFinISO) {
        setFechaFinISO(hoy);
      }
    }
  };

  const handleAplicarPresetDuracion = (dias) => {
    if (!dias) {
      setFechaFinISO('');
      return;
    }
    const base = fechaInicioISO || getHoyISO();
    setFechaFinISO(sumarDiasISO(base, dias));
  };

  const handleCambioFechaInicio = (nuevaInicio) => {
    const inicioValido = nuevaInicio || getHoyISO();
    setFechaInicioISO(inicioValido);
    if (fechaFinISO && fechaFinISO < inicioValido) {
      setFechaFinISO(inicioValido);
    }
  };

  const duracionCalculada =
    fechaInicioISO && fechaFinISO ? diferenciaDiasISO(fechaInicioISO, fechaFinISO) : null;

  const toggleCeldaRetroactiva = (fechaISO, hora) => {
    const key = `${fechaISO}_${hora}`;
    setCeldasRetroactivas((prev) => {
      const actual = prev[key];
      const siguiente =
        !actual ? 'cumplida' : actual === 'cumplida' ? 'no_cumplida' : undefined;
      const copia = { ...prev };
      if (!siguiente) delete copia[key];
      else copia[key] = siguiente;
      return copia;
    });
  };

  const marcarTodoRetroactivoCumplido = () => {
    const nuevoMapa = {};
    diasRetroactivosPrevios.forEach((d) => {
      horasCalculadas.forEach((h) => {
        nuevoMapa[`${d.fechaISO}_${h}`] = 'cumplida';
      });
    });
    setCeldasRetroactivas(nuevoMapa);
  };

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
      prev.includes(diaKey)
        ? prev.length > 1
          ? prev.filter((d) => d !== diaKey)
          : prev
        : [...prev, diaKey]
    );
  };

  const formatearIntervaloLegible = (horas) => {
    if (horas === 0.5) return 'Cada 30 min';
    if (horas === 1) return 'Cada 1 hora';
    if (horas === 24) return '1 vez al día';
    return `Cada ${horas}h`;
  };

  const handleQuitarDocumento = async () => {
    if (documentoRef?.docId) {
      await DocumentScannerService.eliminarPdfPorReferencia(documentoRef.docId);
    }
    setDocumentoRef(null);
    setRegistrosVinculados([]);
    setTratamientosExtraIA([]);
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

    const horarioActivo = programarHorario && modoTemporal !== 'historial';

    const frecuenciaFinal =
      frecuencia.trim() ||
      (horarioActivo
        ? `${formatearIntervaloLegible(intervaloEfectivo)} (${AlarmService.formatearDias(diasSemana)})`
        : '');

    const tieneStockValido =
      stockActual !== '' && stockActual !== null && !isNaN(Number(stockActual));

    const inicioFinalISO = fechaInicioISO || getHoyISO();
    const finFinalISO = fechaFinISO && fechaFinISO >= inicioFinalISO ? fechaFinISO : null;
    const duracionFinal = finFinalISO ? diferenciaDiasISO(inicioFinalISO, finFinalISO) : null;

    const [y, m, d] = inicioFinalISO.split('-');
    const fechaInicioLegible = `${d}/${m}/${y.slice(-2)}`;

    const medicoNorm = CatalogoService.normalizarTexto(medico) || 'General / Sin Médico';
    const espNorm = CatalogoService.normalizarTexto(especialidad) || 'General';

    const datosTratamiento = {
      modoTemporal,
      esHistorialExpediente: modoTemporal === 'historial',
      retroactivoCerrado: modoTemporal === 'en_curso',
      medicamento: medicamento.trim(),
      dosis: dosis.trim(),
      frecuencia: frecuenciaFinal,
      medico: medicoNorm,
      especialidad: espNorm,
      documentoRef: documentoRef || null,
      registrosVinculados: registrosVinculados || [],
      stockActual: tieneStockValido ? Math.max(0, Number(stockActual)) : null,
      stockMinimo: tieneStockValido ? Math.max(0, Number(stockMinimo) || 0) : null,
      unidadStock: tieneStockValido ? unidadStock || 'tabletas' : null,
      costo: tieneCosto ? numDivisa : null,
      moneda: tieneCosto ? moneda : null,
      montoUsd: tieneCosto ? Number(montoUsd.toFixed(2)) : null,
      montoVes: tieneCosto ? Number(numBs.toFixed(2)) : null,
      tasaAplicada: tieneCosto && numTasa > 0 ? numTasa : null,
      fechaTasa: fechaTasa || getHoyISO(),
      horaInicio: horarioActivo ? horaInicio : null,
      intervaloHoras: horarioActivo ? intervaloEfectivo : null,
      diasSemana: horarioActivo ? diasSemana : [],
      horasCalculadas: horarioActivo ? horasCalculadas : [],
      fechaInicioISO: inicioFinalISO,
      fechaFinISO: finFinalISO,
      duracionDias: duracionFinal,
      fechaRegistroISO: tratamientoAEditar?.fechaRegistroISO || `${inicioFinalISO}T08:00:00.000Z`,
      fechaInicio: fechaInicioLegible
    };

    if (tratamientoAEditar) {
      StorageService.actualizarTratamiento(tratamientoAEditar.id, datosTratamiento);
    } else {
      const resGuardado = StorageService.saveTratamiento(datosTratamiento);
      if (
        resGuardado?.registroGuardado &&
        modoTemporal === 'en_curso' &&
        Object.keys(celdasRetroactivas).length > 0
      ) {
        AdherenciaService.aplicarLlenadoRetroactivoInicial(
          resGuardado.registroGuardado,
          celdasRetroactivas
        );
      }

      if (tratamientosExtraIA.length > 0) {
        tratamientosExtraIA.forEach((extra) => {
          const intervEx = Number(extra.intervalo_horas) || null;
          const horaEx = extra.hora_inicio || horaInicio || '08:00';
          const horasEx =
            intervEx && modoTemporal !== 'historial'
              ? AlarmService.calcularHorasToma(horaEx, intervEx)
              : [];
          const finExISO =
            extra.duracion_dias && Number(extra.duracion_dias) > 0
              ? sumarDiasISO(inicioFinalISO, Number(extra.duracion_dias))
              : finFinalISO;

          StorageService.saveTratamiento({
            modoTemporal,
            esHistorialExpediente: modoTemporal === 'historial',
            retroactivoCerrado: modoTemporal === 'en_curso',
            medicamento: extra.medicamento,
            dosis: extra.dosis || '',
            frecuencia:
              [extra.frecuencia, extra.indicaciones].filter(Boolean).join(' • ') || '',
            medico: medicoNorm,
            especialidad: espNorm,
            documentoRef: documentoRef || null,
            registrosVinculados: registrosVinculados || [],
            horaInicio: horasEx.length > 0 ? horaEx : null,
            intervaloHoras: horasEx.length > 0 ? intervEx : null,
            diasSemana: horasEx.length > 0 ? diasSemana : [],
            horasCalculadas: horasEx,
            fechaInicioISO: inicioFinalISO,
            fechaFinISO: finExISO,
            duracionDias: finExISO ? diferenciaDiasISO(inicioFinalISO, finExISO) : null,
            fechaRegistroISO: `${inicioFinalISO}T08:00:00.000Z`,
            fechaInicio: fechaInicioLegible
          });
        });
      }
    }

    onTratamientoAgregado();
    onClose();
  };

  const numDivisaPreview = parseFloat(montoDivisa) || 0;
  const simboloPreview = moneda === 'EUR_BCV' ? '€' : '$';
  const tieneStockPreview = stockActual !== '' && !isNaN(Number(stockActual));

  return (
    <>
      <div
        data-tour-scope="manual-tratamientos"
        onClick={onClose}
        className="fixed inset-0 bg-stone-950/75 backdrop-blur-[1px] z-50 flex items-end sm:items-center justify-center p-0 sm:p-3 landscape:items-center landscape:p-2"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white dark:bg-stone-900 w-full max-w-md landscape:max-w-3xl rounded-t-3xl sm:rounded-3xl shadow-2xl border-t sm:border border-stone-200 dark:border-stone-700/80 transition-colors max-h-[92dvh] landscape:max-h-[94dvh] flex flex-col overflow-hidden"
        >
          {/* CABECERA FIJA ANDROID */}
          <div className="shrink-0 px-4 py-3 landscape:py-2 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2 bg-stone-50/90 dark:bg-stone-900">
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 min-w-0">
              <div className="p-1.5 rounded-xl bg-amber-500/15">
                <Pill size={18} />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-black text-stone-800 dark:text-stone-100 leading-tight truncate">
                  {tratamientoAEditar ? 'Editar Tratamiento' : 'Nuevo Tratamiento'}
                </h3>
                <span className="text-[10px] text-stone-500 dark:text-stone-400 block truncate">
                  Completa la pauta o importa un récipe
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-stone-200/70 dark:bg-stone-800 text-stone-500 dark:text-stone-300 hover:text-stone-800 dark:hover:text-white transition shrink-0"
              aria-label="Cerrar"
            >
              <X size={18} />
            </button>
          </div>

          {/* CUERPO CON SCROLL INDEPENDIENTE */}
          <form
            id="form-nuevo-tratamiento"
            onSubmit={handleSubmit}
            className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-4 landscape:p-3 space-y-3"
          >
            <div className="space-y-3 landscape:grid landscape:grid-cols-12 landscape:gap-3 landscape:space-y-0">
              {/* COLUMNA IZQUIERDA EN LANDSCAPE: Identificación + Fechas */}
              <div className="space-y-3 landscape:col-span-6">
                {/* 1. ESCÁNER / RÉCIPE PDF */}
                <div
                  data-tour="modal-trat-pdf"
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
                          title="Quitar récipe adjunto"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                      {tratamientosExtraIA.length > 0 && (
                        <div className="p-2 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-[11px] text-emerald-300 space-y-1">
                          <p className="font-extrabold flex items-center gap-1">
                            <Sparkles size={12} /> +{tratamientosExtraIA.length} medicamento(s) extra:
                          </p>
                          <p className="text-[10px] opacity-90 truncate">
                            {tratamientosExtraIA.map((x) => x.medicamento).join(', ')}
                          </p>
                        </div>
                      )}

                      {registrosVinculados.length > 0 && (
                        <div className="p-2 rounded-xl bg-sky-950/40 border border-sky-500/40 text-[10px] text-sky-300 flex items-center gap-1.5">
                          <Link2 size={12} className="shrink-0" />
                          <span className="truncate">
                            Enlazado con {registrosVinculados.length} registro(s) de{' '}
                            {medico || 'esta especialista'}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEscanerOpen(true)}
                      className="w-full flex items-center gap-3 text-left group active:scale-[0.99] transition"
                    >
                      <div className="p-2.5 rounded-xl bg-amber-500 text-stone-950 shadow-sm shrink-0">
                        <BrainCircuit size={20} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-extrabold text-stone-800 dark:text-stone-100 block leading-tight">
                          Subir Récipe PDF o Foto
                        </span>
                        <span className="text-[10px] text-stone-600 dark:text-stone-300 block mt-0.5 leading-snug">
                          Autocompleta medicamentos y guarda respaldo PDF.
                        </span>
                      </div>
                      <FileUp size={16} className="text-amber-500 shrink-0" />
                    </button>
                  )}
                </div>

                {/* 2. SELECTOR DE MODO TEMPORAL */}
                {!tratamientoAEditar && (
                  <div
                    data-tour="modal-trat-modo"
                    className="p-2 rounded-2xl bg-stone-100 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700/80 space-y-1.5"
                  >
                    <div className="grid grid-cols-3 gap-1">
                      {MODOS_TEMPORALES.map((m) => {
                        const activo = modoTemporal === m.key;
                        return (
                          <button
                            key={m.key}
                            type="button"
                            onClick={() => handleCambiarModoTemporal(m.key)}
                            className={`py-2 px-1.5 rounded-xl text-[11px] font-extrabold transition text-center ${
                              activo
                                ? 'bg-amber-500 text-stone-950 shadow-xs'
                                : 'text-stone-600 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[10px] text-stone-500 dark:text-stone-400 text-center px-1">
                      {modoTemporal === 'nuevo' &&
                        'Inicia hoy o a futuro con seguimiento activo.'}
                      {modoTemporal === 'en_curso' &&
                        'Para récipes ya iniciados: marca tus tomas previas.'}
                      {modoTemporal === 'historial' &&
                        'Se archiva directo en Expediente sin alarmas.'}
                    </p>
                  </div>
                )}

                {tratamientoAEditar && tratamientoAEditar.horasCalculadas?.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/60 flex items-start gap-2 text-[11px] text-amber-800 dark:text-amber-300">
                    <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <p>
                      Si modificas el horario, recuerda <strong>eliminar las alarmas antiguas</strong> en tu reloj.
                    </p>
                  </div>
                )}

                {/* 3. Núcleo Clínico */}
                <div data-tour="modal-trat-medicamento" className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-300 mb-1">
                      Tratamiento / Medicamento *
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Vitamina C, Amoxicilina, Fisioterapia"
                      value={medicamento}
                      onChange={(e) => setMedicamento(e.target.value)}
                      className="w-full px-3 py-2.5 border border-stone-300 dark:border-stone-700 rounded-xl text-sm bg-stone-50/60 dark:bg-stone-800/70 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-300 mb-1">
                        Dosis / Aplicación
                      </label>
                      <input
                        type="text"
                        placeholder="Ej. 500 mg / 1 tab"
                        value={dosis}
                        onChange={(e) => setDosis(e.target.value)}
                        className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl text-xs bg-stone-50/60 dark:bg-stone-800/70 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-300 mb-1">
                        Indicaciones
                      </label>
                      <input
                        type="text"
                        placeholder="Ej. Con comidas"
                        value={frecuencia}
                        onChange={(e) => setFrecuencia(e.target.value)}
                        className="w-full px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl text-xs bg-stone-50/60 dark:bg-stone-800/70 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Vigencia en Calendario (Duración) */}
                <div
                  data-tour="modal-trat-duracion"
                  className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/70 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-stone-700 dark:text-stone-200">
                      <CalendarRange size={14} className="text-amber-500" />
                      <span>Duración</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-100/80 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
                      {duracionCalculada ? `${duracionCalculada} día(s)` : 'Uso continuo'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="min-w-0">
                      <label className="block text-[10px] font-semibold text-stone-500 dark:text-stone-400 mb-1 truncate">
                        Inicio ({formatearFechaLargaVE(fechaInicioISO)})
                      </label>
                      <SelectorFechaTactil
                        value={fechaInicioISO}
                        onChange={handleCambioFechaInicio}
                        permitirLimpiar={false}
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="block text-[10px] font-semibold text-stone-500 dark:text-stone-400 mb-1 truncate">
                        Fin {fechaFinISO ? `(${formatearFechaLargaVE(fechaFinISO)})` : ''}
                      </label>
                      <SelectorFechaTactil
                        value={fechaFinISO}
                        minDate={fechaInicioISO}
                        onChange={(val) => setFechaFinISO(val)}
                        placeholder="Continuo"
                        permitirLimpiar={true}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-5 gap-1">
                    {PRESETS_DURACION.map((preset) => {
                      const activo =
                        (preset.dias === null && !fechaFinISO) ||
                        (preset.dias !== null && duracionCalculada === preset.dias);

                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handleAplicarPresetDuracion(preset.dias)}
                          className={`py-1.5 px-1 rounded-lg text-[10px] font-extrabold transition truncate ${
                            activo
                              ? 'bg-amber-500 text-stone-950'
                              : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* COLUMNA DERECHA EN LANDSCAPE: Horarios + Médico + Opcionales */}
              <div className="space-y-3 landscape:col-span-6">
                {/* 5. Configurador Táctil de Horarios y Alarmas */}
                {modoTemporal !== 'historial' ? (
                  <div
                    data-tour="modal-trat-horario"
                    className="p-3 rounded-2xl bg-amber-50/50 dark:bg-stone-800/60 border border-amber-200/70 dark:border-stone-700/70 space-y-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => setProgramarHorario((prev) => !prev)}
                      className="w-full flex items-center justify-between text-left"
                    >
                      <span className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                        <Bell size={14} /> Programar Horario y Alarmas
                      </span>
                      <span
                        className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                          programarHorario
                            ? 'bg-amber-500 justify-end'
                            : 'bg-stone-300 dark:bg-stone-700 justify-start'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-xs" />
                      </span>
                    </button>

                    {programarHorario && (
                      <div className="space-y-2.5 pt-2 border-t border-amber-200/60 dark:border-stone-700">
                        <div>
                          <label className="block text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase mb-1">
                            {intervaloSelect === '24' ? 'Hora de toma diaria' : '1ra Toma / Sesión'}
                          </label>
                          <SelectorHoraTactil
                            value={horaInicio}
                            onChange={(nuevaHora) => setHoraInicio(nuevaHora)}
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">
                              Frecuencia
                            </span>
                            <span className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400">
                              {OPCIONES_FRECUENCIA.find((o) => o.value === intervaloSelect)?.desc}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {OPCIONES_FRECUENCIA.map((op) => {
                              const activo = intervaloSelect === op.value;
                              return (
                                <button
                                  key={op.value}
                                  type="button"
                                  onClick={() => setIntervaloSelect(op.value)}
                                  className={`py-1.5 px-2 rounded-xl text-[11px] font-extrabold transition ${
                                    activo
                                      ? 'bg-amber-500 text-stone-950 shadow-xs'
                                      : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700'
                                  }`}
                                >
                                  {op.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {intervaloSelect === 'CUSTOM' && (
                          <div className="flex items-center justify-between gap-2 bg-white dark:bg-stone-900 p-2 rounded-xl border border-amber-300/60 dark:border-stone-700">
                            <label className="text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                              Intervalo en horas (0.5 a 24):
                            </label>
                            <input
                              type="number"
                              step="0.5"
                              min="0.5"
                              max="24"
                              value={intervaloPersonalizado}
                              onChange={(e) => setIntervaloPersonalizado(e.target.value)}
                              className="w-20 px-2 py-1 border border-stone-300 dark:border-stone-600 rounded-lg text-xs font-bold text-center bg-stone-50 dark:bg-stone-800 text-stone-800 dark:text-stone-100"
                            />
                          </div>
                        )}

                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400 uppercase">
                              Días de aplicación
                            </span>
                            <div className="flex gap-1.5 text-[10px] font-extrabold">
                              <button
                                type="button"
                                onClick={() => setDiasSemana(['LU', 'MA', 'MI', 'JU', 'VI'])}
                                className="text-amber-600 dark:text-amber-400 hover:underline"
                              >
                                Lun-Vie
                              </button>
                              <span className="text-stone-400">•</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setDiasSemana(['LU', 'MA', 'MI', 'JU', 'VI', 'SA', 'DO'])
                                }
                                className="text-amber-600 dark:text-amber-400 hover:underline"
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
                                  className={`min-w-0 py-1.5 rounded-lg text-[10px] font-extrabold text-center transition ${
                                    activo
                                      ? 'bg-amber-500 text-stone-950'
                                      : 'bg-white dark:bg-stone-900 text-stone-500 dark:text-stone-400 border border-stone-200 dark:border-stone-700'
                                  }`}
                                >
                                  {dia.label.slice(0, 2)}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {horasCalculadas.length > 0 && (
                          <div className="bg-white dark:bg-stone-900 p-2 rounded-xl border border-stone-200 dark:border-stone-700">
                            <span className="text-[10px] text-stone-400 block mb-1">
                              Horas generadas ({horasCalculadas.length} toma
                              {horasCalculadas.length > 1 ? 's' : ''}/día):
                            </span>
                            <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto no-scrollbar">
                              {horasCalculadas.map((h) => (
                                <span
                                  key={h}
                                  className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 text-[11px] font-extrabold"
                                >
                                  {h}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {!tratamientoAEditar &&
                          modoTemporal === 'en_curso' &&
                          diasRetroactivosPrevios.length > 0 &&
                          horasCalculadas.length > 0 && (
                            <div className="p-2.5 rounded-xl bg-stone-950 border border-amber-500/50 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-extrabold uppercase tracking-wide text-amber-400">
                                  Tomas previas ({diasRetroactivosPrevios.length} día(s))
                                </span>
                                <button
                                  type="button"
                                  onClick={marcarTodoRetroactivoCumplido}
                                  className="text-[10px] font-bold text-emerald-400 hover:underline shrink-0"
                                >
                                  Marcar todo ✓
                                </button>
                              </div>
                              <div className="max-h-32 overflow-y-auto no-scrollbar space-y-1.5">
                                {diasRetroactivosPrevios.map((dia) => (
                                  <div
                                    key={dia.fechaISO}
                                    className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-stone-900 text-[10px]"
                                  >
                                    <span className="font-bold text-stone-200 shrink-0">
                                      Día {dia.diaNumero} ({formatearFechaLargaVE(dia.fechaISO)})
                                    </span>
                                    <div className="flex flex-wrap justify-end gap-1">
                                      {horasCalculadas.map((h) => {
                                        const estado = celdasRetroactivas[`${dia.fechaISO}_${h}`];
                                        return (
                                          <button
                                            key={h}
                                            type="button"
                                            onClick={() => toggleCeldaRetroactiva(dia.fechaISO, h)}
                                            className={`px-1.5 py-0.5 rounded font-bold inline-flex items-center gap-0.5 transition ${
                                              estado === 'cumplida'
                                                ? 'bg-emerald-600 text-white'
                                                : estado === 'no_cumplida'
                                                  ? 'bg-red-600 text-white'
                                                  : 'bg-stone-800 text-stone-300'
                                            }`}
                                          >
                                            <span>{h}</span>
                                            {estado === 'cumplida' && <CheckCircle2 size={10} />}
                                            {estado === 'no_cumplida' && <XCircle size={10} />}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-3 rounded-2xl bg-stone-100 dark:bg-stone-800/70 border border-stone-200 dark:border-stone-700 flex items-center gap-2 text-[11px] text-stone-600 dark:text-stone-300">
                    <History size={16} className="text-amber-500 shrink-0" />
                    <span>
                      Se guardará en <strong>Tratamientos → Archivo</strong> como antecedente finalizado.
                    </span>
                  </div>
                )}

                {/* 6. Médico Tratante */}
                <div
                  data-tour="modal-trat-medico"
                  className="p-3 rounded-2xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/70 space-y-2"
                >
                  <p className="text-[10px] font-extrabold text-stone-400 uppercase tracking-wider">
                    Médico Tratante
                  </p>
                  <div className="relative" ref={medicoRef}>
                    <div className="relative">
                      <User className="absolute left-3 top-2.5 text-stone-400" size={15} />
                      <input
                        type="text"
                        placeholder="Médico (Ej. Dr. Carlos Gómez)"
                        value={medico}
                        onFocus={() => setMostrarMedicos(true)}
                        onChange={(e) => handleCambioMedico(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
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
                        placeholder="Especialidad (Ej. Cardiología, Oftalmología)"
                        value={especialidad}
                        onFocus={() => setMostrarEspecialidades(true)}
                        onChange={(e) => {
                          setEspecialidad(e.target.value);
                          setMostrarEspecialidades(true);
                        }}
                        className="w-full pl-9 pr-3 py-2 border border-stone-300 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                    {mostrarEspecialidades && especialidadesFiltradas.length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-600 rounded-xl shadow-lg z-50 max-h-36 overflow-y-auto no-scrollbar">
                        {especialidadesFiltradas.map((e, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              setEspecialidad(e);
                              setMostrarEspecialidades(false);
                            }}
                            className="w-full text-left px-3 py-2 text-xs text-stone-700 dark:text-stone-200 hover:bg-amber-50 dark:hover:bg-stone-700 transition border-b border-stone-100 dark:border-stone-700/70 last:border-0"
                          >
                            {e}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* 7. Acordeón Opcional de Inventario / Stock */}
                {modoTemporal !== 'historial' && (
                  <div
                    data-tour="modal-trat-stock"
                    className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-stone-800/50 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setStockAbierto((prev) => !prev)}
                      className="w-full px-3 py-2.5 flex items-center justify-between text-left hover:bg-stone-100 dark:hover:bg-stone-800/70 transition"
                    >
                      <span className="flex items-center gap-2 text-xs font-bold text-stone-700 dark:text-stone-200">
                        <Package size={15} className="text-amber-500" />
                        <span>Control de Stock (Opcional)</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        {tieneStockPreview && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
                            {stockActual} {unidadStock}
                          </span>
                        )}
                        {stockAbierto ? (
                          <ChevronUp size={15} className="text-stone-400" />
                        ) : (
                          <ChevronDown size={15} className="text-stone-400" />
                        )}
                      </div>
                    </button>

                    {stockAbierto && (
                      <div className="px-3 pb-3 pt-2 border-t border-stone-200/70 dark:border-stone-700/70 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-semibold text-stone-500 dark:text-stone-400 mb-1">
                              Disponible
                            </label>
                            <input
                              type="number"
                              min="0"
                              placeholder="Ej. 30"
                              value={stockActual}
                              onChange={(e) => setStockActual(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs font-bold text-stone-800 dark:text-stone-100"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-stone-500 dark:text-stone-400 mb-1">
                              Alerta en
                            </label>
                            <input
                              type="number"
                              min="0"
                              placeholder="3"
                              value={stockMinimo}
                              onChange={(e) => setStockMinimo(e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 text-xs font-bold text-stone-800 dark:text-stone-100"
                            />
                          </div>
                        </div>

                        <div>
                          <span className="block text-[10px] font-semibold text-stone-500 dark:text-stone-400 mb-1">
                            Unidad
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {UNIDADES_STOCK.map((u) => (
                              <button
                                key={u}
                                type="button"
                                onClick={() => setUnidadStock(u)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition ${
                                  unidadStock === u
                                    ? 'bg-amber-500 text-stone-950'
                                    : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700'
                                }`}
                              >
                                {u}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 8. Acordeón Opcional de Costo y Tasa BCV */}
                <div
                  data-tour="modal-trat-costo"
                  className="rounded-2xl border border-emerald-200/80 dark:border-stone-700 bg-emerald-50/30 dark:bg-stone-800/50 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setCostoAbierto((prev) => !prev)}
                    className="w-full px-3 py-2.5 flex items-center justify-between text-left hover:bg-emerald-50/60 dark:hover:bg-stone-800/70 transition"
                  >
                    <span className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      <Banknote size={15} />
                      <span>Costo y Tasa BCV (Opcional)</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {numDivisaPreview > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold">
                          {simboloPreview} {numDivisaPreview.toFixed(2)}
                        </span>
                      )}
                      {costoAbierto ? (
                        <ChevronUp size={15} className="text-stone-400" />
                      ) : (
                        <ChevronDown size={15} className="text-stone-400" />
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
              </div>
            </div>
          </form>

          {/* PIE DE ACCIONES FIJO EN LA PARTE INFERIOR */}
          <div className="shrink-0 px-4 py-3 landscape:py-2 border-t border-stone-200 dark:border-stone-800 bg-stone-50/95 dark:bg-stone-900 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 landscape:py-2 px-4 border border-stone-300 dark:border-stone-700 text-stone-700 dark:text-stone-300 rounded-xl text-xs font-bold hover:bg-stone-100 dark:hover:bg-stone-800 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="form-nuevo-tratamiento"
              data-tour="modal-trat-guardar"
              className="flex-[1.4] py-2.5 landscape:py-2 px-4 bg-amber-500 hover:bg-amber-600 text-stone-950 rounded-xl text-xs font-black uppercase tracking-wide transition shadow-sm active:scale-[0.99]"
            >
              {tratamientoAEditar
                ? 'Actualizar'
                : tratamientosExtraIA.length > 0
                  ? `Guardar (${1 + tratamientosExtraIA.length})`
                  : modoTemporal === 'historial'
                    ? 'Archivar en Expediente'
                    : 'Guardar Tratamiento'}
            </button>
          </div>
        </div>
      </div>

      <ModalEscanerPdf
        isOpen={isEscanerOpen}
        onClose={() => setIsEscanerOpen(false)}
        tituloSugerido={medicamento || 'Recipe_Medico'}
        etiquetaContexto="Récipe para autocompletar tratamiento(s)"
        onPdfGenerado={handleDocumentoGenerado}
      />
    </>
  );
}