import { useState, useEffect, useCallback } from 'react';
import { ChevronRight, Check } from 'lucide-react';
import { useTour } from '../../core/tour/TourContext';
import { getMascotUrl } from '../utils/mascotAssets';

export default function MascotTourOverlay() {
  const {
    pasoActual,
    indicePaso,
    totalPasos,
    siguientePaso,
    omitirGuiaModulo
  } = useTour();

  const [targetRect, setTargetRect] = useState(null);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 360,
    height: typeof window !== 'undefined' ? window.innerHeight : 740
  }));

  const actualizarMediciones = useCallback(() => {
    setViewport({
      width: window.innerWidth,
      height: window.innerHeight
    });

    if (!pasoActual?.target) {
      setTargetRect(null);
      return;
    }

    const el = document.querySelector(pasoActual.target);
    if (!el) {
      setTargetRect(null);
      return;
    }

    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      setTargetRect(null);
      return;
    }

    setTargetRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
      bottom: r.bottom,
      right: r.right
    });
  }, [pasoActual]);

  useEffect(() => {
    if (!pasoActual) {
      setTargetRect(null);
      return;
    }

    actualizarMediciones();
    const rafId = requestAnimationFrame(actualizarMediciones);
    const intervalId = setInterval(actualizarMediciones, 250);

    window.addEventListener('resize', actualizarMediciones);
    window.addEventListener('orientationchange', actualizarMediciones);

    return () => {
      cancelAnimationFrame(rafId);
      clearInterval(intervalId);
      window.removeEventListener('resize', actualizarMediciones);
      window.removeEventListener('orientationchange', actualizarMediciones);
    };
  }, [pasoActual, actualizarMediciones]);

  if (!pasoActual) return null;

  const esUltimoPaso = indicePaso + 1 >= totalPasos;
  const vw = viewport.width;
  const vh = viewport.height;
  const esLandscape = vw > vh && vw >= 540;

  // Ancho seguro que jamás se desborda en pantallas de 360px
  const cardWidth = Math.min(vw - 24, 336);
  const estimatedCardHeight = 148;
  const margenSeguro = 12;

  let cardStyle = {};

  if (!targetRect) {
    // Paso de cierre (celebrate) o sin objetivo puntual: centrado limpio en pantalla
    cardStyle = {
      width: `${cardWidth}px`,
      left: `${Math.max(margenSeguro, Math.round((vw - cardWidth) / 2))}px`,
      top: `${Math.max(margenSeguro, Math.round((vh - estimatedCardHeight) / 2))}px`
    };
  } else {
    const centerX = targetRect.left + targetRect.width / 2;
    let leftPos = Math.round(centerX - cardWidth / 2);
    leftPos = Math.max(margenSeguro, Math.min(leftPos, vw - cardWidth - margenSeguro));

    const espacioAbajo = vh - targetRect.bottom - margenSeguro;
    const espacioArriba = targetRect.top - margenSeguro;

    let topPos;

    if (esLandscape && espacioAbajo < estimatedCardHeight && espacioArriba < estimatedCardHeight) {
      // En horizontal con poco margen vertical: ubicar a un costado del elemento resaltado
      const espacioDerecha = vw - targetRect.right - margenSeguro;
      const espacioIzquierda = targetRect.left - margenSeguro;

      if (espacioDerecha >= cardWidth + 10) {
        leftPos = Math.min(targetRect.right + 12, vw - cardWidth - margenSeguro);
      } else if (espacioIzquierda >= cardWidth + 10) {
        leftPos = Math.max(margenSeguro, targetRect.left - cardWidth - 12);
      }
      topPos = Math.max(
        margenSeguro,
        Math.min(Math.round(targetRect.top), vh - estimatedCardHeight - margenSeguro)
      );
    } else if (espacioAbajo >= estimatedCardHeight || espacioAbajo >= espacioArriba) {
      topPos = Math.min(
        Math.round(targetRect.bottom + 12),
        vh - estimatedCardHeight - margenSeguro
      );
      topPos = Math.max(margenSeguro, topPos);
    } else {
      topPos = Math.max(
        margenSeguro,
        Math.round(targetRect.top - estimatedCardHeight - 12)
      );
    }

    cardStyle = {
      width: `${cardWidth}px`,
      left: `${leftPos}px`,
      top: `${topPos}px`
    };
  }

  return (
    <div
      className="fixed inset-0 z-[90] overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Guía interactiva de MediTracker"
    >
      {/* Fondo oscurecido cuando no hay objetivo puntual */}
      {!targetRect && (
        <div className="absolute inset-0 bg-stone-950/70 backdrop-blur-[1px] transition-opacity" />
      )}

      {/* Spotlight con recorte iluminado y pulso ámbar sobre el botón exacto */}
      {targetRect && (
        <div
          style={{
            top: `${Math.max(2, targetRect.top - 4)}px`,
            left: `${Math.max(2, targetRect.left - 4)}px`,
            width: `${Math.min(vw - 4, targetRect.width + 8)}px`,
            height: `${Math.min(vh - 4, targetRect.height + 8)}px`,
            boxShadow: '0 0 0 9999px rgba(12, 10, 9, 0.72)'
          }}
          className="fixed rounded-xl ring-2 ring-amber-400 animate-pulse pointer-events-none transition-all duration-200"
        />
      )}

      {/* Viñeta estilo cómic + Sticker de la Mascota */}
      <div
        style={cardStyle}
        className="fixed z-[95] animate-emerger-carta pointer-events-auto"
      >
        <div className="relative bg-white dark:bg-stone-900 border-2 border-amber-500 rounded-2xl p-3 shadow-2xl flex items-center gap-2.5">
          {/* Sticker de la mascota con pose dinámica */}
          <div className="w-16 h-16 sm:w-18 sm:h-18 shrink-0 flex items-center justify-center drop-shadow-md">
            <img
              src={getMascotUrl(pasoActual.pose)}
              alt="Guía MediTracker"
              className="w-full h-full object-contain"
              draggable={false}
            />
          </div>

          {/* Contenido de la viñeta */}
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center justify-between gap-1">
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-black uppercase tracking-wider">
                Paso {indicePaso + 1} de {totalPasos}
              </span>

              <button
                type="button"
                onClick={omitirGuiaModulo}
                className="text-[11px] font-semibold text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 transition px-1"
              >
                Omitir guía
              </button>
            </div>

            <p className="text-xs sm:text-[13px] font-bold text-stone-800 dark:text-stone-100 leading-snug">
              {pasoActual.text}
            </p>

            <div className="flex justify-end pt-0.5">
              <button
                type="button"
                onClick={siguientePaso}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-stone-950 text-xs font-extrabold shadow-xs inline-flex items-center gap-1 transition"
              >
                {esUltimoPaso ? (
                  <>
                    <Check size={14} />
                    <span>¡Listo!</span>
                  </>
                ) : (
                  <>
                    <span>Siguiente</span>
                    <ChevronRight size={14} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}