// Tutti i dati dell'app passano da qui.
// - Senza configurazione Firebase: i dati restano nel telefono (localStorage).
// - Con Firebase: login + dispensa condivisa in tempo reale su Firestore.
import { firebaseConfig } from '../firebase-config.js';
import { refreshedItem } from '../catalog.js';
import { ICONS } from '../icons-data.js';
import { tableNutr } from './items.js';
import { setShelf, shelfLearn } from './shelf.js';

const learnShelf = (pairs) => {
  if (pairs.length) impl.mapSetMany('shelf', pairs);
};

export const cloudEnabled = !!(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId);

const LS_ITEMS = 'dm_items';
const LS_KEY = 'dm_gemini_key';
const LS_USDA = 'dm_usda_key';
const LS_MEALS = 'dm_meals';
const LS_SHOP = 'dm_shop';
const LS_FIN = 'dm_finished';
const MAX_FINISHED = 30; // ricordo gli ultimi 30 cibi finiti, per proporli nella spesa
// offerte scadute da più di un giorno: si cancellano da sole
const expiredOffers = (offers) => {
  const cut = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  return Object.entries(offers || {}).filter(([, o]) => o && o.until && o.until < cut).map(([k]) => k);
};
const pruneOffers = (offers) => {
  const out = { ...offers };
  expiredOffers(out).forEach((k) => delete out[k]);
  return out;
};
const oldFinished = (fin) => Object.entries(fin || {}).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(MAX_FINISHED).map(([k]) => k);
const KEEP_DAYS = 60; // il calendario tiene gli ultimi 60 giorni

const oldMealDays = (meals) => {
  const cut = new Date(Date.now() - KEEP_DAYS * 86400000).toISOString().slice(0, 10);
  return Object.keys(meals || {}).filter((d) => d < cut);
};

let state = {
  mode: cloudEnabled ? 'cloud' : 'local',
  phase: 'loading', // loading | login | nopantry | ready
  user: null, // { uid, email, name }
  pantry: null, // { id, name, members, memberNames, geminiKey }
  items: [],
  recipes: [],
  recipesError: '',
  recipesLoaded: false,
  recipesMigrating: 0,
  offers: {}, // offerte lette dai volantini: { id: { name, brand, price, oldPrice, size, until, store, food, icon } }
  flyerLinks: {}, // supermercati preferiti: { id: { name, url } }
  feeds: {}, // siti di ricette seguiti: { id: { url, title, site } }
  barcodes: {}, // codici a barre imparati: { codice: { name, brand, food, unit, qty, loc } }
  shelf: {}, // scadenze imparate: { chiave: { days, at, name } } (vedi lib/shelf.js)
  shopping: {}, // { id: { id, name, qty, unit, food, icon, cat, done, by, addedAt } }
  finished: {}, // { chiave: { name, food, icon, unit, cat, at } } ultimi cibi finiti
  meals: {}, // { 'AAAA-MM-GG': { colazione: [...], snack: [...], pranzo: [...], cena: [...] } }
  online: true,
  error: null,
};
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn(state));
// Cibi riconosciuti male in passato ("Semi di finocchio" preso per finocchi): si correggono una volta sola.
// Solo se il tipo era stato assegnato in automatico (non scelto a mano).
const repaired = new Set();
function repairFoods(items, update) {
  for (const it of items || []) {
    if (repaired.has(it.id)) continue;
    repaired.add(it.id);
    const patch = refreshedItem(it, (k) => !!ICONS[k]);
    if (!patch) continue;
    if (patch.food && it.nutrSrc === 'tabella') {
      const n = tableNutr(patch.food);
      Object.assign(patch, n ? { nutr: n } : { nutr: null, nutrSrc: null });
    }
    update(it.id, patch);
  }
}

const set = (patch) => {
  state = { ...state, ...patch };
  if ('shelf' in patch) setShelf(patch.shelf);
  emit();
};
export const getState = () => state;
export const finishedKey = (item) => (item.food && item.food !== 'altro' ? item.food : 'n_' + String(item.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40));
export const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

const lsGet = (k, fallback) => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};
const lsSet = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
};

export const localItemsCount = () => lsGet(LS_ITEMS, []).length;

// ---------------------------------------------------------------- locale
const local = {
  start() {
    const meals = lsGet(LS_MEALS, {});
    oldMealDays(meals).forEach((d) => delete meals[d]);
    set({ phase: 'ready', pantry: { id: 'local', name: 'La mia dispensa', local: true, geminiKey: lsGet(LS_KEY, ''), usdaKey: lsGet(LS_USDA, '') }, items: lsGet(LS_ITEMS, []), meals, shopping: lsGet(LS_SHOP, {}), finished: lsGet(LS_FIN, {}), offers: pruneOffers(lsGet('dm_offers', {})), flyerLinks: lsGet('dm_links', {}), barcodes: lsGet('dm_codes', {}), shelf: lsGet('dm_shelf', {}), feeds: lsGet('dm_feeds', {}), recipes: lsGet('dm_recipes', []) });
    setTimeout(() => repairFoods(state.items, (id, p) => local.updateItem(id, p)), 0);
    window.addEventListener('storage', (e) => {
      if (e.key === LS_ITEMS) set({ items: lsGet(LS_ITEMS, []) });
      if (e.key === LS_MEALS) set({ meals: lsGet(LS_MEALS, {}) });
      if (e.key === LS_SHOP) set({ shopping: lsGet(LS_SHOP, {}) });
      if (e.key === 'dm_offers') set({ offers: lsGet('dm_offers', {}) });
      if (e.key === 'dm_links') set({ flyerLinks: lsGet('dm_links', {}) });
    });
  },
  save(items) {
    lsSet(LS_ITEMS, items);
    set({ items });
  },
  async recipesPut(list) {
    const old = new Map(state.recipes.map((r) => [r.id, r]));
    const ids = new Set(list.map((r) => r.id));
    const next = [...state.recipes.filter((r) => !ids.has(r.id)), ...list.map((r) => ({ ...old.get(r.id), ...r }))];
    if (!lsSet('dm_recipes', next)) throw new Error('Spazio finito sul dispositivo: senza Firebase le ricette con foto occupano troppo.');
    set({ recipes: next });
  },
  async recipeUpdate(id, patch) {
    const next = state.recipes.map((r) => (r.id === id ? { ...r, ...patch } : r));
    lsSet('dm_recipes', next);
    set({ recipes: next });
  },
  async recipeRemove(id) {
    const next = state.recipes.filter((r) => r.id !== id);
    lsSet('dm_recipes', next);
    set({ recipes: next });
  },
  watchRecipes() {
    set({ recipesLoaded: true });
  },
  async recipeBody(id) {
    const r = state.recipes.find((x) => x.id === id) || {};
    return { instructions: r.instructions || '', notes: r.notes || '', text: r.text || '', img: r.img || '' };
  },
  async recipesRemove(ids) {
    const del = new Set(ids);
    const next = state.recipes.filter((r) => !del.has(r.id));
    lsSet('dm_recipes', next);
    set({ recipes: next });
  },
  async addItems(drafts) {
    const now = Date.now();
    local.save([...state.items, ...drafts.map((d, i) => ({ ...d, addedAt: d.addedAt || now + i, by: d.by || '' }))]);
  },
  async updateItem(id, patch) {
    local.save(state.items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  },
  async removeItem(id) {
    local.save(state.items.filter((it) => it.id !== id));
  },
  async mapSet(field, id, value) {
    const map = { ...state[field] };
    if (value) map[id] = value;
    else delete map[id];
    lsSet({ offers: 'dm_offers', flyerLinks: 'dm_links', barcodes: 'dm_codes' }[field] || 'dm_' + field, map);
    set({ [field]: map });
  },
  async mapSetMany(field, pairs) {
    const map = { ...state[field] };
    for (const [id, value] of pairs) {
      if (value) map[id] = value;
      else delete map[id];
    }
    lsSet({ offers: 'dm_offers', flyerLinks: 'dm_links', barcodes: 'dm_codes' }[field] || 'dm_' + field, map);
    set({ [field]: map });
  },
  async shopSet(id, value) {
    const shopping = { ...state.shopping };
    if (value) shopping[id] = value;
    else delete shopping[id];
    lsSet(LS_SHOP, shopping);
    set({ shopping });
  },
  async logFinished(key, value) {
    const finished = { ...state.finished, [key]: value };
    if (!value) delete finished[key];
    oldFinished(finished).forEach((k) => delete finished[k]);
    lsSet(LS_FIN, finished);
    set({ finished });
  },
  async setMealSlot(date, slot, list) {
    const meals = { ...state.meals, [date]: { ...(state.meals[date] || {}), [slot]: list } };
    if (!list.length) delete meals[date][slot];
    if (!Object.keys(meals[date]).length) delete meals[date];
    lsSet(LS_MEALS, meals);
    set({ meals });
  },
  async setGeminiKey(key) {
    lsSet(LS_KEY, key);
    set({ pantry: { ...state.pantry, geminiKey: key } });
  },
  async setUsdaKey(key) {
    lsSet(LS_USDA, key);
    set({ pantry: { ...state.pantry, usdaKey: key } });
  },
};

// ---------------------------------------------------------------- cloud (Firebase)
let fb = null; // moduli e istanze Firebase, caricati solo se servono
let unsubUser = null;
let unsubPantry = null;
let unsubItems = null;
let unsubRecipes = null;
let recipesWanted = false;
let recipesPid = null;
let migrating = false;
const bodyCache = new Map();

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
export const prettyCode = (id) => (id && id.length === 8 ? id.slice(0, 4) + '-' + id.slice(4) : id || '');
const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export function friendlyError(e) {
  const code = e?.code || '';
  const map = {
    'auth/invalid-credential': 'Email o password sbagliate.',
    'auth/wrong-password': 'Password sbagliata.',
    'auth/user-not-found': 'Non esiste un account con questa email. Crea un account.',
    'auth/email-already-in-use': 'Esiste già un account con questa email: usa "Entra".',
    'auth/weak-password': 'La password deve avere almeno 6 caratteri.',
    'auth/invalid-email': "L'email non è scritta bene.",
    'auth/missing-password': 'Scrivi la password.',
    'auth/too-many-requests': 'Troppi tentativi. Aspetta qualche minuto e riprova.',
    'auth/network-request-failed': 'Niente connessione a internet.',
    'auth/operation-not-allowed': 'In Firebase non è attivo il login "Email/Password": vedi GUIDA.md, passo 3.',
    'auth/configuration-not-found': 'In Firebase non è ancora attiva l\'Authentication: vedi GUIDA.md, passo 3.',
    'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'La configurazione Firebase incollata non è corretta: vedi GUIDA.md, passo 2.',
    'permission-denied': 'Firebase ha rifiutato l\'operazione: controlla di aver pubblicato le regole (GUIDA.md, passo 5) e che il codice sia giusto.',
    'not-found': 'Non trovo nessuna dispensa con questo codice.',
    unavailable: 'Niente connessione: riprova quando torni online.',
  };
  return map[code] || e?.message || 'Qualcosa è andato storto. Riprova.';
}

const cloud = {
  // notifiche: ogni dispositivo salva la sua "iscrizione" nel documento dell'utente
  async savePush(id, sub, days) {
    const { db, F } = fb;
    const uid = state.user?.uid;
    if (!uid) throw new Error('Entra con il tuo account per attivare le notifiche.');
    await F.setDoc(F.doc(db, 'users', uid), { push: { [id]: { sub, ua: navigator.userAgent.slice(0, 120), at: Date.now() } }, notifyDays: days }, { merge: true });
  },
  async removePush(id) {
    const { db, F } = fb;
    const uid = state.user?.uid;
    if (!uid) return;
    await F.updateDoc(F.doc(db, 'users', uid), new F.FieldPath('push', id), F.deleteField()).catch(() => {});
  },
  async setNotifyDays(days) {
    const { db, F } = fb;
    const uid = state.user?.uid;
    if (uid) await F.setDoc(F.doc(db, 'users', uid), { notifyDays: days }, { merge: true });
  },
  // Codice per Satori: legge le scadenze e segna un cibo come finito (api/notify?satori=1)
  async satoriKey(nuovo) {
    const { db, F } = fb;
    const uid = state.user?.uid;
    if (!uid) throw new Error('Entra con il tuo account.');
    const ref = F.doc(db, 'users', uid);
    if (!nuovo) {
      const snap = await F.getDoc(ref);
      return (snap.exists() && snap.data().satoriKey) || '';
    }
    const a = new Uint8Array(18);
    crypto.getRandomValues(a);
    const key = Array.from(a, (b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
    await F.setDoc(ref, { satoriKey: key }, { merge: true });
    return key;
  },
  async idToken() {
    return fb?.auth?.currentUser ? fb.auth.currentUser.getIdToken() : '';
  },
  async start() {
    try {
      const [appMod, authMod, fsMod] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
      const app = appMod.initializeApp(firebaseConfig);
      const auth = authMod.getAuth(app);
      let db;
      try {
        db = fsMod.initializeFirestore(app, { localCache: fsMod.persistentLocalCache({ tabManager: fsMod.persistentMultipleTabManager() }) });
      } catch {
        db = fsMod.getFirestore(app);
      }
      fb = { auth, db, A: authMod, F: fsMod };
      authMod.onAuthStateChanged(auth, (user) => cloud.onUser(user));
    } catch (e) {
      console.error(e);
      set({ phase: 'login', error: friendlyError(e) });
    }
  },

  stopListening() {
    [unsubUser, unsubPantry, unsubItems, unsubRecipes].forEach((u) => u && u());
    unsubUser = unsubPantry = unsubItems = unsubRecipes = null;
  },

  onUser(user) {
    cloud.stopListening();
    if (!user) {
      set({ phase: 'login', user: null, pantry: null, items: [] });
      return;
    }
    const { db, F } = fb;
    set({ user: { uid: user.uid, email: user.email, name: user.displayName || (user.email || '').split('@')[0] } });
    let currentPantry = undefined;
    unsubUser = F.onSnapshot(
      F.doc(db, 'users', user.uid),
      (snap) => {
        const pid = snap.exists() ? snap.data().pantryId || null : null;
        if (pid === currentPantry) return;
        currentPantry = pid;
        if (unsubPantry) unsubPantry();
        if (unsubItems) unsubItems();
        if (unsubRecipes) unsubRecipes();
        unsubPantry = unsubItems = unsubRecipes = null;
        if (!pid) {
          set({ phase: 'nopantry', pantry: null, items: [] });
          return;
        }
        cloud.listenPantry(pid);
      },
      (e) => set({ phase: 'nopantry', error: friendlyError(e) })
    );
  },

  listenPantry(pid) {
    const { db, F } = fb;
    unsubPantry = F.onSnapshot(
      F.doc(db, 'pantries', pid),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        set({ pantry: { id: pid, ...data }, meals: data.meals || {}, shopping: data.shopping || {}, finished: data.finished || {}, offers: data.offers || {}, flyerLinks: data.flyerLinks || {}, barcodes: data.barcodes || {}, shelf: data.shelf || {}, feeds: data.feeds || {}, phase: 'ready' });
        // pulizia: i giorni più vecchi di 2 mesi vengono tolti (una volta per sessione)
        const old = oldMealDays(data.meals);
        const oldFin = oldFinished(data.finished);
        const oldOff = expiredOffers(data.offers);
        if ((old.length || oldFin.length || oldOff.length) && !cloud.pruned) {
          cloud.pruned = true;
          const args = [...old.map((d) => new F.FieldPath('meals', d)), ...oldFin.map((k) => new F.FieldPath('finished', k)), ...oldOff.map((k) => new F.FieldPath('offers', k))].flatMap((fp) => [fp, F.deleteField()]);
          F.updateDoc(F.doc(db, 'pantries', pid), ...args).catch((e) => console.error(e));
        }
      },
      (e) => {
        // non sono più tra i membri (o regole non pubblicate): torno alla scelta della dispensa
        console.error(e);
        set({ phase: 'nopantry', pantry: null, items: [], error: friendlyError(e) });
      }
    );
    unsubItems = F.onSnapshot(
      F.collection(db, 'pantries', pid, 'items'),
      { includeMetadataChanges: true },
      (snap) => {
        set({ items: snap.docs.map((d) => ({ ...d.data(), id: d.id })), online: !snap.metadata.fromCache });
        if (!snap.metadata.fromCache) repairFoods(state.items, (id, p) => cloud.updateItem(id, p));
      },
      (e) => console.error(e)
    );
    // le ricette si caricano solo quando servono (scheda Ricette o abbinamenti): all'avvio pesano troppo
    if (unsubRecipes) unsubRecipes();
    unsubRecipes = null;
    bodyCache.clear();
    set({ recipes: [], recipesLoaded: false });
    recipesPid = pid;
    if (recipesWanted) cloud.watchRecipes();
  },
  watchRecipes() {
    recipesWanted = true;
    const pid = recipesPid || state.pantry?.id;
    if (unsubRecipes || !pid || !fb) return;
    const { db, F } = fb;
    unsubRecipes = F.onSnapshot(
      F.collection(db, 'pantries', pid, 'recipes'),
      (snap) => {
        const list = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
        set({ recipes: list, recipesError: '', recipesLoaded: true });
        cloud.migrateRecipes(list);
      },
      (e) => {
        console.error(e);
        set({ recipesError: e?.code === 'permission-denied' ? 'rules' : 'other', recipesLoaded: true });
      }
    );
  },
  // Ricette importate con la versione vecchia: sposto testo e foto in recipeBodies, così la lista resta leggera
  async migrateRecipes(list) {
    if (migrating || !navigator.onLine) return;
    const heavy = list.filter((r) => r.instructions !== undefined || r.img !== undefined || r.notes !== undefined || r.text !== undefined);
    if (!heavy.length) return;
    migrating = true;
    const { db, F } = fb;
    const pid = recipesPid;
    try {
      for (let i = 0; i < heavy.length; i += 100) {
        set({ recipesMigrating: heavy.length - i });
        const batch = F.writeBatch(db);
        for (const r of heavy.slice(i, i + 100)) {
          batch.set(F.doc(db, 'pantries', pid, 'recipeBodies', r.id), { instructions: r.instructions || '', notes: r.notes || '', text: r.text || '', img: r.img || '' });
          batch.update(F.doc(db, 'pantries', pid, 'recipes', r.id), { instructions: F.deleteField(), notes: F.deleteField(), text: F.deleteField(), img: F.deleteField(), hasImg: !!r.img });
        }
        await batch.commit();
      }
    } catch (e) {
      console.error(e);
    } finally {
      migrating = false;
      set({ recipesMigrating: 0 });
    }
  },
  async recipeBody(id) {
    if (bodyCache.has(id)) return bodyCache.get(id);
    const old = state.recipes.find((x) => x.id === id);
    if (old && (old.instructions !== undefined || old.img !== undefined)) return { instructions: old.instructions || '', notes: old.notes || '', text: old.text || '', img: old.img || '' };
    const { db, F } = fb;
    const ref = F.doc(db, 'pantries', state.pantry.id, 'recipeBodies', id);
    let snap = null;
    try {
      snap = await F.getDocFromCache(ref);
    } catch {}
    if (!snap || !snap.exists()) snap = await F.getDoc(ref);
    const body = snap.exists() ? snap.data() : { instructions: '', notes: '', text: '', img: '' };
    bodyCache.set(id, body);
    return body;
  },
  async recipesPut(list) {
    const { db, F } = fb;
    const pid = state.pantry.id;
    for (let i = 0; i < list.length; i += 200) {
      const batch = F.writeBatch(db);
      // merge: reimportando non si perde la stellina "salvata"
      list.slice(i, i + 200).forEach((r) => {
        // lista leggera in "recipes", testo e foto in "recipeBodies" (si leggono solo aprendo la ricetta)
        const { instructions = '', notes = '', text = '', img = '', ...lean } = r;
        batch.set(F.doc(db, 'pantries', pid, 'recipes', r.id), { ...lean, hasImg: !!img }, { merge: true });
        batch.set(F.doc(db, 'pantries', pid, 'recipeBodies', r.id), { instructions, notes, text, img });
        bodyCache.delete(r.id);
      });
      await batch.commit();
    }
  },
  async recipeUpdate(id, patch) {
    const { db, F } = fb;
    set({ recipes: state.recipes.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
    await F.setDoc(F.doc(db, 'pantries', state.pantry.id, 'recipes', id), patch, { merge: true });
  },
  async recipeRemove(id) {
    const { db, F } = fb;
    await F.deleteDoc(F.doc(db, 'pantries', state.pantry.id, 'recipes', id));
    F.deleteDoc(F.doc(db, 'pantries', state.pantry.id, 'recipeBodies', id)).catch(() => {});
  },
  async recipesRemove(ids) {
    const { db, F } = fb;
    for (let i = 0; i < ids.length; i += 200) {
      const batch = F.writeBatch(db);
      ids.slice(i, i + 200).forEach((id) => {
        batch.delete(F.doc(db, 'pantries', state.pantry.id, 'recipes', id));
        batch.delete(F.doc(db, 'pantries', state.pantry.id, 'recipeBodies', id));
      });
      await batch.commit();
    }
  },

  async signUp(name, email, password) {
    const { auth, A } = fb;
    const cred = await A.createUserWithEmailAndPassword(auth, email.trim(), password);
    await A.updateProfile(cred.user, { displayName: name.trim() });
    set({ user: { uid: cred.user.uid, email: cred.user.email, name: name.trim() } });
  },
  async signIn(email, password) {
    await fb.A.signInWithEmailAndPassword(fb.auth, email.trim(), password);
  },
  async resetPassword(email) {
    await fb.A.sendPasswordResetEmail(fb.auth, email.trim());
  },
  async signOut() {
    await fb.A.signOut(fb.auth);
  },

  async createPantry(name, importLocal) {
    const { db, F } = fb;
    const { uid, name: userName } = state.user;
    const id = newCode();
    await F.setDoc(F.doc(db, 'pantries', id), {
      name: name.trim() || 'La nostra dispensa',
      members: [uid],
      memberNames: { [uid]: userName },
      geminiKey: lsGet(LS_KEY, ''),
      createdAt: Date.now(),
    });
    await F.setDoc(F.doc(db, 'users', uid), { pantryId: id, name: userName }, { merge: true });
    if (importLocal) {
      const old = lsGet(LS_ITEMS, []);
      if (old.length) {
        const batch = F.writeBatch(db);
        old.slice(0, 450).forEach((it) => batch.set(F.doc(db, 'pantries', id, 'items', it.id), { ...it, by: userName }));
        await batch.commit();
        lsSet(LS_ITEMS, []);
      }
    }
  },

  async joinPantry(codeRaw) {
    const { db, F } = fb;
    const { uid, name } = state.user;
    const id = cleanCode(codeRaw);
    if (id.length !== 8) throw { code: 'not-found' };
    try {
      await F.updateDoc(F.doc(db, 'pantries', id), { members: F.arrayUnion(uid), [`memberNames.${uid}`]: name });
    } catch (e) {
      if (e?.code === 'permission-denied') throw { code: 'not-found' };
      throw e;
    }
    await F.setDoc(F.doc(db, 'users', uid), { pantryId: id, name }, { merge: true });
  },

  async leavePantry() {
    const { db, F } = fb;
    const { uid } = state.user;
    const pid = state.pantry?.id;
    await F.setDoc(F.doc(db, 'users', uid), { pantryId: null }, { merge: true });
    if (pid) {
      try {
        await F.updateDoc(F.doc(db, 'pantries', pid), { members: F.arrayRemove(uid), [`memberNames.${uid}`]: F.deleteField() });
      } catch (e) {
        console.error(e);
      }
    }
  },

  async renamePantry(name) {
    await fb.F.updateDoc(fb.F.doc(fb.db, 'pantries', state.pantry.id), { name: name.trim() });
  },

  itemRef(id) {
    return fb.F.doc(fb.db, 'pantries', state.pantry.id, 'items', id);
  },
  // Niente "await" sulle scritture: Firestore le mostra subito e le spedisce appena c'è rete.
  async addItems(drafts) {
    const { db, F } = fb;
    const batch = F.writeBatch(db);
    const now = Date.now();
    drafts.forEach((d, i) => batch.set(cloud.itemRef(d.id), { ...d, addedAt: d.addedAt || now + i, by: d.by || state.user.name }));
    batch.commit().catch(reportWriteError);
  },
  async updateItem(id, patch) {
    fb.F.updateDoc(cloud.itemRef(id), patch).catch(reportWriteError);
  },
  async removeItem(id) {
    fb.F.deleteDoc(cloud.itemRef(id)).catch(reportWriteError);
  },
  async mapSet(field, id, value) {
    const { db, F } = fb;
    const map = { ...state[field] };
    if (value) map[id] = value;
    else delete map[id];
    set({ [field]: map });
    F.updateDoc(F.doc(db, 'pantries', state.pantry.id), new F.FieldPath(field, id), value || F.deleteField()).catch(reportWriteError);
  },
  // tante voci in poche scritture (es. un volantino intero)
  async mapSetMany(field, pairs) {
    if (!pairs.length) return;
    const { db, F } = fb;
    const map = { ...state[field] };
    for (const [id, value] of pairs) {
      if (value) map[id] = value;
      else delete map[id];
    }
    set({ [field]: map });
    const ref = F.doc(db, 'pantries', state.pantry.id);
    for (let i = 0; i < pairs.length; i += 200) {
      const args = pairs.slice(i, i + 200).flatMap(([id, v]) => [new F.FieldPath(field, id), v || F.deleteField()]);
      F.updateDoc(ref, ...args).catch(reportWriteError);
    }
  },
  // un campo per voce: due persone possono spuntare cose diverse insieme senza sovrascriversi
  async shopSet(id, value) {
    const { db, F } = fb;
    const shopping = { ...state.shopping };
    if (value) shopping[id] = value;
    else delete shopping[id];
    set({ shopping });
    F.updateDoc(F.doc(db, 'pantries', state.pantry.id), new F.FieldPath('shopping', id), value || F.deleteField()).catch(reportWriteError);
  },
  async logFinished(key, value) {
    const { db, F } = fb;
    const finished = { ...state.finished, [key]: value };
    if (!value) delete finished[key];
    set({ finished });
    F.updateDoc(F.doc(db, 'pantries', state.pantry.id), new F.FieldPath('finished', key), value || F.deleteField()).catch((e) => console.error(e));
  },
  async setMealSlot(date, slot, list) {
    const { db, F } = fb;
    const ref = F.doc(db, 'pantries', state.pantry.id);
    const value = list.length ? list : F.deleteField();
    // aggiorno subito lo schermo, Firestore conferma dopo
    const meals = { ...state.meals, [date]: { ...(state.meals[date] || {}), [slot]: list } };
    if (!list.length) delete meals[date][slot];
    set({ meals });
    F.updateDoc(ref, new F.FieldPath('meals', date, slot), value).catch(reportWriteError);
  },
  async setUsdaKey(key) {
    await fb.F.updateDoc(fb.F.doc(fb.db, 'pantries', state.pantry.id), { usdaKey: key });
  },
  async setGeminiKey(key) {
    await fb.F.updateDoc(fb.F.doc(fb.db, 'pantries', state.pantry.id), { geminiKey: key });
  },
};

function reportWriteError(e) {
  console.error(e);
  set({ error: friendlyError(e) });
}

const impl = cloudEnabled ? cloud : local;

export const actions = {
  start: () => impl.start(),
  addItems: (drafts) => {
    learnShelf(drafts.flatMap((d) => shelfLearn(d)));
    return impl.addItems(drafts);
  },
  updateItem: (id, patch) => {
    // scadenza cambiata da te: la durata si conta da quando il prodotto è entrato in casa
    const old = state.items.find((i) => i.id === id);
    if (old && 'expiry' in patch && patch.expiry && patch.expiry !== old.expiry && !patch.est) learnShelf(shelfLearn({ ...old, ...patch }, old.addedAt || Date.now()));
    return impl.updateItem(id, patch);
  },
  removeItem: (id) => impl.removeItem(id),
  setGeminiKey: (key) => impl.setGeminiKey(key),
  setUsdaKey: (key) => impl.setUsdaKey(key),
  setMealSlot: (date, slot, list) => impl.setMealSlot(date, slot, list),
  shopSet: (id, value) => impl.shopSet(id, value),
  offerSet: (id, value) => impl.mapSet('offers', id, value),
  offerSetMany: (pairs) => impl.mapSetMany('offers', pairs),
  linkSet: (id, value) => impl.mapSet('flyerLinks', id, value),
  codeSet: (code, value) => impl.mapSet('barcodes', String(code), value),
  feedSet: (id, value) => impl.mapSet('feeds', id, value),
  // più voci insieme (es. "Metti in dispensa" o "Togli spuntati")
  shopSetMany: (pairs) => pairs.forEach(([id, v]) => impl.shopSet(id, v)),
  logFinished: (item) => {
    const key = finishedKey(item);
    return impl.logFinished(key, { name: item.name, food: item.food || 'altro', icon: item.icon, unit: item.unit, cat: item.cat, at: Date.now() });
  },
  forgetFinished: (key) => impl.logFinished(key, null),
  clearError: () => set({ error: null }),
  // solo cloud
  signUp: cloud.signUp,
  signIn: cloud.signIn,
  signOut: cloud.signOut,
  resetPassword: cloud.resetPassword,
  createPantry: cloud.createPantry,
  joinPantry: cloud.joinPantry,
  leavePantry: cloud.leavePantry,
  renamePantry: cloud.renamePantry,
  recipesPut: (list) => impl.recipesPut(list),
  recipeRemove: (id) => impl.recipeRemove(id),
  recipesRemove: (ids) => impl.recipesRemove(ids),
  watchRecipes: () => impl.watchRecipes(),
  recipeBody: (id) => impl.recipeBody(id),
  recipeUpdate: (id, patch) => impl.recipeUpdate(id, patch),
  savePush: cloud.savePush,
  removePush: cloud.removePush,
  setNotifyDays: cloud.setNotifyDays,
  idToken: cloud.idToken,
  satoriKey: cloud.satoriKey,
};
