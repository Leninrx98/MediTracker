// Servicio de almacenamiento local para Consultas y Directorio Médico

const CONSULTAS_KEY = 'meditracker_consultas';

export const ConsultasStorageService = {
  // Obtener todas las consultas
  getConsultas: () => {
    try {
      const data = localStorage.getItem(CONSULTAS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("Error al obtener consultas:", error);
      return [];
    }
  },

  // Guardar una nueva consulta / médico
  saveConsulta: (nuevaConsulta) => {
    try {
      const consultas = ConsultasStorageService.getConsultas();
      const actualizadas = [
        { id: Date.now(), ...nuevaConsulta },
        ...consultas
      ];
      localStorage.setItem(CONSULTAS_KEY, JSON.stringify(actualizadas));
      return actualizadas;
    } catch (error) {
      console.error("Error al guardar consulta:", error);
      return null;
    }
  },

  // Eliminar una consulta
  deleteConsulta: (id) => {
    try {
      const consultas = ConsultasStorageService.getConsultas();
      const filtradas = consultas.filter(c => c.id !== id);
      localStorage.setItem(CONSULTAS_KEY, JSON.stringify(filtradas));
      return filtradas;
    } catch (error) {
      console.error("Error al eliminar consulta:", error);
      return [];
    }
  }
};