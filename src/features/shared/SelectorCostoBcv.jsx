import { useState, useEffect } from 'react';
import { RefreshCw, Calendar, AlertCircle } from 'lucide-react';
import { CurrencyService, getHoyISO } from '../../core/currency/currencyService';
import SelectorFechaTactil from './SelectorFechaTactil';

const formatearFechaCorta = (isoDate) => {
  if (!isoDate) return 'sin fecha';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
};

export default function SelectorCostoBcv({
  tipoMoneda,
  onTipoMonedaChange,
  fechaReferencia,
  onFechaReferenciaChange,
  montoBs,
  onMontoBsChange,
  tasaBcv,
  onTasaBcvChange,
  montoDivisa,
  onMontoDivisaChange,
  ocultarSelectorFecha = false
}) {
  const [sincronizando, setSincronizando] = useState(false);
  const [infoTasaActual, setInfoTasaActual] = useState(null);
  const [errorSync, setErrorSync] = useState(null);

  const hoyISO = getHoyISO();
  const fechaEfectiva = fechaReferencia || hoyISO;
  const esFechaHoy = fechaEfectiva === hoyISO;
  const esFechaFutura = fechaEfectiva > hoyISO;
  const esFechaPasada = fechaEfectiva < hoyISO;
  const monedaConsulta = tipoMoneda === 'EUR_BCV' ? 'EUR_BCV' : 'USD_BCV';

  useEffect(() => {
    const info = CurrencyService.getTasaParaFecha(monedaConsulta, fechaEfectiva);
    setInfoTasaActual(info);
  }, [monedaConsulta, fechaEfectiva, tasaBcv]);

  const handleSincronizarHoy = async () => {
    setSincronizando(true);
    setErrorSync(null);
    const res = await CurrencyService.sincronizarTasas();
    setSincronizando(false);

    if (res.ok) {
      const infoFecha = CurrencyService.getTasaParaFecha(monedaConsulta, fechaEfectiva);
      const nuevaTasa =
        infoFecha.valor > 0 ? infoFecha.valor : res.tasas[monedaConsulta]?.valor || 0;
      if (nuevaTasa > 0) {
        onTasaBcvChange(nuevaTasa.toString());
        setInfoTasaActual(infoFecha);
      }
    } else {
      setErrorSync(res.error);
    }
  };

  const handleCambioFecha = (nuevaFecha) => {
    const fechaValida = nuevaFecha || hoyISO;
    if (onFechaReferenciaChange) onFechaReferenciaChange(fechaValida);
    const info = CurrencyService.getTasaParaFecha(monedaConsulta, fechaValida);
    setInfoTasaActual(info);
    if (info.valor > 0) {
      onTasaBcvChange(info.valor.toString());
    }
  };

  const mostrarPreguntaActualizarHoy =
    esFechaHoy &&
    infoTasaActual &&
    infoTasaActual.fechaGuardadaISO !== hoyISO;

  const simboloMoneda = tipoMoneda === 'EUR_BCV' ? '€' : '$';

  return (
    <div className="border-t border-stone-200 dark:border-stone-700 pt-2.5 space-y-2">
      <div className="flex justify-between items-center gap-2">
        <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
          Costo y Tasa BCV (Opcional)
        </p>
        <select
          value={tipoMoneda}
          onChange={(e) => onTipoMonedaChange(e.target.value)}
          className="px-2 py-0.5 border border-stone-300 dark:border-stone-600 rounded text-[11px] font-bold bg-stone-50 dark:bg-stone-700 text-stone-700 dark:text-stone-200 focus:outline-none"
        >
          <option value="USD_BCV">USD (BCV)</option>
          <option value="EUR_BCV">EUR (BCV)</option>
        </select>
      </div>

      {/* Selector Táctil de Fecha del Gasto / Tasa (Sin límite máximo para tasas valor BCV futuras) */}
      {!ocultarSelectorFecha && (
        <div className="flex items-center justify-between gap-2 bg-stone-50 dark:bg-stone-700/40 px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-600">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-stone-600 dark:text-stone-300">
            <Calendar size={13} className="text-amber-500" />
            <span>Fecha de referencia:</span>
          </span>
          <SelectorFechaTactil
            value={fechaEfectiva}
            onChange={handleCambioFecha}
            permitirLimpiar={false}
            compacto={true}
          />
        </div>
      )}

      {/* Aviso explícito si estamos en HOY pero la tasa guardada es de un día anterior */}
      {mostrarPreguntaActualizarHoy && (
        <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700/60 flex items-center justify-between gap-2 text-[11px] text-amber-800 dark:text-amber-300">
          <div className="flex items-start gap-1.5">
            <AlertCircle size={14} className="shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span>
              {infoTasaActual?.fechaGuardadaISO
                ? `Tasa guardada del ${formatearFechaCorta(infoTasaActual.fechaGuardadaISO)}. ¿Actualizar a hoy (${formatearFechaCorta(hoyISO)})?`
                : `Sin tasa de hoy (${formatearFechaCorta(hoyISO)}). ¿Sincronizar BCV?`}
            </span>
          </div>
          <button
            type="button"
            onClick={handleSincronizarHoy}
            disabled={sincronizando}
            className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10px] shrink-0 flex items-center gap-1 transition"
          >
            <RefreshCw size={11} className={sincronizando ? 'animate-spin' : ''} />
            <span>{sincronizando ? '...' : 'Actualizar'}</span>
          </button>
        </div>
      )}

      {/* Aviso informativo cuando se elige una fecha futura (ej. tasa valor del lunes publicada el viernes) */}
      {esFechaFutura && (
        <div className="p-2 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-700/50 flex items-center justify-between gap-2 text-[10px] text-amber-800 dark:text-amber-300">
          <span>
            {infoTasaActual?.encontradaEnHistorial ? (
              <>
                Tasa valor del <strong>{formatearFechaCorta(fechaEfectiva)}</strong> aplicada automáticamente. Puedes editarla si es necesario.
              </>
            ) : (
              <>
                Fecha futura (<strong>{formatearFechaCorta(fechaEfectiva)}</strong>): usando tasa vigente publicada. Puedes sincronizar BCV o editarla manualmente.
              </>
            )}
          </span>
          <button
            type="button"
            onClick={handleSincronizarHoy}
            disabled={sincronizando}
            className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-600 text-stone-950 font-extrabold text-[10px] shrink-0 flex items-center gap-1 transition"
          >
            <RefreshCw size={11} className={sincronizando ? 'animate-spin' : ''} />
            <span>{sincronizando ? '...' : 'Sync BCV'}</span>
          </button>
        </div>
      )}

      {/* Aviso informativo cuando se elige una fecha pasada (ej. ayer) */}
      {esFechaPasada && (
        <div className="px-2.5 py-1.5 rounded-lg bg-stone-100 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 text-[10px] text-stone-600 dark:text-stone-300">
          {infoTasaActual?.encontradaEnHistorial ? (
            <span>
              Tasa guardada del <strong>{formatearFechaCorta(fechaEfectiva)}</strong> aplicada automáticamente. Puedes editarla si es necesario.
            </span>
          ) : (
            <span>
              No hay tasa BCV guardada del <strong>{formatearFechaCorta(fechaEfectiva)}</strong>. Escribe manualmente la tasa de ese día en el campo central.
            </span>
          )}
        </div>
      )}

      {errorSync && <p className="text-[10px] text-red-500 text-center">{errorSync}</p>}

      {/* Inputs Bidireccionales: Monto Bs | Tasa BCV (4 dec) | Monto Divisa */}
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-[10px] font-semibold text-stone-500 dark:text-stone-400 mb-1">Monto (Bs)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={montoBs}
            onChange={(e) => onMontoBsChange(e.target.value)}
            className="w-full px-2 py-1.5 border border-stone-300 dark:border-stone-600 rounded-lg text-xs bg-transparent text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-stone-500 dark:text-stone-400 mb-1">Tasa BCV</label>
          <input
            type="number"
            step="any"
            min="0.0001"
            placeholder="Ej. 916.6477"
            value={tasaBcv}
            onChange={(e) => onTasaBcvChange(e.target.value)}
            className="w-full px-2 py-1.5 border border-stone-300 dark:border-stone-600 rounded-lg text-xs bg-transparent text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-stone-500 dark:text-stone-400 mb-1">
            Monto ({simboloMoneda})
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={montoDivisa}
            onChange={(e) => onMontoDivisaChange(e.target.value)}
            className="w-full px-2 py-1.5 border border-stone-300 dark:border-stone-600 rounded-lg text-xs bg-transparent text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
      </div>
    </div>
  );
}