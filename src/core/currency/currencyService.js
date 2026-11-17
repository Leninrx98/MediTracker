// Servicio centralizado Multimoneda Oficial BCV (USD y EUR) con precisión exacta sin redondeo

const TASAS_KEY = 'meditracker_tasas_multiples';

const DEFAULT_TASAS = {
  USD_BCV: { valor: 0, fecha: null, fechaVigencia: null, origen: 'Manual', label: 'USD (BCV)' },
  EUR_BCV: { valor: 0, fecha: null, fechaVigencia: null, origen: 'Manual', label: 'EUR (BCV)' }
};

export const CurrencyService = {
  getTasas: () => {
    try {
      const data = localStorage.getItem(TASAS_KEY);
      if (!data) return DEFAULT_TASAS;
      const parsed = JSON.parse(data);
      return {
        USD_BCV: { ...DEFAULT_TASAS.USD_BCV, ...parsed.USD_BCV },
        EUR_BCV: { ...DEFAULT_TASAS.EUR_BCV, ...parsed.EUR_BCV }
      };
    } catch (error) {
      console.error('Error al leer tasas:', error);
      return DEFAULT_TASAS;
    }
  },

  setTasaManual: (tipoMoneda, valor) => {
    try {
      // Soportar tanto coma como punto decimal en entrada manual
      const limpio = String(valor).replace(',', '.');
      const num = parseFloat(limpio);
      if (isNaN(num) || num <= 0) return { ok: false, error: 'Valor inválido' };

      const tasas = CurrencyService.getTasas();
      if (!tasas[tipoMoneda]) return { ok: false, error: 'Moneda no soportada' };

      const ahora = new Date().toISOString();
      tasas[tipoMoneda] = {
        ...tasas[tipoMoneda],
        valor: num, // Sin redondeo forzado
        fecha: ahora,
        fechaVigencia: ahora,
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
      const ahora = new Date().toISOString();

      const promesasOficiales = [
        fetch('https://ve.dolarapi.com/v1/dolares/oficial')
          .then((r) => r.json())
          .then((d) => ({
            key: 'USD_BCV',
            valor: parseFloat(d.promedio),
            fechaVigencia: d.fechaActualizacion || ahora
          })),
        fetch('https://ve.dolarapi.com/v1/euros/oficial')
          .then((r) => r.json())
          .then((d) => ({
            key: 'EUR_BCV',
            valor: parseFloat(d.promedio),
            fechaVigencia: d.fechaActualizacion || ahora
          }))
      ];

      const resultados = await Promise.allSettled(promesasOficiales);
      const tasasActuales = CurrencyService.getTasas();
      let actualizadas = 0;

      resultados.forEach((res) => {
        if (res.status === 'fulfilled' && res.value.valor > 0) {
          const { key, valor, fechaVigencia } = res.value;
          tasasActuales[key] = {
            ...tasasActuales[key],
            valor: valor, // Valor exacto tal cual lo publica el BCV
            fecha: ahora,
            fechaVigencia,
            origen: 'BCV Oficial'
          };
          actualizadas++;
        }
      });

      if (actualizadas > 0) {
        localStorage.setItem(TASAS_KEY, JSON.stringify(tasasActuales));
        return {
          ok: true,
          tasas: tasasActuales,
          mensaje: 'Tasas oficiales BCV sincronizadas con precisión exacta.'
        };
      }

      return { ok: false, error: 'No se pudo conectar con el servicio BCV.' };
    } catch (error) {
      return { ok: false, error: 'Error de red al intentar sincronizar.' };
    }
  },

  convertToVes: (montoExtranjero, tipoMoneda) => {
    const tasas = CurrencyService.getTasas();
    const tasa = tasas[tipoMoneda]?.valor || 0;
    const num = parseFloat(montoExtranjero) || 0;
    return tasa > 0 ? Number((num * tasa).toFixed(2)) : 0;
  },

  convertFromVes: (montoVes, tipoMoneda) => {
    const tasas = CurrencyService.getTasas();
    const tasa = tasas[tipoMoneda]?.valor || 0;
    const num = parseFloat(montoVes) || 0;
    return tasa > 0 ? Number((num / tasa).toFixed(2)) : 0;
  },

  // Formateo para montos en Bolívares (2 decimales comerciales)
  formatVes: (monto) => {
    return new Intl.NumberFormat('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(monto || 0);
  },

  // Formateo exacto para la tasa BCV (preserva hasta 4 decimales sin redondear)
  formatTasa: (tasa) => {
    return new Intl.NumberFormat('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4
    }).format(tasa || 0);
  }
};