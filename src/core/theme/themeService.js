import { SystemBarsService } from '../native/systemBarsService';

const STORAGE_THEME_KEY = 'meditracker_theme'; // 'system' | 'light' | 'dark'

export const ThemeService = {
  getPreferencia() {
    try {
      const guardado = localStorage.getItem(STORAGE_THEME_KEY);
      if (guardado === 'light' || guardado === 'dark' || guardado === 'system') {
        return guardado;
      }
    } catch {
      // Ignorar fallo de lectura
    }
    return 'system';
  },

  esModoOscuroActivo(preferencia = this.getPreferencia()) {
    if (preferencia === 'dark') return true;
    if (preferencia === 'light') return false;
    return (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    );
  },

  aplicarTema(preferencia = this.getPreferencia()) {
    const isDark = this.esModoOscuroActivo(preferencia);
    const root = document.documentElement;

    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#1c1917' : '#fafaf9');
    }

    SystemBarsService.aplicarTema(isDark);
    return isDark;
  },

  setPreferencia(nuevaPreferencia) {
    const valida =
      nuevaPreferencia === 'light' || nuevaPreferencia === 'dark' ? nuevaPreferencia : 'system';
    try {
      localStorage.setItem(STORAGE_THEME_KEY, valida);
    } catch {
      // Ignorar fallo de escritura
    }
    this.aplicarTema(valida);
    window.dispatchEvent(new CustomEvent('meditracker-theme-change', { detail: valida }));
    return valida;
  },

  init() {
    this.aplicarTema();

    if (typeof window === 'undefined' || !window.matchMedia) return () => {};

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (this.getPreferencia() === 'system') {
        this.aplicarTema('system');
      }
    };

    mediaQuery.addEventListener?.('change', handleSystemChange);
    return () => mediaQuery.removeEventListener?.('change', handleSystemChange);
  }
};