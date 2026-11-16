// Servicio de cálculo de cronograma de tomas y exportación de alarmas (.ics) para MediTracker

const DIAS_MAP = [
  { key: 'LU', label: 'Lun', jsDay: 1 },
  { key: 'MA', label: 'Mar', jsDay: 2 },
  { key: 'MI', label: 'Mié', jsDay: 3 },
  { key: 'JU', label: 'Jue', jsDay: 4 },
  { key: 'VI', label: 'Vie', jsDay: 5 },
  { key: 'SA', label: 'Sáb', jsDay: 6 },
  { key: 'DO', label: 'Dom', jsDay: 0 }
];

export const AlarmService = {
  DIAS_SEMANA: DIAS_MAP,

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

    // Mapear códigos internos a estándar RFC 5545 (MO, TU, WE, TH, FR, SA, SU)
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