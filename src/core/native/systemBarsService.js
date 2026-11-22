// Servicio modular para adaptar las barras nativas de Android al tema de MediTracker
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

export const SystemBarsService = {
  // Sincroniza la barra de estado superior con el modo oscuro/claro de la app
  aplicarTema: async (esModoOscuro = true) => {
    if (!Capacitor.isNativePlatform()) return;

    try {
      await StatusBar.setOverlaysWebView({ overlay: false });

      if (esModoOscuro) {
        await StatusBar.setStyle({ style: Style.Dark });
        await StatusBar.setBackgroundColor({ color: '#111827' }); // Tailwind gray-900
      } else {
        await StatusBar.setStyle({ style: Style.Light });
        await StatusBar.setBackgroundColor({ color: '#2563eb' }); // Tailwind blue-600
      }
    } catch (error) {
      console.warn('No se pudo configurar la StatusBar nativa:', error);
    }
  }
};