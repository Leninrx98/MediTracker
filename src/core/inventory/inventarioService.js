// Servicio puro de proyección de agotamiento de inventario (Runway de medicamentos)
// y estimación de costo de reposición a tasa BCV vigente.
import { CurrencyService } from '../currency/currencyService';

/**
 * Calcula las dosis diarias programadas para un tratamiento activo.
 * @param {Object} tratamiento
 * @returns {number}
 */
export function calcularDosisPorDia(tratamiento) {
  if (!tratamiento) return 0;

  if (Array.isArray(tratamiento.horasCalculadas) && tratamiento.horasCalculadas.length > 0) {
    return tratamiento.horasCalculadas.length;
  }

  const intervalo = Number(tratamiento.intervaloHoras);
  if (!Number.isNaN(intervalo) && intervalo > 0 && intervalo <= 24) {
    return Math.max(1, Math.floor(24 / intervalo));
  }

  if (tratamiento.horaInicio && /^\d{2}:\d{2}$/.test(tratamiento.horaInicio)) {
    return 1;
  }

  const frec = String(tratamiento.frecuencia || '');
  const matchCadaHoras = frec.match(/cada\s*(\d+(?:[.,]\d+)?)\s*h/i);
  if (matchCadaHoras) {
    const h = parseFloat(matchCadaHoras[1].replace(',', '.'));
    if (h > 0 && h <= 24) return Math.max(1, Math.floor(24 / h));
  }

  const matchVecesDia = frec.match(/(\d+)\s*(?:veces|tomas|x)\s*(?:al\s*)?d[ií]a/i);
  if (matchVecesDia) {
    const v = parseInt(matchVecesDia[1], 10);
    if (v > 0) return v;
  }

  if (/\b(?:diario|1\s*vez\s*al\s*d[ií]a|una\s*vez\s*al\s*d[ií]a)\b/i.test(frec)) {
    return 1;
  }

  return 0;
}

/**
 * Calcula el costo estimado de compra en Bolívares multiplicando el último precio
 * registrado en USD/EUR por la tasa BCV vigente.
 * @param {Object} tratamiento
 * @param {Object|null} tasasOverride
 */
export function calcularCostoReposicionBcv(tratamiento, tasasOverride = null) {
  const tasas = tasasOverride || CurrencyService.getTasas();
  const costoRegistrado = parseFloat(tratamiento?.costo) || 0;
  const montoUsdGuardado = parseFloat(tratamiento?.montoUsd) || 0;
  const monedaGuardada = tratamiento?.moneda || 'USD_BCV';

  let monedaRef = 'USD_BCV';
  let montoDivisa = 0;

  if (monedaGuardada === 'EUR_BCV' && costoRegistrado > 0) {
    monedaRef = 'EUR_BCV';
    montoDivisa = costoRegistrado;
  } else if (monedaGuardada === 'USD_BCV' && costoRegistrado > 0) {
    monedaRef = 'USD_BCV';
    montoDivisa = costoRegistrado;
  } else if (montoUsdGuardado > 0) {
    monedaRef = 'USD_BCV';
    montoDivisa = montoUsdGuardado;
  } else if (monedaGuardada === 'VES' && costoRegistrado > 0) {
    const tasaHistorica = parseFloat(tratamiento?.tasaAplicada) || 0;
    if (tasaHistorica > 0) {
      monedaRef = 'USD_BCV';
      montoDivisa = Number((costoRegistrado / tasaHistorica).toFixed(2));
    } else {
      return {
        tienePrecio: true,
        costoEstimadoVes: Number(costoRegistrado.toFixed(2)),
        costoEstimadoVesFormateado: CurrencyService.formatVes(costoRegistrado),
        montoDivisa: 0,
        simboloDivisa: 'Bs.',
        moneda: 'VES',
        tasaVigente: 0
      };
    }
  }

  if (montoDivisa <= 0) {
    return {
      tienePrecio: false,
      costoEstimadoVes: 0,
      costoEstimadoVesFormateado: '0,00',
      montoDivisa: 0,
      simboloDivisa: monedaRef === 'EUR_BCV' ? '€' : '$',
      moneda: monedaRef,
      tasaVigente: tasas[monedaRef]?.valor || 0
    };
  }

  const tasaVigente = Number(tasas[monedaRef]?.valor) || 0;
  const costoEstimadoVes =
    tasaVigente > 0
      ? Number((montoDivisa * tasaVigente).toFixed(2))
      : Number(tratamiento?.montoVes) || 0;

  return {
    tienePrecio: true,
    costoEstimadoVes,
    costoEstimadoVesFormateado: CurrencyService.formatVes(costoEstimadoVes),
    montoDivisa,
    simboloDivisa: monedaRef === 'EUR_BCV' ? '€' : '$',
    moneda: monedaRef,
    tasaVigente
  };
}

/**
 * Función pura de proyección de inventario (Runway).
 * Calcula diasRestantes = Math.floor(stockActual / dosisPorDia) y activa alerta
 * de reposición con proyección en Bs. BCV cuando diasRestantes <= 3.
 * @param {Object} tratamiento
 * @param {Object|null} tasasOverride
 */
export function calcularRunwayMedicamento(tratamiento, tasasOverride = null) {
  const tieneControlStock =
    tratamiento?.stockActual !== null &&
    tratamiento?.stockActual !== undefined &&
    tratamiento?.stockActual !== '' &&
    !Number.isNaN(Number(tratamiento.stockActual));

  if (!tieneControlStock) {
    return {
      tieneControlStock: false,
      stockActual: null,
      unidadStock: tratamiento?.unidadStock || 'unidades',
      dosisPorDia: calcularDosisPorDia(tratamiento),
      diasRestantes: null,
      agotado: false,
      alertaReposicion: false,
      reposicion: null
    };
  }

  const stockActual = Math.max(0, Number(tratamiento.stockActual));
  const unidadStock = tratamiento.unidadStock || 'unidades';
  const dosisPorDia = calcularDosisPorDia(tratamiento);
  const diasRestantes = dosisPorDia > 0 ? Math.floor(stockActual / dosisPorDia) : null;
  const agotado = stockActual <= 0;

  // Alerta cuando quedan <= 3 días de cobertura (o stock agotado / en umbral mínimo)
  const umbralMinimo = Number(tratamiento.stockMinimo ?? 3);
  const alertaReposicion =
    agotado ||
    (diasRestantes !== null ? diasRestantes <= 3 : stockActual <= umbralMinimo);

  const reposicion = alertaReposicion
    ? calcularCostoReposicionBcv(tratamiento, tasasOverride)
    : null;

  return {
    tieneControlStock: true,
    stockActual,
    unidadStock,
    dosisPorDia,
    diasRestantes,
    agotado,
    alertaReposicion,
    reposicion
  };
}

export const InventarioService = {
  calcularDosisPorDia,
  calcularCostoReposicionBcv,
  calcularRunwayMedicamento
};