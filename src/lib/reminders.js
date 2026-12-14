// Promemoria delle scadenze nell'app Android (Capacitor): notifiche locali, senza server.
// Ogni volta che la dispensa cambia, Dimmispensa riprogramma gli avvisi dei prossimi giorni.
// Sul web non fa niente (lì ci sono le notifiche push del mattino, vedi api/notify.js).
const isNative = () => typeof window !== 'undefined' && !!window.Capacitor?.isNativePlatform?.();

const CHANNEL = 'scadenze';
const HOUR = 9; // ogni mattina alle 9
const DAYS_AHEAD = 14; // programma gli avvisi delle prossime 2 settimane
const BASE_ID = 7000;

let LN = null;
let asked = false;
let channelReady = false;

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayDiff = (fromISO, toISO) => Math.round((Date.parse(toISO + 'T12:00:00Z') - Date.parse(fromISO + 'T12:00:00Z')) / 86400000);

function names(list) {
  const n = [...new Set(list)];
  if (n.length <= 3) return n.join(', ');
  return `${n.slice(0, 3).join(', ')} e altri ${n.length - 3}`;
}

// Testo dell'avviso per il giorno "day" (stesse parole delle notifiche del mattino sul web)
export function messageFor(items, day, warnDays) {
  const by = { 0: [], 1: [], later: [] };
  for (const it of items) {
    if (!it.expiry) continue;
    const n = dayDiff(day, it.expiry);
    if (n < 0 || n > warnDays) continue;
    if (n === 0) by[0].push(it.name);
    else if (n === 1) by[1].push(it.name);
    else by.later.push(it.name);
  }
  const parts = [];
  if (by[0].length) parts.push(`Oggi: ${names(by[0])}`);
  if (by[1].length) parts.push(`Domani: ${names(by[1])}`);
  if (by.later.length) parts.push(`Entro ${warnDays} giorni: ${names(by.later)}`);
  if (!parts.length) return null;
  const urgent = by[0].length + by[1].length;
  const title = urgent ? `${urgent === 1 ? '1 cibo scade' : urgent + ' cibi scadono'} a breve` : 'Scadenze in arrivo';
  return { title, body: parts.join('\n') };
}

async function plugin() {
  if (!LN) LN = (await import('@capacitor/local-notifications')).LocalNotifications;
  return LN;
}

export async function syncExpiryReminders(items, warnDays = 3) {
  if (!isNative()) return;
  try {
    const ln = await plugin();
    let perm = (await ln.checkPermissions()).display;
    if (perm === 'prompt' && !asked) {
      asked = true;
      perm = (await ln.requestPermissions()).display;
    }
    if (perm !== 'granted') return;
    if (!channelReady) {
      await ln.createChannel({ id: CHANNEL, name: 'Scadenze', description: 'Cibi che stanno per scadere', importance: 3, visibility: 1 });
      channelReady = true;
    }
    const pending = (await ln.getPending()).notifications || [];
    const mine = pending.filter((n) => n.id >= BASE_ID && n.id < BASE_ID + 100);
    if (mine.length) await ln.cancel({ notifications: mine.map((n) => ({ id: n.id })) });

    const now = new Date();
    const list = [];
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, HOUR, 0, 0);
      if (at <= now) continue; // le 9 di oggi sono già passate
      const msg = messageFor(items, iso(at), warnDays);
      if (!msg) continue;
      list.push({
        id: BASE_ID + i,
        title: msg.title,
        body: msg.body,
        largeBody: msg.body,
        schedule: { at, allowWhileIdle: true },
        channelId: CHANNEL,
        smallIcon: 'ic_stat_dimmispensa',
        iconColor: '#8E1B2A',
        extra: { tab: 'scadenze' },
      });
    }
    if (list.length) await ln.schedule({ notifications: list });
  } catch (e) {
    console.warn('promemoria scadenze', e);
  }
}

// Tocco su un avviso: apre la scheda Scadenze
export async function onReminderTap(fn) {
  if (!isNative()) return () => {};
  const ln = await plugin();
  const sub = await ln.addListener('localNotificationActionPerformed', (e) => fn(e.notification?.extra || {}));
  return () => sub.remove();
}
