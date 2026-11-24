// Servicio Offline Multi-Perfil de Seguimiento y Adherencia Diaria a Tratamientos
import { AuthService } from '../auth/auth';

const getStorageKey = () => {
  const user = AuthService.getCurrentUser();
  const username = user?.username ? user.username.toLowerCase().trim() : 'default';
  return `meditracker_adherencia_${username}`;
};

const DIAS_MAP = ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SA'];

// Ventana de tolerancia previa (en minutos) para permitir marcar la toma próxima
const VENTANA_TOLERANCIA_MIN = 45;

export const getHoyISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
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
  if (fechaISO !== getHoyISO()) return false;
  const minToma = horaAMinutos(horaProgramada);
  const minAhora = horaAMinutos(getHoraActualHHMM());
  return minToma - VENTANA_TOLERANCIA_MIN > minAhora;
};

export const AdherenciaService = {
  getHoyISO,
  VENTANA_TOLERANCIA_MIN,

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

  // Marca o desmarca una toma puntual del día bloqueando tomas futuras fuera de ventana
  toggleToma: (tratamientoId, horaProgramada, fechaISO = getHoyISO()) => {
    const todo = AdherenciaService.getTodoHistorial();
    if (!todo[fechaISO]) todo[fechaISO] = {};

    const key = `${tratamientoId}_${horaProgramada}`;
    const yaCumplida = Boolean(todo[fechaISO][key]?.cumplida);

    if (yaCumplida) {
      delete todo[fechaISO][key];
      AdherenciaService.setTodoHistorial(todo);
      return { ok: true, cumplida: false };
    }

    if (esTomaFuturaBloqueada(horaProgramada, fechaISO)) {
      return {
        ok: false,
        bloqueada: true,
        mensaje: `Disponible cerca de la hora programada (${horaProgramada})`
      };
    }

    todo[fechaISO][key] = {
      cumplida: true,
      horaReal: getHoraActualHHMM(),
      timestamp: new Date().toISOString()
    };

    AdherenciaService.setTodoHistorial(todo);
    return { ok: true, cumplida: true };
  },

  // Marca una toma como cumplida sin alternar (útil al confirmar desde la alarma en vivo)
  marcarTomaCumplida: (tratamientoId, horaProgramada, fechaISO = getHoyISO()) => {
    if (esTomaFuturaBloqueada(horaProgramada, fechaISO)) return false;

    const todo = AdherenciaService.getTodoHistorial();
    if (!todo[fechaISO]) todo[fechaISO] = {};

    const key = `${tratamientoId}_${horaProgramada}`;
    if (!todo[fechaISO][key]?.cumplida) {
      todo[fechaISO][key] = {
        cumplida: true,
        horaReal: getHoraActualHHMM(),
        timestamp: new Date().toISOString()
      };
      AdherenciaService.setTodoHistorial(todo);
    }
    return true;
  },

  // Evalúa el cronograma completo de HOY por medicamento con bloqueo de tomas futuras
  evaluarDia: (tratamientos = [], fechaISO = getHoyISO()) => {
    const hoyDate = new Date();
    const diaHoyKey = getDiaKeyDeFecha(hoyDate);
    const minutosAhora = horaAMinutos(getHoraActualHHMM());
    const registrosHoy = AdherenciaService.getRegistrosFecha(fechaISO);

    let totalProgramadas = 0;
    let totalCumplidas = 0;

    const detallePorTratamiento = tratamientos
      .filter((t) => Array.isArray(t.horasCalculadas) && t.horasCalculadas.length > 0)
      .filter((t) => !Array.isArray(t.diasSemana) || t.diasSemana.length === 0 || t.diasSemana.includes(diaHoyKey))
      .map((t) => {
        const horasOrdenadas = [...t.horasCalculadas].sort((a, b) => horaAMinutos(a) - horaAMinutos(b));
        let cumplidasTrat = 0;
        let siguienteEncontrada = false;

        const celdas = horasOrdenadas.map((hora) => {
          const key = `${t.id}_${hora}`;
          const reg = registrosHoy[key];
          const minToma = horaAMinutos(hora);
          const bloqueada = minToma - VENTANA_TOLERANCIA_MIN > minutosAhora;

          totalProgramadas++;

          if (reg?.cumplida) {
            totalCumplidas++;
            cumplidasTrat++;
            return {
              hora,
              estado: 'cumplida',
              bloqueada: false,
              horaReal: reg.horaReal || hora
            };
          }

          if (minToma < minutosAhora) {
            return {
              hora,
              estado: 'atrasada',
              bloqueada: false,
              horaReal: null
            };
          }

          if (!siguienteEncontrada && !bloqueada) {
            siguienteEncontrada = true;
            return {
              hora,
              estado: 'siguiente',
              bloqueada: false,
              horaReal: null
            };
          }

          return {
            hora,
            estado: bloqueada ? 'futura' : 'pendiente',
            bloqueada,
            horaReal: null
          };
        });

        // Solo toma accionable si es atrasada o está dentro de la ventana de tolerancia actual
        const tomaAccionable =
          celdas.find((c) => c.estado === 'atrasada') ||
          celdas.find((c) => c.estado === 'siguiente' && !c.bloqueada) ||
          null;

        return {
          tratamiento: t,
          celdas,
          cumplidas: cumplidasTrat,
          total: celdas.length,
          completadoHoy: cumplidasTrat === celdas.length && celdas.length > 0,
          tomaAccionable
        };
      });

    const porcentaje =
      totalProgramadas > 0 ? Math.round((totalCumplidas / totalProgramadas) * 100) : 0;

    return {
      totalProgramadas,
      totalCumplidas,
      porcentaje,
      detallePorTratamiento
    };
  },

  // Calcula el % de adherencia de los últimos N días para la Ficha Clínica PDF
  calcularAdherenciaTratamiento: (tratamiento, dias = 7) => {
    if (!tratamiento?.horasCalculadas?.length) return null;

    const todo = AdherenciaService.getTodoHistorial();
    const hoy = new Date();
    const fechaInicioMs = tratamiento.fechaRegistroISO
      ? new Date(tratamiento.fechaRegistroISO).setHours(0, 0, 0, 0)
      : null;

    let esperadas = 0;
    let cumplidas = 0;

    for (let i = 0; i < dias; i++) {
      const d = new Date(hoy);
      d.setDate(hoy.getDate() - i);
      const dMidnight = new Date(d).setHours(0, 0, 0, 0);

      // No contar días anteriores a la creación del tratamiento
      if (fechaInicioMs && dMidnight < fechaInicioMs) continue;

      const diaKey = getDiaKeyDeFecha(d);
      if (
        Array.isArray(tratamiento.diasSemana) &&
        tratamiento.diasSemana.length > 0 &&
        !tratamiento.diasSemana.includes(diaKey)
      ) {
        continue;
      }

      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const iso = `${y}-${m}-${day}`;

      const regDia = todo[iso] || {};
      tratamiento.horasCalculadas.forEach((hora) => {
        esperadas++;
        if (regDia[`${tratamiento.id}_${hora}`]?.cumplida) {
          cumplidas++;
        }
      });
    }

    if (esperadas === 0) return null;
    return {
      cumplidas,
      esperadas,
      porcentaje: Math.round((cumplidas / esperadas) * 100)
    };
  }
};