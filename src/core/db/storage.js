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

  // Guardar un nuevo tratamiento (soporta modoTemporal: 'nuevo' | 'en_curso' | 'historial')
  saveTratamiento: (nuevoTratamiento) => {
    try {
      const idGenerado = nuevoTratamiento.id || Date.now() + Math.floor(Math.random() * 1000);
      const registroBase = {
        id: idGenerado,
        fechaInicio: new Date().toLocaleDateString(),
        ...nuevoTratamiento
      };

      // Modo 3: Historial médico finalizado (Expediente) -> va directo al archivo histórico sin activar alarmas
      if (registroBase.modoTemporal === 'historial' || registroBase.esHistorialExpediente) {
        const keyHistorial = getScopedKey('historial');
        const historial = StorageService.getHistorial();
        const nuevoHistorial = [
          {
            ...registroBase,
            esHistorialExpediente: true,
            horasCalculadas: [],
            horaInicio: null,
            estatus: registroBase.estatus || 'Completado (Expediente)',
            fechaCierre: registroBase.fechaFinISO || new Date().toLocaleDateString()
          },
          ...historial
        ];
        localStorage.setItem(keyHistorial, JSON.stringify(nuevoHistorial));
        return {
          tratamientos: StorageService.getTratamientos(),
          historial: nuevoHistorial,
          registroGuardado: nuevoHistorial[0]
        };
      }

      const key = getScopedKey('tratamientos');
      const tratamientos = StorageService.getTratamientos();
      const tratamientosActualizados = [registroBase, ...tratamientos];
      localStorage.setItem(key, JSON.stringify(tratamientosActualizados));
      return {
        tratamientos: tratamientosActualizados,
        registroGuardado: registroBase
      };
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

  // Configurar o reponer el inventario (stock) de un tratamiento
  establecerStockTratamiento: (id, { stockActual, stockMinimo = 3, unidadStock = 'unidades' }) => {
    const numActual = stockActual === '' || stockActual === null || stockActual === undefined
      ? null
      : Math.max(0, Number(stockActual) || 0);
    const numMinimo = Math.max(0, Number(stockMinimo) || 0);

    return StorageService.actualizarTratamiento(id, {
      stockActual: numActual,
      stockMinimo: numActual !== null ? numMinimo : null,
      unidadStock: unidadStock || 'unidades'
    });
  },

  // Incrementar o descontar unidades del stock actual
  ajustarStockTratamiento: (id, delta = -1) => {
    try {
      const key = getScopedKey('tratamientos');
      const tratamientos = StorageService.getTratamientos();
      const actualizados = tratamientos.map((t) => {
        if (t.id !== id) return t;
        if (t.stockActual === null || t.stockActual === undefined) return t;
        const nuevoStock = Math.max(0, Number(t.stockActual) + delta);
        return { ...t, stockActual: nuevoStock };
      });
      localStorage.setItem(key, JSON.stringify(actualizados));
      return actualizados;
    } catch (error) {
      console.error("Error al ajustar stock:", error);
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

  // Bitácora de observaciones clínicas
  getBitacora: () => {
    try {
      const data = localStorage.getItem(getScopedKey('bitacora'));
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error("Error al leer bitácora:", error);
      return [];
    }
  },

  getBitacoraPorTratamiento: (tratamientoId) => {
    return StorageService.getBitacora().filter((nota) => nota.tratamientoId === tratamientoId);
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