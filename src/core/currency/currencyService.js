// Servicio centralizado de Tasa BCV y Conversión Multimoneda (VES <-> USD) para MediTracker

const CURRENCY_KEY = 'meditracker_tasa_bcv';

export const CurrencyService = {
  // Obtener la configuración actual de la tasa BCV guardada localmente
  getTasaConfig: () => {
    try {
      const data = localStorage.getItem(CURRENCY_KEY);
      if (data) {
        return JSON.parse(data);
      }
      return {
        tasa: 0,
        fechaActualizacion: null,
        origen: 'Manual'
      };
    } catch (error) {
      console.error('Error al leer tasa BCV:', error);
      return { tasa: 0, fechaActualizacion: null, origen: 'Manual' };
    }
  },

  // Guardar tasa manualmente (Modo Offline-First)
  setTasaManual: (valorTasa) => {
    try {
      const tasaNumerica = parseFloat(valorTasa);
      if (isNaN(tasaNumerica) || tasaNumerica <= 0) {
        return { ok: false, error: 'Ingresa un valor numérico válido mayor a 0.' };
      }

      const config = {
        tasa: Number(tasaNumerica.toFixed(2)),
        fechaActualizacion: new Date().toISOString(),
        origen: 'Manual'
      };

      localStorage.setItem(CURRENCY_KEY, JSON.stringify(config));
      return { ok: true, config };
    } catch (error) {
      console.error('Error al guardar tasa manual:', error);
      return { ok: false, error: 'No se pudo guardar la tasa en el dispositivo.' };
    }
  },

  // Sincronizar tasa oficial BCV desde API pública cuando hay conexión
  sincronizarTasaBCV: async () => {
    try {
      const respuesta = await fetch('https://ve.dolarapi.com/v1/dolares/oficial');
      if (!respuesta.ok) {
        throw new Error('No se pudo contactar el servicio de tasa BCV.');
      }

      const data = await respuesta.json();
      const promedio = parseFloat(data?.promedio);

      if (isNaN(promedio) || promedio <= 0) {
        throw new Error('Respuesta inválida del servidor BCV.');
      }

      const config = {
        tasa: Number(promedio.toFixed(2)),
        fechaActualizacion: new Date().toISOString(),
        origen: 'BCV Oficial'
      };

      localStorage.setItem(CURRENCY_KEY, JSON.stringify(config));
      return { ok: true, config };
    } catch (error) {
      console.error('Error al sincronizar tasa BCV:', error);
      return {
        ok: false,
        error: 'Sin conexión o servicio no disponible. Puedes ingresarla manualmente.'
      };
    }
  },

  // Utilidades de conversión para usar en Consultas, Tratamientos y Exámenes
  usdToVes: (montoUsd) => {
    const { tasa } = CurrencyService.getTasaConfig();
    const num = parseFloat(montoUsd) || 0;
    return tasa > 0 ? Number((num * tasa).toFixed(2)) : 0;
  },

  vesToUsd: (montoVes) => {
    const { tasa } = CurrencyService.getTasaConfig();
    const num = parseFloat(montoVes) || 0;
    return tasa > 0 ? Number((num / tasa).toFixed(2)) : 0;
  },

  formatVes: (monto) => {
    return new Intl.NumberFormat('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(monto || 0);
  },

  formatUsd: (monto) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(monto || 0);
  }
};