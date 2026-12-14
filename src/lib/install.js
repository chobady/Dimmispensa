// Installare Dimmispensa sul telefono.
// Su Android, Chrome crea una vera app (un APK firmato da Google, "WebAPK") partendo dal sito:
// il browser offre l'installazione con l'evento beforeinstallprompt, che teniamo da parte per il tasto in Impostazioni.
import { isIOS, isStandalone } from './push.js';

let deferred = null;
const subs = new Set();
const emit = () => subs.forEach((f) => f());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    emit();
  });
}

// app Android (Capacitor): versione installata e ultima disponibile
// l'APK sta nel repository (cartella apk/): un indirizzo fuori dal sito, così l'app lo apre nel browser e Android lo scarica
export const APK_URL = 'https://raw.githubusercontent.com/chobady/Dimmispensa/main/apk/dimmispensa.apk';
export const isNativeApp = () => !!window.Capacitor?.isNativePlatform?.();
export async function nativeVersion() {
  if (!isNativeApp()) return null;
  try {
    const { App } = await import('@capacitor/app');
    const info = await App.getInfo();
    return Number(info.build) || 0;
  } catch {
    return null;
  }
}
export async function latestApk() {
  try {
    const r = await fetch('/android.json', { cache: 'no-store' });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

export const onInstallChange = (f) => (subs.add(f), () => subs.delete(f));

// 'installed' | 'ready' (tasto attivo) | 'ios' | 'android' (istruzioni dal menu) | 'other'
export function installState() {
  if (isNativeApp()) return 'native';
  if (isStandalone()) return 'installed';
  if (deferred) return 'ready';
  if (isIOS()) return 'ios';
  if (/android/i.test(navigator.userAgent)) return 'android';
  return 'other';
}

export async function installApp() {
  if (!deferred) return false;
  const e = deferred;
  deferred = null;
  e.prompt();
  const r = await e.userChoice.catch(() => null);
  emit();
  return r?.outcome === 'accepted';
}
