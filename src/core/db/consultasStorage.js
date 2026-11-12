// Servicio de almacenamiento local aislado por usuario para Consultas y Directorio Médico
import { AuthService } from '../auth/auth';

const getConsultasKey = () => {
  const user = AuthService.getCurrentUser();
  const username = user?.username ? user.username.toLowerCase() : 'default';
  const scopedKey = `meditracker_${username}_consultas`;

  const legacyKey = 'meditracker_consultas';
  const legacyData = localStorage.getItem(legacyKey);
  if (legacyData && !localStorage.getItem(scopedKey)) {
    localStorage.setItem(scopedKey, legacyData);
    localStorage.removeItem(legacyKey);
  }

  return scopedKey;
};

export const ConsultasStorageService = {
  getConsultas: () => {
    try {
      const data = localStorage.getItem(getConsultasKey());
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("Error al obtener consultas:", error);
      return [];
    }
  },

  saveConsulta: (nuevaConsulta) => {
    try {
      const key = getConsultasKey();
      const consultas = ConsultasStorageService.getConsultas();
      const actualizadas = [
        { id: Date.now(), ...nuevaConsulta },
        ...consultas
      ];
      localStorage.setItem(key, JSON.stringify(actualizadas));
      return actualizadas;
    } catch (error) {
      console.error("Error al guardar consulta:", error);
      return null;
    }
  },

  deleteConsulta: (id) => {
    try {
      const key = getConsultasKey();
      const consultas = ConsultasStorageService.getConsultas();
      const filtradas = consultas.filter(c => c.id !== id);
      localStorage.setItem(key, JSON.stringify(filtradas));
      return filtradas;
    } catch (error) {
      console.error("Error al eliminar consulta:", error);
      return [];
    }
  }
};