// Servicio de almacenamiento local aislado por usuario para MediTracker
import { AuthService } from '../auth/auth';

const getScopedKey = (baseKey) => {
  const user = AuthService.getCurrentUser();
  const username = user?.username ? user.username.toLowerCase() : 'default';
  const scopedKey = `meditracker_${username}_${baseKey}`;

  // Migración automática de datos globales previos al primer usuario que entre
  const legacyKey = `meditracker_${baseKey}`;
  const legacyData = localStorage.getItem(legacyKey);
  if (legacyData && !localStorage.getItem(scopedKey)) {
    localStorage.setItem(scopedKey, legacyData);
    localStorage.removeItem(legacyKey);
  }

  return scopedKey;
};

export const StorageService = {
  // Obtener tratamientos activos
  getTratamientos: () => {
    try {
      const data = localStorage.getItem(getScopedKey('tratamientos'));
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("Error al leer tratamientos:", error);
      return [];
    }
  },

  // Guardar un nuevo tratamiento
  saveTratamiento: (nuevoTratamiento) => {
    try {
      const key = getScopedKey('tratamientos');
      const tratamientos = StorageService.getTratamientos();
      const tratamientosActualizados = [
        { id: Date.now(), fechaInicio: new Date().toLocaleDateString(), ...nuevoTratamiento },
        ...tratamientos
      ];
      localStorage.setItem(key, JSON.stringify(tratamientosActualizados));
      return tratamientosActualizados;
    } catch (error) {
      console.error("Error al guardar tratamiento:", error);
      return null;
    }
  },

  // Actualizar tratamiento existente
  actualizarTratamiento: (id, datosActualizados) => {
    try {
      const key = getScopedKey('tratamientos');
      const tratamientos = StorageService.getTratamientos();
      const actualizados = tratamientos.map(t =>
        t.id === id ? { ...t, ...datosActualizados } : t
      );
      localStorage.setItem(key, JSON.stringify(actualizados));
      return actualizados;
    } catch (error) {
      console.error("Error al actualizar tratamiento:", error);
      return [];
    }
  },

  // Mover un tratamiento al historial (completado o eliminado) con estatus
  archivarTratamiento: (id, estatus) => {
    try {
      const keyTratamientos = getScopedKey('tratamientos');
      const keyHistorial = getScopedKey('historial');

      const tratamientos = StorageService.getTratamientos();
      const aArchivar = tratamientos.find(t => t.id === id);

      if (!aArchivar) return;

      const nuevosTratamientos = tratamientos.filter(t => t.id !== id);
      localStorage.setItem(keyTratamientos, JSON.stringify(nuevosTratamientos));

      const historial = StorageService.getHistorial();
      const nuevoHistorial = [
        { ...aArchivar, estatus, fechaCierre: new Date().toLocaleDateString() },
        ...historial
      ];
      localStorage.setItem(keyHistorial, JSON.stringify(nuevoHistorial));
    } catch (error) {
      console.error("Error al archivar tratamiento:", error);
    }
  },

  // Obtener el historial de tratamientos
  getHistorial: () => {
    try {
      const data = localStorage.getItem(getScopedKey('historial'));
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("Error al leer historial:", error);
      return [];
    }
  },

  // Bitácora de observaciones
  getBitacora: () => {
    try {
      const data = localStorage.getItem(getScopedKey('bitacora'));
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("Error al leer bitácora:", error);
      return [];
    }
  },

  saveNotaBitacora: (nota) => {
    try {
      const key = getScopedKey('bitacora');
      const bitacora = StorageService.getBitacora();
      const nuevaBitacora = [{ id: Date.now(), fecha: new Date().toISOString(), ...nota }, ...bitacora];
      localStorage.setItem(key, JSON.stringify(nuevaBitacora));
      return nuevaBitacora;
    } catch (error) {
      console.error("Error al guardar nota:", error);
      return null;
    }
  }
};