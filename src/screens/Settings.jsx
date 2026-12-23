import { useEffect, useState } from 'react';
import { currentSubscription, disablePush, enablePush, pushSupport, testPush } from '../lib/push.js';
import { actions, cloudEnabled, friendlyError, prettyCode } from '../lib/store.js';
import { forgetModel, geminiStatus, GeminiError, testKey } from '../lib/gemini.js';
import { fillNutrition } from '../lib/nutrition.js';
import { CIQUAL } from '../ciqual-data.js';
import { isCasa } from '../catalog.js';
import { play, setSound, soundOn } from '../lib/sound.js';
import { THEMES, getTheme, setTheme } from '../lib/theme.js';
import { APK_URL, installApp, installState, latestApk, nativeVersion, onInstallChange } from '../lib/install.js';
import { Btn, Icon, SectionTitle, useApp } from '../components/ui.jsx';

export default function Settings() {
  const { state, toast, warnDays, setWarnDays } = useApp();
  const pantry = state.pantry || {};
  const [key, setKey] = useState(pantry.geminiKey || '');
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [gStatus, setGStatus] = useState(geminiStatus);
  const [sound, setSnd] = useState(soundOn());
  const [theme, setThm] = useState(getTheme());
  const [inst, setInst] = useState(installState());
  useEffect(() => onInstallChange(() => setInst(installState())), []);
  const [apk, setApk] = useState(null); // { mine, latest }
  useEffect(() => {
    if (inst !== 'native') return;
    Promise.all([nativeVersion(), latestApk()]).then(([mine, latest]) => setApk({ mine, latest }));
  }, [inst]);
  const [pname, setPname] = useState(pantry.name || '');
  const [sureLeave, setSureLeave] = useState(false);
  const [classifying, setClassifying] = useState(false);
  // senza valori, oppure con una stima di Gemini ma con codice/marca per cercare l'etichetta vera
  const missing = state.items.filter((i) => !isCasa(i)).filter((i) => !i.nutr || (i.nutrSrc !== 'etichetta' && i.nutrSrc !== 'tabella' && CIQUAL[i.food]) || (i.nutrSrc !== 'etichetta' && (i.code || i.brand) && !i.labelTried));
  const [step, setStep] = useState('');
  const [usda, setUsda] = useState(pantry.usdaKey || '');

  const classify = async () => {
    setClassifying(true);
    try {
      const { list, stats } = await fillNutrition(missing, pantry.geminiKey, { onStep: setStep, maxName: 25, usdaKey: pantry.usdaKey });
      list.forEach((x, k) => {
        const before = missing[k];
        const patch = { labelTried: true };
        if (x.nutr && (x.nutrSrc !== before.nutrSrc || JSON.stringify(x.nutr) !== JSON.stringify(before.nutr))) Object.assign(patch, { nutr: x.nutr, nutrSrc: x.nutrSrc });
        if (x.macro !== undefined && x.macro !== before.macro) patch.macro = x.macro ?? null;
        actions.updateItem(x.id, patch);
      });
      play('add');
      toast(`Fatto: ${stats.etichetta} dall'etichetta, ${stats.tabella} dalla tabella ufficiale, ${stats.gemini} stimati da Gemini.`);
    } catch (e) {
      play('error');
      toast(e instanceof GeminiError ? e.message : friendlyError(e), { err: true });
    } finally {
      setClassifying(false);
      setStep('');
    }
  };

  const code = prettyCode(pantry.id);
  const members = Object.values(pantry.memberNames || {});

  const saveKey = async (andTest) => {
    const k = key.trim();
    try {
      await actions.setGeminiKey(k);
      forgetModel();
      if (!k) return toast('Chiave Gemini tolta.');
      if (!andTest) return toast('Chiave Gemini salvata.');
      setTesting(true);
      const model = await testKey(k);
      play('add');
      toast(`Gemini funziona! (modello: ${model})`);
    } catch (e) {
      play('error');
      toast(e instanceof GeminiError ? e.message : friendlyError(e), { err: true });
    } finally {
      setTesting(false);
      setGStatus(geminiStatus());
    }
  };

  const share = async () => {
    const text = `Entra nella nostra dispensa su Dimmispensa: apri ${location.origin}, crea il tuo account e inserisci il codice ${code}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(code);
        toast('Codice copiato!');
      }
    } catch {}
  };

  return (
    <>
      <SectionTitle icon="1f3e0">Dispensa</SectionTitle>
      {cloudEnabled ? (
        <div className="win stack">
          <label className="field">
            <span>Nome della dispensa</span>
            <div className="row">
              <input className="input grow" value={pname} onChange={(e) => setPname(e.target.value)} maxLength={30} />
              <Btn sm disabled={!pname.trim() || pname.trim() === pantry.name} onClick={() => actions.renamePantry(pname).then(() => toast('Nome cambiato.')).catch((e) => toast(friendlyError(e), { err: true }))}>Salva</Btn>
            </div>
          </label>
          <div className="field">
            <span>Codice per invitare famiglia o coinquilini</span>
            <div className="code">{code}</div>
            <Btn color="yellow" block icon="1f517" onClick={share}>Condividi il codice</Btn>
            <p className="small muted">Chi lo riceve crea il suo account e sceglie "Entra con un codice". Vedrete e modificherete lo stesso cibo.</p>
          </div>
          <p>
            <Icon id="1f465" size={20} className="inline" /> In questa dispensa: <b>{members.join(', ') || 'solo tu'}</b>
          </p>
        </div>
      ) : (
        <div className="win stack">
          <p><b>Modalità solo questo dispositivo.</b> Il cibo è salvato in questo browser e non si sincronizza.</p>
          <p className="small">Per averlo su tutti i dispositivi e condividerlo, collega Firebase: i passi sono nel file <b>GUIDA.md</b> del progetto (10 minuti, gratis). Il cibo già inserito qui potrai importarlo.</p>
        </div>
      )}

      <SectionTitle icon="2728">Gemini (aiutante)</SectionTitle>
      <div className="win stack">
        <p className="small">Serve per capire le frasi dettate e leggere gli scontrini. La chiave è gratuita: creala su{' '}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">aistudio.google.com/apikey</a>, copiala e incollala qui.
          {cloudEnabled ? ' Vale per tutta la dispensa, su ogni dispositivo.' : ''}
        </p>
        <label className="field">
          <span>Chiave Gemini</span>
          <div className="row">
            <input className="input grow" type={showKey ? 'text' : 'password'} autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Incolla qui la chiave" />
            <Btn sm onClick={() => setShowKey((v) => !v)} aria-label={showKey ? 'Nascondi la chiave' : 'Mostra la chiave'}>{showKey ? 'Nascondi' : 'Mostra'}</Btn>
          </div>
        </label>
        <div className="two">
          <Btn color="green" disabled={testing || key.trim() === (pantry.geminiKey || '')} onClick={() => saveKey(false)}>Salva</Btn>
          <Btn color="blue" disabled={testing || !key.trim()} onClick={() => saveKey(true)}>{testing ? 'Provo...' : 'Salva e prova'}</Btn>
        </div>
        {pantry.geminiKey && <GeminiState s={gStatus} />}
        {pantry.geminiKey && (
          <div className="stack" style={{ gap: 6 }}>
            <p className="small">
              <b>Valori nutrizionali.</b> Prima l'etichetta vera (Open Food Facts, dando la precedenza ai prodotti venduti in Italia; USDA solo per i prodotti americani), poi i valori medi della tabella ufficiale Ciqual per i cibi sfusi; solo se manca tutto chiedo una stima a Gemini. Da controllare: {missing.length}.
            </p>
            <Btn block icon="2728" disabled={classifying || !missing.length} onClick={classify}>
              {classifying ? step || 'Cerco...' : missing.length ? `Completa i valori di ${missing.length} ${missing.length === 1 ? 'cibo' : 'cibi'}` : 'Tutti i cibi hanno i valori'}
            </Btn>
          </div>
        )}
      </div>

      <SectionTitle icon="1f50d">Etichette (USDA)</SectionTitle>
      <div className="win stack">
        <p className="small">
          Solo per i prodotti americani (codici a barre USA/Canada) cerco anche nella banca dati ufficiale USDA. Funziona già senza chiave, ma con poche ricerche l'ora: con una chiave gratuita arrivi a 1000 l'ora. Creala su{' '}
          <a href="https://fdc.nal.usda.gov/api-key-signup" target="_blank" rel="noreferrer">fdc.nal.usda.gov/api-key-signup</a> (ti arriva per email) e incollala qui.
        </p>
        <div className="row">
          <input className="input grow" type="password" autoComplete="off" value={usda} onChange={(e) => setUsda(e.target.value)} placeholder="Chiave USDA (facoltativa)" aria-label="Chiave USDA" />
          <Btn sm color="green" disabled={usda.trim() === (pantry.usdaKey || '')} onClick={() => actions.setUsdaKey(usda.trim()).then(() => toast(usda.trim() ? 'Chiave USDA salvata.' : 'Chiave USDA tolta.')).catch((e) => toast(friendlyError(e), { err: true }))}>Salva</Btn>
        </div>
      </div>

      <SectionTitle icon="23f0">Avvisi</SectionTitle>
      <div className="win stack">
        <div className="field">
          <span>Avvisami quando mancano</span>
          <div className="row">
            <div className="stepper">
              <Btn sm aria-label="Meno giorni" onClick={() => setWarnDays(Math.max(1, warnDays - 1))}>−</Btn>
              <span className="val">{warnDays} {warnDays === 1 ? 'giorno' : 'giorni'}</span>
              <Btn sm aria-label="Più giorni" onClick={() => setWarnDays(Math.min(14, warnDays + 1))}>+</Btn>
            </div>
          </div>
          <p className="small muted">I cibi entro questo limite diventano gialli e compaiono nel numerino rosso in basso.</p>
        </div>
        {cloudEnabled && state.user && <NotifyBox />}
        {cloudEnabled && state.user && <SatoriBox />}
        <Btn
          block
          icon={sound ? '1f50a' : '1f507'}
          sound={null}
          aria-pressed={sound}
          onClick={() => {
            setSound(!sound);
            setSnd(!sound);
            if (!sound) play('add');
          }}
        >
          Suoni: {sound ? 'accesi' : 'spenti'}
        </Btn>
      </div>

      <SectionTitle icon="1f4f1">App sul telefono</SectionTitle>
      <div className="win stack">
        {inst === 'installed' && <p>Dimmispensa è già installata su questo telefono ✓</p>}
        {inst === 'native' && (
          <>
            <p className="small muted">
              App Android{apk?.mine ? `, versione 1.0.${apk.mine}` : ''}. Le novità di Dimmispensa arrivano da sole; serve scaricare l'APK solo quando cambia l'app (icona, permessi…).
            </p>
            {apk?.latest && apk.mine != null && apk.latest.versionCode > apk.mine ? (
              <>
                <p>
                  <b>C'è un aggiornamento dell'app:</b> {apk.latest.note || `versione 1.0.${apk.latest.versionCode}`}
                </p>
                <a className="btn yellow block" href={APK_URL}>
                  Scarica e installa l'aggiornamento
                </a>
                <p className="small muted">Si installa sopra quella che hai: non perdi niente.</p>
              </>
            ) : (
              <p className="small">L'app è aggiornata ✓</p>
            )}
          </>
        )}
        {inst === 'ready' && (
          <>
            <p className="small muted">Installa Dimmispensa come app: avrai l'icona tra le app, si apre a tutto schermo e funziona anche senza rete. Su Android Chrome crea un'app vera (APK) a partire dal sito, e si aggiorna da sola.</p>
            <Btn
              color="yellow"
              block
              icon="1f4f1"
              onClick={async () => {
                const ok = await installApp();
                toast(ok ? 'Installata! La trovi tra le app.' : 'Installazione annullata.');
              }}
            >
              Installa sul telefono
            </Btn>
          </>
        )}
        {inst === 'android' && <p className="small">Apri questa pagina con <b>Chrome</b>, poi menu <b>⋮</b> → <b>Installa app</b> (o "Aggiungi a schermata Home"). Chrome crea un'app vera (APK) che si aggiorna da sola.</p>}
        {inst === 'ios' && <p className="small">Su iPhone: apri la pagina con <b>Safari</b>, tocca <b>Condividi</b> (il quadrato con la freccia) → <b>Aggiungi alla schermata Home</b>.</p>}
        {inst === 'other' && <p className="small muted">Apri Dimmispensa dal browser del telefono: qui comparirà il tasto per installarla.</p>}
      </div>

      <SectionTitle icon="2728">Aspetto</SectionTitle>
      <div className="win stack">
        <p className="small muted">Cambia i colori dell'app. Icone, frigo e scritte restano gli stessi. La scelta vale su questo telefono.</p>
        <div className="themes" role="radiogroup" aria-label="Tema">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={theme === t.id}
              className={'theme-opt ' + (theme === t.id ? 'on' : '')}
              onClick={() => {
                play('tap');
                setTheme(t.id);
                setThm(t.id);
              }}
            >
              <span className="theme-prev" style={{ background: t.sw[1], boxShadow: `inset 0 10px 0 ${t.sw[0]}` }} aria-hidden="true">
                <i style={{ background: t.sw[2] }} />
                <i style={{ background: t.sw[3] }} />
              </span>
              <span className="grow">
                <b>{t.name}</b>
                <span className="small muted">{t.desc}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {cloudEnabled && state.user && (
        <>
          <SectionTitle icon="1f511">Account</SectionTitle>
          <div className="win stack">
            <p>
              <b>{state.user.name}</b>
              <br />
              <span className="small muted">{state.user.email}</span>
            </p>
            <Btn block icon="1f6aa" onClick={() => actions.signOut()}>Esci dall'account</Btn>
            {sureLeave ? (
              <div className="two">
                <Btn color="red" onClick={() => actions.leavePantry().catch((e) => toast(friendlyError(e), { err: true }))}>Sì, esco</Btn>
                <Btn onClick={() => setSureLeave(false)}>Annulla</Btn>
              </div>
            ) : (
              <Btn block sm onClick={() => setSureLeave(true)}>Lascia questa dispensa (per entrare in un'altra)</Btn>
            )}
          </div>
        </>
      )}

      <p className="small muted center" style={{ marginTop: 22 }}>
        Dimmispensa {__APP_VERSION__}
        <br />
        Icone pixel: emoji di SerenityOS (licenza BSD 2-Clause) più altre disegnate per quest'app.
        <br />
        Codici a barre: Open Food Facts.
      </p>
    </>
  );
}

// Codice per Satori: l'assistente vocale può chiedere "cosa scade?" e segnare un cibo come finito
function SatoriBox() {
  const { toast } = useApp();
  const [key, setKey] = useState(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    actions.satoriKey(false).then(setKey).catch(() => setKey(''));
  }, []);
  const make = async () => {
    try {
      const k = await actions.satoriKey(true);
      setKey(k);
      setShow(true);
      toast('Nuovo codice creato: copialo in Satori.');
    } catch (e) {
      toast(e.message || 'Non ci sono riuscito.', { err: true });
    }
  };
  const copy = () => {
    navigator.clipboard?.writeText(key).then(() => toast('Codice copiato.'), () => setShow(true));
  };
  return (
    <div className="notify-box">
      <b>Assistente vocale Satori</b>
      <p className="small">Con questo codice Satori legge le scadenze («cosa scade in frigo?») e, dalla sua home, può segnare un cibo come finito. Non può fare altro.</p>
      {key === null ? null : key ? (
        <>
          {show && <p className="small" style={{ userSelect: 'all', wordBreak: 'break-all' }}><b>{key}</b></p>}
          <div className="row" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Btn onClick={copy}>Copia il codice</Btn>
            <Btn onClick={() => setShow((v) => !v)}>{show ? 'Nascondi' : 'Mostra'}</Btn>
            <Btn onClick={make}>Cambia codice</Btn>
          </div>
        </>
      ) : (
        <Btn onClick={make}>Crea il codice</Btn>
      )}
    </div>
  );
}

// Notifiche sul telefono: una al mattino con quello che sta per scadere
function NotifyBox() {
  const { toast } = useApp();
  const support = pushSupport();
  const [on, setOn] = useState(null); // null = sto controllando
  const [busy, setBusy] = useState(false);
  const [days, setDays] = useState(() => Number(localStorage.getItem('dm_notify_days')) || 2);
  useEffect(() => {
    currentSubscription()
      .then((s) => setOn(!!s && Notification.permission === 'granted'))
      .catch(() => setOn(false));
  }, []);
  const changeDays = (n) => {
    setDays(n);
    localStorage.setItem('dm_notify_days', String(n));
    if (on) actions.setNotifyDays(n).catch(() => {});
  };
  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      play('error');
      toast(e.message || 'Non ci sono riuscito.', { err: true });
    } finally {
      setBusy(false);
    }
  };

  if (support === 'ios-home') {
    return (
      <div className="notify-box">
        <b>Notifiche sul telefono</b>
        <p className="small">Su iPhone le notifiche arrivano solo se l'app è sulla schermata Home: in Safari tocca il tasto Condividi (il quadrato con la freccia), poi "Aggiungi alla schermata Home". Apri Dimmispensa da lì e torna qui.</p>
      </div>
    );
  }
  if (support === 'no') {
    return (
      <div className="notify-box">
        <b>Notifiche sul telefono</b>
        <p className="small">Questo browser non supporta le notifiche. Su Android usa Chrome, su iPhone aggiungi l'app alla schermata Home.</p>
      </div>
    );
  }
  return (
    <div className="notify-box">
      <b>Notifiche sul telefono</b>
      <p className="small">{on ? 'Attive su questo dispositivo: ogni mattina verso le 8 ti scrivo cosa sta per scadere (se c\'è qualcosa).' : 'Ogni mattina verso le 8 ti scrivo cosa sta per scadere. Si attivano dispositivo per dispositivo.'}</p>
      <div className="field">
        <span>Per i cibi che scadono entro</span>
        <div className="stepper">
          <Btn sm aria-label="Meno giorni" onClick={() => changeDays(Math.max(0, days - 1))}>−</Btn>
          <span className="val">{days === 0 ? 'oggi' : `${days} ${days === 1 ? 'giorno' : 'giorni'}`}</span>
          <Btn sm aria-label="Più giorni" onClick={() => changeDays(Math.min(7, days + 1))}>+</Btn>
        </div>
      </div>
      {on ? (
        <div className="two">
          <Btn sm icon="1f514" disabled={busy} onClick={() => run(async () => {
            const r = await testPush();
            toast(r.sent ? 'Notifica di prova mandata!' : 'Non sono riuscito a mandarla: disattiva e riattiva le notifiche.', r.sent ? {} : { err: true });
          })}>Prova</Btn>
          <Btn sm color="red" icon="1f507" disabled={busy} onClick={() => run(async () => {
            await disablePush();
            setOn(false);
            toast('Notifiche spente su questo dispositivo.');
          })}>Spegni</Btn>
        </div>
      ) : (
        <Btn color="yellow" block icon="1f514" disabled={busy || on === null} onClick={() => run(async () => {
          await enablePush(days);
          setOn(true);
          play('add');
          toast('Notifiche attive! Tocca Prova per vederne una.');
        })}>Attiva le notifiche</Btn>
      )}
    </div>
  );
}

// Stato delle richieste gratuite di Gemini, dall'ultima volta che l'app l'ha usato
function GeminiState({ s }) {
  const t = (ms) => new Date(ms).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  const day = (ms) => (new Date(ms).toDateString() === new Date().toDateString() ? 'oggi' : new Date(ms).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }));
  let text = 'Non ancora usato su questo dispositivo: tocca "Salva e prova" per controllare.';
  let cls = '';
  if (s?.kind === 'day' && s.reset > Date.now()) {
    text = `⛔ Richieste gratuite di oggi finite (${day(s.at)} alle ${t(s.at)}). Si ricaricano verso le ${t(s.reset)}.`;
    cls = 'bad';
  } else if (s?.kind === 'minute' && Date.now() - s.at < 5 * 60000) {
    text = `⏳ Troppe richieste in poco tempo (alle ${t(s.at)}): basta aspettare un minuto.`;
    cls = 'warn';
  } else if (s?.kind === 'ok' || s?.kind === 'day' || s?.kind === 'minute') {
    text = s.kind === 'ok' ? `✅ Funziona: ultima risposta ${day(s.at)} alle ${t(s.at)}.` : '✅ Le richieste dovrebbero essersi ricaricate: tocca "Salva e prova" per controllare.';
    cls = 'ok';
  }
  return (
    <p className={'small gemini-state ' + cls} role="status">
      {text}
    </p>
  );
}
