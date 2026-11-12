// Servicio de Respaldo y Privacidad Offline aislado por usuario
import { AuthService } from '../auth/auth';

const getUserPrefix = () => {
  const user = AuthService.getCurrentUser();
  return user?.username ? user.username.toLowerCase() : 'default';
};

const getBackupKeys = () => {
  const prefix = getUserPrefix();
  return {
    TRATAMIENTOS: `meditracker_${prefix}_tratamientos`,
    HISTORIAL: `meditracker_${prefix}_historial`,
    BITACORA: `meditracker_${prefix}_bitacora`,
    CONSULTAS: `meditracker_${prefix}_consultas`,
    EXAMENES: `meditracker_${prefix}_examenes`
  };
};

export const BackupService = {
  exportarDatos: () => {
    try {
      const keys = getBackupKeys();
      const prefix = getUserPrefix();

      const payload = {
        app: 'MediTracker',
        version: '1.1',
        usuario: prefix,
        fechaExportacion: new Date().toISOString(),
        datos: {
          tratamientos: JSON.parse(localStorage.getItem(keys.TRATAMIENTOS) || '[]'),
          historial: JSON.parse(localStorage.getItem(keys.HISTORIAL) || '[]'),
          bitacora: JSON.parse(localStorage.getItem(keys.BITACORA) || '[]'),
          consultas: JSON.parse(localStorage.getItem(keys.CONSULTAS) || '[]'),
          examenes: JSON.parse(localStorage.getItem(keys.EXAMENES) || '[]')
        }
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const fechaCorta = new Date().toISOString().split('T')[0];

      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `MediTracker_${prefix}_${fechaCorta}.json`;
      document.body.appendChild(enlace);
      enlace.click();
      document.body.removeChild(enlace);
      URL.revokeObjectURL(url);

      return { ok: true };
    } catch (error) {
      console.error('Error al exportar respaldo:', error);
      return { ok: false, error: 'No se pudo generar el archivo de respaldo.' };
    }
  },

  importarDatos: (archivo) => {
    return new Promise((resolve) => {
      if (!archivo) {
        resolve({ ok: false, error: 'No se seleccionó ningún archivo.' });
        return;
      }

      const lector = new FileReader();

      lector.onload = (evento) => {
        try {
          const contenido = JSON.parse(evento.target.result);

          if (contenido.app !== 'MediTracker' || !contenido.datos) {
            resolve({ ok: false, error: 'El archivo no es un respaldo válido de MediTracker.' });
            return;
          }

          const keys = getBackupKeys();
          const { tratamientos, historial, bitacora, consultas, examenes } = contenido.datos;

          if (Array.isArray(tratamientos)) localStorage.setItem(keys.TRATAMIENTOS, JSON.stringify(tratamientos));
          if (Array.isArray(historial)) localStorage.setItem(keys.HISTORIAL, JSON.stringify(historial));
          if (Array.isArray(bitacora)) localStorage.setItem(keys.BITACORA, JSON.stringify(bitacora));
          if (Array.isArray(consultas)) localStorage.setItem(keys.CONSULTAS, JSON.stringify(consultas));
          if (Array.isArray(examenes)) localStorage.setItem(keys.EXAMENES, JSON.stringify(examenes));

          resolve({ ok: true });
        } catch (error) {
          console.error('Error al procesar respaldo:', error);
          resolve({ ok: false, error: 'El archivo está corrupto o no tiene formato JSON válido.' });
        }
      };

      lector.onerror = () => {
        resolve({ ok: false, error: 'Error al leer el archivo desde el dispositivo.' });
      };

      lector.readAsText(archivo);
    });
  }
};