// Servicio centralizado Multimoneda Oficial BCV (USD y EUR) con historial por fecha y precisión exacta
const TASAS_KEY = 'meditracker_tasas_multiples';
const HISTORIAL_TASAS_KEY = 'meditracker_tasas_historial';

const DEFAULT_TASAS = {
  USD_BCV: { valor: 0, fecha: null, fechaVigencia: null, origen: 'Manual', label: 'USD (BCV)' },
  EUR_BCV: { valor: 0, fecha: null, fechaVigencia: null, origen: 'Manual', label: 'EUR (BCV)' }
};

export const getHoyISO = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const extraerFechaISO = (isoOrDateStr) => {
  if (!isoOrDateStr) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDateStr)) return isoOrDateStr;
  const d = new Date(isoOrDateStr);
  if (isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const obtenerUltimaTasaHistorica = (tipoMoneda) => {
  try {
    const raw = localStorage.getItem(HISTORIAL_TASAS_KEY);
    if (!raw) return null;
    const hist = JSON.parse(raw);
    const fechasOrdenadas = Object.keys(hist).sort().reverse();
    for (const fechaISO of fechasOrdenadas) {
      const reg = hist[fechaISO]?.[tipoMoneda];
      if (reg && Number(reg.valor) > 0) {
        return {
          valor: Number(reg.valor),
          fecha: `${fechaISO}T12:00:00`,
          fechaVigencia: reg.fechaVigencia || `${fechaISO}T12:00:00`,
          origen: reg.origen || 'Caché local'
        };
      }
    }
  } catch {
    // Ignorar errores de lectura de historial
  }
  return null;
};

const guardarEnHistorial = (fechaISO, tipoMoneda, registro) => {
  if (!fechaISO || !registro?.valor || registro.valor <= 0) return;
  try {
    const raw = localStorage.getItem(HISTORIAL_TASAS_KEY);
    const hist = raw ? JSON.parse(raw) : {};
    if (!hist[fechaISO]) hist[fechaISO] = {};
    hist[fechaISO][tipoMoneda] = {
      valor: registro.valor,
      fechaVigencia: registro.fechaVigencia || fechaISO,
      origen: registro.origen || 'BCV Oficial'
    };
    localStorage.setItem(HISTORIAL_TASAS_KEY, JSON.stringify(hist));
  } catch {
    // Ignorar error de cuota
  }
};

export const CurrencyService = {
  getHoyISO,

  getTasas: () => {
    try {
      const data = localStorage.getItem(TASAS_KEY);
      const parsed = data ? JSON.parse(data) : {};

      const usdBase = { ...DEFAULT_TASAS.USD_BCV, ...parsed.USD_BCV };
      const eurBase = { ...DEFAULT_TASAS.EUR_BCV, ...parsed.EUR_BCV };

      if (!usdBase.valor || Number(usdBase.valor) <= 0) {
        const respaldoUsd = obtenerUltimaTasaHistorica('USD_BCV');
        if (respaldoUsd) Object.assign(usdBase, respaldoUsd);
      }

      if (!eurBase.valor || Number(eurBase.valor) <= 0) {
        const respaldoEur = obtenerUltimaTasaHistorica('EUR_BCV');
        if (respaldoEur) Object.assign(eurBase, respaldoEur);
      }

      return {
        USD_BCV: usdBase,
        EUR_BCV: eurBase
      };
    } catch (error) {
      console.error('Error al leer tasas:', error);
      return DEFAULT_TASAS;
    }
  },

  // Verifica si la tasa guardada en caché corresponde a un día anterior a hoy
  necesitaSincronizacionHoy: (tipoMoneda = 'USD_BCV') => {
    const tasas = CurrencyService.getTasas();
    const info = tasas[tipoMoneda];
    if (!info || !info.valor || info.valor <= 0 || !info.fecha) return true;
    const fechaSync = extraerFechaISO(info.fecha);
    return fechaSync !== getHoyISO();
  },

  // Busca la tasa exacta para una fecha dada (YYYY-MM-DD) en el historial local o en la caché actual
  getTasaParaFecha: (tipoMoneda = 'USD_BCV', fechaObjetivoISO = getHoyISO()) => {
    const moneda = tipoMoneda === 'VES' ? 'USD_BCV' : tipoMoneda;
    const tasasActuales = CurrencyService.getTasas();
    const actual = tasasActuales[moneda] || DEFAULT_TASAS.USD_BCV;

    try {
      const raw = localStorage.getItem(HISTORIAL_TASAS_KEY);
      const hist = raw ? JSON.parse(raw) : {};
      if (hist[fechaObjetivoISO]?.[moneda]?.valor > 0) {
        return {
          ...hist[fechaObjetivoISO][moneda],
          fechaGuardadaISO: fechaObjetivoISO,
          encontradaEnHistorial: true
        };
      }
    } catch {
      // Fallback a caché actual
    }

    return {
      valor: actual.valor || 0,
      fechaVigencia: actual.fechaVigencia || actual.fecha,
      fechaGuardadaISO: extraerFechaISO(actual.fecha) || null,
      origen: actual.origen || 'Caché local',
      encontradaEnHistorial: false
    };
  },

  setTasaManual: (tipoMoneda, valor, fechaObjetivoISO = getHoyISO()) => {
    try {
      const limpio = String(valor).replace(',', '.');
      const num = parseFloat(limpio);
      if (isNaN(num) || num <= 0) return { ok: false, error: 'Valor inválido' };

      const tasas = CurrencyService.getTasas();
      if (!tasas[tipoMoneda]) return { ok: false, error: 'Moneda no soportada' };

      const ahora = new Date().toISOString();
      const esHoy = fechaObjetivoISO === getHoyISO();

      const nuevoRegistro = {
        ...tasas[tipoMoneda],
        valor: num,
        fecha: ahora,
        fechaVigencia: esHoy ? ahora : `${fechaObjetivoISO}T12:00:00`,
        origen: 'Manual'
      };

      // Solo sobreescribe la tasa principal si es de hoy; si es de ayer la guarda en el historial
      if (esHoy) {
        tasas[tipoMoneda] = nuevoRegistro;
        localStorage.setItem(TASAS_KEY, JSON.stringify(tasas));
      }
      guardarEnHistorial(fechaObjetivoISO, tipoMoneda, nuevoRegistro);

      return { ok: true, tasas };
    } catch {
      return { ok: false, error: 'Error al guardar la tasa' };
    }
  },

  sincronizarTasas: async () => {
    try {
      const ahora = new Date().toISOString();
      const hoyISO = getHoyISO();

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
          const actualizado = {
            ...tasasActuales[key],
            valor,
            fecha: ahora,
            fechaVigencia,
            origen: 'BCV Oficial'
          };
          tasasActuales[key] = actualizado;
          guardarEnHistorial(hoyISO, key, actualizado);
          const fechaVigISO = extraerFechaISO(fechaVigencia);
          if (fechaVigISO) guardarEnHistorial(fechaVigISO, key, actualizado);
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
    } catch {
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

  formatVes: (monto) => {
    return new Intl.NumberFormat('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(monto || 0);
  },

  formatTasa: (tasa) => {
    return new Intl.NumberFormat('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4
    }).format(tasa || 0);
  }
};