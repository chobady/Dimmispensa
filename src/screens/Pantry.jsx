import { packKey } from '../lib/items.js';
import { useMemo, useState } from 'react';
import { LOCATIONS, MACROS, SECTIONS, macroOf, norm, sectionOf } from '../catalog.js';
import { daysLeft, expiryStatus } from '../lib/dates.js';
import { play } from '../lib/sound.js';
import { Btn, Icon, ItemCard, Talk, useApp } from '../components/ui.jsx';

export const byExpiry = (a, b) => {
  const da = daysLeft(a.expiry);
  const db = daysLeft(b.expiry);
  if (da === null && db === null) return a.name.localeCompare(b.name);
  if (da === null) return 1;
  if (db === null) return -1;
  return da - db || a.name.localeCompare(b.name);
};

// posti piccoli, sotto le schede principali

export default function Pantry() {
  const { state, warnDays, openItem, go, goneIds, eatItem } = useApp();
  const [sec, setSec] = useState(() => sessionStorage.getItem('dm_sec') || 'cibo');
  const [loc, setLoc] = useState('tutto');
  const [q, setQ] = useState('');
  const [macro, setMacro] = useState('tutti');
  const items = state.items;
  const section = SECTIONS.find((x) => x.id === sec) || SECTIONS[0];
  const pickSec = (id) => {
    play('tap');
    setSec(id);
    setLoc('tutto');
    setMacro('tutti');
    try {
      sessionStorage.setItem('dm_sec', id);
    } catch {
      // niente
    }
  };

  const secOf = useMemo(() => new Map(items.map((i) => [i.id, sectionOf(i)])), [items]);
  const counts = useMemo(() => {
    const c = { cibo: 0, condire: 0, casa: 0, animali: 0, place: { tutto: 0 } };
    items.forEach((i) => {
      const s = secOf.get(i.id);
      c[s]++;
      if (s === sec) {
        c.place.tutto++;
        c.place[i.loc] = (c.place[i.loc] || 0) + 1;
      }
    });
    return c;
  }, [items, secOf, sec]);

  const shown = useMemo(() => {
    const nq = norm(q);
    return items
      .filter((i) => secOf.get(i.id) === sec && (loc === 'tutto' || i.loc === loc))
      .filter((i) => {
        const t = norm(i.name + ' ' + (i.brand || ''));
        return nq
          .split(' ')
          .filter(Boolean)
          .every((w) => t.includes(w));
      })
      .filter((i) => sec !== 'cibo' || macro === 'tutti' || macroOf(i) === macro)
      .sort(byExpiry);
  }, [items, secOf, sec, loc, q, macro]);

  // confezioni uguali in una carta sola; si apre quella che scade prima (l'elenco è già in ordine di scadenza)
  const groups = useMemo(() => {
    const m = new Map();
    for (const it of shown) {
      const k = packKey(it);
      if (m.has(k)) m.get(k).n++;
      else m.set(k, { item: it, n: 1 });
    }
    return [...m.values()];
  }, [shown]);

  const food = items.filter((i) => secOf.get(i.id) !== 'casa');
  const expired = food.filter((i) => expiryStatus(i.expiry, warnDays) === 'expired').length;
  const soon = food.filter((i) => ['today', 'soon'].includes(expiryStatus(i.expiry, warnDays))).length;
  const name = state.user?.name ? ' ' + state.user.name.split(' ')[0] : '';
  let text;
  let mood = 'idle';
  if (!items.length) {
    text = `Ciao${name}! Sono vuoto... Premi il tasto rosso + e dimmi cosa hai comprato.`;
  } else if (expired) {
    text = `Attenzione${name}! ${expired === 1 ? 'Un cibo è scaduto' : expired + ' cibi sono scaduti'}${soon ? ` e ${soon === 1 ? 'un altro sta' : 'altri ' + soon + ' stanno'} per scadere` : ''}.`;
    mood = 'worry';
  } else if (soon) {
    text = `Ehi${name}, ${soon === 1 ? 'un cibo sta' : soon + ' cibi stanno'} per scadere: usal${soon === 1 ? 'o' : 'i'} presto!`;
    mood = 'worry';
  } else {
    text = `Tutto a posto${name}! Hai ${counts.cibo} ${counts.cibo === 1 ? 'cibo' : 'cibi'} da mangiare${counts.condire ? ` e ${counts.condire} ${counts.condire === 1 ? 'cosa' : 'cose'} per condire` : ''}, niente in scadenza.`;
    mood = 'happy';
  }

  return (
    <>
      <div className="pantry-top">
        <div className="pantry-main">
          <Talk text={text} mood={mood} action={expired > 0 || soon > 0 ? { label: 'Guarda cosa scade', fn: () => go('scadenze') } : null} />

          <div className="seg sections" role="tablist" aria-label="Parte della dispensa">
            {SECTIONS.filter((x) => !x.optional || counts[x.id] > 0 || sec === x.id).map((x) => (
              <button key={x.id} type="button" role="tab" aria-selected={sec === x.id} className={sec === x.id ? 'on' : ''} onClick={() => pickSec(x.id)}>
                <Icon id={x.icon} size={20} />
                <span className="grow">{x.name}</span>
                <span className="n">{counts[x.id]}</span>
              </button>
            ))}
          </div>

          <div className="filters">
            {section.places.length > 0 && (
              <div className="hscroll places" role="tablist" aria-label="Dove">
                {[{ id: 'tutto', name: 'Tutto', icon: section.icon }, ...LOCATIONS.filter((l) => section.places.includes(l.id))].map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    role="tab"
                    aria-selected={loc === l.id}
                    className={'chip place ' + (loc === l.id ? 'on' : '')}
                    onClick={() => {
                      play('tap');
                      setLoc(loc === l.id && l.id !== 'tutto' ? 'tutto' : l.id);
                    }}
                  >
                    <Icon id={l.icon} size={18} />
                    {l.name} <span className="n">{counts.place[l.id] || 0}</span>
                  </button>
                ))}
              </div>
            )}
            {counts[sec] > 6 && <input className="input" type="search" placeholder={sec === 'animali' ? 'Cerca crocchette, snack...' : sec === 'casa' ? 'Cerca in casa...' : sec === 'condire' ? 'Cerca spezie, salse, oli...' : 'Cerca un cibo...'} aria-label="Cerca" value={q} onChange={(e) => setQ(e.target.value)} />}
            {sec === 'cibo' && counts.cibo > 0 && (
              <div className="hscroll macro-filter" role="group" aria-label="Macronutriente">
                {MACROS.map((m) => (
                  <button key={m.id} type="button" className={'chip ' + (macro === m.id ? 'on' : '')} aria-pressed={macro === m.id} onClick={() => setMacro(macro === m.id ? 'tutti' : m.id)}>
                    <span className={'macro m-' + m.id}>{m.short}</span> {m.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="list">
            {groups.map(({ item: it, n }) => (
              <ItemCard key={it.id} item={it} count={n} onOpen={openItem} gone={goneIds.has(it.id)} onSwipe={() => eatItem(it)} />
            ))}
          </div>

          {items.length > 0 && shown.length === 0 && (
            <div className="empty">
              <Icon id="1f50d" size={50} />
              <p>{q ? `Niente che si chiami "${q}" qui.` : sec === 'condire' ? 'Niente spezie, salse o oli qui.' : sec === 'casa' ? 'Nessun prodotto per la casa.' : sec === 'animali' ? 'Nessun prodotto per il cane.' : `Qui non c'è niente.`}</p>
            </div>
          )}
          {items.length === 0 && (
            <div className="empty">
              <Icon id="1f6d2" size={60} />
              <p>La dispensa è vuota.</p>
              <Btn color="green" icon="2795" onClick={() => go('aggiungi')}>
                Aggiungi il primo cibo
              </Btn>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
