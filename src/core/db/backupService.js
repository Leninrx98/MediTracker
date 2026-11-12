// Servicio de Respaldo y Privacidad Offline (Exportar / Importar JSON)

const BACKUP_KEYS = {
  TRATAMIENTOS: 'meditracker_tratamientos',
  HISTORIAL: 'meditracker_historial',
  BITACORA: 'meditracker_bitacora',
  CONSULTAS: 'meditracker_consultas',
  EXAMENES: 'meditracker_examenes'
};

export const BackupService = {
  // Recopila todos los datos clínicos y dispara la descarga de un archivo .json
  exportarDatos: () => {
    try {
      const payload = {
        app: 'MediTracker',
        version: '1.0',
        fechaExportacion: new Date().toISOString(),
        datos: {
          tratamientos: JSON.parse(localStorage.getItem(BACKUP_KEYS.TRATAMIENTOS) || '[]'),
          historial: JSON.parse(localStorage.getItem(BACKUP_KEYS.HISTORIAL) || '[]'),
          bitacora: JSON.parse(localStorage.getItem(BACKUP_KEYS.BITACORA) || '[]'),
          consultas: JSON.parse(localStorage.getItem(BACKUP_KEYS.CONSULTAS) || '[]'),
          examenes: JSON.parse(localStorage.getItem(BACKUP_KEYS.EXAMENES) || '[]')
        }
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const fechaCorta = new Date().toISOString().split('T')[0];

      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `MediTracker_Respaldo_${fechaCorta}.json`;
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

  // Lee un archivo .json seleccionado por el usuario y restaura las colecciones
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

          // Validación estricta de estructura
          if (contenido.app !== 'MediTracker' || !contenido.datos) {
            resolve({ ok: false, error: 'El archivo no es un respaldo válido de MediTracker.' });
            return;
          }

          const { tratamientos, historial, bitacora, consultas, examenes } = contenido.datos;

          if (Array.isArray(tratamientos)) localStorage.setItem(BACKUP_KEYS.TRATAMIENTOS, JSON.stringify(tratamientos));
          if (Array.isArray(historial)) localStorage.setItem(BACKUP_KEYS.HISTORIAL, JSON.stringify(historial));
          if (Array.isArray(bitacora)) localStorage.setItem(BACKUP_KEYS.BITACORA, JSON.stringify(bitacora));
          if (Array.isArray(consultas)) localStorage.setItem(BACKUP_KEYS.CONSULTAS, JSON.stringify(consultas));
          if (Array.isArray(examenes)) localStorage.setItem(BACKUP_KEYS.EXAMENES, JSON.stringify(examenes));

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