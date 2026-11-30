// Servicio Offline Multi-Perfil de Seguimiento, Regla de 5 Minutos, Inmutabilidad y Carga Retroactiva Controlada
import { AuthService } from '../auth/auth';

const getStorageKey = () => {
  const user = AuthService.getCurrentUser();
  const username = user?.username ? user.username.toLowerCase().trim() : 'default';
  return `meditracker_adherencia_${username}`;
};

const DIAS_MAP = ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SA'];

// Ventana anticipada (45 min antes) para habilitar el botón de toma
const VENTANA_TOLERANCIA_MIN = 45;
// Tolerancia puntual (5 min después de la alarma) antes de pasar automáticamente a Amarillo
const TOLERANCIA_PUNTUAL_MIN = 5;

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
  return new Date(y, m - 1, d);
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
  if (fechaISO !== getHoyISO()) return true;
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

export const esTratamientoActivoEnFecha = (tratamiento, fechaISO = getHoyISO()) => {
  // Registros archivados como Expediente / Historial médico finalizado nunca disparan alertas activas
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

export const AdherenciaService = {
  getHoyISO,
  VENTANA_TOLERANCIA_MIN,
  TOLERANCIA_PUNTUAL_MIN,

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

  // Excepción controlada: registra el llenado inicial retroactivo de días anteriores a hoy una única vez
  aplicarLlenadoRetroactivoInicial: (tratamiento, mapaCeldasRetroactivas = {}) => {
    if (!tratamiento?.id) {
      return { ok: false, mensaje: 'Tratamiento inválido para carga retroactiva.' };
    }
    if (tratamiento.retroactivoCerrado) {
      return {
        ok: false,
        mensaje: 'El historial retroactivo inicial ya fue sellado y es inmutable.'
      };
    }

    const hoyISO = getHoyISO();
    const todo = AdherenciaService.getTodoHistorial();
    let totalAplicadas = 0;

    Object.entries(mapaCeldasRetroactivas).forEach(([clave, estado]) => {
      // clave esperada: "YYYY-MM-DD_HH:MM"
      const sepIdx = clave.indexOf('_');
      if (sepIdx === -1) return;
      const fechaISO = clave.slice(0, sepIdx);
      const horaProgramada = clave.slice(sepIdx + 1);

      // Seguridad clínica: solo días estrictamente anteriores a hoy
      if (!fechaISO || fechaISO >= hoyISO || !horaProgramada) return;

      if (!todo[fechaISO]) todo[fechaISO] = {};
      const keyRegistro = `${tratamiento.id}_${horaProgramada}`;

      if (estado === 'cumplida') {
        todo[fechaISO][keyRegistro] = {
          cumplida: true,
          noCumplida: false,
          puntual: true,
          retrasoMin: 0,
          horaReal: horaProgramada,
          retroactivoInicial: true,
          timestamp: new Date().toISOString()
        };
        totalAplicadas++;
      } else if (estado === 'no_cumplida') {
        todo[fechaISO][keyRegistro] = {
          cumplida: false,
          noCumplida: true,
          puntual: false,
          horaReal: null,
          retroactivoInicial: true,
          timestamp: new Date().toISOString()
        };
        totalAplicadas++;
      }
    });

    AdherenciaService.setTodoHistorial(todo);
    return { ok: true, totalAplicadas };
  },

  // Marca una toma puntual del día respetando regla de 5 minutos (Verde <= +5m, Amarillo > +5m)
  toggleToma: (tratamientoId, horaProgramada, fechaISO = getHoyISO()) => {
    // Inmutabilidad: días pasados no son editables
    if (fechaISO !== getHoyISO()) {
      return {
        ok: false,
        bloqueada: true,
        mensaje: 'Los registros de días anteriores son inmutables.'
      };
    }

    const todo = AdherenciaService.getTodoHistorial();
    if (!todo[fechaISO]) todo[fechaISO] = {};

    const key = `${tratamientoId}_${horaProgramada}`;
    const regActual = todo[fechaISO][key];

    if (regActual?.cumplida) {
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

    const horaReal = getHoraActualHHMM();
    const minToma = horaAMinutos(horaProgramada);
    const minReal = horaAMinutos(horaReal);
    const retrasoMin = Math.max(0, minReal - minToma);
    const puntual = retrasoMin <= TOLERANCIA_PUNTUAL_MIN;

    todo[fechaISO][key] = {
      ...(regActual || {}),
      cumplida: true,
      noCumplida: false,
      puntual,
      retrasoMin,
      horaReal,
      timestamp: new Date().toISOString()
    };

    AdherenciaService.setTodoHistorial(todo);
    return { ok: true, cumplida: true, puntual, retrasoMin };
  },

  // Marca explícitamente en ROJO que la dosis no se cumplió (inmutable una vez marcada)
  marcarNoCumplida: (tratamientoId, horaProgramada, fechaISO = getHoyISO()) => {
    if (fechaISO !== getHoyISO()) {
      return { ok: false, mensaje: 'Los registros pasados son inmutables.' };
    }

    const todo = AdherenciaService.getTodoHistorial();
    if (!todo[fechaISO]) todo[fechaISO] = {};

    const key = `${tratamientoId}_${horaProgramada}`;
    const regActual = todo[fechaISO][key];

    todo[fechaISO][key] = {
      ...(regActual || {}),
      cumplida: false,
      noCumplida: true,
      puntual: false,
      horaReal: getHoraActualHHMM(),
      timestamp: new Date().toISOString()
    };

    AdherenciaService.setTodoHistorial(todo);
    return { ok: true };
  },

  // Permite adjuntar nota de contexto únicamente a etiquetas amarillas (atrasada o cumplida fuera de +5 min)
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
    return { ok: true, registro: todo[fechaISO][key] };
  },

  marcarTomaCumplida: (tratamientoId, horaProgramada, fechaISO = getHoyISO()) => {
    if (esTomaFuturaBloqueada(horaProgramada, fechaISO)) return false;

    const todo = AdherenciaService.getTodoHistorial();
    if (!todo[fechaISO]) todo[fechaISO] = {};

    const key = `${tratamientoId}_${horaProgramada}`;
    if (!todo[fechaISO][key]?.cumplida) {
      const horaReal = getHoraActualHHMM();
      const retrasoMin = Math.max(0, horaAMinutos(horaReal) - horaAMinutos(horaProgramada));
      todo[fechaISO][key] = {
        cumplida: true,
        noCumplida: false,
        puntual: retrasoMin <= TOLERANCIA_PUNTUAL_MIN,
        retrasoMin,
        horaReal,
        timestamp: new Date().toISOString()
      };
      AdherenciaService.setTodoHistorial(todo);
    }
    return true;
  },

  // Evalúa el cronograma completo de HOY por medicamento con vigencia y tolerancia de 5 min
  evaluarDia: (tratamientos = [], fechaISO = getHoyISO()) => {
    const minutosAhora = horaAMinutos(getHoraActualHHMM());
    const registrosHoy = AdherenciaService.getRegistrosFecha(fechaISO);

    let totalProgramadas = 0;
    let totalCumplidas = 0;

    const detallePorTratamiento = tratamientos
      .filter((t) => Array.isArray(t.horasCalculadas) && t.horasCalculadas.length > 0)
      .filter((t) => esTratamientoActivoEnFecha(t, fechaISO))
      .map((t) => {
        const horasOrdenadas = [...t.horasCalculadas].sort((a, b) => horaAMinutos(a) - horaAMinutos(b));
        let cumplidasTrat = 0;
        let siguienteEncontrada = false;

        const celdas = horasOrdenadas.map((hora) => {
          const key = `${t.id}_${hora}`;
          const reg = registrosHoy[key];
          const minToma = horaAMinutos(hora);
          const bloqueada = minToma - VENTANA_TOLERANCIA_MIN > minutosAhora;
          const retrasoMin = minutosAhora - minToma;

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
            const esPuntual =
              reg.puntual !== undefined
                ? reg.puntual
                : horaAMinutos(reg.horaReal || hora) - minToma <= TOLERANCIA_PUNTUAL_MIN;

            return {
              hora,
              estado: esPuntual ? 'cumplida' : 'cumplida_tarde',
              bloqueada: false,
              horaReal: reg.horaReal || hora,
              notaContexto: reg.notaContexto || ''
            };
          }

          // Automático a Amarillo si pasaron más de 5 minutos desde la alarma
          if (retrasoMin > TOLERANCIA_PUNTUAL_MIN) {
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
              notaContexto: ''
            };
          }

          return {
            hora,
            estado: bloqueada ? 'futura' : 'pendiente',
            bloqueada,
            horaReal: null,
            notaContexto: ''
          };
        });

        const tomaAccionable =
          celdas.find((c) => c.estado === 'atrasada') ||
          celdas.find((c) => c.estado === 'siguiente' && !c.bloqueada) ||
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
          vigencia: obtenerProgresoVigencia(t, fechaISO)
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

  // Genera la Matriz Tipo Excel Inmutable (Días x Tomas) y métricas históricas hasta hoy
  generarMatrizTratamiento: (tratamiento) => {
    const hoyISO = getHoyISO();
    const minutosAhora = horaAMinutos(getHoraActualHHMM());
    const todo = AdherenciaService.getTodoHistorial();
    const vigencia = obtenerProgresoVigencia(tratamiento, hoyISO);
    const horasOrdenadas = Array.isArray(tratamiento.horasCalculadas)
      ? [...tratamiento.horasCalculadas].sort((a, b) => horaAMinutos(a) - horaAMinutos(b))
      : [];

    const inicioDate = parseISODate(vigencia.inicioISO) || new Date();
    const limiteISO =
      vigencia.finISO && vigencia.finISO < hoyISO ? vigencia.finISO : hoyISO;
    const limiteDate = parseISODate(limiteISO) || new Date();

    const filas = [];
    const etiquetasAmarillas = [];

    let verdes = 0;
    let amarillas = 0;
    let rojas = 0;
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

          const celdas = horasOrdenadas.map((hora) => {
            const key = `${tratamiento.id}_${hora}`;
            const reg = regDia[key];
            const minToma = horaAMinutos(hora);

            // 1. Marcado explícitamente como No Cumplido -> ROJO
            if (reg?.noCumplida) {
              rojas++;
              return {
                hora,
                estado: 'rojo',
                etiqueta: 'No cumplida',
                horaReal: reg.horaReal || null,
                notaContexto: reg.notaContexto || ''
              };
            }

            // 2. Marcado como Cumplido -> VERDE (<= +5 min) o AMARILLO (> +5 min)
            if (reg?.cumplida) {
              const esPuntual =
                reg.puntual !== undefined
                  ? reg.puntual
                  : horaAMinutos(reg.horaReal || hora) - minToma <= TOLERANCIA_PUNTUAL_MIN;

              if (esPuntual) {
                verdes++;
                return {
                  hora,
                  estado: 'verde',
                  etiqueta: reg.horaReal || hora,
                  horaReal: reg.horaReal || hora,
                  notaContexto: ''
                };
              } else {
                amarillas++;
                const celdaAmarilla = {
                  fechaISO: iso,
                  hora,
                  estado: 'amarillo',
                  etiqueta: reg.horaReal ? `Tarde (${reg.horaReal})` : 'Fuera de hora',
                  horaReal: reg.horaReal || null,
                  notaContexto: reg.notaContexto || ''
                };
                etiquetasAmarillas.push(celdaAmarilla);
                return celdaAmarilla;
              }
            }

            // 3. Sin marcar en un día pasado -> ROJO automático (Inmutable)
            if (!esHoy) {
              rojas++;
              return {
                hora,
                estado: 'rojo',
                etiqueta: 'Omitida',
                horaReal: null,
                notaContexto: ''
              };
            }

            // 4. Sin marcar HOY: si ya pasaron > 5 min -> AMARILLO automático
            if (minutosAhora - minToma > TOLERANCIA_PUNTUAL_MIN) {
              amarillas++;
              const celdaAtrasada = {
                fechaISO: iso,
                hora,
                estado: 'amarillo',
                etiqueta: '+5m atraso',
                horaReal: null,
                notaContexto: reg?.notaContexto || ''
              };
              etiquetasAmarillas.push(celdaAtrasada);
              return celdaAtrasada;
            }

            // 5. Pendiente del día de hoy (aún dentro de hora)
            pendientesHoy++;
            return {
              hora,
              estado: 'pendiente',
              etiqueta: 'En curso',
              horaReal: null,
              notaContexto: ''
            };
          });

          filas.push({
            diaNumero: numDia,
            fechaISO: iso,
            fechaCorta: cursor.toLocaleDateString('es-VE', { day: '2-digit', month: 'short' }),
            esHoy,
            celdas
          });
        }

        numDia++;
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    const evaluadas = verdes + amarillas + rojas;
    // Verde = 100%, Amarillo (fuera de tiempo) = 50% de peso, Rojo = 0%
    const porcentajeCumplimiento =
      evaluadas > 0 ? Math.round(((verdes + amarillas * 0.5) / evaluadas) * 100) : 100;

    return {
      tratamiento,
      vigencia,
      horas: horasOrdenadas,
      filas,
      etiquetasAmarillas,
      resumen: {
        verdes,
        amarillas,
        rojas,
        pendientesHoy,
        evaluadas,
        faltantes: rojas + amarillas,
        porcentajeCumplimiento
      }
    };
  },

  // Calcula el % de adherencia para la Ficha Clínica PDF
  calcularAdherenciaTratamiento: (tratamiento, dias = 7) => {
    const matriz = AdherenciaService.generarMatrizTratamiento(tratamiento);
    if (!matriz || matriz.resumen.evaluadas === 0) return null;
    return {
      cumplidas: matriz.resumen.verdes + matriz.resumen.amarillas,
      esperadas: matriz.resumen.evaluadas,
      porcentaje: matriz.resumen.porcentajeCumplimiento
    };
  }
};