import { useState, useEffect } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Check, X } from 'lucide-react';

const MESES_NOMBRES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
];

const DIAS_CORTOS = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

function obtenerHoyISO() {
  const hoy = new Date();
  const y = hoy.getFullYear();
  const m = String(hoy.getMonth() + 1).padStart(2, '0');
  const d = String(hoy.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function diasEnMes(anio, mes1a12) {
  return new Date(anio, mes1a12, 0).getDate();
}

export function formatearFechaCortaVE(fechaISO) {
  if (!fechaISO || !/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) return '';
  const [y, m, d] = fechaISO.split('-');
  return `${d}/${m}/${y}`;
}

export default function SelectorFechaTactil({
  value = '',
  onChange,
  minDate = '',
  placeholder = 'Seleccionar fecha',
  permitirLimpiar = false,
  className = ''
}) {
  const [abierto, setAbierto] = useState(false);

  const baseInicial = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : obtenerHoyISO();
  const [diaInput, setDiaInput] = useState(baseInicial.split('-')[2]);
  const [mesInput, setMesInput] = useState(baseInicial.split('-')[1]);
  const [anioInput, setAnioInput] = useState(baseInicial.split('-')[0]);

  const [vistaAnio, setVistaAnio] = useState(parseInt(baseInicial.split('-')[0], 10));
  const [vistaMes, setVistaMes] = useState(parseInt(baseInicial.split('-')[1], 10)); // 1..12

  useEffect(() => {
    const ref = value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : obtenerHoyISO();
    const [y, m, d] = ref.split('-');
    setDiaInput(d);
    setMesInput(m);
    setAnioInput(y);
    setVistaAnio(parseInt(y, 10));
    setVistaMes(parseInt(m, 10));
  }, [value, abierto]);

  const construirISODesdeInputs = (dStr, mStr, yStr) => {
    let y = parseInt(yStr, 10);
    if (Number.isNaN(y) || y < 1920) y = new Date().getFullYear();
    if (y > 2100) y = 2100;

    let m = parseInt(mStr, 10);
    if (Number.isNaN(m) || m < 1) m = 1;
    if (m > 12) m = 12;

    const maxDias = diasEnMes(y, m);
    let d = parseInt(dStr, 10);
    if (Number.isNaN(d) || d < 1) d = 1;
    if (d > maxDias) d = maxDias;

    return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  };

  const handleDiaTexto = (raw) => {
    const solo = raw.replace(/\D/g, '').slice(0, 2);
    setDiaInput(solo);
  };

  const handleMesTexto = (raw) => {
    const solo = raw.replace(/\D/g, '').slice(0, 2);
    setMesInput(solo);
    const numM = parseInt(solo, 10);
    if (numM >= 1 && numM <= 12) {
      setVistaMes(numM);
    }
  };

  const handleAnioTexto = (raw) => {
    const solo = raw.replace(/\D/g, '').slice(0, 4);
    setAnioInput(solo);
    if (solo.length === 4) {
      const numY = parseInt(solo, 10);
      if (numY >= 1920 && numY <= 2100) {
        setVistaAnio(numY);
      }
    }
  };

  const seleccionarDiaCalendario = (diaNum) => {
    const dStr = String(diaNum).padStart(2, '0');
    const mStr = String(vistaMes).padStart(2, '0');
    const yStr = String(vistaAnio).padStart(4, '0');
    setDiaInput(dStr);
    setMesInput(mStr);
    setAnioInput(yStr);
  };

  const mesAnterior = () => {
    if (vistaMes === 1) {
      setVistaMes(12);
      setVistaAnio((y) => y - 1);
    } else {
      setVistaMes((m) => m - 1);
    }
  };

  const mesSiguiente = () => {
    if (vistaMes === 12) {
      setVistaMes(1);
      setVistaAnio((y) => y + 1);
    } else {
      setVistaMes((m) => m + 1);
    }
  };

  const confirmarFecha = () => {
    let isoFinal = construirISODesdeInputs(diaInput, mesInput, anioInput);
    if (minDate && isoFinal < minDate) {
      isoFinal = minDate;
    }
    onChange?.(isoFinal);
    setAbierto(false);
  };

  const seleccionarHoy = () => {
    const hoy = obtenerHoyISO();
    const [y, m, d] = hoy.split('-');
    setDiaInput(d);
    setMesInput(m);
    setAnioInput(y);
    setVistaAnio(parseInt(y, 10));
    setVistaMes(parseInt(m, 10));
  };

  // Construcción de celdas del mes actual (Lunes = 0 ... Domingo = 6)
  const primerDiaSemana = (new Date(vistaAnio, vistaMes - 1, 1).getDay() + 6) % 7;
  const totalDiasMes = diasEnMes(vistaAnio, vistaMes);
  const celdas = [];
  for (let i = 0; i < primerDiaSemana; i++) celdas.push(null);
  for (let d = 1; d <= totalDiasMes; d++) celdas.push(d);

  const isoPreseleccionada = construirISODesdeInputs(diaInput, mesInput, anioInput);

  return (
    <>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className={`w-full px-2.5 py-2 border border-stone-300 dark:border-stone-600 rounded-xl text-xs font-bold bg-white dark:bg-stone-800 text-stone-800 dark:text-stone-100 flex items-center justify-between gap-1.5 hover:border-amber-500 transition ${className}`}
        >
          <span className={value ? '' : 'text-stone-400 font-semibold'}>
            {value ? formatearFechaCortaVE(value) : placeholder}
          </span>
          <Calendar size={14} className="text-amber-500 shrink-0" />
        </button>

        {permitirLimpiar && value && (
          <button
            type="button"
            onClick={() => onChange?.('')}
            title="Quitar fecha fin (Continuo)"
            className="p-2 rounded-xl border border-stone-300 dark:border-stone-600 text-stone-400 hover:text-red-400 shrink-0"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {abierto && (
        <div
          className="fixed inset-0 bg-stone-950/80 backdrop-blur-[1px] z-[95] flex items-center justify-center p-4"
          onClick={() => setAbierto(false)}
        >
          <div
            className="bg-white dark:bg-stone-900 w-full max-w-[330px] rounded-2xl p-4 shadow-2xl border border-stone-200 dark:border-stone-700 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-stone-800 dark:text-stone-100 flex items-center gap-1.5">
                <Calendar size={15} className="text-amber-500" />
                <span>Fecha (Día / Mes / Año)</span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={seleccionarHoy}
                  className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-500 text-[10px] font-extrabold"
                >
                  Hoy
                </button>
                <button
                  type="button"
                  onClick={() => setAbierto(false)}
                  className="p-1 text-stone-400 hover:text-stone-200"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Escritura Directa: Día / Mes / Año completo */}
            <div className="p-2.5 rounded-xl bg-stone-100 dark:bg-stone-950 border border-stone-200 dark:border-stone-800 flex items-center justify-center gap-1.5">
              <div className="text-center">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="DD"
                  value={diaInput}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => handleDiaTexto(e.target.value)}
                  className="w-14 py-1.5 rounded-lg bg-white dark:bg-stone-800 border border-amber-500/70 text-center text-sm font-black text-stone-900 dark:text-stone-100 focus:outline-none"
                />
                <span className="block text-[9px] font-bold text-stone-400 mt-0.5">DÍA</span>
              </div>

              <span className="text-base font-black text-stone-500 pb-3">/</span>

              <div className="text-center">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="MM"
                  value={mesInput}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => handleMesTexto(e.target.value)}
                  className="w-14 py-1.5 rounded-lg bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-center text-sm font-black text-stone-900 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                />
                <span className="block text-[9px] font-bold text-stone-400 mt-0.5">MES</span>
              </div>

              <span className="text-base font-black text-stone-500 pb-3">/</span>

              <div className="text-center">
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="2026"
                  value={anioInput}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => handleAnioTexto(e.target.value)}
                  className="w-20 py-1.5 rounded-lg bg-white dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-center text-sm font-black text-stone-900 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                />
                <span className="block text-[9px] font-bold text-stone-400 mt-0.5">AÑO</span>
              </div>
            </div>

            {/* Navegador de Mes / Año del Calendario Táctil */}
            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={mesAnterior}
                className="p-1.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs font-extrabold text-stone-800 dark:text-stone-100">
                {MESES_NOMBRES[vistaMes - 1]} {vistaAnio}
              </span>
              <button
                type="button"
                onClick={mesSiguiente}
                className="p-1.5 rounded-lg bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Encabezados Días */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {DIAS_CORTOS.map((d) => (
                <span key={d} className="text-[10px] font-extrabold text-stone-400">
                  {d}
                </span>
              ))}
            </div>

            {/* Celdas Días */}
            <div className="grid grid-cols-7 gap-1">
              {celdas.map((diaNum, idx) => {
                if (!diaNum) return <div key={`empty_${idx}`} className="h-8" />;
                const celdaISO = `${String(vistaAnio).padStart(4, '0')}-${String(vistaMes).padStart(2, '0')}-${String(diaNum).padStart(2, '0')}`;
                const seleccionado = celdaISO === isoPreseleccionada;
                const bloqueado = Boolean(minDate && celdaISO < minDate);

                return (
                  <button
                    key={celdaISO}
                    type="button"
                    disabled={bloqueado}
                    onClick={() => seleccionarDiaCalendario(diaNum)}
                    className={`h-8 rounded-lg text-xs font-extrabold transition ${
                      seleccionado
                        ? 'bg-amber-500 text-stone-950 shadow-xs'
                        : bloqueado
                          ? 'text-stone-400/40 cursor-not-allowed'
                          : 'bg-stone-100/80 dark:bg-stone-800/80 text-stone-700 dark:text-stone-200 hover:border hover:border-amber-400'
                    }`}
                  >
                    {diaNum}
                  </button>
                );
              })}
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
                onClick={confirmarFecha}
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