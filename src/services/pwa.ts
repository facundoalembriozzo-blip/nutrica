/** Registro del Service Worker de la PWA (solo web). En nativo no hace nada. */
export function registerServiceWorker(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (typeof location !== 'undefined' && location.hostname === 'localhost' && !location.search.includes('sw=1')) {
    // En desarrollo local no se cachea, salvo que se pida explícitamente (?sw=1) para probar offline.
    return;
  }
  const base = (process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '');
  navigator.serviceWorker.register(`${base}/sw.js`, { scope: `${base}/` }).catch(() => undefined);
}

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
}

export function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
