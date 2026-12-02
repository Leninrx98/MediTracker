// Servicio de almacenamiento local aislado por usuario para MediTracker
import { AuthService } from '../auth/auth';
import { sanitizeTratamiento, sanitizeNotaBitacora } from '../security/sanitizer';

const getScopedKeyForUser = (username, baseKey) => {
  const userNorm = username ? username.toLowerCase().trim() : 'default';
  return `meditracker_${userNorm}_${baseKey}`;
};

const getScopedKey = (baseKey) => {
  const user = AuthService.getCurrentUser();
  const username = user?.username ? user.username.toLowerCase() : 'default';
  const scopedKey = getScopedKeyForUser(username, baseKey);

  // Migración automática de datos globales previos al primer usuario que entre
  const legacyKey = `meditracker_${baseKey}`;
  const legacyData = localStorage.getItem(legacyKey);
  if (legacyData && !localStorage.getItem(scopedKey)) {
    localStorage.setItem(scopedKey, legacyData);
    localStorage.removeItem(legacyKey);
  }

  return scopedKey;
};

const emitirCambioDatos = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('meditracker:datos-actualizados'));
  }
};

export const StorageService = {
  // Obtener tratamientos activos
  getTratamientos: () => {
    try {
      const data = localStorage.getItem(getScopedKey('tratamientos'));
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error al leer tratamientos:', error);
      return [];
    }
  },

  // Guardar un nuevo tratamiento (soporta modoTemporal: 'nuevo' | 'en_curso' | 'historial')
  saveTratamiento: (nuevoTratamiento) => {
    try {
      const datosLimpios = sanitizeTratamiento(nuevoTratamiento);
      const idGenerado = datosLimpios.id || Date.now() + Math.floor(Math.random() * 1000);
      const registroBase = {
        id: idGenerado,
        fechaInicio: new Date().toLocaleDateString(),
        ...datosLimpios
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
        emitirCambioDatos();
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
      emitirCambioDatos();
      return {
        tratamientos: tratamientosActualizados,
        registroGuardado: registroBase
      };
    } catch (error) {
      console.error('Error al guardar tratamiento:', error);
      return null;
    }
  },

  // Actualizar tratamiento existente y auditar cambios de dosis/pauta en bitácora clínica
  actualizarTratamiento: (id, datosActualizados) => {
    try {
      const datosLimpios = sanitizeTratamiento(datosActualizados);
      const key = getScopedKey('tratamientos');
      const tratamientos = StorageService.getTratamientos();
      const previo = tratamientos.find((t) => t.id === id);

      const actualizados = tratamientos.map((t) =>
        t.id === id ? { ...t, ...datosLimpios } : t
      );
      localStorage.setItem(key, JSON.stringify(actualizados));

      // Registrar hito cronológico automático si cambió dosis, frecuencia o intervalo
      if (previo) {
        const dosisAnterior = (previo.dosis || '').trim();
        const dosisNueva =
          datosLimpios.dosis !== undefined ? (datosLimpios.dosis || '').trim() : dosisAnterior;
        const frecAnterior = (previo.frecuencia || '').trim();
        const frecNueva =
          datosLimpios.frecuencia !== undefined
            ? (datosLimpios.frecuencia || '').trim()
            : frecAnterior;
        const intervAnterior = previo.intervaloHoras ?? null;
        const intervNuevo =
          datosLimpios.intervaloHoras !== undefined
            ? datosLimpios.intervaloHoras
            : intervAnterior;

        const huboCambioPosologia =
          dosisAnterior !== dosisNueva ||
          frecAnterior !== frecNueva ||
          intervAnterior !== intervNuevo;

        if (huboCambioPosologia) {
          const detallesCambio = [];
          if (dosisAnterior !== dosisNueva) {
            detallesCambio.push(`Dosis: "${dosisAnterior || 'Sin dosis'}" → "${dosisNueva || 'Sin dosis'}"`);
          }
          if (frecAnterior !== frecNueva) {
            detallesCambio.push(`Pauta: "${frecAnterior || 'Sin pauta'}" → "${frecNueva || 'Sin pauta'}"`);
          } else if (intervAnterior !== intervNuevo) {
            detallesCambio.push(`Intervalo: c/${intervAnterior || '?'}h → c/${intervNuevo || '?'}h`);
          }

          const keyBitacora = getScopedKey('bitacora');
          const bitacora = StorageService.getBitacora();
          const eventoCambio = sanitizeNotaBitacora({
            id: Date.now() + Math.floor(Math.random() * 100),
            fecha: new Date().toISOString(),
            categoria: 'Cambio de Dosis',
            esEventoSistema: true,
            tratamientoId: previo.id,
            medicamento: datosLimpios.medicamento || previo.medicamento,
            medico: datosLimpios.medico || previo.medico,
            especialidad: datosLimpios.especialidad || previo.especialidad,
            titulo: `Ajuste de tratamiento: ${datosLimpios.medicamento || previo.medicamento}`,
            descripcion: detallesCambio.join(' • ')
          });
          localStorage.setItem(keyBitacora, JSON.stringify([eventoCambio, ...bitacora]));
        }
      }

      emitirCambioDatos();
      return actualizados;
    } catch (error) {
      console.error('Error al actualizar tratamiento:', error);
      return [];
    }
  },

  // Configurar o reponer el inventario (stock) de un tratamiento
  establecerStockTratamiento: (id, { stockActual, stockMinimo = 3, unidadStock = 'unidades' }) => {
    const numActual =
      stockActual === '' || stockActual === null || stockActual === undefined
        ? null
        : Math.max(0, Number(stockActual) || 0);
    const numMinimo = Math.max(0, Number(stockMinimo) || 0);

    return StorageService.actualizarTratamiento(id, {
      stockActual: numActual,
      stockMinimo: numActual !== null ? numMinimo : null,
      unidadStock: unidadStock || 'unidades'
    });
  },

  // Incrementar o descontar unidades del stock actual para un usuario específico (soporta segundo plano)
  ajustarStockTratamientoPorUsuario: (username, id, delta = -1) => {
    try {
      const key = getScopedKeyForUser(username, 'tratamientos');
      const raw = localStorage.getItem(key);
      const tratamientos = raw ? JSON.parse(raw) : [];
      let huboCambio = false;

      const actualizados = tratamientos.map((t) => {
        if (String(t.id) !== String(id)) return t;
        if (t.stockActual === null || t.stockActual === undefined || t.stockActual === '') return t;
        const nuevoStock = Math.max(0, Number(t.stockActual) + delta);
        huboCambio = true;
        return { ...t, stockActual: nuevoStock };
      });

      if (huboCambio) {
        localStorage.setItem(key, JSON.stringify(actualizados));
        emitirCambioDatos();
      }
      return actualizados;
    } catch (error) {
      console.error('Error al ajustar stock por usuario:', error);
      return [];
    }
  },

  // Incrementar o descontar unidades del stock actual del perfil activo
  ajustarStockTratamiento: (id, delta = -1) => {
    const user = AuthService.getCurrentUser();
    const username = user?.username ? user.username.toLowerCase() : 'default';
    return StorageService.ajustarStockTratamientoPorUsuario(username, id, delta);
  },

  // Mover un tratamiento al historial (completado o eliminado) con estatus
  archivarTratamiento: (id, estatus) => {
    try {
      const keyTratamientos = getScopedKey('tratamientos');
      const keyHistorial = getScopedKey('historial');

      const tratamientos = StorageService.getTratamientos();
      const aArchivar = tratamientos.find((t) => t.id === id);

      if (!aArchivar) return;

      const nuevosTratamientos = tratamientos.filter((t) => t.id !== id);
      localStorage.setItem(keyTratamientos, JSON.stringify(nuevosTratamientos));

      const historial = StorageService.getHistorial();
      const registroArchivado = sanitizeTratamiento({
        ...aArchivar,
        estatus,
        fechaCierre: new Date().toLocaleDateString()
      });
      const nuevoHistorial = [registroArchivado, ...historial];
      localStorage.setItem(keyHistorial, JSON.stringify(nuevoHistorial));
      emitirCambioDatos();
    } catch (error) {
      console.error('Error al archivar tratamiento:', error);
    }
  },

  // Obtener el historial de tratamientos
  getHistorial: () => {
    try {
      const data = localStorage.getItem(getScopedKey('historial'));
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error al leer historial:', error);
      return [];
    }
  },

  // Bitácora de observaciones clínicas
  getBitacora: () => {
    try {
      const data = localStorage.getItem(getScopedKey('bitacora'));
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error al leer bitácora:', error);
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
      const notaLimpia = sanitizeNotaBitacora({
        id: Date.now() + Math.floor(Math.random() * 100),
        fecha: new Date().toISOString(),
        ...nota
      });
      const nuevaBitacora = [notaLimpia, ...bitacora];
      localStorage.setItem(key, JSON.stringify(nuevaBitacora));
      emitirCambioDatos();
      return nuevaBitacora;
    } catch (error) {
      console.error('Error al guardar nota:', error);
      return null;
    }
  }
};