// Servicio centralizado Multimoneda (USD BCV, EUR BCV, USDT Binance) para MediTracker

const TASAS_KEY = 'meditracker_tasas_multiples';

const DEFAULT_TASAS = {
  USD_BCV: { valor: 0, fecha: null, origen: 'Manual', label: 'USD (BCV)' },
  EUR_BCV: { valor: 0, fecha: null, origen: 'Manual', label: 'EUR (BCV)' },
  USDT_BIN: { valor: 0, fecha: null, origen: 'Manual', label: 'USDT (Binance)' }
};

export const CurrencyService = {
  getTasas: () => {
    try {
      const data = localStorage.getItem(TASAS_KEY);
      return data ? { ...DEFAULT_TASAS, ...JSON.parse(data) } : DEFAULT_TASAS;
    } catch (error) {
      console.error('Error al leer tasas:', error);
      return DEFAULT_TASAS;
    }
  },

  setTasaManual: (tipoMoneda, valor) => {
    try {
      const num = parseFloat(valor);
      if (isNaN(num) || num <= 0) return { ok: false, error: 'Valor inválido' };

      const tasas = CurrencyService.getTasas();
      tasas[tipoMoneda] = {
        ...tasas[tipoMoneda],
        valor: Number(num.toFixed(2)),
        fecha: new Date().toISOString(),
        origen: 'Manual'
      };

      localStorage.setItem(TASAS_KEY, JSON.stringify(tasas));
      return { ok: true, tasas };
    } catch (error) {
      return { ok: false, error: 'Error al guardar la tasa' };
    }
  },

  sincronizarTasas: async () => {
    try {
      // endpoints oficiales de la API pública para Venezuela
      const urls = {
        USD_BCV: 'https://ve.dolarapi.com/v1/dolares/oficial',
        EUR_BCV: 'https://ve.dolarapi.com/v1/euros/oficial',
        USDT_BIN: 'https://ve.dolarapi.com/v1/dolares/binance'
      };

      const fetchPromesas = Object.entries(urls).map(async ([key, url]) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Fallo ${key}`);
        const data = await res.json();
        return { key, valor: parseFloat(data.promedio) };
      });

      const resultados = await Promise.allSettled(fetchPromesas);
      const tasasActuales = CurrencyService.getTasas();
      let actualizadas = 0;

      resultados.forEach((res) => {
        if (res.status === 'fulfilled' && res.value.valor > 0) {
          const { key, valor } = res.value;
          tasasActuales[key] = {
            ...tasasActuales[key],
            valor: Number(valor.toFixed(2)),
            fecha: new Date().toISOString(),
            origen: 'API'
          };
          actualizadas++;
        }
      });

      if (actualizadas > 0) {
        localStorage.setItem(TASAS_KEY, JSON.stringify(tasasActuales));
        return { ok: true, tasas: tasasActuales, mensaje: `Se actualizaron ${actualizadas} tasas.` };
      } else {
        return { ok: false, error: 'No se pudo obtener ninguna tasa nueva.' };
      }
    } catch (error) {
      return { ok: false, error: 'Error de conexión al sincronizar.' };
    }
  },

  // Convierte cualquier moneda extranjera a Bolívares usando la tasa correspondiente
  convertToVes: (montoExtranjero, tipoMoneda) => {
    const tasas = CurrencyService.getTasas();
    const tasa = tasas[tipoMoneda]?.valor || 0;
    const num = parseFloat(montoExtranjero) || 0;
    return tasa > 0 ? Number((num * tasa).toFixed(2)) : 0;
  },

  // Convierte de Bolívares a la moneda extranjera seleccionada
  convertFromVes: (montoVes, tipoMoneda) => {
    const tasas = CurrencyService.getTasas();
    const tasa = tasas[tipoMoneda]?.valor || 0;
    const num = parseFloat(montoVes) || 0;
    return tasa > 0 ? Number((num / tasa).toFixed(2)) : 0;
  },

  formatVes: (monto) => {
    return new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(monto || 0);
  },

  formatMoneda: (monto, tipoMoneda) => {
    const isEur = tipoMoneda === 'EUR_BCV';
    return new Intl.NumberFormat(isEur ? 'es-ES' : 'en-US', {
      style: 'currency',
      currency: isEur ? 'EUR' : 'USD'
    }).format(monto || 0);
  }
};