// Servicio de almacenamiento local aislado por usuario para Exámenes y Estudios Médicos
import { AuthService } from '../auth/auth';
import { sanitizeExamen } from '../security/sanitizer';

const getExamenesKey = () => {
  const user = AuthService.getCurrentUser();
  const username = user?.username ? user.username.toLowerCase() : 'default';
  const scopedKey = `meditracker_${username}_examenes`;

  const legacyKey = 'meditracker_examenes';
  const legacyData = localStorage.getItem(legacyKey);
  if (legacyData && !localStorage.getItem(scopedKey)) {
    localStorage.setItem(scopedKey, legacyData);
    localStorage.removeItem(legacyKey);
  }

  return scopedKey;
};

export const ExamenesStorageService = {
  getExamenes: () => {
    try {
      const data = localStorage.getItem(getExamenesKey());
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error al obtener exámenes:', error);
      return [];
    }
  },

  saveExamen: (nuevoExamen) => {
    try {
      const key = getExamenesKey();
      const examenes = ExamenesStorageService.getExamenes();
      const examenLimpio = sanitizeExamen({
        id: Date.now(),
        fechaRegistro: new Date().toLocaleDateString(),
        ...nuevoExamen
      });
      const actualizados = [examenLimpio, ...examenes];
      localStorage.setItem(key, JSON.stringify(actualizados));
      return actualizados;
    } catch (error) {
      console.error('Error al guardar examen:', error);
      return null;
    }
  },

  actualizarExamen: (id, datosActualizados) => {
    try {
      const key = getExamenesKey();
      const examenes = ExamenesStorageService.getExamenes();
      const datosLimpios = sanitizeExamen(datosActualizados);
      const actualizados = examenes.map((e) =>
        e.id === id ? { ...e, ...datosLimpios } : e
      );
      localStorage.setItem(key, JSON.stringify(actualizados));
      return actualizados;
    } catch (error) {
      console.error('Error al actualizar examen:', error);
      return [];
    }
  },

  deleteExamen: (id) => {
    try {
      const key = getExamenesKey();
      const examenes = ExamenesStorageService.getExamenes();
      const filtrados = examenes.filter((e) => e.id !== id);
      localStorage.setItem(key, JSON.stringify(filtrados));
      return filtrados;
    } catch (error) {
      console.error('Error al eliminar examen:', error);
      return [];
    }
  }
};