import { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Check,
  Edit2,
  X,
  Clock,
  Receipt,
  Bell,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Stethoscope,
  Lock,
  XCircle,
  BarChart3,
  Award,
  Maximize2,
  Minimize2,
  CheckCircle2,
  MessageSquarePlus,
  Send,
  Package
} from 'lucide-react';
import { StorageService } from '../../core/db/storage';
import { ConsultasStorageService } from '../../core/db/consultasStorage';
import { ExamenesStorageService } from '../../core/db/examenesStorage';
import { CatalogoService } from '../../core/db/catalogoService';
import { CurrencyService, getHoyISO } from '../../core/currency/currencyService';
import { AlarmService } from '../../core/alarms/alarmService';
import { InventarioService } from '../../core/inventory/inventarioService';
import { AdherenciaService, obtenerProgresoVigencia } from '../../core/db/adherenciaService';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import ModalDetalleGastos from './ModalDetalleGastos';

function calcularEstadisticaAcumulada(tratamiento) {
  const matriz = AdherenciaService.generarMatrizTratamiento(tratamiento);
  let verdes = 0;
  let amarillas = 0;
  let rojas = 0;
  let grises = 0;

  matriz.filas.forEach((f) => {
    f.celdas.forEach((c) => {
      if (c.estado === 'verde') verdes += 1;
      else if (c.estado === 'amarillo') amarillas += 1;
      else if (c.estado === 'rojo') rojas += 1;
      else if (c.estado === 'gris') grises += 1;
    });
  });

  const evaluadas = verdes + amarillas + rojas;
  const cumplidasEquivalentes = verdes + amarillas * 0.5;
  const porcentaje =
    evaluadas > 0 ? Math.round((cumplidasEquivalentes / evaluadas) * 100) : null;

  const diasTotales = matriz.vigencia?.diasTotales || null;
  const tomasPorDia = matriz.horas?.length || 0;
  const totalProgramadoTratamiento =
    diasTotales && tomasPorDia > 0 ? diasTotales * tomasPorDia : evaluadas + grises;

  return {
    verdes,
    amarillas,
    rojas,
    grises,
    evaluadas,
    totalProgramadoTratamiento,
    porcentaje
  };
}

export default function Dashboard({ usuario }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tratamientos, setTratamientos] = useState([]);
  const [consultas, setConsultas] = useState([]);
  const [examenes, setExamenes] = useState([]);

  const [tickAdherencia, setTickAdherencia] = useState(0);
  const [avisoTomaBloqueada, setAvisoTomaBloqueada] = useState(null);

  const [doctorActivoKey, setDoctorActivoKey] = useState(null);
  const [tratamientoEnfocadoId, setTratamientoEnfocadoId] = useState(null);
  const [estadisticaAbiertaId, setEstadisticaAbiertaId] = useState(null);

  const [indiceCarruselDoctores, setIndiceCarruselDoctores] = useState(0);
  const [indiceCarruselHijas, setIndiceCarruselHijas] = useState(0);
  const carruselDoctoresRef = useRef(null);
  const carruselHijasRef = useRef(null);

  const [notaRetrasoInline, setNotaRetrasoInline] = useState(null);

  // Carga síncrona desde el primer render para evitar parpadeo en 0,00
  const [tasas, setTasas] = useState(() => CurrencyService.getTasas());
  const [sincronizandoTasa, setSincronizandoTasa] = useState(false);
  const [mensajeTasa, setMensajeTasa] = useState(null);
  const [bcvExpandido, setBcvExpandido] = useState(false);
  const [editando, setEditando] = useState(null);
  const [valorTemp, setValorTemp] = useState('');
  const [isDetalleGastosOpen, setIsDetalleGastosOpen] = useState(false);

  useEffect(() => {
    const recargarTodo = () => {
      setTratamientos(StorageService.getTratamientos());
      setConsultas(ConsultasStorageService.getConsultas());
      setExamenes(ExamenesStorageService.getExamenes());
    };

    recargarTodo();
    window.addEventListener('meditracker:datos-actualizados', recargarTodo);
    window.addEventListener('meditracker:adherencia-actualizada', recargarTodo);

    if (CurrencyService.necesitaSincronizacionHoy('USD_BCV')) {
      CurrencyService.sincronizarTasas().then((res) => {
        if (res.ok) {
          setTasas(res.tasas);
        }
      });
    }

    return () => {
      window.removeEventListener('meditracker:datos-actualizados', recargarTodo);
      window.removeEventListener('meditracker:adherencia-actualizada', recargarTodo);
    };
  }, [usuario?.username]);

  useEffect(() => {
    const doctorQuery = searchParams.get('doctor');
    if (doctorQuery) {
      setDoctorActivoKey(doctorQuery);
      setTratamientoEnfocadoId(null);
      setEstadisticaAbiertaId(null);
      setNotaRetrasoInline(null);
      setIndiceCarruselHijas(0);
      setBcvExpandido(false);
      setEditando(null);

      const limpio = new URLSearchParams(searchParams);
      limpio.delete('doctor');
      setSearchParams(limpio, {
        replace: true,
        state: { ...location.state, doctorEnfocado: doctorQuery }
      });
      return;
    }

    if (location.state?.doctorEnfocado) {
      return;
    }

    setDoctorActivoKey(null);
    setTratamientoEnfocadoId(null);
    setEstadisticaAbiertaId(null);
    setNotaRetrasoInline(null);
    setIndiceCarruselDoctores(0);
    setIndiceCarruselHijas(0);
    setBcvExpandido(false);
    setEditando(null);
  }, [
    location.pathname,
    location.state?.resetTs,
    location.state?.focusTs,
    searchParams,
    setSearchParams,
    usuario?.username
  ]);

  useEffect(() => {
    const timer = setInterval(() => setTickAdherencia((n) => n + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  const handleSeleccionarDoctor = (docKey) => {
    setTratamientoEnfocadoId(null);
    setEstadisticaAbiertaId(null);
    setNotaRetrasoInline(null);
    setIndiceCarruselHijas(0);
    setBcvExpandido(false);
    setDoctorActivoKey((prev) => (prev === docKey ? null : docKey));
  };

  const handleSeleccionarTratamiento = (tratamientoId) => {
    setEstadisticaAbiertaId(null);
    setTratamientoEnfocadoId((prev) => (prev === tratamientoId ? null : tratamientoId));
  };

  const handleToggleToma = (tratamiento, hora, bloqueada = false, e = null) => {
    e?.stopPropagation();
    if (bloqueada) {
      setAvisoTomaBloqueada(`Disponible cerca de la hora programada (${hora})`);
      setTimeout(() => setAvisoTomaBloqueada(null), 3200);
      return;
    }

    const res = AdherenciaService.toggleToma(tratamiento.id, hora);
    if (res && !res.ok && res.bloqueada) {
      setAvisoTomaBloqueada(res.mensaje);
      setTimeout(() => setAvisoTomaBloqueada(null), 3200);
      return;
    }

    if (res?.ok && res.cumplida && !res.puntual) {
      const regActual = AdherenciaService.getRegistrosFecha(getHoyISO())[`${tratamiento.id}_${hora}`];
      setNotaRetrasoInline({
        tratamientoId: tratamiento.id,
        medicamento: tratamiento.medicamento,
        medico: tratamiento.medico,
        hora,
        texto: regActual?.notaContexto || ''
      });
    } else if (res?.ok && !res.cumplida && notaRetrasoInline?.tratamientoId === tratamiento.id) {
      setNotaRetrasoInline(null);
    }

    setTratamientos(StorageService.getTratamientos());
    setTickAdherencia((n) => n + 1);
  };

  const handleMarcarNoCumplida = (tratamientoId, hora, e = null) => {
    e?.stopPropagation();
    AdherenciaService.marcarNoCumplida(tratamientoId, hora);
    if (notaRetrasoInline?.tratamientoId === tratamientoId) {
      setNotaRetrasoInline(null);
    }
    setTratamientos(StorageService.getTratamientos());
    setTickAdherencia((n) => n + 1);
  };

  const handleGuardarNotaInline = (e) => {
    e.preventDefault();
    if (!notaRetrasoInline) return;
    const hoy = getHoyISO();
    AdherenciaService.guardarContextoToma(
      notaRetrasoInline.tratamientoId,
      notaRetrasoInline.hora,
      hoy,
      notaRetrasoInline.texto
    );

    if (notaRetrasoInline.texto.trim()) {
      StorageService.saveNotaBitacora({
        tratamientoId: notaRetrasoInline.tratamientoId,
        medicamento: notaRetrasoInline.medicamento,
        medico: notaRetrasoInline.medico,
        categoria: 'General',
        titulo: `Retraso toma ${notaRetrasoInline.hora} (${hoy})`,
        descripcion: notaRetrasoInline.texto.trim()
      });
    }

    setNotaRetrasoInline(null);
    setTickAdherencia((n) => n + 1);
  };

  const toggleEstadisticaOpcional = (tratamientoId) => {
    setEstadisticaAbiertaId((prev) => (prev === tratamientoId ? null : tratamientoId));
  };

  const handleScrollCarrusel = (ref, setIndice) => {
    const el = ref.current;
    if (!el) return;
    const anchoPaso = (el.firstElementChild?.clientWidth || 280) + 12;
    const idx = Math.round(el.scrollLeft / anchoPaso);
    setIndice(Math.max(0, idx));
  };

  const irASlide = (ref, idx, setIndice) => {
    const el = ref.current;
    if (!el) return;
    const anchoPaso = (el.firstElementChild?.clientWidth || 280) + 12;
    el.scrollTo({ left: idx * anchoPaso, behavior: 'smooth' });
    setIndice(idx);
  };

  const handleSincronizarTodas = async (e) => {
    e?.stopPropagation();
    setSincronizandoTasa(true);
    setMensajeTasa(null);
    const res = await CurrencyService.sincronizarTasas();
    setSincronizandoTasa(false);

    if (res.ok) {
      setTasas(res.tasas);
      setMensajeTasa({ tipo: 'exito', texto: res.mensaje });
    } else {
      setMensajeTasa({ tipo: 'error', texto: res.error });
    }
    setTimeout(() => setMensajeTasa(null), 4000);
  };

  const iniciarEdicion = (clave, valorActual) => {
    setEditando(clave);
    setValorTemp(valorActual > 0 ? valorActual.toString() : '');
  };

  const guardarEdicion = (e) => {
    e.preventDefault();
    if (!editando) return;

    const res = CurrencyService.setTasaManual(editando, valorTemp);
    if (res.ok) {
      setTasas(res.tasas);
      setMensajeTasa({ tipo: 'exito', texto: 'Tasa actualizada manualmente.' });
    } else {
      setMensajeTasa({ tipo: 'error', texto: res.error });
    }
    setEditando(null);
    setTimeout(() => setMensajeTasa(null), 2500);
  };

  const renderFilaTasaDetalle = (clave, config) => {
    const isEditing = editando === clave;

    const formatearFechaCorta = (isoString) => {
      if (!isoString) return null;
      const fechaObj = new Date(isoString);
      if (isNaN(fechaObj.getTime())) return null;
      return fechaObj.toLocaleDateString('es-VE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    };

    const vigenciaCorta = formatearFechaCorta(config.fechaVigencia);
    const capturaHora = config.fecha
      ? new Date(config.fecha).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        })
      : null;

    return (
      <div
        key={clave}
        className="flex items-center justify-between py-1.5 border-b border-stone-200 dark:border-stone-700/70 last:border-0 gap-2"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-stone-700 dark:text-stone-100">
              {config.label}
            </span>
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-stone-500 dark:text-stone-400 font-medium">
              {config.origen}
            </span>
          </div>
          <p className="text-[10px] text-stone-400 truncate">
            {vigenciaCorta ? `Valor BCV: ${vigenciaCorta}` : 'Sin fecha valor'}
            {capturaHora ? ` • Sync ${capturaHora}` : ''}
          </p>
        </div>

        {isEditing ? (
          <form onSubmit={guardarEdicion} className="flex items-center gap-1 shrink-0">
            <input
              type="number"
              step="any"
              min="0.0001"
              autoFocus
              value={valorTemp}
              onChange={(e) => setValorTemp(e.target.value)}
              className="w-24 px-2 py-1 bg-stone-50 dark:bg-stone-900 border border-emerald-400 dark:border-emerald-600 rounded text-xs font-semibold text-stone-800 dark:text-stone-100 focus:outline-none"
            />
            <button
              type="submit"
              className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700"
            >
              <Check size={13} />
            </button>
            <button
              type="button"
              onClick={() => setEditando(null)}
              className="p-1 bg-stone-200 dark:bg-stone-700 text-stone-600 dark:text-stone-200 rounded"
            >
              <X size={13} />
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
              Bs. {CurrencyService.formatTasa(config.valor)}
            </span>
            <button
              type="button"
              onClick={() => iniciarEdicion(clave, config.valor)}
              className="p-1 text-stone-400 hover:text-amber-500 dark:hover:text-amber-400 transition"
              title="Editar tasa manual"
            >
              <Edit2 size={13} />
            </button>
          </div>
        )}
      </div>
    );
  };

  void tickAdherencia;
  const evaluacionHoy = AdherenciaService.evaluarDia(tratamientos);
  const nombreMostrar = usuario?.nombre || 'Usuario';
  const hoyISO = getHoyISO();

  const tratamientosCompletados = useMemo(() => {
    return tratamientos
      .filter((t) => !t.esHistorialExpediente && t.modoTemporal !== 'historial')
      .map((t) => ({
        tratamiento: t,
        vigencia: obtenerProgresoVigencia(t, hoyISO)
      }))
      .filter((item) => item.vigencia.finalizado);
  }, [tratamientos, hoyISO]);

  const fichasDoctores = useMemo(() => {
    const mapa = new Map();

    const obtenerOCrearDoctor = (medicoRaw, especialidadRaw) => {
      const medicoNorm = CatalogoService.normalizarTexto(medicoRaw) || 'General / Sin Médico';
      const especialidadNorm = CatalogoService.normalizarTexto(especialidadRaw) || 'General';
      const key = `${medicoNorm.toLowerCase()}_${especialidadNorm.toLowerCase()}`;

      if (!mapa.has(key)) {
        mapa.set(key, {
          key,
          medico: medicoNorm,
          especialidad: especialidadNorm,
          itemsHoy: [],
          historialCount: 0,
          citas: [],
          examenesCount: 0,
          cumplidasHoy: 0,
          totalHoy: 0,
          alertasStockCount: 0
        });
      }
      return mapa.get(key);
    };

    evaluacionHoy.detallePorTratamiento.forEach((itemHoy) => {
      const doc = obtenerOCrearDoctor(
        itemHoy.tratamiento.medico,
        itemHoy.tratamiento.especialidad
      );
      const runway = InventarioService.calcularRunwayMedicamento(itemHoy.tratamiento, tasas);
      if (runway.tieneControlStock && (runway.esBajoStock || runway.agotado)) {
        doc.alertasStockCount += 1;
      }
      doc.itemsHoy.push({ ...itemHoy, runway });
      doc.cumplidasHoy += itemHoy.cumplidas;
      doc.totalHoy += itemHoy.total;
    });

    tratamientos.forEach((t) => {
      const vig = obtenerProgresoVigencia(t, hoyISO);
      if (vig.finalizado) {
        const doc = obtenerOCrearDoctor(t.medico, t.especialidad);
        doc.historialCount += 1;
      }
    });

    consultas.forEach((c) => {
      const doc = obtenerOCrearDoctor(c.medico, c.especialidad);
      doc.citas.push(c);
    });

    examenes.forEach((ex) => {
      const med = ex.esControlPropio ? 'Control Propio' : ex.medico;
      const esp = ex.esControlPropio ? 'Chequeo Preventivo' : ex.especialidad;
      const doc = obtenerOCrearDoctor(med, esp);
      doc.examenesCount += 1;
    });

    return Array.from(mapa.values())
      .filter(
        (doc) =>
          doc.itemsHoy.length > 0 ||
          doc.citas.length > 0 ||
          doc.examenesCount > 0 ||
          doc.historialCount > 0
      )
      .map((doc) => {
        const porcentajeHoy =
          doc.totalHoy > 0 ? Math.round((doc.cumplidasHoy / doc.totalHoy) * 100) : 100;
        const completadoHoy = doc.totalHoy > 0 && doc.cumplidasHoy === doc.totalHoy;

        const itemConAccion = doc.itemsHoy.find((i) => Boolean(i.tomaAccionable)) || null;
        const siguienteToma = itemConAccion
          ? {
              ...itemConAccion.tomaAccionable,
              tratamiento: itemConAccion.tratamiento
            }
          : null;

        const itemFutura =
          !siguienteToma
            ? doc.itemsHoy.find((i) => i.celdas.some((c) => c.estado === 'futura'))
            : null;
        const proximaFuturaHora = itemFutura
          ? itemFutura.celdas.find((c) => c.estado === 'futura')?.hora
          : null;

        return {
          ...doc,
          porcentajeHoy,
          completadoHoy,
          siguienteToma,
          proximaFuturaHora
        };
      });
  }, [tratamientos, consultas, examenes, evaluacionHoy, hoyISO, tasas]);

  const doctorSeleccionado = useMemo(
    () => fichasDoctores.find((d) => d.key === doctorActivoKey) || null,
    [fichasDoctores, doctorActivoKey]
  );

  const itemAmpliado = useMemo(() => {
    if (!doctorSeleccionado) return null;
    if (doctorSeleccionado.itemsHoy.length === 1) return doctorSeleccionado.itemsHoy[0];
    return (
      doctorSeleccionado.itemsHoy.find((i) => i.tratamiento.id === tratamientoEnfocadoId) || null
    );
  }, [doctorSeleccionado, tratamientoEnfocadoId]);

  const getEstiloCelda = (estado) => {
    switch (estado) {
      case 'cumplida':
        return {
          contenedor:
            'bg-emerald-50 dark:bg-emerald-950/45 border-emerald-400 dark:border-emerald-600/80 text-emerald-800 dark:text-emerald-300',
          etiqueta: 'A tiempo',
          icono: <Check size={12} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
        };
      case 'cumplida_tarde':
        return {
          contenedor:
            'bg-amber-50 dark:bg-amber-950/50 border-amber-400 dark:border-amber-600/80 text-amber-800 dark:text-amber-300',
          etiqueta: 'Con retraso',
          icono: <AlertCircle size={12} className="text-amber-500 shrink-0" />
        };
      case 'atrasada':
        return {
          contenedor:
            'bg-amber-100/85 dark:bg-amber-950/65 border-amber-400 dark:border-amber-500/80 text-amber-900 dark:text-amber-300',
          etiqueta: '+5m atrasada',
          icono: <AlertCircle size={12} className="text-amber-500 shrink-0" />
        };
      case 'no_cumplida':
        return {
          contenedor:
            'bg-red-50 dark:bg-red-950/50 border-red-400 dark:border-red-700/80 text-red-700 dark:text-red-300',
          etiqueta: 'Omitida',
          icono: <XCircle size={12} className="text-red-500 shrink-0" />
        };
      case 'siguiente':
        return {
          contenedor:
            'bg-orange-50 dark:bg-amber-900/35 border-amber-400 dark:border-amber-500/80 ring-1 ring-amber-400/40 text-amber-900 dark:text-amber-200',
          etiqueta: 'Ahora / Próxima',
          icono: <Clock size={12} className="text-amber-600 dark:text-amber-400 shrink-0" />
        };
      case 'futura':
        return {
          contenedor:
            'bg-stone-100/70 dark:bg-stone-900/60 border-stone-200 dark:border-stone-800 text-stone-400 dark:text-stone-500 opacity-65 cursor-not-allowed',
          etiqueta: 'En espera',
          icono: <Lock size={11} className="text-stone-400 dark:text-stone-500 shrink-0" />
        };
      default:
        return {
          contenedor:
            'bg-stone-50 dark:bg-stone-800/80 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300',
          etiqueta: 'Pendiente',
          icono: null
        };
    }
  };

  const renderTarjetaTratamientoAmpliada = (item, mostrarBotonReducir = false) => {
    const t = item.tratamiento;
    const runway = item.runway;
    const statsAbierta = estadisticaAbiertaId === t.id;
    const acumulada = statsAbierta ? calcularEstadisticaAcumulada(t) : null;
    const tieneNotaRetrasoActiva = notaRetrasoInline?.tratamientoId === t.id;

    return (
      <div
        key={t.id}
        className="animate-enfocar-carta w-full rounded-2xl border-2 border-amber-500/80 bg-white dark:bg-stone-900 shadow-xl overflow-hidden flex flex-col justify-between"
      >
        <div>
          <div
            className={`px-3.5 py-2 border-b-2 flex items-center justify-between gap-2 ${
              item.completadoHoy
                ? 'bg-emerald-600 border-emerald-700 text-white'
                : 'bg-stone-800 border-stone-700 text-stone-100'
            }`}
          >
            <div className="min-w-0">
              <span className="block text-[9px] font-black uppercase tracking-widest opacity-80 truncate">
                {item.vigencia?.diasTotales
                  ? `DÍA ${item.vigencia.diaActual} DE ${item.vigencia.diasTotales}`
                  : 'TRATAMIENTO ACTIVO'}
              </span>
              <h5 className="text-sm font-black truncate">{t.medicamento}</h5>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {runway?.tieneControlStock && (
                <span
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold inline-flex items-center gap-1 ${
                    runway.agotado || runway.esBajoStock
                      ? 'bg-red-500 text-white'
                      : 'bg-black/25 text-stone-100'
                  }`}
                >
                  <Package size={11} />
                  <span>
                    {runway.stockActual}
                    {runway.diasRestantes !== null ? ` (~${runway.diasRestantes}d)` : ''}
                  </span>
                </span>
              )}

              <button
                type="button"
                onClick={() => AlarmService.descargarAlarmasICS(t)}
                className="p-1.5 rounded-lg bg-black/25 hover:bg-black/40 transition"
                title={`Exportar alarmas (.ics) de ${t.medicamento}`}
              >
                <Bell size={14} />
              </button>

              {mostrarBotonReducir && (
                <button
                  type="button"
                  onClick={() => setTratamientoEnfocadoId(null)}
                  className="p-1.5 rounded-lg bg-amber-500 text-stone-950 hover:bg-amber-400 transition"
                  title="Volver a carrusel"
                >
                  <Minimize2 size={14} />
                </button>
              )}
            </div>
          </div>

          {statsAbierta && acumulada ? (
            <div className="animate-voltear-ficha p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-500">
                  Cumplimiento Acumulado
                </span>
                <span
                  className={`text-sm font-black ${
                    acumulada.porcentaje !== null
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-stone-400'
                  }`}
                >
                  {acumulada.porcentaje !== null ? `${acumulada.porcentaje}%` : 'Previo app'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                  <span className="text-sm font-black text-emerald-600 dark:text-emerald-400 block">
                    {acumulada.verdes}
                  </span>
                  <span className="text-[9px] font-bold text-stone-500 dark:text-stone-400">
                    A tiempo
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60">
                  <span className="text-sm font-black text-amber-600 dark:text-amber-400 block">
                    {acumulada.amarillas}
                  </span>
                  <span className="text-[9px] font-bold text-stone-500 dark:text-stone-400">
                    Retraso
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60">
                  <span className="text-sm font-black text-red-600 dark:text-red-400 block">
                    {acumulada.rojas}
                  </span>
                  <span className="text-[9px] font-bold text-stone-500 dark:text-stone-400">
                    Omitidas
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-stone-200 dark:border-stone-800">
                <span className="text-stone-500 dark:text-stone-400">Progreso total:</span>
                <span className="font-bold text-stone-800 dark:text-stone-200">
                  {acumulada.evaluadas} / {acumulada.totalProgramadoTratamiento} tomas
                  {acumulada.grises > 0 ? ` (${acumulada.grises} previas)` : ''}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/tratamientos?medico=${encodeURIComponent(
                      doctorSeleccionado.medico.toLowerCase()
                    )}&tab=dashboard`
                  )
                }
                className="w-full py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 font-extrabold text-[11px] hover:bg-amber-500/25 flex items-center justify-center gap-1 transition"
              >
                <span>Ver ciclos de 7 días</span>
                <ArrowRight size={12} />
              </button>
            </div>
          ) : (
            <div className="p-2.5 space-y-2 text-xs">
              <div className="flex items-center justify-between pb-1 border-b border-stone-200/80 dark:border-stone-800 gap-2">
                <span className="text-stone-500 dark:text-stone-400 truncate">
                  {t.dosis || t.frecuencia || 'Según indicación'}
                </span>
                <span
                  className={`font-black shrink-0 ${
                    item.completadoHoy
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {item.cumplidas}/{item.total} hoy
                </span>
              </div>

              {item.tomaAccionable && (
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/40 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[9px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
                      {item.tomaAccionable.estado === 'atrasada'
                        ? 'Dosis con retraso'
                        : 'Toma activa ahora'}
                    </span>
                    <span className="text-xs font-extrabold text-stone-800 dark:text-stone-100">
                      Hora: {item.tomaAccionable.hora}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleToggleToma(t, item.tomaAccionable.hora, false, e)}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold inline-flex items-center gap-1 shadow-xs active:scale-95 transition"
                    >
                      <CheckCircle2 size={13} />
                      <span>Confirmar</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleMarcarNoCumplida(t.id, item.tomaAccionable.hora, e)}
                      className="p-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-600 dark:text-red-400 transition"
                      title="Marcar como omitida"
                    >
                      <XCircle size={15} />
                    </button>
                  </div>
                </div>
              )}

              {tieneNotaRetrasoActiva && (
                <form
                  onSubmit={handleGuardarNotaInline}
                  className="animate-emerger-carta p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-400/70 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                      <MessageSquarePlus size={12} /> Toma en ámbar ({notaRetrasoInline.hora}) • ¿Nota breve?
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotaRetrasoInline(null)}
                      className="text-stone-400 hover:text-stone-600"
                    >
                      <X size={13} />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      placeholder="Ej. Estaba fuera de casa..."
                      value={notaRetrasoInline.texto}
                      onChange={(e) =>
                        setNotaRetrasoInline((prev) => ({ ...prev, texto: e.target.value }))
                      }
                      className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-white dark:bg-stone-900 border border-amber-300 dark:border-amber-700 text-[11px] text-stone-800 dark:text-stone-100 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0"
                    >
                      <Send size={11} />
                      <span>Guardar</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-1">
                {item.celdas.length === 0 ? (
                  <p className="text-[11px] text-stone-400 italic">
                    Sin horario fijo registrado.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    {item.celdas.map((celda) => {
                      const estilo = getEstiloCelda(celda.estado);
                      const esAmbarCumplida = celda.estado === 'cumplida_tarde';

                      return (
                        <button
                          key={celda.hora}
                          type="button"
                          aria-disabled={celda.bloqueada}
                          onClick={(e) => handleToggleToma(t, celda.hora, celda.bloqueada, e)}
                          className={`w-full min-h-[44px] p-2 rounded-xl border text-left transition ${
                            celda.bloqueada ? '' : 'active:scale-95'
                          } ${estilo.contenedor}`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-black">{celda.hora}</span>
                            {estilo.icono}
                          </div>
                          <div className="flex items-center justify-between gap-1 mt-0.5">
                            <span className="text-[10px] font-semibold truncate opacity-90">
                              {celda.estado === 'cumplida' || esAmbarCumplida
                                ? `${estilo.etiqueta} (${celda.horaReal})`
                                : estilo.etiqueta}
                            </span>
                            {esAmbarCumplida && (
                              <span
                                onClick={(ev) => {
                                  ev.stopPropagation();
                                  setNotaRetrasoInline({
                                    tratamientoId: t.id,
                                    medicamento: t.medicamento,
                                    medico: t.medico,
                                    hora: celda.hora,
                                    texto: celda.notaContexto || ''
                                  });
                                }}
                                className="text-[9px] underline font-extrabold shrink-0"
                              >
                                Nota
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="px-3.5 py-2 bg-stone-50 dark:bg-stone-950/70 border-t border-stone-200 dark:border-stone-800">
          <button
            type="button"
            onClick={() => toggleEstadisticaOpcional(t.id)}
            className="w-full flex items-center justify-center gap-1.5 text-[11px] font-extrabold text-stone-600 dark:text-stone-300 hover:text-amber-500 transition"
          >
            <BarChart3 size={13} className="text-amber-500" />
            <span>{statsAbierta ? 'Volver a tomas de hoy' : 'Ver cumplimiento'}</span>
          </button>
        </div>
      </div>
    );
  };

  const esUnicoDoctor = fichasDoctores.length === 1;
  const esUnicaHija = (doctorSeleccionado?.itemsHoy.length || 0) === 1;

  return (
    <div className="h-full min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
      {!doctorSeleccionado && (
        <>
          <div className="shrink-0 space-y-1.5">
            <div className="flex justify-between items-center gap-2">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg landscape:text-base font-bold text-stone-800 dark:text-stone-100 leading-tight transition-colors truncate">
                  Aquí y Ahora • {nombreMostrar}
                </h2>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                  Hoy: {evaluacionHoy.totalCumplidas} de {evaluacionHoy.totalProgramadas} dosis ({evaluacionHoy.porcentaje}%)
                </p>
              </div>
              <div className="bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50 px-2 py-1 rounded-xl flex items-center gap-1 text-[10px] font-bold shrink-0">
                <ShieldCheck size={13} /> Offline
              </div>
            </div>

            {/* Barra delgada de tasas BCV con lectura síncrona inmediata */}
            <div
              data-tour="bcv-bar"
              className="bg-white dark:bg-stone-800/90 rounded-xl border border-stone-200 dark:border-stone-700/70 shadow-xs overflow-hidden transition-colors"
            >
              <div
                onClick={() => setBcvExpandido((prev) => !prev)}
                className="px-3 py-1.5 landscape:py-1 flex items-center justify-between gap-2 cursor-pointer hover:bg-stone-50 dark:hover:bg-stone-800 transition"
              >
                <div className="flex items-center gap-2.5 min-w-0 overflow-x-auto no-scrollbar">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/50 text-[10px] font-extrabold tracking-wide shrink-0">
                    BCV
                  </span>

                  {Object.entries(tasas).map(([clave, config]) => {
                    const esEur = clave.includes('EUR');
                    return (
                      <div key={clave} className="flex items-center gap-1 text-xs shrink-0">
                        <span className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                          {esEur ? 'EUR:' : 'USD:'}
                        </span>
                        <span className="font-extrabold text-stone-800 dark:text-stone-100">
                          Bs. {CurrencyService.formatTasa(config.valor)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleSincronizarTodas}
                    disabled={sincronizandoTasa}
                    title="Sincronizar tasas BCV"
                    className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition disabled:opacity-50"
                  >
                    <RefreshCw size={13} className={sincronizandoTasa ? 'animate-spin' : ''} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsDetalleGastosOpen(true);
                    }}
                    title="Ver detalle administrativo de gastos"
                    className="p-1.5 rounded-lg bg-stone-100 dark:bg-stone-700/80 text-stone-600 dark:text-stone-300 hover:text-amber-500 transition"
                  >
                    <Receipt size={13} />
                  </button>
                  <span className="p-1 text-stone-400">
                    {bcvExpandido ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </span>
                </div>
              </div>

              {mensajeTasa && (
                <div
                  className={`px-3 py-1 text-[11px] font-medium text-center border-t border-stone-200 dark:border-stone-700/70 ${
                    mensajeTasa.tipo === 'exito'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {mensajeTasa.texto}
                </div>
              )}

              {bcvExpandido && (
                <div className="px-3 pb-2 pt-1 border-t border-stone-200 dark:border-stone-700/70 bg-stone-50/70 dark:bg-stone-900/60 space-y-1.5">
                  {Object.entries(tasas).map(([clave, config]) =>
                    renderFilaTasaDetalle(clave, config)
                  )}
                  <button
                    type="button"
                    onClick={() => setIsDetalleGastosOpen(true)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/40 rounded-lg text-[11px] font-bold transition"
                  >
                    <span className="flex items-center gap-1.5">
                      <Receipt size={13} />
                      Abrir resumen administrativo de gastos
                    </span>
                    <ArrowRight size={13} />
                  </button>
                </div>
              )}
            </div>

            {tratamientosCompletados.length > 0 && (
              <div className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-500/70 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 text-emerald-800 dark:text-emerald-300">
                  <Award size={15} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <p className="text-[11px] font-bold truncate">
                    Completado: {tratamientosCompletados.map((c) => c.tratamiento.medicamento).join(', ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/tratamientos?tab=dashboard&resumenFinal=${encodeURIComponent(
                        tratamientosCompletados[0].tratamiento.id
                      )}`
                    )
                  }
                  className="shrink-0 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-extrabold inline-flex items-center gap-1 transition"
                >
                  <span>Balance</span>
                  <ArrowRight size={11} />
                </button>
              </div>
            )}

            {notaRetrasoInline && (
              <form
                onSubmit={handleGuardarNotaInline}
                className="animate-emerger-carta p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-400/80 flex items-center gap-2"
              >
                <MessageSquarePlus size={15} className="text-amber-500 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  placeholder={`Nota retraso ${notaRetrasoInline.medicamento} (${notaRetrasoInline.hora})...`}
                  value={notaRetrasoInline.texto}
                  onChange={(e) =>
                    setNotaRetrasoInline((prev) => ({ ...prev, texto: e.target.value }))
                  }
                  className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-white dark:bg-stone-900 border border-amber-300 dark:border-amber-700 text-xs text-stone-800 dark:text-stone-100 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-stone-950 text-[11px] font-extrabold shrink-0"
                >
                  Guardar
                </button>
                <button
                  type="button"
                  onClick={() => setNotaRetrasoInline(null)}
                  className="p-1 text-stone-400 hover:text-stone-600 shrink-0"
                >
                  <X size={14} />
                </button>
              </form>
            )}
          </div>

          {/* Carrusel de Fichas Monopoly por Especialista centrado vertical y horizontalmente */}
          <section
            data-tour="dashboard-specialists"
            className="flex-1 min-h-0 flex flex-col justify-center gap-2"
          >
            <div className="shrink-0 flex items-center justify-between px-0.5">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-stone-800 dark:text-stone-100 truncate">
                  Especialistas • Tomas de Hoy
                </h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-stone-200/80 dark:bg-stone-800 text-[11px] font-extrabold text-stone-700 dark:text-stone-300 shrink-0">
                {fichasDoctores.length}
              </span>
            </div>

            {fichasDoctores.length === 0 ? (
              <div className="flex-1 flex items-center justify-center px-2">
                <div className="w-full max-w-sm bg-white dark:bg-stone-800/90 p-6 rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 text-center space-y-2.5 shadow-xs">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                    <Stethoscope size={24} />
                  </div>
                  <p className="text-xs font-medium text-stone-600 dark:text-stone-300">
                    Aún no tienes especialistas con tratamientos o citas activas en este perfil.
                  </p>
                  <Link
                    to="/tratamientos"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500/15 text-xs font-extrabold text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 transition"
                  >
                    <span>Registrar primer tratamiento</span>
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div
                  ref={carruselDoctoresRef}
                  onScroll={() =>
                    handleScrollCarrusel(carruselDoctoresRef, setIndiceCarruselDoctores)
                  }
                  className={`flex-1 min-h-0 max-h-[330px] landscape:max-h-[215px] flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar items-stretch ${
                    esUnicoDoctor ? 'justify-center px-1' : 'px-4'
                  }`}
                >
                  {fichasDoctores.map((doc) => (
                    <div
                      key={doc.key}
                      onClick={() => handleSeleccionarDoctor(doc.key)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') handleSeleccionarDoctor(doc.key);
                      }}
                      className={`snap-center shrink-0 h-full rounded-2xl border-2 border-stone-300 dark:border-stone-700/90 shadow-md hover:border-amber-500/70 text-left cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between overflow-hidden bg-white dark:bg-stone-900 ${
                        esUnicoDoctor
                          ? 'w-full max-w-sm'
                          : 'w-[82%] max-w-[300px] landscape:w-72'
                      }`}
                    >
                      <div className="w-full min-h-0 flex-1 flex flex-col">
                        <div
                          className={`shrink-0 px-3.5 py-2 landscape:py-1.5 text-center border-b-2 ${
                            doc.completadoHoy
                              ? 'bg-emerald-600 border-emerald-700 text-white'
                              : doc.totalHoy === 0
                                ? 'bg-stone-700 border-stone-600 text-stone-100'
                                : 'bg-amber-500 border-amber-600 text-stone-950'
                          }`}
                        >
                          <span className="block text-[9px] font-black uppercase tracking-widest opacity-85 truncate">
                            {doc.especialidad}
                          </span>
                          <h4 className="text-base landscape:text-sm font-black leading-tight truncate mt-0.5">
                            {doc.medico}
                          </h4>
                        </div>

                        <div className="p-3.5 landscape:p-2.5 flex-1 flex flex-col justify-between gap-2 text-xs overflow-hidden">
                          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-stone-200/80 dark:border-stone-800">
                            <span className="text-stone-500 dark:text-stone-400 font-medium truncate">
                              Dosis de Hoy
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {doc.alertasStockCount > 0 && (
                                <span
                                  title="Medicamento con stock bajo o agotado"
                                  className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-600 dark:text-red-400 text-[9px] font-extrabold inline-flex items-center gap-0.5"
                                >
                                  <Package size={10} />
                                  <span>{doc.alertasStockCount}</span>
                                </span>
                              )}
                              <span
                                className={`font-black text-sm ${
                                  doc.completadoHoy
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : doc.totalHoy > 0
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : 'text-stone-500 dark:text-stone-400'
                                }`}
                              >
                                {doc.totalHoy > 0
                                  ? `${doc.cumplidasHoy} / ${doc.totalHoy}`
                                  : 'Sin tomas'}
                              </span>
                            </div>
                          </div>

                          <div className="flex-1 flex flex-col justify-center">
                            {doc.siguienteToma ? (
                              <div className="p-2.5 landscape:p-2 rounded-xl bg-stone-50 dark:bg-stone-800/90 border border-amber-400/50 space-y-2">
                                <div className="flex items-center justify-between gap-1.5">
                                  <div className="min-w-0">
                                    <span
                                      className={`text-[9px] font-black uppercase tracking-wider block truncate ${
                                        doc.siguienteToma.estado === 'atrasada'
                                          ? 'text-amber-600 dark:text-amber-400'
                                          : 'text-emerald-600 dark:text-emerald-400'
                                      }`}
                                    >
                                      {doc.siguienteToma.estado === 'atrasada'
                                        ? `Atrasada • ${doc.siguienteToma.hora}`
                                        : `Toma ahora • ${doc.siguienteToma.hora}`}
                                    </span>
                                    <p className="text-xs font-extrabold text-stone-800 dark:text-stone-100 truncate">
                                      {doc.siguienteToma.tratamiento.medicamento}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(e) =>
                                      handleToggleToma(
                                        doc.siguienteToma.tratamiento,
                                        doc.siguienteToma.hora,
                                        false,
                                        e
                                      )
                                    }
                                    className="flex-1 py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold flex items-center justify-center gap-1 shadow-xs active:scale-95 transition"
                                  >
                                    <CheckCircle2 size={13} />
                                    <span>Tomar ahora</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) =>
                                      handleMarcarNoCumplida(
                                        doc.siguienteToma.tratamiento.id,
                                        doc.siguienteToma.hora,
                                        e
                                      )
                                    }
                                    className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-600 dark:text-red-400 transition shrink-0"
                                    title="Marcar omitida"
                                  >
                                    <XCircle size={15} />
                                  </button>
                                </div>
                              </div>
                            ) : doc.completadoHoy ? (
                              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-center">
                                <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-xs block truncate">
                                  ✓ Dosis de hoy completadas
                                </span>
                              </div>
                            ) : (
                              <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/70 text-center">
                                <span className="font-semibold text-stone-500 dark:text-stone-400 text-[11px] block truncate">
                                  {doc.proximaFuturaHora
                                    ? `Próxima toma a las ${doc.proximaFuturaHora}`
                                    : doc.itemsHoy.length > 0
                                      ? `${doc.itemsHoy.length} tratamiento(s) activo(s)`
                                      : doc.citas.length > 0
                                        ? `${doc.citas.length} consulta(s) registrada(s)`
                                        : doc.examenesCount > 0
                                          ? `${doc.examenesCount} examen(es) solicitado(s)`
                                          : `${doc.historialCount} tratamiento(s) en historial`}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 w-full px-3.5 py-2 landscape:py-1.5 bg-stone-50 dark:bg-stone-950/70 border-t border-stone-200 dark:border-stone-800 text-center">
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 truncate block">
                          Tocar ficha para desplegar
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {fichasDoctores.length > 1 && (
                  <div className="shrink-0 flex items-center justify-center gap-1.5 pt-0.5">
                    {fichasDoctores.map((doc, idx) => (
                      <button
                        key={doc.key}
                        type="button"
                        aria-label={`Ir a ${doc.medico}`}
                        onClick={() =>
                          irASlide(carruselDoctoresRef, idx, setIndiceCarruselDoctores)
                        }
                        className={`h-1.5 rounded-full transition-all ${
                          indiceCarruselDoctores === idx
                            ? 'w-5 bg-amber-500'
                            : 'w-1.5 bg-stone-300 dark:bg-stone-700'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}

      {doctorSeleccionado && (
        <section className="h-full min-h-0 flex flex-col justify-between gap-2 overflow-hidden">
          <div className="shrink-0 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleSeleccionarDoctor(doctorSeleccionado.key)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 landscape:py-1 rounded-xl bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:text-amber-500 text-xs font-extrabold transition"
            >
              <ArrowLeft size={14} />
              <span>Especialistas</span>
            </button>

            <span className="text-[11px] font-extrabold text-amber-600 dark:text-amber-400 truncate">
              Hoy: {doctorSeleccionado.cumplidasHoy}/{doctorSeleccionado.totalHoy} dosis
            </span>
          </div>

          {avisoTomaBloqueada && (
            <div className="shrink-0 px-3 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800 border border-amber-400/50 flex items-center gap-2 text-[11px] font-medium text-amber-800 dark:text-amber-300">
              <Lock size={13} className="shrink-0 text-amber-500" />
              <span className="truncate">{avisoTomaBloqueada}</span>
            </div>
          )}

          <div className="flex-1 min-h-0 overflow-hidden flex flex-col landscape:grid landscape:grid-cols-12 landscape:gap-3 landscape:items-center justify-center">
            <div className="shrink-0 landscape:col-span-5 flex flex-col items-center justify-center">
              <div
                onClick={() => handleSeleccionarDoctor(doctorSeleccionado.key)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ')
                    handleSeleccionarDoctor(doctorSeleccionado.key);
                }}
                className="animate-enfocar-carta w-full max-w-[300px] landscape:max-w-none rounded-2xl border-2 border-amber-500 ring-4 ring-amber-400/20 shadow-lg text-left overflow-hidden bg-white dark:bg-stone-900 cursor-pointer transition-transform active:scale-[0.99]"
              >
                <div
                  className={`px-3.5 py-2 landscape:py-1.5 text-center border-b-2 ${
                    doctorSeleccionado.completadoHoy
                      ? 'bg-emerald-600 border-emerald-700 text-white'
                      : doctorSeleccionado.totalHoy === 0
                        ? 'bg-stone-700 border-stone-600 text-stone-100'
                        : 'bg-amber-500 border-amber-600 text-stone-950'
                  }`}
                >
                  <span className="block text-[9px] font-black uppercase tracking-widest opacity-85 truncate">
                    {doctorSeleccionado.especialidad}
                  </span>
                  <h3 className="text-base landscape:text-sm font-black leading-tight truncate mt-0.5">
                    {doctorSeleccionado.medico}
                  </h3>
                </div>

                <div className="p-2.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500 dark:text-stone-400 font-medium">
                      Cumplimiento Hoy:
                    </span>
                    <span className="font-black text-amber-600 dark:text-amber-400">
                      {doctorSeleccionado.cumplidasHoy} / {doctorSeleccionado.totalHoy} tomas
                    </span>
                  </div>

                  {doctorSeleccionado.siguienteToma && (
                    <div className="hidden landscape:flex items-center justify-between gap-2 p-2 rounded-xl bg-stone-50 dark:bg-stone-800 border border-amber-500/40">
                      <div className="min-w-0">
                        <span className="text-[9px] font-black uppercase text-amber-500 block truncate">
                          Activa • {doctorSeleccionado.siguienteToma.hora}
                        </span>
                        <span className="text-[11px] font-bold text-stone-800 dark:text-stone-100 truncate block">
                          {doctorSeleccionado.siguienteToma.tratamiento.medicamento}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) =>
                          handleToggleToma(
                            doctorSeleccionado.siguienteToma.tratamiento,
                            doctorSeleccionado.siguienteToma.hora,
                            false,
                            e
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold shrink-0"
                      >
                        Tomar
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="animate-conector-t flex flex-col items-center landscape:hidden">
                <div className="w-0.5 h-3 bg-amber-500/80" />
                <div className="w-44 h-0.5 bg-amber-500/65 rounded-full" />
              </div>
            </div>

            <div className="flex-1 min-h-0 landscape:col-span-7 landscape:h-full flex flex-col justify-center overflow-y-auto no-scrollbar pt-1.5 landscape:pt-0">
              {doctorSeleccionado.itemsHoy.length === 0 ? (
                <div className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-700 text-center space-y-2 max-w-sm w-full mx-auto">
                  <p className="text-xs font-bold text-stone-700 dark:text-stone-200">
                    Sin tratamientos activos hoy
                  </p>
                  <p className="text-[11px] text-stone-400">
                    {doctorSeleccionado.historialCount > 0
                      ? `${doctorSeleccionado.historialCount} tratamiento(s) en expediente histórico`
                      : doctorSeleccionado.examenesCount > 0
                        ? `${doctorSeleccionado.examenesCount} orden(es) de examen asociadas`
                        : 'Consulta o seguimiento registrado.'}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    {doctorSeleccionado.historialCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/tratamientos?medico=${encodeURIComponent(
                              doctorSeleccionado.medico.toLowerCase()
                            )}&tab=dashboard`
                          )
                        }
                        className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold"
                      >
                        Ver Historial
                      </button>
                    )}
                    {doctorSeleccionado.citas.length > 0 && (
                      <button
                        type="button"
                        onClick={() => navigate('/consultas')}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold"
                      >
                        Ver Consultas
                      </button>
                    )}
                    {doctorSeleccionado.examenesCount > 0 && (
                      <button
                        type="button"
                        onClick={() => navigate('/examenes')}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-bold"
                      >
                        Ver Exámenes
                      </button>
                    )}
                  </div>
                </div>
              ) : !itemAmpliado ? (
                <div
                  key={`${doctorSeleccionado.key}_carrusel`}
                  className="animate-emerger-carta flex flex-col justify-center gap-2 h-full max-h-[255px]"
                >
                  <div
                    ref={carruselHijasRef}
                    onScroll={() =>
                      handleScrollCarrusel(carruselHijasRef, setIndiceCarruselHijas)
                    }
                    className={`flex-1 min-h-0 flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar items-stretch ${
                      esUnicaHija ? 'justify-center px-1' : 'px-4'
                    }`}
                  >
                    {doctorSeleccionado.itemsHoy.map((item) => {
                      const t = item.tratamiento;

                      return (
                        <div
                          key={t.id}
                          onClick={() => handleSeleccionarTratamiento(t.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ')
                              handleSeleccionarTratamiento(t.id);
                          }}
                          className={`snap-center shrink-0 h-full rounded-2xl border-2 border-stone-300 dark:border-stone-700 hover:border-amber-500 bg-white dark:bg-stone-900 shadow-md text-left cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between overflow-hidden ${
                            esUnicaHija ? 'w-full max-w-xs' : 'w-[78%] max-w-[270px]'
                          }`}
                        >
                          <div className="w-full min-w-0">
                            <div
                              className={`px-3 py-2 text-center border-b-2 ${
                                item.completadoHoy
                                  ? 'bg-emerald-600 border-emerald-700 text-white'
                                  : 'bg-stone-800 border-stone-700 text-stone-100'
                              }`}
                            >
                              <span className="block text-[8px] font-black uppercase tracking-wider opacity-80 truncate">
                                {item.vigencia?.diasTotales
                                  ? `DÍA ${item.vigencia.diaActual}/${item.vigencia.diasTotales}`
                                  : 'ACTIVO'}
                              </span>
                              <h5 className="text-xs font-black truncate mt-0.5">
                                {t.medicamento}
                              </h5>
                            </div>

                            <div className="p-2.5 space-y-2 text-[11px]">
                              <div className="flex items-center justify-between gap-1 pb-1.5 border-b border-stone-200/80 dark:border-stone-800">
                                <span className="text-stone-500 dark:text-stone-400">Hoy:</span>
                                <span
                                  className={`font-black ${
                                    item.completadoHoy
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-amber-600 dark:text-amber-400'
                                  }`}
                                >
                                  {item.cumplidas}/{item.total} tomas
                                </span>
                              </div>

                              {item.tomaAccionable ? (
                                <div className="space-y-1.5">
                                  <span
                                    className={`text-[10px] font-extrabold block truncate ${
                                      item.tomaAccionable.estado === 'atrasada'
                                        ? 'text-amber-600 dark:text-amber-400'
                                        : 'text-emerald-600 dark:text-emerald-400'
                                    }`}
                                  >
                                    {item.tomaAccionable.estado === 'atrasada'
                                      ? `Atrasada (${item.tomaAccionable.hora})`
                                      : `Toma activa (${item.tomaAccionable.hora})`}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) =>
                                      handleToggleToma(t, item.tomaAccionable.hora, false, e)
                                    }
                                    className="w-full py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold flex items-center justify-center gap-1 active:scale-95 transition"
                                  >
                                    <CheckCircle2 size={12} />
                                    <span>Confirmar toma</span>
                                  </button>
                                </div>
                              ) : item.completadoHoy ? (
                                <span className="font-extrabold text-emerald-600 dark:text-emerald-400 block truncate text-center py-2">
                                  ✓ Completado hoy
                                </span>
                              ) : (
                                <span className="text-stone-500 dark:text-stone-400 font-semibold block truncate text-center py-2">
                                  En espera de horario
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="w-full px-2 py-2 bg-stone-50 dark:bg-stone-950/70 border-t border-stone-200 dark:border-stone-800 flex items-center justify-center gap-1 text-[10px] font-black uppercase text-amber-600 dark:text-amber-400">
                            <Maximize2 size={11} />
                            <span className="truncate">Detalle del día</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {doctorSeleccionado.itemsHoy.length > 1 && (
                    <div className="shrink-0 flex items-center justify-center gap-1.5">
                      {doctorSeleccionado.itemsHoy.map((it, idx) => (
                        <button
                          key={it.tratamiento.id}
                          type="button"
                          aria-label={`Ver ${it.tratamiento.medicamento}`}
                          onClick={() =>
                            irASlide(carruselHijasRef, idx, setIndiceCarruselHijas)
                          }
                          className={`h-1.5 rounded-full transition-all ${
                            indiceCarruselHijas === idx
                              ? 'w-5 bg-amber-500'
                              : 'w-1.5 bg-stone-300 dark:bg-stone-700'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2 max-w-sm mx-auto w-full my-auto">
                  {doctorSeleccionado.itemsHoy.length > 1 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                      <button
                        type="button"
                        onClick={() => setTratamientoEnfocadoId(null)}
                        className="shrink-0 px-2.5 py-1 rounded-xl bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-200 text-[11px] font-extrabold inline-flex items-center gap-1"
                      >
                        <Minimize2 size={12} />
                        <span>Carrusel ({doctorSeleccionado.itemsHoy.length})</span>
                      </button>

                      {doctorSeleccionado.itemsHoy.map((it) => {
                        const activo = it.tratamiento.id === itemAmpliado.tratamiento.id;
                        return (
                          <button
                            key={it.tratamiento.id}
                            type="button"
                            onClick={() => setTratamientoEnfocadoId(it.tratamiento.id)}
                            className={`shrink-0 px-3 py-1 rounded-xl text-[11px] font-extrabold transition truncate max-w-[140px] ${
                              activo
                                ? 'bg-amber-500 text-stone-950 shadow-xs'
                                : 'bg-white dark:bg-stone-800/90 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700'
                            }`}
                          >
                            {it.tratamiento.medicamento}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {renderTarjetaTratamientoAmpliada(
                    itemAmpliado,
                    doctorSeleccionado.itemsHoy.length > 1
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      <ModalDetalleGastos
        isOpen={isDetalleGastosOpen}
        onClose={() => setIsDetalleGastosOpen(false)}
      />
    </div>
  );
}