// Motor de alertas locales en tiempo real (Web Audio API + evaluación cronológica)
import { StorageService } from '../db/storage';
import { AlarmService } from './alarmService';

const alertasDisparadasMinuto = new Set();

export const LiveAlertService = {
  // Genera un tono suave de doble pulso sin requerir archivos externos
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

  // Verifica si algún tratamiento activo corresponde al minuto actual (HH:MM)
  verificarTomasAhora: (username = 'default') => {
    const ahora = new Date();
    const hh = String(ahora.getHours()).padStart(2, '0');
    const mm = String(ahora.getMinutes()).padStart(2, '0');
    const horaActual = `${hh}:${mm}`;
    const fechaHoy = ahora.toISOString().split('T')[0];

    const tratamientos = StorageService.getTratamientos ? StorageService.getTratamientos() : [];
    const coincidencias = [];

    tratamientos.forEach((t) => {
      if (!Array.isArray(t.horasCalculadas) || t.horasCalculadas.length === 0) return;
      if (!AlarmService.tocaHoy(t.diasSemana)) return;

      if (t.horasCalculadas.includes(horaActual)) {
        const llaveUnica = `${username}_${fechaHoy}_${t.id}_${horaActual}`;
        if (!alertasDisparadasMinuto.has(llaveUnica)) {
          alertasDisparadasMinuto.add(llaveUnica);
          coincidencias.push({
            key: llaveUnica,
            id: t.id,
            hora: horaActual,
            medicamento: t.medicamento,
            dosis: t.dosis || '',
            medico: t.medico && t.medico !== 'General / Sin Médico' ? t.medico : null
          });
        }
      }
    });

    return coincidencias;
  }
};