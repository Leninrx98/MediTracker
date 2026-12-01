import { useState, useEffect } from 'react';
import { Clock, Check, X } from 'lucide-react';

function parsear24hA12h(valor24) {
  const [hStr = '08', mStr = '00'] = (valor24 || '08:00').split(':');
  let h = parseInt(hStr, 10);
  const m = String(parseInt(mStr, 10) || 0).padStart(2, '0');
  if (Number.isNaN(h) || h < 0 || h > 23) h = 8;

  const periodo = h >= 12 ? 'PM' : 'AM';
  let h12 = h % 12;
  if (h12 === 0) h12 = 12;

  return {
    hora12: String(h12).padStart(2, '0'),
    minuto: m,
    periodo
  };
}

function convertir12hA24h(hora12Str, minutoStr, periodo) {
  let h = parseInt(hora12Str, 10);
  if (Number.isNaN(h) || h < 1) h = 12;
  if (h > 12) h = 12;

  let m = parseInt(minutoStr, 10);
  if (Number.isNaN(m) || m < 0) m = 0;
  if (m > 59) m = 59;

  let h24 = h % 12;
  if (periodo === 'PM') h24 += 12;

  return `${String(h24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatearHora12h(valor24) {
  if (!valor24 || !valor24.includes(':')) return '--:--';
  const { hora12, minuto, periodo } = parsear24hA12h(valor24);
  return `${hora12}:${minuto} ${periodo}`;
}

const HORAS_RAPIDAS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const MINUTOS_RAPIDOS = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

export default function SelectorHoraTactil({
  value = '08:00',
  onChange,
  disabled = false,
  className = ''
}) {
  const [abierto, setAbierto] = useState(false);
  const [horaInput, setHoraInput] = useState('08');
  const [minutoInput, setMinutoInput] = useState('00');
  const [periodo, setPeriodo] = useState('AM');

  useEffect(() => {
    const parsed = parsear24hA12h(value);
    setHoraInput(parsed.hora12);
    setMinutoInput(parsed.minuto);
    setPeriodo(parsed.periodo);
  }, [value, abierto]);

  const abrirModal = () => {
    if (disabled) return;
    setAbierto(true);
  };

  const handleCambioHoraTexto = (raw) => {
    const soloDigitos = raw.replace(/\D/g, '').slice(0, 2);
    setHoraInput(soloDigitos);
  };

  const handleCambioMinutoTexto = (raw) => {
    const soloDigitos = raw.replace(/\D/g, '').slice(0, 2);
    setMinutoInput(soloDigitos);
  };

  const confirmarHora = () => {
    const valorFinal24 = convertir12hA24h(horaInput, minutoInput, periodo);
    onChange?.(valorFinal24);
    setAbierto(false);
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        onClick={abrirModal}
        className={`w-full px-2.5 py-2 border border-stone-300 dark:border-stone-600 rounded-xl text-xs font-bold bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-100 flex items-center justify-between gap-1.5 hover:border-amber-500 transition disabled:opacity-40 ${className}`}
      >
        <span className="truncate">{formatearHora12h(value)}</span>
        <Clock size={14} className="text-amber-500 shrink-0" />
      </button>

      {abierto && (
        <div
          className="fixed inset-0 bg-stone-950/80 backdrop-blur-[1px] z-[95] flex items-center justify-center p-4"
          onClick={() => setAbierto(false)}
        >
          <div
            className="bg-white dark:bg-stone-900 w-full max-w-[320px] rounded-2xl p-4 shadow-2xl border border-stone-200 dark:border-stone-700 space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-stone-800 dark:text-stone-100 flex items-center gap-1.5">
                <Clock size={15} className="text-amber-500" />
                <span>Seleccionar Hora</span>
              </span>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                className="p-1 text-stone-400 hover:text-stone-200"
              >
                <X size={18} />
              </button>
            </div>

            {/* Entrada Numérica Directa (Escribe o ajusta) */}
            <div className="p-3 rounded-2xl bg-stone-100 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 flex items-center justify-center gap-2">
              <div className="text-center">
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Hora"
                  value={horaInput}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => handleCambioHoraTexto(e.target.value)}
                  onBlur={() => {
                    let h = parseInt(horaInput, 10);
                    if (Number.isNaN(h) || h < 1) h = 12;
                    if (h > 12) h = 12;
                    setHoraInput(String(h).padStart(2, '0'));
                  }}
                  className="w-16 py-2 rounded-xl bg-white dark:bg-stone-800 border-2 border-amber-500/70 text-center text-xl font-black text-stone-900 dark:text-stone-100 focus:outline-none focus:border-amber-400"
                />
                <span className="block text-[9px] font-bold text-stone-400 mt-0.5">HORA</span>
              </div>

              <span className="text-2xl font-black text-amber-500 pb-3">:</span>

              <div className="text-center">
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Minutos"
                  value={minutoInput}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => handleCambioMinutoTexto(e.target.value)}
                  onBlur={() => {
                    let m = parseInt(minutoInput, 10);
                    if (Number.isNaN(m) || m < 0) m = 0;
                    if (m > 59) m = 59;
                    setMinutoInput(String(m).padStart(2, '0'));
                  }}
                  className="w-16 py-2 rounded-xl bg-white dark:bg-stone-800 border-2 border-stone-300 dark:border-stone-700 text-center text-xl font-black text-stone-900 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                />
                <span className="block text-[9px] font-bold text-stone-400 mt-0.5">MIN</span>
              </div>

              <div className="flex flex-col gap-1 pb-3 pl-1">
                {['AM', 'PM'].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriodo(p)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-black transition ${
                      periodo === p
                        ? 'bg-amber-500 text-stone-950 shadow-xs'
                        : 'bg-white dark:bg-stone-800 text-stone-500 dark:text-stone-400 border border-stone-200 dark:border-stone-700'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Cuadrícula Táctil de Horas */}
            <div>
              <span className="block text-[10px] font-bold text-stone-400 uppercase mb-1">
                Toque rápido — Hora
              </span>
              <div className="grid grid-cols-6 gap-1">
                {HORAS_RAPIDAS.map((h) => {
                  const activa = horaInput.padStart(2, '0') === h;
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHoraInput(h)}
                      className={`py-1.5 rounded-lg text-xs font-extrabold transition ${
                        activa
                          ? 'bg-amber-500 text-stone-950'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:border-amber-400'
                      }`}
                    >
                      {h}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cuadrícula Táctil de Minutos */}
            <div>
              <span className="block text-[10px] font-bold text-stone-400 uppercase mb-1">
                Toque rápido — Minutos
              </span>
              <div className="grid grid-cols-6 gap-1">
                {MINUTOS_RAPIDOS.map((m) => {
                  const activo = minutoInput.padStart(2, '0') === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMinutoInput(m)}
                      className={`py-1.5 rounded-lg text-xs font-extrabold transition ${
                        activo
                          ? 'bg-amber-500 text-stone-950'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:border-amber-400'
                      }`}
                    >
                      :{m}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Acciones */}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAbierto(false)}
                className="flex-1 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-bold text-stone-600 dark:text-stone-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarHora}
                className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-extrabold flex items-center justify-center gap-1 shadow-sm"
              >
                <Check size={14} />
                <span>Aplicar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}