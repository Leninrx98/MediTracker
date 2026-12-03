import { useState, useEffect } from 'react';
import { getMascotUrl, preloadMascotAssets } from '../utils/mascotAssets';

export default function SplashOverlay({ onFinish, duracionMs = 1200 }) {
  const [progreso, setProgreso] = useState(0);
  const [desvaneciendo, setDesvaneciendo] = useState(false);

  useEffect(() => {
    preloadMascotAssets();

    const frameStart = requestAnimationFrame(() => {
      setProgreso(100);
    });

    const fadeTimer = setTimeout(() => {
      setDesvaneciendo(true);
    }, duracionMs);

    const endTimer = setTimeout(() => {
      onFinish?.();
    }, duracionMs + 260);

    return () => {
      cancelAnimationFrame(frameStart);
      clearTimeout(fadeTimer);
      clearTimeout(endTimer);
    };
  }, [duracionMs, onFinish]);

  return (
    <div
      role="status"
      aria-label="Iniciando MediTracker"
      className={`fixed inset-0 h-dvh max-h-dvh z-[100] bg-[#FAF8F5] dark:bg-[#1C1917] flex flex-col items-center justify-center p-6 select-none transition-opacity duration-250 ease-out ${
        desvaneciendo ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Barra superior delgada de progreso estilo YouTube (0% -> 100% en 1.2s) */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-stone-200/80 dark:bg-stone-800/90 overflow-hidden">
        <div
          className="h-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.65)] ease-out"
          style={{
            width: `${progreso}%`,
            transitionProperty: 'width',
            transitionDuration: `${duracionMs}ms`
          }}
        />
      </div>

      {/* Contenedor central con mascota oficial y marca */}
      <div className="flex flex-col items-center text-center space-y-3 animate-enfocar-carta">
        <div className="w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center drop-shadow-[0_10px_20px_rgba(0,0,0,0.18)]">
          <img
            src={getMascotUrl('base')}
            alt="Mascota oficial de MediTracker"
            className="w-full h-full object-contain"
            draggable={false}
          />
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-stone-800 dark:text-stone-100">
            Medi<span className="text-amber-500">Tracker</span>
          </h1>
          <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">
            Tu asistente clínico personal offline
          </p>
        </div>
      </div>
    </div>
  );
}