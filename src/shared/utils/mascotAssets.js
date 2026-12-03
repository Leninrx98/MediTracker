// Catálogo centralizado de poses de la mascota oficial de MediTracker
export const MASCOT_POSES = Object.freeze({
  base: 'base',
  left: 'left',
  right: 'right',
  up: 'up',
  down: 'down',
  alert: 'alert',
  celebrate: 'celebrate',
  clipboard: 'clipboard',
  scan: 'scan'
});

const LISTA_POSES = Object.values(MASCOT_POSES);

/**
 * Resuelve la ruta pública segura del sticker para navegador web y WebView de Capacitor Android.
 */
export function getMascotUrl(pose = MASCOT_POSES.base) {
  const poseValida = LISTA_POSES.includes(pose) ? pose : MASCOT_POSES.base;
  const baseUrl = import.meta.env.BASE_URL || '/';
  const prefijo = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${prefijo}mascot/${poseValida}.png`.replace(/\/{2,}/g, '/');
}

/**
 * Precarga silenciosamente las 9 poses en memoria para evitar parpadeos durante el tutorial.
 */
let precargaIniciada = false;

export function preloadMascotAssets() {
  if (precargaIniciada || typeof window === 'undefined') return;
  precargaIniciada = true;

  LISTA_POSES.forEach((pose) => {
    const img = new Image();
    img.src = getMascotUrl(pose);
  });
}