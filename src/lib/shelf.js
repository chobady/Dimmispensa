// Scadenze imparate: quando scegli tu la scadenza di un prodotto, Dimmispensa si ricorda quanti giorni dura.
// La volta dopo che aggiungi lo stesso prodotto (stesso codice a barre), lo stesso nome o lo stesso tipo di cibo
// nello stesso posto, propone quella durata invece della stima generica.
import { norm } from '../catalog.js';

let learned = {};
export const setShelf = (map) => (learned = map || {});

const clean = (s) => String(s).replace(/[^a-z0-9| ]/g, '').trim();
// nome senza numeri e parole corte: "Pizzoccheri della Valtellina 500 g" → "pizzoccheri valtellina"
const nameKey = (name) => clean(norm(name || '').replace(/\d+/g, ' ')).split(' ').filter((w) => w.length > 2 && !['della', 'delle', 'dello', 'degli', 'con', 'per', 'senza'].includes(w)).slice(0, 3).join(' ');

// chiavi dalla più precisa alla più generale
export function shelfKeys(it) {
  const keys = [];
  if (it.code) keys.push(['codice', 'c' + clean(String(it.code))]);
  const nk = nameKey(it.name);
  if (nk) keys.push(['nome', 'n' + nk]);
  if (it.food && it.food !== 'altro') keys.push(['tipo', 'f' + clean(it.food) + '|' + clean(it.loc || '')]);
  return keys;
}

// durata imparata per un nuovo prodotto: { days, by } oppure null
export function learnedDays(it) {
  for (const [by, k] of shelfKeys(it)) {
    const v = learned[k];
    if (v && v.days > 0) return { days: v.days, by };
  }
  return null;
}

const dayMs = 864e5;
const startOf = (d) => {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  return x;
};

// coppie [chiave, valore] da salvare quando una scadenza è stata scelta da te (non stimata)
export function shelfLearn(it, from = Date.now()) {
  if (!it || !it.expiry || it.est) return [];
  const days = Math.round((startOf(it.expiry + 'T12:00:00') - startOf(from)) / dayMs);
  if (!(days >= 1 && days <= 3650)) return [];
  const v = { days, at: Date.now(), name: String(it.name || '').slice(0, 40) };
  return shelfKeys(it).map(([, k]) => [k, v]);
}
