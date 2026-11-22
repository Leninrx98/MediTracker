import { useState, useEffect } from 'react';
import { Clock, Check, X } from 'lucide-react';

const HORAS_24 = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTOS_5 = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'));

export default function SelectorHoraTactil({
  value = '08:00',
  onChange,
  label,
  required = false
}) {
  const [abierto, setAbierto] = useState(false);

  const [horaSel, setHoraSel] = useState('08');
  const [minSel, setMinSel] = useState('00');

  useEffect(() => {
    if (value && value.includes(':')) {
      const [h, m] = value.split(':');
      setHoraSel(h.padStart(2, '0'));
      setMinSel(m.padStart(2, '0'));
    }
  }, [value]);

  const confirmar = () => {
    onChange?.(`${horaSel}:${minSel}`);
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
        className="w-full flex items-center justify-between px-3 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-left text-sm transition active:scale-[0.99] focus:outline-none focus:border-blue-500"
      >
        <span className="font-bold text-gray-800 dark:text-gray-100">
          {value || '08:00'}
        </span>
        <Clock size={16} className="text-blue-600 dark:text-blue-400 shrink-0" />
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
                <p className="text-[11px] text-blue-600 dark:text-blue-400 font-extrabold">
                  Hora elegida: {horaSel}:{minSel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                className="p-2 rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Columna Horas */}
              <div>
                <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1.5 text-center">
                  Hora (24h)
                </span>
                <div className="h-44 overflow-y-auto grid grid-cols-3 gap-1 pr-1 no-scrollbar">
                  {HORAS_24.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHoraSel(h)}
                      className={`py-2 rounded-lg text-xs font-bold transition ${
                        horaSel === h
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-gray-50 dark:bg-gray-700/70 text-gray-700 dark:text-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {h}
                    </button>
                  ))}
                </div>
              </div>

              {/* Columna Minutos */}
              <div>
                <span className="text-[10px] font-bold uppercase text-gray-400 block mb-1.5 text-center">
                  Minutos
                </span>
                <div className="h-44 overflow-y-auto grid grid-cols-2 gap-1 pr-1 no-scrollbar">
                  {MINUTOS_5.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMinSel(m)}
                      className={`py-2 rounded-lg text-xs font-bold transition ${
                        minSel === m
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

            <button
              type="button"
              onClick={confirmar}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition"
            >
              <Check size={15} />
              <span>Confirmar {horaSel}:{minSel}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}