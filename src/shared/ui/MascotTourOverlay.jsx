import { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronRight, ChevronLeft, Check } from 'lucide-react';
import { useTour } from '../../core/tour/TourContext';
import { getMascotUrl } from '../utils/mascotAssets';

export default function MascotTourOverlay() {
  const {
    pasoActual,
    indicePaso,
    totalPasos,
    siguientePaso,
    anteriorPaso,
    omitirGuiaModulo
  } = useTour();

  const cardRef = useRef(null);
  const [targetRect, setTargetRect] = useState(null);
  const [cardHeight, setCardHeight] = useState(160);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 360,
    height: typeof window !== 'undefined' ? window.innerHeight : 740
  }));

  const actualizarMediciones = useCallback(() => {
    setViewport({
      width: window.innerWidth,
      height: window.innerHeight
    });

    if (cardRef.current) {
      const h = cardRef.current.offsetHeight;
      if (h > 0) setCardHeight(h);
    }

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
    const intervalId = setInterval(actualizarMediciones, 180);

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
  const esPrimerPaso = indicePaso === 0;
  const vw = viewport.width;
  const vh = viewport.height;
  const esLandscape = vw > vh && vw >= 540;

  const cardWidth = Math.min(vw - 24, 340);
  const alturaViñeta = Math.max(145, cardHeight);
  const margenSeguro = 12;

  let cardStyle = {};

  if (!targetRect) {
    cardStyle = {
      width: `${cardWidth}px`,
      left: `${Math.max(margenSeguro, Math.round((vw - cardWidth) / 2))}px`,
      top: `${Math.max(margenSeguro, Math.round((vh - alturaViñeta) / 2))}px`
    };
  } else {
    const centerX = targetRect.left + targetRect.width / 2;
    let leftPos = Math.round(centerX - cardWidth / 2);
    leftPos = Math.max(margenSeguro, Math.min(leftPos, vw - cardWidth - margenSeguro));

    const espacioAbajo = vh - targetRect.bottom - margenSeguro;
    const espacioArriba = targetRect.top - margenSeguro;

    let topPos;

    if (esLandscape && espacioAbajo < alturaViñeta && espacioArriba < alturaViñeta) {
      const espacioDerecha = vw - targetRect.right - margenSeguro;
      const espacioIzquierda = targetRect.left - margenSeguro;

      if (espacioDerecha >= cardWidth + 10) {
        leftPos = Math.min(targetRect.right + 12, vw - cardWidth - margenSeguro);
      } else if (espacioIzquierda >= cardWidth + 10) {
        leftPos = Math.max(margenSeguro, targetRect.left - cardWidth - 12);
      }
      topPos = Math.max(
        margenSeguro,
        Math.min(Math.round(targetRect.top), vh - alturaViñeta - margenSeguro)
      );
    } else if (espacioAbajo >= alturaViñeta + 10 || espacioAbajo >= espacioArriba) {
      topPos = Math.min(
        Math.round(targetRect.bottom + 12),
        vh - alturaViñeta - margenSeguro
      );
      topPos = Math.max(margenSeguro, topPos);
    } else {
      topPos = Math.max(
        margenSeguro,
        Math.round(targetRect.top - alturaViñeta - 12)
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
      className="fixed inset-0 z-[120] overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Guía interactiva de MediTracker"
    >
      {!targetRect && (
        <div className="absolute inset-0 bg-stone-950/70 backdrop-blur-[1px] transition-opacity" />
      )}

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

      <div
        ref={cardRef}
        style={cardStyle}
        className="fixed z-[125] animate-emerger-carta pointer-events-auto"
      >
        <div className="relative bg-white dark:bg-stone-900 border-2 border-amber-500 rounded-2xl p-3 shadow-2xl flex items-center gap-2.5">
          <div className="w-16 h-16 sm:w-18 sm:h-18 shrink-0 flex items-center justify-center drop-shadow-md">
            <img
              src={getMascotUrl(pasoActual.pose)}
              alt="Guía MediTracker"
              className="w-full h-full object-contain"
              draggable={false}
            />
          </div>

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

            <div className="flex items-center justify-between gap-1.5 pt-0.5">
              {!esPrimerPaso ? (
                <button
                  type="button"
                  onClick={anteriorPaso}
                  className="px-2.5 py-1.5 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 text-xs font-bold inline-flex items-center gap-0.5 transition"
                >
                  <ChevronLeft size={14} />
                  <span>Anterior</span>
                </button>
              ) : (
                <span />
              )}

              <button
                type="button"
                onClick={siguientePaso}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-stone-950 text-xs font-extrabold shadow-xs inline-flex items-center gap-1 transition ml-auto"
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