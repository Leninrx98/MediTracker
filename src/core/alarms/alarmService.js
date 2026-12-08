// Servicio de cronograma de tomas, Notificaciones Nativas Android (@capacitor/local-notifications),
// Intent Nativo de Reloj Android (android.intent.action.SET_ALARM) y exportación (.ics)
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const DIAS_MAP = [
  { key: 'LU', label: 'Lun', jsDay: 1, androidCalDay: 2 },
  { key: 'MA', label: 'Mar', jsDay: 2, androidCalDay: 3 },
  { key: 'MI', label: 'Mié', jsDay: 3, androidCalDay: 4 },
  { key: 'JU', label: 'Jue', jsDay: 4, androidCalDay: 5 },
  { key: 'VI', label: 'Vie', jsDay: 5, androidCalDay: 6 },
  { key: 'SA', label: 'Sáb', jsDay: 6, androidCalDay: 7 },
  { key: 'DO', label: 'Dom', jsDay: 0, androidCalDay: 1 }
];

const CANAL_ID = 'meditracker_tomas_criticas';
const ACTION_TYPE_ID = 'MEDITRACKER_TOMA_INTERACTIVA';
const ACCION_MARCAR_TOMADA = 'MARCAR_TOMADA';
const ACCION_POSPONER_15 = 'POSPONER_15';
const PREFIJO_ID_NOTIF = 410000000;

let listenerNativoRegistrado = false;
let callbackAccionUI = null;

const esPlataformaNativa = () => {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
};

const formatearFechaISO = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// Genera un ID entero positivo de 32 bits determinista para cada toma programada
const generarIdNotificacion = (username, tratamientoId, fechaISO, hora) => {
  const semilla = `${username}|${tratamientoId}|${fechaISO}|${hora}`;
  let hash = 0;
  for (let i = 0; i < semilla.length; i++) {
    hash = (hash * 31 + semilla.charCodeAt(i)) | 0;
  }
  const positivo = Math.abs(hash) % 1500000000;
  return PREFIJO_ID_NOTIF + (positivo || 1);
};

const programarPosponer15Min = async (extra = {}) => {
  const en15Min = new Date(Date.now() + 15 * 60 * 1000);
  const medicamento = extra.medicamento || 'Medicamento';
  const dosis = extra.dosis ? ` (${extra.dosis})` : '';
  const horaOrig = extra.horaProgramada || '';

  if (!esPlataformaNativa()) {
    return { ok: true, nativo: false, reprogramadaPara: en15Min.toISOString() };
  }

  const idPospuesto = PREFIJO_ID_NOTIF + (Math.floor(Date.now() / 1000) % 1500000000);

  await LocalNotifications.schedule({
    notifications: [
      {
        id: idPospuesto,
        title: `⏰ Recordatorio pospuesto: ${medicamento}`,
        body: `Toma programada ${horaOrig}${dosis}. Toca para registrar.`,
        schedule: {
          at: en15Min,
          allowWhileIdle: true
        },
        channelId: CANAL_ID,
        actionTypeId: ACTION_TYPE_ID,
        smallIcon: 'ic_launcher',
        extra: {
          ...extra,
          pospuesta: true
        }
      }
    ]
  });

  return { ok: true, nativo: true, reprogramadaPara: en15Min.toISOString() };
};

export const AlarmService = {
  DIAS_SEMANA: DIAS_MAP,
  CANAL_ID,
  ACTION_TYPE_ID,
  ACCION_MARCAR_TOMADA,
  ACCION_POSPONER_15,
  esPlataformaNativa,

  // Construye la URL de Intent nativo de Android (android.intent.action.SET_ALARM) (Ticket B.3)
  construirIntentAlarmaAndroid: ({
    hora = '08:00',
    medicamento = 'Medicamento',
    dosis = '',
    diasSemana = []
  } = {}) => {
    const [hhRaw, mmRaw] = String(hora || '08:00').split(':');
    const horaInt = Math.min(23, Math.max(0, parseInt(hhRaw, 10) || 8));
    const minInt = Math.min(59, Math.max(0, parseInt(mmRaw, 10) || 0));

    const etiquetaLimpia = `MediTracker: ${String(medicamento || 'Medicamento')}${
      dosis ? ` (${dosis})` : ''
    }`
      .replace(/[;#]/g, ' ')
      .trim();

    const diasAndroid =
      Array.isArray(diasSemana) && diasSemana.length > 0 && diasSemana.length < 7
        ? DIAS_MAP.filter((d) => diasSemana.includes(d.key)).map((d) => d.androidCalDay)
        : [];

    const extraDias =
      diasAndroid.length > 0
        ? `ia.android.intent.extra.alarm.DAYS=${diasAndroid.join(',')};`
        : '';

    const intentUrl =
      `intent:#Intent;` +
      `action=android.intent.action.SET_ALARM;` +
      `i.android.intent.extra.alarm.HOUR=${horaInt};` +
      `i.android.intent.extra.alarm.MINUTES=${minInt};` +
      `S.android.intent.extra.alarm.MESSAGE=${encodeURIComponent(etiquetaLimpia)};` +
      `B.android.intent.extra.alarm.SKIP_UI=false;` +
      `${extraDias}` +
      `end`;

    return {
      intentUrl,
      horaInt,
      minInt,
      horaFormateada: `${String(horaInt).padStart(2, '0')}:${String(minInt).padStart(2, '0')}`,
      etiqueta: etiquetaLimpia
    };
  },

  // Dispara el Intent del Reloj nativo de Android y retorna respaldo visual estructurado para Web (Ticket B.3)
  abrirAlarmaNativaAndroid: async (tratamiento, horaEspecifica = null, username = 'default') => {
    const horasDisponibles =
      Array.isArray(tratamiento?.horasCalculadas) && tratamiento.horasCalculadas.length > 0
        ? [...tratamiento.horasCalculadas].sort()
        : tratamiento?.horaInicio && tratamiento?.intervaloHoras
          ? AlarmService.calcularHorasToma(tratamiento.horaInicio, tratamiento.intervaloHoras)
          : tratamiento?.horaInicio
            ? [tratamiento.horaInicio]
            : ['08:00'];

    const ahora = new Date();
    const minAhora = ahora.getHours() * 60 + ahora.getMinutes();

    let horaObjetivo = horaEspecifica;
    if (!horaObjetivo) {
      const proximaHoy = horasDisponibles.find((h) => {
        const [hh, mm] = h.split(':').map(Number);
        return (hh || 0) * 60 + (mm || 0) >= minAhora;
      });
      horaObjetivo = proximaHoy || horasDisponibles[0] || '08:00';
    }

    const payloadIntent = AlarmService.construirIntentAlarmaAndroid({
      hora: horaObjetivo,
      medicamento: tratamiento?.medicamento || 'Medicamento',
      dosis: tratamiento?.dosis || '',
      diasSemana: tratamiento?.diasSemana || []
    });

    // Asegurar también la sincronización de notificaciones internas
    if (tratamiento) {
      await AlarmService.programarNotificacionesProximas48h([tratamiento], username);
    }

    if (!esPlataformaNativa()) {
      return {
        ok: true,
        nativo: false,
        fallbackWeb: true,
        horaObjetivo: payloadIntent.horaFormateada,
        horasDisponibles,
        etiqueta: payloadIntent.etiqueta,
        diasTexto: AlarmService.formatearDias(tratamiento?.diasSemana)
      };
    }

    try {
      if (typeof window !== 'undefined') {
        window.location.href = payloadIntent.intentUrl;
      }
      return {
        ok: true,
        nativo: true,
        fallbackWeb: false,
        horaObjetivo: payloadIntent.horaFormateada,
        horasDisponibles,
        etiqueta: payloadIntent.etiqueta,
        intentUrl: payloadIntent.intentUrl
      };
    } catch (error) {
      console.error('Error abriendo reloj nativo Android:', error);
      return {
        ok: false,
        nativo: true,
        fallbackWeb: true,
        horaObjetivo: payloadIntent.horaFormateada,
        horasDisponibles,
        etiqueta: payloadIntent.etiqueta,
        error: 'No se pudo abrir la app Reloj del dispositivo.'
      };
    }
  },

  // Inicializa canal de alta importancia (importance: 5), acciones interactivas y listener en segundo plano
  inicializarNotificacionesNativas: async ({ onAccionEjecutada } = {}) => {
    if (typeof onAccionEjecutada === 'function') {
      callbackAccionUI = onAccionEjecutada;
    }

    if (!esPlataformaNativa()) {
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        try {
          await Notification.requestPermission();
        } catch {
          // Ignorar si el navegador requiere gesto explícito
        }
      }
      return { ok: true, nativo: false };
    }

    try {
      const permisos = await LocalNotifications.checkPermissions();
      if (permisos.display !== 'granted') {
        const solicitado = await LocalNotifications.requestPermissions();
        if (solicitado.display !== 'granted') {
          return { ok: false, nativo: true, error: 'Permiso de notificaciones denegado en Android.' };
        }
      }

      await LocalNotifications.createChannel({
        id: CANAL_ID,
        name: 'Recordatorios de Medicamentos',
        description: 'Alertas críticas de tomas médicas programadas en MediTracker',
        importance: 5,
        visibility: 1,
        vibration: true,
        lights: true
      });

      await LocalNotifications.registerActionTypes({
        types: [
          {
            id: ACTION_TYPE_ID,
            actions: [
              {
                id: ACCION_MARCAR_TOMADA,
                title: 'Marcar tomada'
              },
              {
                id: ACCION_POSPONER_15,
                title: 'Posponer 15 min'
              }
            ]
          }
        ]
      });

      if (!listenerNativoRegistrado) {
        listenerNativoRegistrado = true;
        await LocalNotifications.addListener('localNotificationActionPerformed', async (event) => {
          try {
            const actionId = event?.actionId;
            const extra = event?.notification?.extra || {};

            if (actionId === ACCION_MARCAR_TOMADA && extra.tratamientoId && extra.horaProgramada) {
              const { AdherenciaService } = await import('../db/adherenciaService');
              const resultado = AdherenciaService.marcarTomaDesdeNotificacion(
                extra.tratamientoId,
                extra.horaProgramada,
                extra.fechaISO,
                extra.username
              );
              if (callbackAccionUI) {
                callbackAccionUI({ tipo: ACCION_MARCAR_TOMADA, extra, resultado });
              }
            } else if (actionId === ACCION_POSPONER_15) {
              const resultado = await programarPosponer15Min(extra);
              if (callbackAccionUI) {
                callbackAccionUI({ tipo: ACCION_POSPONER_15, extra, resultado });
              }
            }
          } catch (err) {
            console.error('Error procesando acción de notificación:', err);
          }
        });
      }

      return { ok: true, nativo: true };
    } catch (error) {
      console.error('Error inicializando notificaciones nativas:', error);
      return { ok: false, nativo: true, error: 'No se pudo configurar el motor de notificaciones.' };
    }
  },

  // Programa las tomas activas de las próximas 48 horas con allowWhileIdle: true
  programarNotificacionesProximas48h: async (tratamientos = [], username = 'default') => {
    const ahora = new Date();
    const limite48h = new Date(ahora.getTime() + 48 * 60 * 60 * 1000);
    const userNorm = (username || 'default').toLowerCase().trim();

    let registrosAdherencia = {};
    try {
      const rawAdh = localStorage.getItem(`meditracker_adherencia_${userNorm}`);
      registrosAdherencia = rawAdh ? JSON.parse(rawAdh) : {};
    } catch {
      registrosAdherencia = {};
    }

    const notificacionesAProgramar = [];

    for (let offsetDias = 0; offsetDias <= 2; offsetDias++) {
      const fechaDia = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + offsetDias);
      const fechaISO = formatearFechaISO(fechaDia);
      const diaObj = DIAS_MAP.find((d) => d.jsDay === fechaDia.getDay());
      const diaKey = diaObj?.key;

      tratamientos.forEach((t) => {
        if (!t || t.modoTemporal === 'historial' || t.esHistorialExpediente) return;
        if (t.fechaInicioISO && fechaISO < t.fechaInicioISO) return;
        if (t.fechaFinISO && fechaISO > t.fechaFinISO) return;

        if (Array.isArray(t.diasSemana) && t.diasSemana.length > 0 && diaKey) {
          if (!t.diasSemana.includes(diaKey)) return;
        }

        const horas =
          Array.isArray(t.horasCalculadas) && t.horasCalculadas.length > 0
            ? t.horasCalculadas
            : t.horaInicio && t.intervaloHoras
              ? AlarmService.calcularHorasToma(t.horaInicio, t.intervaloHoras)
              : t.horaInicio
                ? [t.horaInicio]
                : [];

        horas.forEach((hora) => {
          const [hh, mm] = hora.split(':').map(Number);
          if (Number.isNaN(hh) || Number.isNaN(mm)) return;

          const fechaDisparo = new Date(
            fechaDia.getFullYear(),
            fechaDia.getMonth(),
            fechaDia.getDate(),
            hh,
            mm,
            0,
            0
          );

          if (fechaDisparo <= ahora || fechaDisparo > limite48h) return;

          const regToma = registrosAdherencia?.[fechaISO]?.[`${t.id}_${hora}`];
          if (regToma?.cumplida || regToma?.noCumplida) return;

          const notifId = generarIdNotificacion(userNorm, t.id, fechaISO, hora);
          const titulo = `💊 Hora de toma: ${t.medicamento}`;
          const cuerpo = [
            t.dosis ? `Dosis: ${t.dosis}` : null,
            `Horario: ${hora}`,
            t.medico && t.medico !== 'General / Sin Médico' ? `Dr(a). ${t.medico}` : null
          ]
            .filter(Boolean)
            .join(' • ');

          notificacionesAProgramar.push({
            id: notifId,
            title: titulo,
            body: cuerpo,
            schedule: {
              at: fechaDisparo,
              allowWhileIdle: true
            },
            channelId: CANAL_ID,
            actionTypeId: ACTION_TYPE_ID,
            smallIcon: 'ic_launcher',
            extra: {
              tratamientoId: t.id,
              horaProgramada: hora,
              fechaISO,
              username: userNorm,
              medicamento: t.medicamento,
              dosis: t.dosis || ''
            }
          });
        });
      });
    }

    if (!esPlataformaNativa()) {
      return {
        ok: true,
        nativo: false,
        programadas: notificacionesAProgramar.length
      };
    }

    try {
      const pendientes = await LocalNotifications.getPending();
      if (pendientes?.notifications?.length > 0) {
        await LocalNotifications.cancel({
          notifications: pendientes.notifications.map((n) => ({ id: n.id }))
        });
      }

      if (notificacionesAProgramar.length > 0) {
        await LocalNotifications.schedule({
          notifications: notificacionesAProgramar
        });
      }

      return {
        ok: true,
        nativo: true,
        programadas: notificacionesAProgramar.length
      };
    } catch (error) {
      console.error('Error programando notificaciones 48h:', error);
      return { ok: false, nativo: true, error: 'Error al programar alarmas en Android.' };
    }
  },

  // Dispara una notificación inmediata (nativa en Android o Web Notification en navegador)
  mostrarNotificacionInmediata: async ({ titulo, cuerpo, extra = {} }) => {
    if (esPlataformaNativa()) {
      try {
        const idInmediato = PREFIJO_ID_NOTIF + (Math.floor(Date.now() / 100) % 1500000000);
        await LocalNotifications.schedule({
          notifications: [
            {
              id: idInmediato,
              title: titulo,
              body: cuerpo,
              schedule: {
                at: new Date(Date.now() + 500),
                allowWhileIdle: true
              },
              channelId: CANAL_ID,
              actionTypeId: ACTION_TYPE_ID,
              smallIcon: 'ic_launcher',
              extra
            }
          ]
        });
        return { ok: true, nativo: true };
      } catch {
        return { ok: false, nativo: true };
      }
    }

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(titulo, { body: cuerpo });
        return { ok: true, nativo: false };
      } catch {
        return { ok: false, nativo: false };
      }
    }
    return { ok: false, nativo: false };
  },

  // Calcular lista ordenada de horas ["08:00", "08:30", ...] según hora inicio e intervalo (0.5h a 24h)
  calcularHorasToma: (horaInicio = '08:00', intervaloHoras = 8) => {
    const intervalo = Number(intervaloHoras);
    if (!horaInicio || isNaN(intervalo) || intervalo < 0.5 || intervalo > 24) {
      return horaInicio ? [horaInicio] : [];
    }

    const [hhStr, mmStr] = horaInicio.split(':');
    const hh = parseInt(hhStr, 10);
    const mm = parseInt(mmStr, 10);
    if (isNaN(hh) || isNaN(mm)) return [];

    const intervaloMinutos = Math.round(intervalo * 60);
    const minutosInicio = hh * 60 + mm;
    const tomasPorDia = Math.max(1, Math.floor(1440 / intervaloMinutos));
    const horasSet = new Set();

    for (let i = 0; i < tomasPorDia; i++) {
      const totalMin = (minutosInicio + i * intervaloMinutos) % 1440;
      const hFormat = String(Math.floor(totalMin / 60)).padStart(2, '0');
      const mFormat = String(totalMin % 60).padStart(2, '0');
      horasSet.add(`${hFormat}:${mFormat}`);
    }

    return Array.from(horasSet).sort();
  },

  // Verificar si el tratamiento está programado para el día actual
  tocaHoy: (diasSeleccionados) => {
    if (!Array.isArray(diasSeleccionados) || diasSeleccionados.length === 0) return true;
    const hoyJs = new Date().getDay();
    const diaActualObj = DIAS_MAP.find((d) => d.jsDay === hoyJs);
    return diaActualObj ? diasSeleccionados.includes(diaActualObj.key) : true;
  },

  // Formatear resumen legible de días
  formatearDias: (diasSeleccionados) => {
    if (!Array.isArray(diasSeleccionados) || diasSeleccionados.length === 0 || diasSeleccionados.length === 7) {
      return 'Todos los días';
    }
    const lunVie = ['LU', 'MA', 'MI', 'JU', 'VI'];
    if (diasSeleccionados.length === 5 && lunVie.every((d) => diasSeleccionados.includes(d))) {
      return 'Lunes a Viernes';
    }
    return DIAS_MAP.filter((d) => diasSeleccionados.includes(d.key))
      .map((d) => d.label)
      .join(', ');
  },

  // Generar y descargar archivo .ics con eventos recurrentes y alarma sonora (0 min antes)
  descargarAlarmasICS: (tratamiento) => {
    const horas = tratamiento.horasCalculadas?.length
      ? tratamiento.horasCalculadas
      : AlarmService.calcularHorasToma(tratamiento.horaInicio, tratamiento.intervaloHoras);

    if (!horas.length) {
      return { ok: false, error: 'Este tratamiento no tiene horarios configurados.' };
    }

    const dias =
      Array.isArray(tratamiento.diasSemana) && tratamiento.diasSemana.length > 0
        ? tratamiento.diasSemana
        : ['LU', 'MA', 'MI', 'JU', 'VI', 'SA', 'DO'];

    const rfcDaysMap = { LU: 'MO', MA: 'TU', MI: 'WE', JU: 'TH', VI: 'FR', SA: 'SA', DO: 'SU' };
    const byDay = dias.map((d) => rfcDaysMap[d]).filter(Boolean).join(',');

    const hoy = new Date();
    const yyyy = hoy.getFullYear();
    const mm = String(hoy.getMonth() + 1).padStart(2, '0');
    const dd = String(hoy.getDate()).padStart(2, '0');
    const fechaBase = `${yyyy}${mm}${dd}`;
    const stamp = `${fechaBase}T000000Z`;

    let icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//MediTracker//Recordatorios Clinicos//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ];

    horas.forEach((hora, idx) => {
      const [h, m] = hora.split(':');
      const dtStart = `${fechaBase}T${h}${m}00`;
      const finMin = String((parseInt(m, 10) + 10) % 60).padStart(2, '0');
      const finHora =
        parseInt(m, 10) + 10 >= 60 ? String((parseInt(h, 10) + 1) % 24).padStart(2, '0') : h;
      const dtEnd = `${fechaBase}T${finHora}${finMin}00`;

      const titulo = `💊 Toma: ${tratamiento.medicamento}${tratamiento.dosis ? ` (${tratamiento.dosis})` : ''}`;
      const descripcion = `Recordatorio MediTracker • Médico: ${tratamiento.medico || 'General'} • Frecuencia: ${
        tratamiento.frecuencia || `Cada ${tratamiento.intervaloHoras}h`
      }`;

      icsLines.push(
        'BEGIN:VEVENT',
        `UID:meditracker-${tratamiento.id || Date.now()}-${idx}@meditracker.local`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${dtStart}`,
        `DTEND:${dtEnd}`,
        `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
        `SUMMARY:${titulo}`,
        `DESCRIPTION:${descripcion}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT0M',
        'ACTION:DISPLAY',
        `DESCRIPTION:${titulo}`,
        'END:VALARM',
        'END:VEVENT'
      );
    });

    icsLines.push('END:VCALENDAR');

    const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const nombreLimpio = tratamiento.medicamento.replace(/[^a-zA-Z0-9]/g, '_');

    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `Alarmas_${nombreLimpio}.ics`;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);

    return { ok: true };
  }
};