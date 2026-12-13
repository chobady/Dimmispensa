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

export const onInstallChange = (f) => (subs.add(f), () => subs.delete(f));

// 'installed' | 'ready' (tasto attivo) | 'ios' | 'android' (istruzioni dal menu) | 'other'
export function installState() {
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
