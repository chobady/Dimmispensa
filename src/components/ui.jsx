import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ICONS, MASCOT } from '../icons-data.js';
import { expiryLabel, expiryStatus, lifeRatio } from '../lib/dates.js';
import { packLabel, qtyLabel } from '../lib/items.js';
import { BY_KEY, MACROS, macroOf } from '../catalog.js';
import { play } from '../lib/sound.js';

export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

export function Icon({ id, size = 40, className = '', alt = '' }) {
  return <img className={'px ' + className} src={ICONS[id] || ICONS['1f4e6']} width={size} height={size} alt={alt} draggable={false} />;
}

export function Btn({ color = '', sm, block, icon, iconSize = 20, sound = 'tap', className = '', onClick, children, ...rest }) {
  return (
    <button
      type="button"
      className={['btn', color, sm ? 'sm' : '', block ? 'block' : '', className].join(' ')}
      onClick={(e) => {
        if (sound) play(sound);
        onClick && onClick(e);
      }}
      {...rest}
    >
      {icon && <Icon id={icon} size={iconSize} />}
      {children}
    </button>
  );
}

export function Mascot({ mood = 'idle', size = 56 }) {
  const h = Math.round((size * 16) / 14);
  return (
    <div className="mascot" style={{ width: size, height: h }} aria-hidden="true">
      <img className="px" src={MASCOT[mood] || MASCOT.idle} style={{ width: size, height: h }} alt="" />
      {mood === 'idle' && <img className="px blink" src={MASCOT.blink} style={{ width: size, height: h }} alt="" />}
    </div>
  );
}

// Fumetto con testo che compare lettera per lettera, come nei giochi
// stile Moderno: niente frigo parlante (resta negli stili pixel)
export const isModern = () => typeof document !== 'undefined' && document.documentElement.dataset.style === 'modern';

// il logo del Moderno: il pallino rosso
export function Dot({ size = 18 }) {
  return <span className="logo-dot" style={{ width: size, height: size }} aria-hidden="true" />;
}

export function Talk(props) {
  if (isModern()) return <Notice {...props} />;
  return <PixelTalk {...props} />;
}

// Moderno: una riga d'avviso solo se c'è qualcosa da guardare o da fare; altrimenti niente
function Notice({ text, mood, action, note }) {
  if (note) return <p className="notice-note">{text}</p>;
  if (!action && mood !== 'worry') return null;
  return (
    <div className={'notice ' + (mood === 'worry' ? 'warn' : '')} role="status">
      <span className="notice-dot" aria-hidden="true" />
      <span className="grow">{text}</span>
      {action && (
        <button type="button" className="notice-go" onClick={action.fn}>
          {action.label}
        </button>
      )}
    </div>
  );
}

function PixelTalk({ text, mood = 'idle', action }) {
  const [n, setN] = useState(0);
  const reduce = useRef(typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (reduce.current) {
      setN(text.length);
      return;
    }
    setN(0);
    const t = setInterval(() => setN((v) => (v >= text.length ? (clearInterval(t), v) : v + 2)), 24);
    return () => clearInterval(t);
  }, [text]);
  return (
    <div className="talk">
      <Mascot mood={mood} size={42} />
      <div className="win bubble" aria-live="polite">
        <span className="sr-only">{text}</span>
        <span aria-hidden="true">{text.slice(0, n)}</span>
        {n < text.length && <span className="caret" aria-hidden="true" />}
        {action && (
          <div>
            <button type="button" className="go" onClick={action.fn}>
              {action.label}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function HpBar({ item }) {
  const { warnDays } = useApp();
  const r = lifeRatio(item, warnDays, BY_KEY[item.food]?.days || 0);
  if (r === null) return null;
  const cls = r > 0.5 ? '' : r > 0.2 ? 'mid' : 'low';
  if (isModern()) {
    // cinque tacche, come una batteria: quante ne restano dice quanta vita ha ancora
    const on = r <= 0 ? 0 : Math.max(1, Math.ceil(r * 5));
    return (
      <div className={'life ' + (cls || 'ok')} aria-hidden="true">
        {[0, 1, 2, 3, 4].map((k) => (
          <i key={k} className={k < on ? 'on' : ''} />
        ))}
      </div>
    );
  }
  return (
    <div className="hp" aria-hidden="true">
      <span className="lbl">HP</span>
      <div className="bar">
        <div style={{ width: Math.round(r * 100) + '%', height: '100%' }}>
          <div className={'fill ' + cls} />
        </div>
      </div>
    </div>
  );
}

// Scorri a destra su un cibo per segnarlo come finito (senza aprirlo)
function useSwipe(onSwipe) {
  const [dx, setDx] = useState(0);
  const st = useRef(null);
  const moved = useRef(false);
  if (!onSwipe) return { dx: 0, handlers: {}, moved };
  const end = (e) => {
    const s = st.current;
    st.current = null;
    if (!s) return;
    const w = e.currentTarget.offsetWidth || 300;
    if (s.on && dx > Math.min(140, w * 0.35)) {
      setDx(w);
      play('eat');
      setTimeout(() => onSwipe(), 120);
    } else setDx(0);
  };
  return {
    dx,
    moved,
    handlers: {
      onPointerDown: (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        st.current = { x: e.clientX, y: e.clientY, on: false, id: e.pointerId };
        moved.current = false;
      },
      onPointerMove: (e) => {
        const s = st.current;
        if (!s) return;
        const mx = e.clientX - s.x;
        const my = e.clientY - s.y;
        if (!s.on) {
          if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) return (st.current = null); // sta scorrendo la lista
          if (mx > 12 && mx > Math.abs(my) * 1.5) {
            s.on = true;
            moved.current = true;
            try {
              e.currentTarget.setPointerCapture(s.id);
            } catch {
              // niente
            }
          } else return;
        }
        setDx(Math.max(0, mx));
      },
      onPointerUp: end,
      onPointerCancel: () => ((st.current = null), setDx(0)),
    },
  };
}

export function ItemCard({ item, onOpen, gone, count = 1, onSwipe }) {
  const { warnDays } = useApp();
  const st = expiryStatus(item.expiry, warnDays);
  const sw = useSwipe(gone ? null : onSwipe);
  const card = (
    <button
      type="button"
      className={`win card ${st} ${gone ? 'gone' : ''} ${sw.dx ? 'sliding' : ''}`}
      style={sw.dx ? { transform: `translateX(${sw.dx}px)` } : undefined}
      {...sw.handlers}
      onClick={() => {
        if (sw.moved.current) return (sw.moved.current = false);
        onOpen(item);
      }}
    >
      <Icon id={item.icon} size={40} />
      <div className="grow">
        <div className="name">{item.name}</div>
        <div className="sub">
          <span className={'loc ' + item.loc}>{{ frigo: 'FRIGO', freezer: 'FREEZER', spezie: 'SPEZIE', casa: 'CASA' }[item.loc] || 'DISP.'}</span>
          <MacroBadge item={item} />
          {count > 1 ? <span className="packs">{packLabel(item, count)}</span> : qtyLabel(item)}
          {item.brand ? ' · ' + item.brand : ''}
        </div>
      </div>
      <div className="right">
        <div className="when">
          {expiryLabel(item.expiry, item.est)}
        </div>
        <HpBar item={item} />
      </div>
    </button>
  );
  if (!onSwipe) return card;
  return (
    <div className="swipe">
      <div className="swipe-bg" style={{ opacity: Math.min(1, sw.dx / 80) }} aria-hidden="true">
        <Icon id="1f60b" size={28} /> Finito!
      </div>
      {card}
    </div>
  );
}

export function SectionTitle({ children, icon }) {
  return (
    <div className="section-title">
      {icon && <Icon id={icon} size={20} />}
      <h2 className="title">{children}</h2>
      <div className="line" />
    </div>
  );
}

// Blocco lo scorrimento della pagina finché c'è almeno una finestra aperta.
// Conto le finestre: con due finestre una dopo l'altra la pagina restava bloccata (su Android si nota, su iPhone no).
let openSheets = 0;
const lockScroll = () => {
  openSheets++;
  document.body.classList.add('no-scroll');
};
const unlockScroll = () => {
  openSheets = Math.max(0, openSheets - 1);
  if (!openSheets) document.body.classList.remove('no-scroll');
};

export function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    lockScroll();
    ref.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('keydown', onKey);
      unlockScroll();
    };
  }, []);
  // portal: la finestra va sopra a tutto, anche alla barra in basso
  return createPortal(
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <div className="sheet-head">
          <h2 className="title">{title}</h2>
          <Btn sm onClick={onClose} aria-label="Chiudi">
            <Icon id="274c" size={20} />
          </Btn>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

export function Loading({ text }) {
  return (
    <div className="loading" role="status">
      {isModern() ? <Dot size={22} /> : <Mascot mood="happy" />}
      <div className="dots" aria-hidden="true"><span /><span /><span /></div>
      <p className="center">{text}</p>
    </div>
  );
}

export function MacroBadge({ item, id }) {
  const m = id !== undefined ? id : macroOf(item);
  const info = MACROS.find((x) => x.id === m);
  if (!info) return null;
  return (
    <span className={'macro m-' + info.id} title={info.name} aria-label={info.name}>
      {info.short}
    </span>
  );
}
