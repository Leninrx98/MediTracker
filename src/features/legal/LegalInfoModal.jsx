import { X, Scale, ShieldCheck, Lock, FileText } from 'lucide-react';
import { LEGAL_DOCUMENTS } from '../../core/legal/legalTexts';

const PESTAÑAS = [
  { id: 'aviso_medico', label: 'Aviso Médico', Icono: ShieldCheck },
  { id: 'privacidad', label: 'Privacidad', Icono: Lock },
  { id: 'terminos', label: 'Términos', Icono: FileText }
];

export default function LegalInfoModal({ documentoId, onClose, onSelectDocumento }) {
  if (!documentoId) return null;

  const docActivo = LEGAL_DOCUMENTS[documentoId] || LEGAL_DOCUMENTS.aviso_medico;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-info-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-[90] bg-stone-950/75 backdrop-blur-[1px] flex items-center justify-center p-3.5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[86dvh]"
      >
        {/* Cabecera */}
        <div className="bg-stone-100 dark:bg-stone-800 border-b border-stone-200 dark:border-stone-700/70 px-4 py-3 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0">
              <Scale size={17} />
            </div>
            <div className="min-w-0">
              <h3
                id="legal-info-modal-title"
                className="text-sm font-extrabold text-stone-800 dark:text-stone-100 truncate"
              >
                Información Legal y Privacidad
              </h3>
              <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                {docActivo.actualizado}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar información legal"
            className="p-1.5 rounded-xl bg-stone-200/80 hover:bg-stone-200 dark:bg-stone-700 dark:hover:bg-stone-600 text-stone-700 dark:text-stone-200 transition shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Pestañas de navegación */}
        <div className="px-4 pt-3 shrink-0">
          <div className="grid grid-cols-3 gap-1 bg-stone-100 dark:bg-stone-800 p-1 rounded-xl border border-stone-200/80 dark:border-stone-700/70">
            {PESTAÑAS.map(({ id, label, Icono }) => {
              const activo = docActivo.id === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectDocumento?.(id)}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition ${
                    activo
                      ? 'bg-amber-500 text-stone-950 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-800 dark:hover:text-stone-200'
                  }`}
                >
                  <Icono size={12} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Contenido legal */}
        <div className="p-4 overflow-y-auto no-scrollbar space-y-3.5 text-stone-700 dark:text-stone-300">
          <h4 className="text-sm font-extrabold text-stone-800 dark:text-stone-100 border-b border-stone-200 dark:border-stone-800 pb-2">
            {docActivo.titulo}
          </h4>

          {docActivo.secciones.map((sec, idx) => (
            <div key={idx} className="space-y-1.5">
              <h5 className="text-xs font-bold text-amber-700 dark:text-amber-400">
                {sec.subtitulo}
              </h5>
              {sec.parrafos.map((p, pIdx) => (
                <p key={pIdx} className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                  {p}
                </p>
              ))}
            </div>
          ))}
        </div>

        {/* Botón de cierre */}
        <div className="p-3.5 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-800/50 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl bg-stone-800 dark:bg-stone-700 hover:bg-stone-700 dark:hover:bg-stone-600 text-stone-100 text-xs font-bold transition"
          >
            Entendido, cerrar
          </button>
        </div>
      </div>
    </div>
  );
}