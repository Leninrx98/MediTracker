// Servicio modular para adaptar las barras nativas de Android al tema cálido de MediTracker
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

let ultimoModoOscuro = true;
let listenersRegistrados = false;

const sincronizarBarrasNativas = async (esModoOscuro) => {
  if (!Capacitor.isNativePlatform()) return;

  try {
    await StatusBar.setOverlaysWebView({ overlay: false });

    if (esModoOscuro) {
      await StatusBar.setStyle({ style: Style.Dark });
      await StatusBar.setBackgroundColor({ color: '#1C1917' }); // Tailwind stone-900
    } else {
      await StatusBar.setStyle({ style: Style.Light });
      await StatusBar.setBackgroundColor({ color: '#FAFAF9' }); // Tailwind stone-50
    }
  } catch (error) {
    console.warn('No se pudo configurar la StatusBar nativa:', error);
  }
};

export const SystemBarsService = {
  // Sincroniza la barra de estado superior con el modo oscuro cálido (#1C1917) o claro (#FAFAF9)
  aplicarTema: async (esModoOscuro = true) => {
    ultimoModoOscuro = Boolean(esModoOscuro);
    await sincronizarBarrasNativas(ultimoModoOscuro);

    if (typeof window !== 'undefined' && !listenersRegistrados) {
      listenersRegistrados = true;
      const reaplicar = () => sincronizarBarrasNativas(ultimoModoOscuro);
      window.addEventListener('orientationchange', () => setTimeout(reaplicar, 120));
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reaplicar();
      });
    }
  }
};