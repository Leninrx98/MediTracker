// Motor híbrido de alertas médicas: Notificaciones Nativas Android (@capacitor/local-notifications)
// + fallback Web Audio / Notification API en navegador web.
import { StorageService } from '../db/storage';
import { AdherenciaService, esTratamientoActivoEnFecha, getHoyISO } from '../db/adherenciaService';
import { AlarmService } from './alarmService';

const alertasDisparadasMinuto = new Set();
const timersPospuestosWeb = new Map();

export const LiveAlertService = {
  // Genera un tono suave de doble pulso en primer plano sin requerir archivos externos
  reproducirTimbre: () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      const ahora = ctx.currentTime;

      [587.33, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ahora + idx * 0.18);

        gain.gain.setValueAtTime(0.001, ahora + idx * 0.18);
        gain.gain.exponentialRampToValueAtTime(0.18, ahora + idx * 0.18 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, ahora + idx * 0.18 + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ahora + idx * 0.18);
        osc.stop(ahora + idx * 0.18 + 0.38);
      });
    } catch {
      // Ignorar si el navegador bloquea autoplay antes de interacción del usuario
    }
  },

  // Sincroniza la programación nativa de las próximas 48 horas con allowWhileIdle: true
  sincronizarProgramacion48h: async (username = 'default') => {
    const tratamientos = StorageService.getTratamientos ? StorageService.getTratamientos() : [];
    return await AlarmService.programarNotificacionesProximas48h(tratamientos, username);
  },

  // Pospone una alerta por 15 minutos (nativo en Android o temporizador local en navegador web)
  posponerAlerta15Min: async (alerta, onReactivarWeb = null) => {
    if (!alerta) return { ok: false };

    const extra = {
      tratamientoId: alerta.id,
      horaProgramada: alerta.hora,
      fechaISO: alerta.fechaISO || getHoyISO(),
      username: alerta.username || 'default',
      medicamento: alerta.medicamento,
      dosis: alerta.dosis || ''
    };

    if (AlarmService.esPlataformaNativa()) {
      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const en15Min = new Date(Date.now() + 15 * 60 * 1000);
      const idPospuesto = 410000000 + (Math.floor(Date.now() / 100) % 1500000000);

      await LocalNotifications.schedule({
        notifications: [
          {
            id: idPospuesto,
            title: `⏰ Recordatorio pospuesto: ${alerta.medicamento}`,
            body: `Toma de las ${alerta.hora}${alerta.dosis ? ` (${alerta.dosis})` : ''}.`,
            schedule: { at: en15Min, allowWhileIdle: true },
            channelId: AlarmService.CANAL_ID,
            actionTypeId: AlarmService.ACTION_TYPE_ID,
            smallIcon: 'ic_launcher',
            extra: { ...extra, pospuesta: true }
          }
        ]
      });

      return { ok: true, nativo: true };
    }

    // Fallback en navegador web: re-dispara la alerta en 15 minutos
    if (timersPospuestosWeb.has(alerta.key)) {
      clearTimeout(timersPospuestosWeb.get(alerta.key));
    }

    const timerId = setTimeout(() => {
      timersPospuestosWeb.delete(alerta.key);
      const nuevaKey = `${alerta.key}_snooze_${Date.now()}`;
      const alertaReactivada = {
        ...alerta,
        key: nuevaKey,
        pospuesta: true
      };
      LiveAlertService.reproducirTimbre();
      AlarmService.mostrarNotificacionInmediata({
        titulo: `⏰ Recordatorio pospuesto: ${alerta.medicamento}`,
        cuerpo: `Toma programada ${alerta.hora}${alerta.dosis ? ` (${alerta.dosis})` : ''}`,
        extra
      });
      if (typeof onReactivarWeb === 'function') {
        onReactivarWeb(alertaReactivada);
      }
    }, 15 * 60 * 1000);

    timersPospuestosWeb.set(alerta.key, timerId);
    return { ok: true, nativo: false };
  },

  // Verifica si algún tratamiento activo corresponde al minuto actual (HH:MM) y sigue pendiente
  verificarTomasAhora: (username = 'default') => {
    const ahora = new Date();
    const hh = String(ahora.getHours()).padStart(2, '0');
    const mm = String(ahora.getMinutes()).padStart(2, '0');
    const horaActual = `${hh}:${mm}`;
    const fechaHoy = getHoyISO();

    const tratamientos = StorageService.getTratamientos ? StorageService.getTratamientos() : [];
    const registrosHoy = AdherenciaService.getRegistrosFecha(fechaHoy);
    const coincidencias = [];

    tratamientos.forEach((t) => {
      if (!esTratamientoActivoEnFecha(t, fechaHoy)) return;
      const horas = AdherenciaService.resolverHorasTratamiento(t);
      if (!horas.includes(horaActual)) return;

      // No disparar si el usuario ya confirmó o marcó como omitida esta toma
      const regActual = registrosHoy[`${t.id}_${horaActual}`];
      if (regActual?.cumplida || regActual?.noCumplida) return;

      const llaveUnica = `${username}_${fechaHoy}_${t.id}_${horaActual}`;
      if (!alertasDisparadasMinuto.has(llaveUnica)) {
        alertasDisparadasMinuto.add(llaveUnica);
        const alerta = {
          key: llaveUnica,
          id: t.id,
          username,
          fechaISO: fechaHoy,
          hora: horaActual,
          medicamento: t.medicamento,
          dosis: t.dosis || '',
          medico: t.medico && t.medico !== 'General / Sin Médico' ? t.medico : null
        };
        coincidencias.push(alerta);

        // En navegador web dispara también Web Notification si el usuario dio permiso
        if (!AlarmService.esPlataformaNativa()) {
          AlarmService.mostrarNotificacionInmediata({
            titulo: `💊 Hora de toma: ${t.medicamento}`,
            cuerpo: `${horaActual}${t.dosis ? ` • ${t.dosis}` : ''}`,
            extra: {
              tratamientoId: t.id,
              horaProgramada: horaActual,
              fechaISO: fechaHoy,
              username
            }
          });
        }
      }
    });

    return coincidencias;
  }
};