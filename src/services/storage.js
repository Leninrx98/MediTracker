// Servicio de almacenamiento local actualizado para MediTracker

const STORAGE_KEYS = {
  TRATAMIENTOS: 'meditracker_tratamientos',
  HISTORIAL: 'meditracker_historial',
  BITACORA: 'meditracker_bitacora'
};

export const StorageService = {
  // Obtener tratamientos activos
  getTratamientos: () => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.TRATAMIENTOS);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("Error al leer tratamientos:", error);
      return [];
    }
  },

  // Guardar un nuevo tratamiento
  saveTratamiento: (nuevoTratamiento) => {
    try {
      const tratamientos = StorageService.getTratamientos();
      const tratamientosActualizados = [
        { id: Date.now(), fechaInicio: new Date().toLocaleDateString(), ...nuevoTratamiento },
        ...tratamientos
      ];
      localStorage.setItem(STORAGE_KEYS.TRATAMIENTOS, JSON.stringify(tratamientosActualizados));
      return tratamientosActualizados;
    } catch (error) {
      console.error("Error al guardar tratamiento:", error);
      return null;
    }
  },
  // Añadir esta función dentro de StorageService:

actualizarTratamiento: (id, datosActualizados) => {
  try {
    const tratamientos = StorageService.getTratamientos();
    const actualizados = tratamientos.map(t => 
      t.id === id ? { ...t, ...datosActualizados } : t
    );
    localStorage.setItem('meditracker_tratamientos', JSON.stringify(actualizados));
    return actualizados;
  } catch (error) {
    console.error("Error al actualizar tratamiento:", error);
    return [];
  }
},

  // Mover un tratamiento al historial (completado o eliminado) con estatus
  archivarTratamiento: (id, estatus) => {
    try {
      const tratamientos = StorageService.getTratamientos();
      const aArchivar = tratamientos.find(t => t.id === id);
      
      if (!aArchivar) return;

      // Filtramos el activo
      const nuevosTratamientos = tratamientos.filter(t => t.id !== id);
      localStorage.setItem(STORAGE_KEYS.TRATAMIENTOS, JSON.stringify(nuevosTratamientos));

      // Guardamos en historial
      const historial = StorageService.getHistorial();
      const nuevoHistorial = [
        { ...aArchivar, estatus, fechaCierre: new Date().toLocaleDateString() },
        ...historial
      ];
      localStorage.setItem(STORAGE_KEYS.HISTORIAL, JSON.stringify(nuevoHistorial));
    } catch (error) {
      console.error("Error al archivar tratamiento:", error);
    }
  },

  // Obtener el historial de tratamientos
  getHistorial: () => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.HISTORIAL);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("Error al leer historial:", error);
      return [];
    }
  },

  // Bitácora de observaciones
  getBitacora: () => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.BITACORA);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("Error al leer bitácora:", error);
      return [];
    }
  },

  saveNotaBitacora: (nota) => {
    try {
      const bitacora = StorageService.getBitacora();
      const nuevaBitacora = [{ id: Date.now(), fecha: new Date().toISOString(), ...nota }, ...bitacora];
      localStorage.setItem(STORAGE_KEYS.BITACORA, JSON.stringify(nuevaBitacora));
      return nuevaBitacora;
    } catch (error) {
      console.error("Error al guardar nota:", error);
      return null;
    }
  }
  
};