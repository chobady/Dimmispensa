// Notifiche delle scadenze. Vercel la chiama ogni mattina (vedi vercel.json → crons).
//   GET  /api/notify            → giro del mattino (solo Vercel Cron, con CRON_SECRET)
//   POST /api/notify?test=1     → notifica di prova per l'utente che la chiede (con il suo token Firebase)
// Variabili da mettere su Vercel (GUIDA.md, passo "Notifiche"):
//   FIREBASE_SERVICE_ACCOUNT  il file JSON della chiave privata di Firebase, incollato intero
//   VAPID_PRIVATE_KEY         la chiave privata delle notifiche
//   CRON_SECRET               una parola segreta qualsiasi (Vercel la usa per chiamare il giro del mattino)
// Le librerie si caricano dentro la funzione: se una non parte, la risposta dice quale invece di
// "FUNCTION_INVOCATION_FAILED". firebase-admin/auth (solo per la notifica di prova) si carica a parte:
// usa jose, che sulle versioni di Node senza require() dei moduli ES non parte; Satori e il giro del mattino non ne hanno bisogno.
let webpush, cert, getApps, initializeApp, getAuth, getFirestore;
async function librerie() {
  if (getFirestore) return;
  try {
    const wp = await import('web-push');
    webpush = wp.default || wp;
    ({ cert, getApps, initializeApp } = await import('firebase-admin/app'));
    ({ getFirestore } = await import('firebase-admin/firestore'));
  } catch (e) {
    throw Object.assign(new Error('Dimmispensa non riesce a caricare le sue librerie sul server (' + (e.message || e) + ').'), { code: 500 });
  }
}

export const config = { maxDuration: 30 };

const VAPID_PUBLIC = 'BA5EDCSshccalQv-siJt9BRXUhxBXxZiQkEK9g-mxyfr3b0s9XXF2-I8GVVHZ8rHX10bTIABDeCfbCPOWu-g4zA';

function setup() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!raw || !priv) throw Object.assign(new Error('Mancano FIREBASE_SERVICE_ACCOUNT o VAPID_PRIVATE_KEY su Vercel (vedi GUIDA.md).'), { code: 500 });
  if (!getApps().length) {
    let acc;
    try {
      acc = JSON.parse(raw);
    } catch {
      throw Object.assign(new Error('FIREBASE_SERVICE_ACCOUNT non è un JSON valido: incolla tutto il file, dalla { alla }.'), { code: 500 });
    }
    if (acc.private_key) acc.private_key = acc.private_key.replace(/\\n/g, '\n');
    initializeApp({ credential: cert(acc) });
  }
  webpush.setVapidDetails('mailto:dimmispensa@example.com', VAPID_PUBLIC, priv.trim());
  return getFirestore();
}

// "oggi" in Italia, come AAAA-MM-GG
const romeISO = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const daysBetween = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);

function list(names) {
  const n = [...new Set(names)];
  if (n.length <= 3) return n.join(', ');
  return `${n.slice(0, 3).join(', ')} e altri ${n.length - 3}`;
}

// Testo della notifica dai cibi della dispensa
export function buildMessage(items, days, today = romeISO()) {
  const by = { expired: [], 0: [], 1: [], later: [] };
  let freezable = 0;
  for (const it of items) {
    if (!it.expiry) continue;
    const n = daysBetween(today, it.expiry);
    if (n < -2 || n > days) continue;
    if (n < 0) by.expired.push(it.name);
    else if (n === 0) by[0].push(it.name);
    else if (n === 1) by[1].push(it.name);
    else by.later.push(it.name);
    if (n >= 0 && n <= 2 && it.loc !== 'freezer') freezable++;
  }
  const parts = [];
  if (by[0].length) parts.push(`Oggi: ${list(by[0])}`);
  if (by[1].length) parts.push(`Domani: ${list(by[1])}`);
  if (by.later.length) parts.push(`Entro ${days} giorni: ${list(by.later)}`);
  if (by.expired.length) parts.push(`Già scaduti: ${list(by.expired)}`);
  if (!parts.length) return null;
  const urgent = by[0].length + by[1].length;
  const title = urgent ? `${urgent === 1 ? '1 cibo scade' : urgent + ' cibi scadono'} a breve` : 'Scadenze in arrivo';
  let body = parts.join('\n');
  if (freezable) body += '\nSe non fai in tempo, puoi ancora congelare: apri Scadenze.';
  return { title, body, url: '/#scadenze', tag: 'scadenze-' + today };
}

async function sendTo(db, uid, user, payload) {
  const subs = Object.entries(user.push || {});
  let sent = 0;
  const gone = [];
  await Promise.all(
    subs.map(async ([id, s]) => {
      try {
        await webpush.sendNotification(s.sub, JSON.stringify(payload), { TTL: 6 * 3600, urgency: 'normal' });
        sent++;
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) gone.push(id);
      }
    })
  );
  if (gone.length) {
    const { FieldPath, FieldValue } = await import('firebase-admin/firestore');
    const args = gone.flatMap((id) => [new FieldPath('push', id), FieldValue.delete()]);
    await db.doc(`users/${uid}`).update(...args).catch(() => {});
  }
  return { sent, gone: gone.length, devices: subs.length };
}

async function itemsOf(db, pantryId) {
  if (!pantryId) return [];
  const snap = await db.collection(`pantries/${pantryId}/items`).get();
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
}

// Stessa chiave di finishedKey in src/lib/store.js ("finiti di recente")
const finishedKey = (it) => (it.food && it.food !== 'altro' ? it.food : 'n_' + String(it.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40));

export async function eMembro(db, pantryId, uid) {
  if (typeof pantryId !== 'string' || !pantryId || pantryId.includes('/')) return false;
  const p = await db.doc(`pantries/${pantryId}`).get();
  return p.exists && (p.data().members || []).includes(uid);
}

// Dalla home di Satori: { azione: 'finito' | 'uno', id }. Tocca solo quel cibo, nella dispensa di chi ha il codice.
export async function satoriAzione(db, pantryId, { azione, id }) {
  if (!pantryId) return { code: 400, body: { error: 'Non hai una dispensa.' } };
  if (typeof id !== 'string' || !id || id.includes('/') || !['finito', 'uno'].includes(azione)) return { code: 400, body: { error: 'Richiesta non valida.' } };
  const { FieldPath } = await import('firebase-admin/firestore');
  const pantry = db.doc(`pantries/${pantryId}`);
  const ref = db.doc(`pantries/${pantryId}/items/${id}`);
  return db.runTransaction(async (t) => {
    const snap = await t.get(ref);
    if (!snap.exists) return { code: 404, body: { error: 'Non c’è più in Dimmispensa.' } };
    const it = snap.data();
    const qty = Number(it.qty) || 0;
    if (azione === 'uno' && it.unit === 'pz' && qty > 1) {
      t.update(ref, { qty: qty - 1 });
      return { code: 200, body: { ok: true, text: `${it.name}: ne restano ${qty - 1}.` } };
    }
    const fin = { name: it.name, food: it.food || 'altro', at: Date.now() };
    for (const k of ['icon', 'unit', 'cat']) if (it[k] !== undefined) fin[k] = it[k];
    t.update(pantry, new FieldPath('finished', finishedKey(it)), fin);
    t.delete(ref);
    return { code: 200, body: { ok: true, text: `${it.name}: finito!` } };
  });
}

export default async function handler(req, res) {
  try {
    await librerie();
    const db = setup();

    // Satori: scadenze (GET) e «finito» / «uno in meno» (POST), con il codice creato in Impostazioni
    if (req.query?.satori) {
      res.setHeader('cache-control', 'no-store');
      const key = String(req.headers['x-satori-key'] || '').trim();
      if (key.length < 16) return res.status(401).json({ error: 'Manca il codice di Dimmispensa.' });
      const found = await db.collection('users').where('satoriKey', '==', key).limit(1).get();
      if (found.empty) return res.status(401).json({ error: 'Codice di Dimmispensa sbagliato.' });
      const user = found.docs[0].data();
      // il server scavalca le regole di Firestore: controllo qui che faccia davvero parte di quella dispensa
      if (!(await eMembro(db, user.pantryId, found.docs[0].id))) return res.status(403).json({ error: 'Non fai parte di questa dispensa.' });
      if (req.method === 'POST') {
        const r = await satoriAzione(db, user.pantryId, req.body || {});
        return res.status(r.code).json(r.body);
      }
      const today = romeISO();
      // icone pixel (api/_icone.js, generato con: node tools/icone-api.mjs); se mancano, la risposta va lo stesso
      let ic = null;
      if (req.query.icone) { try { ic = await import('./_icone.js'); } catch { ic = null; } }
      const items = (await itemsOf(db, user.pantryId))
        .filter((it) => it.expiry && !(Number(it.qty) <= 0))
        .map((it) => {
          // l'icona pixel di Dimmispensa (la stessa dell'app), per la home di Satori
          const icon = it.icon || ic?.CIBI?.[it.food] || '1f4e6';
          return { id: it.id, qty: Number(it.qty) || 0, unit: it.unit || '', name: it.name, loc: it.loc || '', days: daysBetween(today, it.expiry), icon, img: ic ? ic.ICONS[icon] || ic.ICONS['1f4e6'] : undefined };
        })
        .filter((it) => it.days <= 7 && it.days >= -7)
        .sort((a, b) => a.days - b.days);
      return res.status(200).json({ today, items });
    }

    // prova da parte di un utente
    if (req.query?.test) {
      const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      if (!token) return res.status(401).json({ error: 'Entra con il tuo account.' });
      if (!getAuth) {
        try { ({ getAuth } = await import('firebase-admin/auth')); } catch (e) {
          throw Object.assign(new Error('Il controllo dell\'accesso non parte sul server (' + (e.message || e) + ').'), { code: 500 });
        }
      }
      const { uid } = await getAuth().verifyIdToken(token);
      const snap = await db.doc(`users/${uid}`).get();
      const user = snap.data() || {};
      if (!Object.keys(user.push || {}).length) return res.status(400).json({ error: 'Le notifiche non sono attive su nessun dispositivo.' });
      if (!(await eMembro(db, user.pantryId, uid))) return res.status(403).json({ error: 'Non fai parte di questa dispensa.' });
      const msg = buildMessage(await itemsOf(db, user.pantryId), user.notifyDays || 2) || { title: 'Dimmispensa', body: 'Le notifiche funzionano! Niente in scadenza per ora.', url: '/#scadenze' };
      const r = await sendTo(db, uid, user, { ...msg, title: '🔔 ' + msg.title, tag: 'prova' });
      return res.status(200).json(r);
    }

    // giro del mattino: solo Vercel Cron
    const secret = process.env.CRON_SECRET;
    if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'non autorizzato' });
    const users = await db.collection('users').get();
    const cache = new Map();
    let sent = 0;
    let people = 0;
    for (const doc of users.docs) {
      const user = doc.data();
      if (!user.push || !Object.keys(user.push).length || !user.pantryId) continue;
      if (!(await eMembro(db, user.pantryId, doc.id))) continue;
      if (!cache.has(user.pantryId)) cache.set(user.pantryId, await itemsOf(db, user.pantryId));
      const msg = buildMessage(cache.get(user.pantryId), user.notifyDays || 2);
      if (!msg) continue;
      const r = await sendTo(db, doc.id, user, msg);
      sent += r.sent;
      people++;
    }
    return res.status(200).json({ people, sent });
  } catch (e) {
    const code = e.code === 500 ? 500 : /token|auth/i.test(e.code || e.message || '') ? 401 : 500;
    return res.status(code).json({ error: code === 401 ? 'Accesso non valido: esci e rientra nell\'app.' : e.message || 'Errore del server.' });
  }
}
