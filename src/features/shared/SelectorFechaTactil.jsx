import { useState, useMemo } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];
const DIAS_CORTOS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

const parseISO = (iso) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const toISO = (dateObj) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export default function SelectorFechaTactil({
  value,
  onChange,
  label,
  placeholder = 'Seleccionar fecha',
  required = false,
  maxDate = null,
  permitirLimpiar = true,
  compacto = false
}) {
  const [abierto, setAbierto] = useState(false);

  const fechaSeleccionada = useMemo(() => parseISO(value), [value]);
  const [vista, setVista] = useState(() => {
    const base = parseISO(value) || new Date();
    return { year: base.getFullYear(), month: base.getMonth() };
  });

  const abrirModal = () => {
    const base = parseISO(value) || new Date();
    setVista({ year: base.getFullYear(), month: base.getMonth() });
    setAbierto(true);
  };

  const cambiarMes = (delta) => {
    setVista((prev) => {
      const nueva = new Date(prev.year, prev.month + delta, 1);
      return { year: nueva.getFullYear(), month: nueva.getMonth() };
    });
  };

  const celdasCalendario = useMemo(() => {
    const primerDia = new Date(vista.year, vista.month, 1);
    const offsetLunes = (primerDia.getDay() + 6) % 7;
    const diasEnMes = new Date(vista.year, vista.month + 1, 0).getDate();

    const celdas = [];
    for (let i = 0; i < offsetLunes; i++) celdas.push(null);
    for (let d = 1; d <= diasEnMes; d++) {
      celdas.push(new Date(vista.year, vista.month, d));
    }
    return celdas;
  }, [vista]);

  const textoMostrado = fechaSeleccionada
    ? fechaSeleccionada.toLocaleDateString('es-VE', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : '';

  const hoyISO = toISO(new Date());
  const hoyDeshabilitado = Boolean(maxDate && hoyISO > maxDate);

  return (
    <div className={compacto ? 'inline-block' : 'w-full'}>
      {label && (
        <label className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <button
        type="button"
        onClick={abrirModal}
        className={
          compacto
            ? 'flex items-center gap-1.5 px-2.5 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-[11px] font-bold text-gray-800 dark:text-gray-100 transition active:scale-95 focus:outline-none focus:border-blue-500'
            : 'w-full flex items-center justify-between px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-xl text-left text-xs transition active:scale-[0.99] focus:outline-none focus:border-blue-500'
        }
      >
        <span className={textoMostrado ? 'font-bold text-gray-800 dark:text-gray-100' : 'text-gray-400'}>
          {textoMostrado || placeholder}
        </span>
        <Calendar size={compacto ? 13 : 15} className="text-blue-600 dark:text-blue-400 shrink-0" />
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
            {/* Cabecera del Selector */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => cambiarMes(-1)}
                  className="p-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 active:scale-95"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="px-2 text-sm font-bold text-gray-800 dark:text-gray-100 min-w-[130px] text-center">
                  {MESES[vista.month]} {vista.year}
                </span>
                <button
                  type="button"
                  onClick={() => cambiarMes(1)}
                  className="p-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 active:scale-95"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setAbierto(false)}
                className="p-2 rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X size={16} />
              </button>
            </div>

            {/* Encabezado Días de Semana */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {DIAS_CORTOS.map((d) => (
                <span key={d} className="text-[11px] font-bold text-gray-400 py-1">
                  {d}
                </span>
              ))}
            </div>

            {/* Cuadrícula Táctil de Días */}
            <div className="grid grid-cols-7 gap-1">
              {celdasCalendario.map((fechaObj, idx) => {
                if (!fechaObj) return <div key={`empty-${idx}`} />;
                const iso = toISO(fechaObj);
                const esSeleccionada = iso === value;
                const esHoy = iso === hoyISO;
                const deshabilitado = Boolean(maxDate && iso > maxDate);

                return (
                  <button
                    key={iso}
                    type="button"
                    disabled={deshabilitado}
                    onClick={() => {
                      onChange?.(iso);
                      setAbierto(false);
                    }}
                    className={`h-10 rounded-xl text-xs font-bold transition ${
                      deshabilitado
                        ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
                        : esSeleccionada
                        ? 'bg-blue-600 text-white shadow-sm active:scale-90'
                        : esHoy
                        ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700 active:scale-90'
                        : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 active:scale-90'
                    }`}
                  >
                    {fechaObj.getDate()}
                  </button>
                );
              })}
            </div>

            {/* Atajos Rápidos Táctiles */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-700 gap-2">
              {!hoyDeshabilitado && (
                <button
                  type="button"
                  onClick={() => {
                    onChange?.(hoyISO);
                    setAbierto(false);
                  }}
                  className="flex-1 py-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-bold"
                >
                  Hoy
                </button>
              )}
              {permitirLimpiar && value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange?.('');
                    setAbierto(false);
                  }}
                  className="px-3 py-2 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs font-semibold"
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}