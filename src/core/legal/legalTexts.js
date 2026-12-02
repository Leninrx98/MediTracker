// Textos legales y control de consentimiento médico para cumplimiento de Google Play (Salud)

export const LEGAL_STORAGE_KEY = 'meditracker_legal_accepted';
export const LEGAL_TERMS_VERSION = '1.0.0';

export const FICHA_CLINICA_LEGAL_FOOTER =
  'Documento generado por MediTracker a partir de registros autodeclarados por el paciente. No constituye un informe diagnóstico oficial; requiere interpretación y validación clínica profesional.';

export const LEGAL_CONSENT_POINTS = [
  {
    id: 'herramienta',
    titulo: 'Herramienta de organización personal',
    descripcion:
      'MediTracker es una agenda y bitácora personal para llevar el control de tus tratamientos, horarios de tomas, consultas y exámenes médicos.'
  },
  {
    id: 'no_diagnostico',
    titulo: 'No constituye asesoramiento ni diagnóstico médico',
    descripcion:
      'La aplicación no emite diagnósticos, no prescribe medicamentos ni sustituye la consulta, evaluación o criterio de un profesional de la salud.'
  },
  {
    id: 'no_emergencias',
    titulo: 'No apta para emergencias médicas',
    descripcion:
      'Ante síntomas graves, reacciones adversas o una urgencia médica, contacta de inmediato a los servicios de emergencia o acude al centro asistencial más cercano.'
  },
  {
    id: 'privacidad_local',
    titulo: 'Tus datos viven solo en tu teléfono',
    descripcion:
      'Tu historial clínico, medicamentos y documentos adjuntos se guardan únicamente de forma local en este dispositivo, bajo tu control exclusivo.'
  }
];

export const LEGAL_DOCUMENTS = {
  aviso_medico: {
    id: 'aviso_medico',
    pestana: 'Aviso Médico',
    titulo: 'Aviso Médico y Descargo de Responsabilidad',
    actualizado: 'Diciembre 2026 • Versión 1.0',
    secciones: [
      {
        subtitulo: '1. Naturaleza exclusivamente informativa y organizativa',
        parrafos: [
          'MediTracker está diseñada únicamente como una herramienta de apoyo organizativo para que pacientes y cuidadores registren tratamientos indicados por su médico, horarios de administración, citas, exámenes y gastos asociados.',
          'Ninguna función, recordatorio, tabla de cumplimiento o resumen generado dentro de la aplicación constituye consejo médico, diagnóstico clínico, pronóstico ni prescripción farmacéutica.'
        ]
      },
      {
        subtitulo: '2. Relación médico-paciente insustituible',
        parrafos: [
          'Consulta siempre con un médico u otro profesional sanitario calificado antes de iniciar, modificar, suspender o ajustar la dosis o frecuencia de cualquier medicamento.',
          'Nunca ignores ni retrases la búsqueda de atención médica profesional por información registrada o visualizada en esta aplicación.'
        ]
      },
      {
        subtitulo: '3. Exclusión en situaciones de emergencia',
        parrafos: [
          'MediTracker no monitoriza signos vitales en tiempo real ni cuenta con sistemas de alerta asistencial. En caso de emergencia médica, acude de inmediato a un servicio de urgencias o llama al número local de emergencias.'
        ]
      },
      {
        subtitulo: '4. Exactitud de los registros y cálculos',
        parrafos: [
          'Toda la información clínica mostrada en la aplicación y en la Ficha Médica PDF proviene de datos ingresados o escaneados por el propio usuario. Verifica siempre las dosis y horarios directamente contra el récipe físico emitido por tu especialista.'
        ]
      }
    ]
  },
  privacidad: {
    id: 'privacidad',
    pestana: 'Privacidad',
    titulo: 'Política de Privacidad (100 % Offline)',
    actualizado: 'Diciembre 2026 • Versión 1.0',
    secciones: [
      {
        subtitulo: '1. Arquitectura local sin servidores externos',
        parrafos: [
          'MediTracker opera bajo un modelo 100 % local (offline-first). Tus perfiles familiares, tratamientos, registros de tomas, notas clínicas, exámenes y documentos PDF adjuntos se almacenan exclusivamente en la memoria interna de tu dispositivo (localStorage e IndexedDB).',
          'No poseemos servidores propios ni recopilamos, transmitimos, vendemos ni analizamos tus datos personales o de salud en la nube.'
        ]
      },
      {
        subtitulo: '2. Copias de seguridad y documentos bajo tu control',
        parrafos: [
          'Cuando utilizas las funciones "Guardar copia de seguridad" o "Descargar Ficha Médica (PDF)", el archivo se genera directamente en tu dispositivo y tú decides libremente dónde guardarlo o con qué especialista compartirlo.',
          'Si desinstalas la aplicación o borras los datos del navegador/app sin haber exportado una copia de seguridad previa, la información almacenada localmente se eliminará de forma permanente.'
        ]
      },
      {
        subtitulo: '3. Permisos del dispositivo',
        parrafos: [
          'Notificaciones y alarmas exactas: se utilizan exclusivamente para recordarte tus horarios programados de medicación incluso cuando la pantalla está apagada.',
          'Cámara y archivos: se utilizan únicamente cuando eliges escanear o adjuntar un récipe u orden médica para guardarlo en tu expediente local.'
        ]
      }
    ]
  },
  terminos: {
    id: 'terminos',
    pestana: 'Términos de Uso',
    titulo: 'Términos y Condiciones de Uso',
    actualizado: 'Diciembre 2026 • Versión 1.0',
    secciones: [
      {
        subtitulo: '1. Aceptación de los términos',
        parrafos: [
          'Al utilizar MediTracker confirmas haber leído y aceptado estos Términos de Uso, el Aviso Médico y la Política de Privacidad Offline.'
        ]
      },
      {
        subtitulo: '2. Uso personal y responsabilidad del usuario',
        parrafos: [
          'Se concede una licencia personal, gratuita y no exclusiva para gestionar tu historial de salud o el de familiares a tu cargo dentro de tu dispositivo.',
          'Eres responsable de mantener la seguridad física y el bloqueo de acceso de tu teléfono, así como de realizar copias de seguridad periódicas de tu expediente.'
        ]
      },
      {
        subtitulo: '3. Disponibilidad de recordatorios y tasas referenciales',
        parrafos: [
          'Aunque MediTracker programa alarmas nativas de alta prioridad, el funcionamiento de las notificaciones puede verse afectado por modos extremos de ahorro de batería del fabricante del teléfono. Mantén habilitados los permisos de alarmas y notificaciones.',
          'Las conversiones de costos entre divisas y Bolívares (BCV) tienen carácter estrictamente referencial para el presupuesto personal del usuario.'
        ]
      },
      {
        subtitulo: '4. Limitación de responsabilidad',
        parrafos: [
          'La aplicación se proporciona "tal cual", como herramienta de apoyo organizativo personal. Sus desarrolladores no asumen responsabilidad por decisiones clínicas tomadas sin supervisión médica profesional ni por la pérdida de datos derivada de fallos del dispositivo sin respaldo previo.'
        ]
      }
    ]
  }
};

export const hasAcceptedCurrentLegalTerms = () => {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(LEGAL_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return parsed?.accepted === true && parsed?.version === LEGAL_TERMS_VERSION;
  } catch {
    return false;
  }
};

export const acceptCurrentLegalTerms = () => {
  const payload = {
    accepted: true,
    version: LEGAL_TERMS_VERSION,
    acceptedAtISO: new Date().toISOString()
  };
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LEGAL_STORAGE_KEY, JSON.stringify(payload));
  }
  return payload;
};