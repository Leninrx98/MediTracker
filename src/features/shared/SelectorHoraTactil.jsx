import { useState, useEffect, useRef } from 'react';
import { Clock, Check, X } from 'lucide-react';

const HORAS_24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTOS_RAPIDOS = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

const normalizarNumero = (valor, max) => {
  const soloDigitos = String(valor || '').replace(/\D/g, '').slice(0, 2);
  if (!soloDigitos) return '';
  const num = Math.min(max, Math.max(0, parseInt(soloDigitos, 10)));
  return String(num).padStart(2, '0');
};

export default function SelectorHoraTactil({
  value = '08:00',
  onChange,
  label,
  placeholder = '08:00',
  permitirLimpiar = false,
  required = false
}) {
  const [abierto, setAbierto] = useState(false);
  const [horaInput, setHoraInput] = useState('08');
  const [minInput, setMinInput] = useState('00');
  const minInputRef = useRef(null);

  useEffect(() => {
    if (value && value.includes(':')) {
      const [h, m] = value.split(':');
      setHoraInput(normalizarNumero(h, 23) || '08');
      setMinInput(normalizarNumero(m, 59) || '00');
    } else {
      setHoraInput('08');
      setMinInput('00');
    }
  }, [value, abierto]);

  const handleHoraTyping = (e) => {
    const limpio = e.target.value.replace(/\D/g, '').slice(0, 2);
    if (limpio.length === 2) {
      const ajustada = normalizarNumero(limpio, 23);
      setHoraInput(ajustada);
      minInputRef.current?.focus();
      minInputRef.current?.select();
    } else {
      setHoraInput(limpio);
    }
  };

  const handleMinTyping = (e) => {
    const limpio = e.target.value.replace(/\D/g, '').slice(0, 2);
    if (limpio.length === 2) {
      setMinInput(normalizarNumero(limpio, 59));
    } else {
      setMinInput(limpio);
    }
  };

  const horaFinal = normalizarNumero(horaInput, 23) || '00';
  const minFinal = normalizarNumero(minInput, 59) || '00';

  const confirmar = () => {
    onChange?.(`${horaFinal}:${minFinal}`);
    setAbierto(false);
  };

  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="w-full flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-left text-xs transition active:scale-[0.99] focus:outline-none focus:border-blue-500"
      >
        <span className={value ? 'font-bold text-gray-800 dark:text-gray-100' : 'text-gray-400'}>
          {value || placeholder}
        </span>
        <Clock size={15} className="text-blue-600 dark:text-blue-400 shrink-0" />
      </button>

      {abierto && (
        <div
          onClick={() => setAbierto(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-[1px] z-50 flex items-end sm:items-center justify-center p-3"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-2xl border border-gray-100 dark:border-gray-700 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-gray-800 dark:text-gray-100">Seleccionar Hora</h4>
                <p className="text-[11px] text-gray-400">Escribe la hora exacta o toca un atajo</p>
              </div>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                className="p-2 rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X size={16} />
              </button>
            </div>

            {/* Entrada Manual Directa (Permite cualquier minuto exacto como 08:36) */}
            <div className="flex items-center justify-center gap-2 bg-blue-50/70 dark:bg-gray-900/70 p-2.5 rounded-xl border border-blue-100 dark:border-gray-700">
              <div className="flex flex-col items-center">
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Hora"
                  value={horaInput}
                  onFocus={(e) => e.target.select()}
                  onChange={handleHoraTyping}
                  onBlur={() => setHoraInput(horaFinal)}
                  className="w-16 h-11 text-center text-lg font-extrabold rounded-xl bg-white dark:bg-gray-800 border border-blue-300 dark:border-blue-600 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-[9px] font-bold uppercase text-gray-400 mt-1">Hora</span>
              </div>

              <span className="text-xl font-extrabold text-blue-600 dark:text-blue-400 pb-3">:</span>

              <div className="flex flex-col items-center">
                <input
                  ref={minInputRef}
                  type="text"
                  inputMode="numeric"
                  aria-label="Minutos"
                  value={minInput}
                  onFocus={(e) => e.target.select()}
                  onChange={handleMinTyping}
                  onBlur={() => setMinInput(minFinal)}
                  className="w-16 h-11 text-center text-lg font-extrabold rounded-xl bg-white dark:bg-gray-800 border border-blue-300 dark:border-blue-600 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-[9px] font-bold uppercase text-gray-400 mt-1">Minutos</span>
              </div>
            </div>

            {/* Cuadrículas Rápidas Táctiles */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1.5 text-center">
                  Atajo Hora (24h)
                </span>
                <div className="h-40 overflow-y-auto grid grid-cols-3 gap-1 pr-1 no-scrollbar">
                  {HORAS_24.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHoraInput(h)}
                      className={`py-1.5 rounded-lg text-xs font-bold transition ${
                        horaFinal === h
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-gray-50 dark:bg-gray-700/70 text-gray-700 dark:text-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1.5 text-center">
                  Atajo Minutos
                </span>
                <div className="h-40 overflow-y-auto grid grid-cols-2 gap-1 pr-1 no-scrollbar">
                  {MINUTOS_RAPIDOS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMinInput(m)}
                      className={`py-1.5 rounded-lg text-xs font-bold transition ${
                        minFinal === m
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-gray-50 dark:bg-gray-700/70 text-gray-700 dark:text-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      :{m}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {permitirLimpiar && value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange?.('');
                    setAbierto(false);
                  }}
                  className="px-3 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs font-semibold"
                >
                  Limpiar
                </button>
              )}
              <button
                type="button"
                onClick={confirmar}
                className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition"
              >
                <Check size={15} />
                <span>Confirmar {horaFinal}:{minFinal}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}