import { useState } from 'react';
import {
  ShieldCheck,
  ClipboardList,
  Stethoscope,
  AlertTriangle,
  Lock,
  CheckCircle2
} from 'lucide-react';
import {
  LEGAL_CONSENT_POINTS,
  LEGAL_TERMS_VERSION,
  acceptCurrentLegalTerms
} from '../../core/legal/legalTexts';

const ICONOS_PUNTOS = {
  herramienta: ClipboardList,
  no_diagnostico: Stethoscope,
  no_emergencias: AlertTriangle,
  privacidad_local: Lock
};

export default function LegalDisclaimerModal({ onAceptar }) {
  const [confirmadoCheck, setConfirmadoCheck] = useState(true);

  const handleConfirmar = () => {
    const registro = acceptCurrentLegalTerms();
    if (typeof onAceptar === 'function') {
      onAceptar(registro);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-disclaimer-title"
      className="fixed inset-0 z-[100] h-dvh max-h-dvh bg-stone-950/85 backdrop-blur-xs flex items-center justify-center safe-area-modal overflow-hidden"
    >
      <div className="w-full max-w-md landscape:max-w-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-full">
        {/* Cabecera */}
        <div className="bg-stone-100 dark:bg-stone-800/90 border-b border-stone-200 dark:border-stone-700/70 px-5 py-3.5 landscape:py-2.5 flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 landscape:w-8 landscape:h-8 rounded-2xl bg-amber-500 text-stone-950 flex items-center justify-center shrink-0 shadow-xs">
            <ShieldCheck size={20} />
          </div>
          <div className="min-w-0">
            <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Aviso importante de salud y privacidad
            </span>
            <h2
              id="legal-disclaimer-title"
              className="text-base landscape:text-sm font-extrabold text-stone-800 dark:text-stone-100 leading-tight truncate"
            >
              Antes de comenzar en MediTracker
            </h2>
          </div>
        </div>

        {/* Contenido desplazable */}
        <div className="p-4 landscape:p-3 overflow-y-auto no-scrollbar space-y-2.5 flex-1 min-h-0">
          <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
            Para proteger tu bienestar y tu privacidad, lee y confirma estas condiciones básicas
            de uso antes de ingresar a tu expediente:
          </p>

          <div className="grid grid-cols-1 landscape:grid-cols-2 gap-2.5">
            {LEGAL_CONSENT_POINTS.map((punto) => {
              const Icono = ICONOS_PUNTOS[punto.id] || ShieldCheck;
              const esAlerta = punto.id === 'no_diagnostico' || punto.id === 'no_emergencias';

              return (
                <div
                  key={punto.id}
                  className={`p-3 landscape:p-2.5 rounded-2xl border flex items-start gap-2.5 ${
                    esAlerta
                      ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-800/50'
                      : 'bg-stone-50 dark:bg-stone-800/70 border-stone-200/80 dark:border-stone-700/70'
                  }`}
                >
                  <div
                    className={`p-1.5 rounded-xl shrink-0 mt-0.5 ${
                      esAlerta
                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-400'
                        : 'bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    <Icono size={15} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-xs font-extrabold text-stone-800 dark:text-stone-100 leading-snug">
                      {punto.titulo}
                    </h3>
                    <p className="text-[11px] text-stone-600 dark:text-stone-300 mt-0.5 leading-relaxed">
                      {punto.descripcion}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pie y botón de aceptación explícita */}
        <div className="p-4 landscape:p-3 bg-stone-50 dark:bg-stone-800/60 border-t border-stone-200 dark:border-stone-800 space-y-2.5 landscape:space-y-2 shrink-0">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={confirmadoCheck}
              onChange={(e) => setConfirmadoCheck(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-amber-500 shrink-0"
            />
            <span className="text-[11px] text-stone-600 dark:text-stone-300 leading-snug">
              Comprendo que MediTracker es solo una herramienta personal de seguimiento y no
              reemplaza la atención ni el criterio de un profesional médico.
            </span>
          </label>

          <button
            type="button"
            disabled={!confirmadoCheck}
            onClick={handleConfirmar}
            className="w-full py-2.5 px-4 rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-stone-950 text-xs font-extrabold shadow-sm transition flex items-center justify-center gap-2"
          >
            <CheckCircle2 size={16} />
            <span>Entiendo y acepto</span>
          </button>

          <p className="text-[10px] text-center text-stone-400">
            Versión del aviso {LEGAL_TERMS_VERSION} • Podrás consultarlo siempre en el menú lateral
          </p>
        </div>
      </div>
    </div>
  );
}