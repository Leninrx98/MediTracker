// Servicio Offline Multi-Perfil de Seguimiento, Tolerancia de 30 Minutos, Edición Libre de Celdas,
// Carga Retrospectiva ("En curso" / "Historial"), Descuento de Stock y Ejecución desde Notificaciones
import { AuthService } from '../auth/auth';
import { StorageService } from './storage';

const getStorageKeyForUser = (username) => {
  const userNorm = username ? username.toLowerCase().trim() : 'default';
  return `meditracker_adherencia_${userNorm}`;
};

const getStorageKey = () => {
  const user = AuthService.getCurrentUser();
  const username = user?.username ? user.username.toLowerCase().trim() : 'default';
  return getStorageKeyForUser(username);
};

const emitirCambioAdherencia = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('meditracker:adherencia-actualizada'));
  }
};

const DIAS_MAP = ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SA'];

// Ventana anticipada (45 min antes) para habilitar el botón de toma
const VENTANA_TOLERANCIA_MIN = 45;
// Tolerancia puntual (30 min después de la hora programada) antes de pasar a Amarillo
const TOLERANCIA_PUNTUAL_MIN = 30;

export const getHoyISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const parseISODate = (iso) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
};

const construirFechaHoraLocal = (fechaISO, hhmm) => {
  const base = parseISODate(fechaISO);
  if (!base || !hhmm || !hhmm.includes(':')) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m, 0, 0);
};

const calcularRetrasoMinutosExacto = (fechaISO, horaProgramada, fechaRef = new Date()) => {
  const fechaProg = construirFechaHoraLocal(fechaISO, horaProgramada);
  if (!fechaProg) return 0;
  const diffMs = fechaRef.getTime() - fechaProg.getTime();
  if (diffMs <= 0) return 0;
  return Math.floor(diffMs / 60000);
};

export const sumarDiasISO = (isoInicio, dias) => {
  const base = parseISODate(isoInicio) || new Date();
  const d = new Date(base);
  d.setDate(d.getDate() + Math.max(0, Number(dias) - 1));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const diferenciaDiasISO = (isoInicio, isoFin) => {
  const a = parseISODate(isoInicio);
  const b = parseISODate(isoFin);
  if (!a || !b) return null;
  const ms = b.setHours(0, 0, 0, 0) - a.setHours(0, 0, 0, 0);
  return Math.floor(ms / (1000 * 60 * 60 * 24)) + 1;
};

const getDiaKeyDeFecha = (dateObj) => DIAS_MAP[dateObj.getDay()];

const horaAMinutos = (hhmm) => {
  if (!hhmm || !hhmm.includes(':')) return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

const getHoraActualHHMM = () => {
  const d = new Date();
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
};

const esTomaFuturaBloqueada = (horaProgramada, fechaISO = getHoyISO()) => {
  if (fechaISO > getHoyISO()) return true;
  if (fechaISO < getHoyISO()) return false;
  const minToma = horaAMinutos(horaProgramada);
  const minAhora = horaAMinutos(getHoraActualHHMM());
  return minToma - VENTANA_TOLERANCIA_MIN > minAhora;
};

export const resolverInicioTratamientoISO = (tratamiento) => {
  if (tratamiento?.fechaInicioISO && /^\d{4}-\d{2}-\d{2}$/.test(tratamiento.fechaInicioISO)) {
    return tratamiento.fechaInicioISO;
  }
  if (tratamiento?.fechaRegistroISO) {
    const d = new Date(tratamiento.fechaRegistroISO);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
  }
  return getHoyISO();
};

// Determina desde qué fecha el tratamiento comenzó a ser monitoreado activamente en la app
export const resolverFechaAltaAppISO = (tratamiento) => {
  const inicioISO = resolverInicioTratamientoISO(tratamiento);

  if (tratamiento?.fechaAltaAppISO && /^\d{4}-\d{2}-\d{2}$/.test(tratamiento.fechaAltaAppISO)) {
    return tratamiento.fechaAltaAppISO < inicioISO ? inicioISO : tratamiento.fechaAltaAppISO;
  }

  if (tratamiento?.modoTemporal === 'nuevo') {
    return inicioISO;
  }

  if (tratamiento?.fechaRegistroISO) {
    const d = new Date(tratamiento.fechaRegistroISO);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const regISO = `${y}-${m}-${day}`;
      return regISO < inicioISO ? inicioISO : regISO;
    }
  }

  if (tratamiento?.modoTemporal === 'en_curso') {
    const hoy = getHoyISO();
    return hoy < inicioISO ? inicioISO : hoy;
  }

  return inicioISO;
};

// Garantiza que tratamientos diarios o periódicos siempre resuelvan sus horas programadas
export const resolverHorasTratamiento = (tratamiento) => {
  if (Array.isArray(tratamiento?.horasCalculadas) && tratamiento.horasCalculadas.length > 0) {
    return [...tratamiento.horasCalculadas].sort((a, b) => horaAMinutos(a) - horaAMinutos(b));
  }

  const horaBase =
    tratamiento?.horaInicio && /^\d{2}:\d{2}$/.test(tratamiento.horaInicio)
      ? tratamiento.horaInicio
      : '08:00';

  const intervalo = Number(tratamiento?.intervaloHoras);
  if (!Number.isNaN(intervalo) && intervalo > 0 && intervalo <= 24) {
    const tomasPorDia = Math.max(1, Math.floor(24 / intervalo));
    const [hIni, mIni] = horaBase.split(':').map(Number);
    const minBase = (hIni || 0) * 60 + (mIni || 0);
    const horas = [];
    for (let i = 0; i < tomasPorDia; i++) {
      const totalMin = (minBase + Math.round(i * intervalo * 60)) % (24 * 60);
      const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
      const mm = String(totalMin % 60).padStart(2, '0');
      horas.push(`${hh}:${mm}`);
    }
    return [...new Set(horas)].sort((a, b) => horaAMinutos(a) - horaAMinutos(b));
  }

  if (tratamiento?.horaInicio && /^\d{2}:\d{2}$/.test(tratamiento.horaInicio)) {
    return [tratamiento.horaInicio];
  }

  const frecTexto = String(tratamiento?.frecuencia || '');
  if (/\b(?:1\s*vez\s*al\s*d[ií]a|una\s*vez\s*al\s*d[ií]a|diario|cada\s*24)\b/i.test(frecTexto)) {
    return ['08:00'];
  }

  return [];
};

export const esTratamientoActivoEnFecha = (tratamiento, fechaISO = getHoyISO()) => {
  if (tratamiento?.modoTemporal === 'historial' || tratamiento?.esHistorialExpediente) {
    return false;
  }

  const inicioISO = resolverInicioTratamientoISO(tratamiento);
  if (fechaISO < inicioISO) return false;
  if (tratamiento?.fechaFinISO && fechaISO > tratamiento.fechaFinISO) return false;

  const dateObj = parseISODate(fechaISO);
  if (!dateObj) return false;
  const diaKey = getDiaKeyDeFecha(dateObj);
  if (
    Array.isArray(tratamiento.diasSemana) &&
    tratamiento.diasSemana.length > 0 &&
    !tratamiento.diasSemana.includes(diaKey)
  ) {
    return false;
  }
  return true;
};

export const obtenerProgresoVigencia = (tratamiento, fechaRefISO = getHoyISO()) => {
  const inicioISO = resolverInicioTratamientoISO(tratamiento);
  const finISO = tratamiento?.fechaFinISO || null;
  const diaActual = Math.max(1, diferenciaDiasISO(inicioISO, fechaRefISO) || 1);
  const diasTotales = finISO ? Math.max(1, diferenciaDiasISO(inicioISO, finISO) || 1) : null;
  const finalizado =
    tratamiento?.modoTemporal === 'historial' ||
    Boolean(tratamiento?.esHistorialExpediente) ||
    Boolean(finISO && fechaRefISO > finISO);
  const porcentajeTiempo = diasTotales
    ? Math.min(100, Math.round((Math.min(diaActual, diasTotales) / diasTotales) * 100))
    : null;

  return {
    inicioISO,
    finISO,
    diaActual: diasTotales ? Math.min(diaActual, diasTotales) : diaActual,
    diasTotales,
    finalizado,
    porcentajeTiempo
  };
};

const determinarPuntualidadRegistro = (reg, fechaISO, horaProgramada) => {
  if (reg?.estadoManual === 'verde') return true;
  if (reg?.estadoManual === 'amarillo') return false;
  if (typeof reg?.retrasoMin === 'number') {
    return reg.retrasoMin <= TOLERANCIA_PUNTUAL_MIN;
  }
  if (reg?.puntual !== undefined) {
    return Boolean(reg.puntual);
  }
  if (reg?.horaReal) {
    return calcularRetrasoMinutosExacto(fechaISO, horaProgramada, construirFechaHoraLocal(fechaISO, reg.horaReal) || new Date()) <= TOLERANCIA_PUNTUAL_MIN;
  }
  return true;
};

export const AdherenciaService = {
  getHoyISO,
  VENTANA_TOLERANCIA_MIN,
  TOLERANCIA_PUNTUAL_MIN,
  resolverFechaAltaAppISO,
  resolverHorasTratamiento,

  esTomaBloqueada: (horaProgramada, fechaISO = getHoyISO()) =>
    esTomaFuturaBloqueada(horaProgramada, fechaISO),

  getTodoHistorial: () => {
    try {
      const raw = localStorage.getItem(getStorageKey());
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  setTodoHistorial: (data) => {
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify(data || {}));
    } catch (err) {
      console.error('Error guardando adherencia:', err);
    }
  },

  getRegistrosFecha: (fechaISO = getHoyISO()) => {
    const todo = AdherenciaService.getTodoHistorial();
    return todo[fechaISO] || {};
  },

  // Lista los días previos aplicables (< hoyISO) cuando se registra un tratamiento "En curso"
  generarDiasRetroactivosPrevios: (fechaInicioISO, diasSemana = []) => {
    const hoyISO = getHoyISO();
    if (!fechaInicioISO || fechaInicioISO >= hoyISO) return [];

    const inicioDate = parseISODate(fechaInicioISO);
    const hoyDate = parseISODate(hoyISO);
    if (!inicioDate || !hoyDate) return [];

    const dias = [];
    const cursor = new Date(inicioDate);
    cursor.setHours(0, 0, 0, 0);
    const limite = new Date(hoyDate);
    limite.setHours(0, 0, 0, 0);

    let numDia = 1;
    while (cursor < limite) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      const iso = `${y}-${m}-${d}`;
      const diaKey = getDiaKeyDeFecha(cursor);
      const aplica =
        !Array.isArray(diasSemana) || diasSemana.length === 0 || diasSemana.includes(diaKey);

      if (aplica) {
        dias.push({
          diaNumero: numDia,
          fechaISO: iso,
          fechaCorta: cursor.toLocaleDateString('es-VE', {
            weekday: 'short',
            day: '2-digit',
            month: 'short'
          })
        });
      }
      numDia++;
      cursor.setDate(cursor.getDate() + 1);
    }

    return dias;
  },

  // Calcula todas las dosis transcurridas entre fechaInicioISO/horaInicio y el momento actual de registro (Ticket B.1)
  calcularDosisTranscurridasPrevias: (tratamiento, fechaCorteDate = new Date()) => {
    const inicioISO = resolverInicioTratamientoISO(tratamiento);
    const horasOrdenadas = resolverHorasTratamiento(tratamiento);
    if (!inicioISO || horasOrdenadas.length === 0) {
      return { totalDosis: 0, dosis: [], diasAgrupados: [] };
    }

    const hoyISO = getHoyISO();
    const limiteISO =
      tratamiento?.fechaFinISO && tratamiento.fechaFinISO < hoyISO
        ? tratamiento.fechaFinISO
        : hoyISO;

    const inicioDate = parseISODate(inicioISO);
    const limiteDate = parseISODate(limiteISO);
    if (!inicioDate || !limiteDate || inicioDate > limiteDate) {
      return { totalDosis: 0, dosis: [], diasAgrupados: [] };
    }

    const dosis = [];
    const diasAgrupados = [];
    const cursor = new Date(inicioDate);
    let numDia = 1;

    while (cursor <= limiteDate) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      const iso = `${y}-${m}-${d}`;
      const diaKey = getDiaKeyDeFecha(cursor);
      const aplicaDia =
        !Array.isArray(tratamiento?.diasSemana) ||
        tratamiento.diasSemana.length === 0 ||
        tratamiento.diasSemana.includes(diaKey);

      if (aplicaDia) {
        const tomasDelDia = [];
        horasOrdenadas.forEach((hora) => {
          const fechaHoraDosis = construirFechaHoraLocal(iso, hora);
          if (fechaHoraDosis && fechaHoraDosis.getTime() < fechaCorteDate.getTime()) {
            const item = {
              clave: `${iso}_${hora}`,
              diaNumero: numDia,
              fechaISO: iso,
              hora,
              esHoy: iso === hoyISO,
              fechaCorta: cursor.toLocaleDateString('es-VE', {
                weekday: 'short',
                day: '2-digit',
                month: 'short'
              })
            };
            dosis.push(item);
            tomasDelDia.push(item);
          }
        });

        if (tomasDelDia.length > 0) {
          diasAgrupados.push({
            diaNumero: numDia,
            fechaISO: iso,
            esHoy: iso === hoyISO,
            fechaCorta: cursor.toLocaleDateString('es-VE', {
              weekday: 'short',
              day: '2-digit',
              month: 'short'
            }),
            tomas: tomasDelDia
          });
        }
      }

      numDia++;
      cursor.setDate(cursor.getDate() + 1);
    }

    return {
      totalDosis: dosis.length,
      dosis,
      diasAgrupados
    };
  },

  // Genera la grilla completa por días y semanas para expedientes en estado "Historial" (Ticket B.1)
  generarGrillaHistorialRetroactivo: (tratamiento) => {
    const inicioISO = resolverInicioTratamientoISO(tratamiento);
    const hoyISO = getHoyISO();
    const finISO =
      tratamiento?.fechaFinISO && tratamiento.fechaFinISO <= hoyISO
        ? tratamiento.fechaFinISO
        : hoyISO;
    const horasOrdenadas = resolverHorasTratamiento(tratamiento);

    const inicioDate = parseISODate(inicioISO);
    const finDate = parseISODate(finISO);
    if (!inicioDate || !finDate || inicioDate > finDate || horasOrdenadas.length === 0) {
      return { totalDosis: 0, dias: [], semanas: [] };
    }

    const dias = [];
    const cursor = new Date(inicioDate);
    let numDia = 1;

    while (cursor <= finDate) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      const iso = `${y}-${m}-${d}`;
      const diaKey = getDiaKeyDeFecha(cursor);
      const aplicaDia =
        !Array.isArray(tratamiento?.diasSemana) ||
        tratamiento.diasSemana.length === 0 ||
        tratamiento.diasSemana.includes(diaKey);

      if (aplicaDia) {
        const fechaCorta = cursor.toLocaleDateString('es-VE', {
          weekday: 'short',
          day: '2-digit',
          month: 'short'
        });
        const tomas = horasOrdenadas.map((hora) => ({
          clave: `${iso}_${hora}`,
          diaNumero: numDia,
          fechaISO: iso,
          fechaCorta,
          hora
        }));
        dias.push({
          diaNumero: numDia,
          semanaNumero: Math.ceil(numDia / 7),
          fechaISO: iso,
          fechaCorta,
          tomas
        });
      }

      numDia++;
      cursor.setDate(cursor.getDate() + 1);
    }

    const semanasMap = new Map();
    dias.forEach((dia) => {
      if (!semanasMap.has(dia.semanaNumero)) {
        semanasMap.set(dia.semanaNumero, {
          semanaNumero: dia.semanaNumero,
          dias: []
        });
      }
      semanasMap.get(dia.semanaNumero).dias.push(dia);
    });

    const totalDosis = dias.reduce((acc, d) => acc + d.tomas.length, 0);
    return {
      totalDosis,
      dias,
      semanas: Array.from(semanasMap.values())
    };
  },

  // Registra el llenado retroactivo en lote o individual (soporta verde, amarillo, rojo y gris)
  aplicarLlenadoRetroactivoInicial: (tratamiento, mapaCeldasRetroactivas = {}) => {
    if (!tratamiento?.id) {
      return { ok: false, mensaje: 'Tratamiento inválido para carga retroactiva.' };
    }

    const hoyISO = getHoyISO();
    const todo = AdherenciaService.getTodoHistorial();
    let totalAplicadas = 0;

    Object.entries(mapaCeldasRetroactivas).forEach(([clave, estado]) => {
      const sepIdx = clave.indexOf('_');
      if (sepIdx === -1) return;
      const fechaISO = clave.slice(0, sepIdx);
      const horaProgramada = clave.slice(sepIdx + 1);

      if (!fechaISO || !horaProgramada || fechaISO > hoyISO) return;

      if (!todo[fechaISO]) todo[fechaISO] = {};
      const keyRegistro = `${tratamiento.id}_${horaProgramada}`;

      if (estado === 'cumplida' || estado === 'verde') {
        todo[fechaISO][keyRegistro] = {
          cumplida: true,
          noCumplida: false,
          puntual: true,
          retrasoMin: 0,
          horaReal: horaProgramada,
          retroactivoInicial: true,
          estadoManual: 'verde',
          timestamp: new Date().toISOString()
        };
        totalAplicadas++;
      } else if (estado === 'amarillo' || estado === 'tarde' || estado === 'cumplida_tarde') {
        todo[fechaISO][keyRegistro] = {
          cumplida: true,
          noCumplida: false,
          puntual: false,
          retrasoMin: 35,
          horaReal: horaProgramada,
          retroactivoInicial: true,
          estadoManual: 'amarillo',
          timestamp: new Date().toISOString()
        };
        totalAplicadas++;
      } else if (estado === 'no_cumplida' || estado === 'rojo') {
        todo[fechaISO][keyRegistro] = {
          cumplida: false,
          noCumplida: true,
          puntual: false,
          retrasoMin: null,
          horaReal: null,
          retroactivoInicial: true,
          estadoManual: 'rojo',
          timestamp: new Date().toISOString()
        };
        totalAplicadas++;
      } else if (estado === 'previo_app' || estado === 'gris' || estado === null) {
        delete todo[fechaISO][keyRegistro];
      }
    });

    AdherenciaService.setTodoHistorial(todo);
    emitirCambioAdherencia();
    return { ok: true, totalAplicadas };
  },

  // Edición manual libre de cualquier celda en la Cuadrícula Diaria (hoy o días anteriores) (Ticket B.2)
  establecerEstadoCeldaManual: (
    tratamiento,
    fechaISO,
    horaProgramada,
    nuevoEstado,
    { notaContexto, horaRealManual } = {}
  ) => {
    if (!tratamiento?.id || !fechaISO || !horaProgramada) {
      return { ok: false, mensaje: 'Datos incompletos para actualizar la celda.' };
    }

    const hoyISO = getHoyISO();
    if (fechaISO > hoyISO) {
      return { ok: false, mensaje: 'No se pueden editar fechas futuras.' };
    }

    const todo = AdherenciaService.getTodoHistorial();
    if (!todo[fechaISO]) todo[fechaISO] = {};

    const key = `${tratamiento.id}_${horaProgramada}`;
    const regActual = todo[fechaISO][key];
    const estabaCumplida = Boolean(regActual?.cumplida);
    const esHistorial =
      tratamiento?.modoTemporal === 'historial' || Boolean(tratamiento?.esHistorialExpediente);
    const fechaAltaAppISO = resolverFechaAltaAppISO(tratamiento);
    const esPrevioApp = esHistorial || fechaISO < fechaAltaAppISO;

    const notaFinal =
      notaContexto !== undefined
        ? String(notaContexto || '').trim()
        : regActual?.notaContexto || '';

    if (nuevoEstado === 'verde' || nuevoEstado === 'cumplida') {
      const horaReal =
        horaRealManual ||
        regActual?.horaReal ||
        (fechaISO === hoyISO ? getHoraActualHHMM() : horaProgramada);

      todo[fechaISO][key] = {
        ...(regActual || {}),
        cumplida: true,
        noCumplida: false,
        puntual: true,
        retrasoMin: 0,
        horaReal,
        notaContexto: notaFinal,
        estadoManual: 'verde',
        timestamp: new Date().toISOString()
      };

      if (!estabaCumplida && !esPrevioApp) {
        StorageService.ajustarStockTratamiento(tratamiento.id, -1);
      }
    } else if (nuevoEstado === 'amarillo' || nuevoEstado === 'tarde' || nuevoEstado === 'cumplida_tarde') {
      const horaReal =
        horaRealManual ||
        regActual?.horaReal ||
        (fechaISO === hoyISO ? getHoraActualHHMM() : horaProgramada);

      todo[fechaISO][key] = {
        ...(regActual || {}),
        cumplida: true,
        noCumplida: false,
        puntual: false,
        retrasoMin:
          typeof regActual?.retrasoMin === 'number' && regActual.retrasoMin > TOLERANCIA_PUNTUAL_MIN
            ? regActual.retrasoMin
            : 35,
        horaReal,
        notaContexto: notaFinal,
        estadoManual: 'amarillo',
        timestamp: new Date().toISOString()
      };

      if (!estabaCumplida && !esPrevioApp) {
        StorageService.ajustarStockTratamiento(tratamiento.id, -1);
      }
    } else if (nuevoEstado === 'rojo' || nuevoEstado === 'no_cumplida') {
      todo[fechaISO][key] = {
        ...(regActual || {}),
        cumplida: false,
        noCumplida: true,
        puntual: false,
        retrasoMin: null,
        horaReal: null,
        notaContexto: notaFinal,
        estadoManual: 'rojo',
        timestamp: new Date().toISOString()
      };

      if (estabaCumplida && !esPrevioApp) {
        StorageService.ajustarStockTratamiento(tratamiento.id, 1);
      }
    } else {
      delete todo[fechaISO][key];
      if (estabaCumplida && !esPrevioApp) {
        StorageService.ajustarStockTratamiento(tratamiento.id, 1);
      }
    }

    AdherenciaService.setTodoHistorial(todo);
    emitirCambioAdherencia();
    return { ok: true, registro: todo[fechaISO]?.[key] || null };
  },

  // Compatibilidad con llamadas previas para casillas previas al alta en la app
  actualizarTomaPreviaApp: (tratamiento, fechaISO, horaProgramada, nuevoEstado, notaContexto) => {
    return AdherenciaService.establecerEstadoCeldaManual(
      tratamiento,
      fechaISO,
      horaProgramada,
      nuevoEstado,
      { notaContexto }
    );
  },

  // Marca o desmarca una toma puntual respetando tolerancia de 30 minutos y ajustando stock
  toggleToma: (tratamientoId, horaProgramada, fechaISO = getHoyISO()) => {
    if (fechaISO > getHoyISO()) {
      return {
        ok: false,
        bloqueada: true,
        mensaje: 'No se pueden registrar tomas en fechas futuras.'
      };
    }

    const todo = AdherenciaService.getTodoHistorial();
    if (!todo[fechaISO]) todo[fechaISO] = {};

    const key = `${tratamientoId}_${horaProgramada}`;
    const regActual = todo[fechaISO][key];

    if (regActual?.cumplida) {
      delete todo[fechaISO][key];
      AdherenciaService.setTodoHistorial(todo);
      StorageService.ajustarStockTratamiento(tratamientoId, 1);
      emitirCambioAdherencia();
      return { ok: true, cumplida: false };
    }

    if (fechaISO === getHoyISO() && esTomaFuturaBloqueada(horaProgramada, fechaISO)) {
      return {
        ok: false,
        bloqueada: true,
        mensaje: `Disponible 45 min antes de la hora programada (${horaProgramada})`
      };
    }

    const ahora = new Date();
    const horaReal = fechaISO === getHoyISO() ? getHoraActualHHMM() : horaProgramada;
    const retrasoMin =
      fechaISO === getHoyISO()
        ? calcularRetrasoMinutosExacto(fechaISO, horaProgramada, ahora)
        : 0;
    const puntual = retrasoMin <= TOLERANCIA_PUNTUAL_MIN;

    todo[fechaISO][key] = {
      ...(regActual || {}),
      cumplida: true,
      noCumplida: false,
      puntual,
      retrasoMin,
      horaReal,
      estadoManual: undefined,
      timestamp: ahora.toISOString()
    };

    AdherenciaService.setTodoHistorial(todo);
    StorageService.ajustarStockTratamiento(tratamientoId, -1);
    emitirCambioAdherencia();
    return { ok: true, cumplida: true, puntual, retrasoMin };
  },

  // Marca explícitamente en ROJO que la dosis no se cumplió
  marcarNoCumplida: (tratamientoId, horaProgramada, fechaISO = getHoyISO()) => {
    if (fechaISO > getHoyISO()) {
      return { ok: false, mensaje: 'No se pueden modificar fechas futuras.' };
    }

    const todo = AdherenciaService.getTodoHistorial();
    if (!todo[fechaISO]) todo[fechaISO] = {};

    const key = `${tratamientoId}_${horaProgramada}`;
    const regActual = todo[fechaISO][key];
    const estabaCumplida = Boolean(regActual?.cumplida);

    todo[fechaISO][key] = {
      ...(regActual || {}),
      cumplida: false,
      noCumplida: true,
      puntual: false,
      retrasoMin: null,
      horaReal: null,
      timestamp: new Date().toISOString()
    };

    AdherenciaService.setTodoHistorial(todo);
    if (estabaCumplida) {
      StorageService.ajustarStockTratamiento(tratamientoId, 1);
    }
    emitirCambioAdherencia();
    return { ok: true };
  },

  // Permite adjuntar o actualizar nota de contexto en cualquier celda
  guardarContextoToma: (tratamientoId, horaProgramada, fechaISO, notaContexto) => {
    const todo = AdherenciaService.getTodoHistorial();
    if (!todo[fechaISO]) todo[fechaISO] = {};

    const key = `${tratamientoId}_${horaProgramada}`;
    const regActual = todo[fechaISO][key] || {
      cumplida: false,
      noCumplida: false,
      puntual: false
    };

    todo[fechaISO][key] = {
      ...regActual,
      notaContexto: (notaContexto || '').trim(),
      contextoActualizadoISO: new Date().toISOString()
    };

    AdherenciaService.setTodoHistorial(todo);
    emitirCambioAdherencia();
    return { ok: true, registro: todo[fechaISO][key] };
  },

  marcarTomaCumplida: (tratamientoId, horaProgramada, fechaISO = getHoyISO()) => {
    if (esTomaFuturaBloqueada(horaProgramada, fechaISO)) return false;

    const todo = AdherenciaService.getTodoHistorial();
    if (!todo[fechaISO]) todo[fechaISO] = {};

    const key = `${tratamientoId}_${horaProgramada}`;
    if (!todo[fechaISO][key]?.cumplida) {
      const ahora = new Date();
      const horaReal = getHoraActualHHMM();
      const retrasoMin = calcularRetrasoMinutosExacto(fechaISO, horaProgramada, ahora);
      todo[fechaISO][key] = {
        ...(todo[fechaISO][key] || {}),
        cumplida: true,
        noCumplida: false,
        puntual: retrasoMin <= TOLERANCIA_PUNTUAL_MIN,
        retrasoMin,
        horaReal,
        estadoManual: undefined,
        timestamp: ahora.toISOString()
      };
      AdherenciaService.setTodoHistorial(todo);
      StorageService.ajustarStockTratamiento(tratamientoId, -1);
      emitirCambioAdherencia();
    }
    return true;
  },

  // Ejecución directa desde botón interactivo "Marcar tomada" de la notificación nativa o banner
  marcarTomaDesdeNotificacion: (
    tratamientoId,
    horaProgramada,
    fechaISO = getHoyISO(),
    usernameOverride = null
  ) => {
    const userActual = AuthService.getCurrentUser();
    const targetUser = (usernameOverride || userActual?.username || 'default')
      .toLowerCase()
      .trim();
    const storageKey = getStorageKeyForUser(targetUser);
    const fechaTarget =
      fechaISO && /^\d{4}-\d{2}-\d{2}$/.test(fechaISO) ? fechaISO : getHoyISO();

    try {
      const raw = localStorage.getItem(storageKey);
      const todo = raw ? JSON.parse(raw) : {};
      if (!todo[fechaTarget]) todo[fechaTarget] = {};

      const key = `${tratamientoId}_${horaProgramada}`;
      const yaCumplida = Boolean(todo[fechaTarget][key]?.cumplida);

      const ahora = new Date();
      const horaReal = getHoraActualHHMM();
      const retrasoMin = calcularRetrasoMinutosExacto(fechaTarget, horaProgramada, ahora);
      const puntual = retrasoMin <= TOLERANCIA_PUNTUAL_MIN;

      if (!yaCumplida) {
        todo[fechaTarget][key] = {
          ...(todo[fechaTarget][key] || {}),
          cumplida: true,
          noCumplida: false,
          puntual,
          retrasoMin,
          horaReal,
          origenNotificacion: true,
          timestamp: ahora.toISOString()
        };
        localStorage.setItem(storageKey, JSON.stringify(todo));
        StorageService.ajustarStockTratamientoPorUsuario(targetUser, tratamientoId, -1);
        emitirCambioAdherencia();
      }

      return { ok: true, cumplida: true, puntual, retrasoMin, yaEstabaCumplida: yaCumplida };
    } catch (error) {
      console.error('Error marcando toma desde notificación:', error);
      return { ok: false, error: 'No se pudo registrar la toma en segundo plano.' };
    }
  },

  // Evalúa el cronograma completo de HOY por medicamento con vigencia y tolerancia de 30 min
  evaluarDia: (tratamientos = [], fechaISO = getHoyISO()) => {
    const ahora = new Date();
    const minutosAhora = horaAMinutos(getHoraActualHHMM());
    const registrosHoy = AdherenciaService.getRegistrosFecha(fechaISO);

    let totalProgramadas = 0;
    let totalCumplidas = 0;

    const tratamientosHistorial = tratamientos.filter(
      (t) => obtenerProgresoVigencia(t, fechaISO).finalizado
    );

    const detallePorTratamiento = tratamientos
      .filter((t) => esTratamientoActivoEnFecha(t, fechaISO))
      .map((t) => ({
        tratamiento: t,
        horasOrdenadas: resolverHorasTratamiento(t)
      }))
      .filter((item) => item.horasOrdenadas.length > 0)
      .map(({ tratamiento: t, horasOrdenadas }) => {
        let cumplidasTrat = 0;
        let siguienteEncontrada = false;

        const celdas = horasOrdenadas.map((hora) => {
          const key = `${t.id}_${hora}`;
          const reg = registrosHoy[key];
          const minToma = horaAMinutos(hora);
          const bloqueada =
            fechaISO === getHoyISO()
              ? minToma - VENTANA_TOLERANCIA_MIN > minutosAhora
              : fechaISO > getHoyISO();
          const retrasoMin =
            fechaISO === getHoyISO()
              ? calcularRetrasoMinutosExacto(fechaISO, hora, ahora)
              : 0;

          totalProgramadas++;

          if (reg?.noCumplida) {
            return {
              hora,
              estado: 'no_cumplida',
              bloqueada: false,
              horaReal: reg.horaReal || null,
              notaContexto: reg.notaContexto || ''
            };
          }

          if (reg?.cumplida) {
            totalCumplidas++;
            cumplidasTrat++;
            const esPuntual = determinarPuntualidadRegistro(reg, fechaISO, hora);

            return {
              hora,
              estado: esPuntual ? 'cumplida' : 'cumplida_tarde',
              bloqueada: false,
              horaReal: reg.horaReal || hora,
              notaContexto: reg.notaContexto || ''
            };
          }

          if (fechaISO === getHoyISO() && retrasoMin > TOLERANCIA_PUNTUAL_MIN) {
            return {
              hora,
              estado: 'atrasada',
              bloqueada: false,
              horaReal: null,
              notaContexto: reg?.notaContexto || ''
            };
          }

          if (!siguienteEncontrada && !bloqueada) {
            siguienteEncontrada = true;
            return {
              hora,
              estado: 'siguiente',
              bloqueada: false,
              horaReal: null,
              notaContexto: reg?.notaContexto || ''
            };
          }

          return {
            hora,
            estado: bloqueada ? 'futura' : 'pendiente',
            bloqueada,
            horaReal: null,
            notaContexto: reg?.notaContexto || ''
          };
        });

        const tomaAccionable =
          celdas.find((c) => c.estado === 'atrasada') ||
          celdas.find((c) => c.estado === 'siguiente' && !c.bloqueada) ||
          celdas.find((c) => c.estado === 'pendiente' && !c.bloqueada) ||
          null;

        const proximaDosis =
          tomaAccionable ||
          celdas.find((c) => c.estado === 'futura') ||
          null;

        const cerradasHoy = celdas.filter((c) =>
          ['cumplida', 'cumplida_tarde', 'no_cumplida'].includes(c.estado)
        ).length;

        return {
          tratamiento: t,
          celdas,
          cumplidas: cumplidasTrat,
          total: celdas.length,
          completadoHoy: cerradasHoy === celdas.length && celdas.length > 0,
          tomaAccionable,
          proximaDosis,
          vigencia: obtenerProgresoVigencia(t, fechaISO)
        };
      });

    const porcentaje =
      totalProgramadas > 0 ? Math.round((totalCumplidas / totalProgramadas) * 100) : 0;

    return {
      totalProgramadas,
      totalCumplidas,
      porcentaje,
      detallePorTratamiento,
      tratamientosHistorial
    };
  },

  // Genera la Matriz Tipo Excel (Días x Tomas) editable y métricas históricas hasta hoy
  generarMatrizTratamiento: (tratamiento) => {
    const hoyISO = getHoyISO();
    const ahora = new Date();
    const todo = AdherenciaService.getTodoHistorial();
    const vigencia = obtenerProgresoVigencia(tratamiento, hoyISO);
    const esHistorial =
      tratamiento?.modoTemporal === 'historial' || Boolean(tratamiento?.esHistorialExpediente);
    const fechaAltaAppISO = resolverFechaAltaAppISO(tratamiento);
    const horasOrdenadas = resolverHorasTratamiento(tratamiento);

    const inicioDate = parseISODate(vigencia.inicioISO) || new Date();
    const limiteISO =
      vigencia.finISO && vigencia.finISO < hoyISO ? vigencia.finISO : hoyISO;
    const limiteDate = parseISODate(limiteISO) || new Date();

    const filas = [];
    const etiquetasAmarillas = [];

    let verdes = 0;
    let amarillas = 0;
    let rojas = 0;
    let grises = 0;
    let pendientesHoy = 0;

    if (horasOrdenadas.length > 0) {
      const cursor = new Date(inicioDate);
      cursor.setHours(0, 0, 0, 0);
      const finCursor = new Date(limiteDate);
      finCursor.setHours(0, 0, 0, 0);

      let numDia = 1;
      while (cursor <= finCursor) {
        const y = cursor.getFullYear();
        const m = String(cursor.getMonth() + 1).padStart(2, '0');
        const d = String(cursor.getDate()).padStart(2, '0');
        const iso = `${y}-${m}-${d}`;
        const diaKey = getDiaKeyDeFecha(cursor);
        const aplicaDia =
          !Array.isArray(tratamiento.diasSemana) ||
          tratamiento.diasSemana.length === 0 ||
          tratamiento.diasSemana.includes(diaKey);

        if (aplicaDia) {
          const regDia = todo[iso] || {};
          const esHoy = iso === hoyISO;
          const esPrevioApp = esHistorial || iso < fechaAltaAppISO;

          const celdas = horasOrdenadas.map((hora) => {
            const key = `${tratamiento.id}_${hora}`;
            const reg = regDia[key];

            if (reg?.noCumplida) {
              rojas++;
              return {
                fechaISO: iso,
                hora,
                estado: 'rojo',
                etiqueta: 'Omitida',
                horaReal: reg.horaReal || null,
                notaContexto: reg.notaContexto || '',
                esPrevioApp,
                editable: true
              };
            }

            if (reg?.cumplida) {
              const esPuntual = determinarPuntualidadRegistro(reg, iso, hora);

              if (esPuntual) {
                verdes++;
                return {
                  fechaISO: iso,
                  hora,
                  estado: 'verde',
                  etiqueta: reg.horaReal || hora,
                  horaReal: reg.horaReal || hora,
                  notaContexto: reg.notaContexto || '',
                  esPrevioApp,
                  editable: true
                };
              } else {
                amarillas++;
                const celdaAmarilla = {
                  fechaISO: iso,
                  hora,
                  estado: 'amarillo',
                  etiqueta: reg.horaReal ? `Tarde (${reg.horaReal})` : 'Con retraso',
                  horaReal: reg.horaReal || null,
                  notaContexto: reg.notaContexto || '',
                  esPrevioApp,
                  editable: true
                };
                etiquetasAmarillas.push(celdaAmarilla);
                return celdaAmarilla;
              }
            }

            if (esPrevioApp) {
              grises++;
              return {
                fechaISO: iso,
                hora,
                estado: 'gris',
                etiqueta: 'Sin registrar',
                horaReal: null,
                notaContexto: reg?.notaContexto || '',
                esPrevioApp: true,
                editable: true
              };
            }

            if (!esHoy) {
              rojas++;
              return {
                fechaISO: iso,
                hora,
                estado: 'rojo',
                etiqueta: 'Omitida',
                horaReal: null,
                notaContexto: reg?.notaContexto || '',
                esPrevioApp: false,
                editable: true
              };
            }

            const retrasoHoyMin = calcularRetrasoMinutosExacto(iso, hora, ahora);
            if (retrasoHoyMin > TOLERANCIA_PUNTUAL_MIN) {
              amarillas++;
              const celdaAtrasada = {
                fechaISO: iso,
                hora,
                estado: 'amarillo',
                etiqueta: '+30m atraso',
                horaReal: null,
                notaContexto: reg?.notaContexto || '',
                esPrevioApp: false,
                editable: true
              };
              etiquetasAmarillas.push(celdaAtrasada);
              return celdaAtrasada;
            }

            pendientesHoy++;
            return {
              fechaISO: iso,
              hora,
              estado: 'pendiente',
              etiqueta: 'En curso',
              horaReal: null,
              notaContexto: reg?.notaContexto || '',
              esPrevioApp: false,
              editable: true
            };
          });

          filas.push({
            diaNumero: numDia,
            fechaISO: iso,
            fechaCorta: cursor.toLocaleDateString('es-VE', { day: '2-digit', month: 'short' }),
            esHoy,
            esPrevioApp,
            celdas
          });
        }

        numDia++;
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    // Cálculo semanal (últimos 7 días activos de la matriz)
    const ultimas7Filas = filas.slice(-7);
    let verdesSem = 0;
    let amarillasSem = 0;
    let rojasSem = 0;
    ultimas7Filas.forEach((f) => {
      f.celdas.forEach((c) => {
        if (c.estado === 'verde') verdesSem++;
        else if (c.estado === 'amarillo') amarillasSem++;
        else if (c.estado === 'rojo') rojasSem++;
      });
    });
    const evaluadasSem = verdesSem + amarillasSem + rojasSem;
    const porcentajeSemanal =
      evaluadasSem > 0 ? Math.round(((verdesSem + amarillasSem * 0.5) / evaluadasSem) * 100) : 0;

    const evaluadas = verdes + amarillas + rojas;
    const totalProgramadas = evaluadas + grises + pendientesHoy;
    const porcentajeCumplimiento =
      evaluadas > 0 ? Math.round(((verdes + amarillas * 0.5) / evaluadas) * 100) : 0;

    return {
      tratamiento,
      vigencia,
      fechaAltaAppISO,
      esHistorial,
      horas: horasOrdenadas,
      filas,
      etiquetasAmarillas,
      resumen: {
        verdes,
        amarillas,
        rojas,
        grises,
        pendientesHoy,
        evaluadas,
        totalProgramadas,
        faltantes: rojas + amarillas,
        sinMetricasEvaluables: evaluadas === 0,
        tieneDiasPreviosApp: grises > 0,
        porcentajeCumplimiento,
        porcentajeSemanal,
        evaluadasSem
      }
    };
  },

  // Calcula el Balance Consolidado global de múltiples tratamientos (activos + historial)
  calcularBalanceConsolidado: (tratamientos = []) => {
    let verdes = 0;
    let amarillas = 0;
    let rojas = 0;
    let grises = 0;

    tratamientos.forEach((t) => {
      const matriz = AdherenciaService.generarMatrizTratamiento(t);
      if (matriz?.resumen) {
        verdes += matriz.resumen.verdes;
        amarillas += matriz.resumen.amarillas;
        rojas += matriz.resumen.rojas;
        grises += matriz.resumen.grises;
      }
    });

    const evaluadas = verdes + amarillas + rojas;
    const porcentajeGlobal =
      evaluadas > 0 ? Math.round(((verdes + amarillas * 0.5) / evaluadas) * 100) : 0;

    return {
      verdes,
      amarillas,
      rojas,
      grises,
      evaluadas,
      porcentajeGlobal
    };
  },

  // Calcula el % de adherencia para la Ficha Clínica PDF
  calcularAdherenciaTratamiento: (tratamiento) => {
    const matriz = AdherenciaService.generarMatrizTratamiento(tratamiento);
    if (!matriz || matriz.resumen.evaluadas === 0) return null;
    return {
      cumplidas: matriz.resumen.verdes + matriz.resumen.amarillas,
      esperadas: matriz.resumen.evaluadas,
      porcentaje: matriz.resumen.porcentajeCumplimiento
    };
  }
};