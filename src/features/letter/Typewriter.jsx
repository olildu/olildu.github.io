// Desktop "Write to me": a sheet of paper in a typewriter. Sending pulls the
// paper out, folds it, seals it in an envelope and flies it off, then hands
// the letter to the visitor's mail app.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import TypewriterArt, { keyIdFor } from './TypewriterArt.jsx';
import { tw, typewriterSoundOn, setTypewriterSound } from './sounds.js';
import { ROLES, emptyLetter, validate, isSpam, mailtoUrl, openMail, today } from './mail.js';
import { trapTab } from './trap.js';

const W = 720;
const H = 880;
const BELL_COL = 36;

// Each step of the send sequence and how long it holds before the next.
const SEQ = [
  ['pull', 560],
  ['fold1', 560],
  ['fold2', 620],
  ['envelope', 640],
  ['flapopen', 460],
  ['insert', 680],
  ['flapclose', 460],
  ['seal', 640],
  ['fly', 900],
];

const FIELDS = [
  ['name', 'Name', 'text', 'name'],
  ['email', 'Email', 'email', 'email'],
  ['company', 'Company', 'text', 'organization'],
];

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The writing on the paper. `editable` renders real fields; otherwise a print of them (used by the folding panels). */
function PaperFace({ f, errors = {}, editable, date, refs, on }) {
  const err = (k) => errors[k] ? <span className="lt-err" id={editable ? `lt-err-${k}` : undefined}>{errors[k]}</span> : null;
  return (
    <div className="lt-face">
      <div className="lt-date">{date}</div>
      <div className="lt-dear">Dear Ebin,</div>
      <div className="lt-msgwrap">
        {editable ? (
          <textarea
            ref={(el) => (refs.current.message = el)}
            className="lt-msg"
            name="message"
            value={f.message}
            placeholder="Type your note here..."
            aria-label="Your message"
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'lt-err-message' : undefined}
            spellCheck="false"
            onChange={on.message}
            onSelect={on.caret}
            onFocus={() => on.focus('message')}
          />
        ) : (
          <div className="lt-msg lt-msg--print">{f.message}</div>
        )}
        {err('message')}
      </div>

      <div className="lt-roles" role={editable ? 'radiogroup' : undefined} aria-label={editable ? "I'm a" : undefined}>
        <span className="lt-roles-lead">I'm a</span>
        {ROLES.map((r) => {
          const on_ = f.role === r;
          const inner = (
            <>
              <span className="lt-box">[<span className="lt-x">{on_ ? 'x' : ' '}</span>]</span> {r}
            </>
          );
          return editable ? (
            <button key={r} type="button" role="radio" aria-checked={on_} className="lt-role" onClick={() => on.role(r)}>{inner}</button>
          ) : (
            <span key={r} className="lt-role">{inner}</span>
          );
        })}
      </div>

      <div className="lt-best">Best,</div>
      <div className="lt-fields">
        {FIELDS.map(([k, label, type, ac]) => (
          <label key={k} className="lt-field">
            <span className="lt-label">{label}</span>
            {editable ? (
              <input
                ref={(el) => (refs.current[k] = el)}
                className="lt-input"
                name={k}
                type={type}
                autoComplete={ac}
                spellCheck="false"
                value={f[k]}
                placeholder={k === 'company' ? 'optional' : ''}
                aria-invalid={Boolean(errors[k])}
                aria-describedby={errors[k] ? `lt-err-${k}` : undefined}
                onChange={(e) => on.field(k, e.target.value)}
                onFocus={() => on.focus(k)}
              />
            ) : (
              <span className="lt-input lt-input--print">{f[k]}</span>
            )}
            {err(k)}
          </label>
        ))}
      </div>
    </div>
  );
}

function EnvelopeBack() {
  return <div className="lt-envpart lt-env-back" />;
}

function EnvelopeFlap() {
  return (
    <div className="lt-envpart lt-env-flap">
      <svg viewBox="0 0 560 170" width="560" height="170" aria-hidden="true">
        <path d="M0 0 H560 L296 162 Q280 172 264 162 Z" className="lt-env-paper" />
      </svg>
    </div>
  );
}

function EnvelopeFront() {
  return (
    <svg className="lt-envpart lt-env-front" viewBox="0 0 560 280" width="560" height="280" aria-hidden="true">
      <path d="M0 6 Q0 0 6 0 L280 150 L554 0 Q560 0 560 6 V274 Q560 280 554 280 H6 Q0 280 0 274 Z" className="lt-env-paper" />
      <path d="M3 277 L262 143 M557 277 L298 143" className="lt-env-crease" />
    </svg>
  );
}

function Seal() {
  return (
    <svg className="lt-seal" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="lt-wax" cx="0.38" cy="0.34" r="0.75">
          <stop offset="0" stopColor="#d2453a" />
          <stop offset="0.55" stopColor="#a3231b" />
          <stop offset="1" stopColor="#6e120d" />
        </radialGradient>
      </defs>
      <path d="M50 3 C61 4 66 9 74 10 C84 13 87 22 92 30 C97 39 96 47 97 55 C97 66 91 72 87 80 C80 90 70 92 61 96 C51 99 42 97 33 94 C22 91 15 85 10 76 C5 67 3 59 4 49 C5 38 8 31 14 23 C21 14 29 10 38 6 C42 4 46 3 50 3 Z" fill="url(#lt-wax)" />
      <circle cx="50" cy="51" r="31" fill="none" stroke="#5c0e0a" strokeOpacity="0.55" strokeWidth="2.5" />
      <circle cx="50" cy="51" r="28" fill="none" stroke="#ff9a8a" strokeOpacity="0.25" strokeWidth="1" />
      <text x="51" y="66" className="lt-seal-e lt-seal-e--shade">E</text>
      <text x="50" y="65" className="lt-seal-e">E</text>
    </svg>
  );
}

export default function Typewriter({ closing, onClose, onSent }) {
  const [f, setF] = useState(emptyLetter);
  const [errors, setErrors] = useState({});
  const [pressed, setPressed] = useState(() => new Set());
  const [strike, setStrike] = useState(0);
  const [shift, setShift] = useState(22);
  const [returning, setReturning] = useState(false);
  const [ding, setDing] = useState(0);
  const [fed, setFed] = useState(false);
  const [shake, setShake] = useState(false);
  const [step, setStep] = useState(-1);
  const [scale, setScale] = useState(1);
  const [soundOn, setSoundOn] = useState(typewriterSoundOn);

  const date = useMemo(today, []);
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const refs = useRef({});
  const lastField = useRef('message');
  const colRef = useRef(0);
  const cpl = useRef(44);
  const timers = useRef([]);
  const sending = step >= 0;

  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); return id; };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Fit the 720x880 stage on small laptop screens.
  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(1, (innerHeight - 56) / H, (innerWidth - 64) / W));
    fit();
    addEventListener('resize', fit);
    return () => removeEventListener('resize', fit);
  }, []);

  // Feed the paper in, then put the caret on it.
  useEffect(() => {
    const rm = reduced();
    if (!rm) tw.feed();
    const raf = requestAnimationFrame(() => setFed(true));
    later(() => refs.current.message?.focus({ preventScroll: true }), rm ? 0 : 650);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Characters per line, measured from the real font, so the margin bell rings at the right spot.
  useEffect(() => {
    const measure = () => {
      const ta = refs.current.message;
      if (!ta) return;
      const c = document.createElement('canvas').getContext('2d');
      c.font = getComputedStyle(ta).font;
      const w = c.measureText('MMMMMMMMMM').width / 10 || 9.6;
      const cs = getComputedStyle(ta);
      const inner = ta.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      cpl.current = Math.max(20, Math.floor(inner / w));
    };
    measure();
    document.fonts?.ready.then(measure);
  }, []);

  const press = useCallback((id) => {
    setPressed((s) => new Set(s).add(id));
    later(() => setPressed((s) => { const n = new Set(s); n.delete(id); return n; }), 130);
  }, []);

  const carriageTo = (col, isReturn = false) => {
    const wrapped = col % cpl.current;
    const target = Math.round((cpl.current / 2 - wrapped) * (44 / cpl.current));
    const jump = Math.abs(wrapped - (colRef.current % cpl.current)) > 3;
    if ((isReturn || jump) && !reduced()) {
      setReturning(true);
      later(() => setReturning(false), 420);
    }
    colRef.current = col;
    setShift(reduced() ? 0 : target);
  };

  const caretCol = (ta) => {
    const before = ta.value.slice(0, ta.selectionStart ?? ta.value.length);
    return before.length - before.lastIndexOf('\n') - 1;
  };

  const ringBell = () => {
    tw.bell();
    setDing((d) => d + 1);
  };

  const clearErr = (k) => setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));

  const onMessage = (e) => {
    const ta = e.target;
    const prev = colRef.current % cpl.current;
    const col = caretCol(ta);
    const now = col % cpl.current;
    setF((s) => ({ ...s, message: ta.value }));
    clearErr('message');
    if (ta.value.length > f.message.length && prev < BELL_COL && now >= BELL_COL) ringBell();
    carriageTo(col);
  };

  const on = {
    message: onMessage,
    caret: (e) => {
      const col = caretCol(e.target);
      if (col !== colRef.current) carriageTo(col);
    },
    field: (k, v) => { setF((s) => ({ ...s, [k]: v })); clearErr(k); },
    focus: (k) => { lastField.current = k; },
    role: (r) => { tw.click(); setF((s) => ({ ...s, role: s.role === r ? '' : r })); },
  };

  const focusField = (k) => refs.current[k]?.focus({ preventScroll: true });
  const nextField = (k) => {
    const order = ['message', 'name', 'email', 'company'];
    const i = order.indexOf(k);
    if (i < order.length - 1) focusField(order[i + 1]);
    else rootRef.current?.querySelector('.lt-send')?.focus();
  };

  const soundFor = (id) => {
    if (id === 'SPACE') tw.space();
    else if (id === 'BACKSPACE') tw.back();
    else if (id === 'SHIFT') tw.click();
    else if (id !== 'ENTER') { tw.key(); setStrike((n) => n + 1); }
  };

  // A click on a drawn key types into whichever field was last in use.
  const onArtPress = useCallback((id) => {
    if (sending) return;
    const k = lastField.current;
    const el = refs.current[k];
    if (!el) return;
    press(id);
    el.focus({ preventScroll: true });
    if (id === 'SHIFT') { tw.click(); return; }
    if (id === 'ENTER') {
      tw.ret();
      if (k === 'message') { tw.bell(0.26); setDing((d) => d + 1); } else { nextField(k); return; }
    } else soundFor(id);

    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    let value = el.value;
    let caret = start;
    if (id === 'BACKSPACE') {
      if (start !== end) { value = value.slice(0, start) + value.slice(end); }
      else if (start > 0) { value = value.slice(0, start - 1) + value.slice(start); caret = start - 1; }
    } else {
      const ch = id === 'SPACE' ? ' ' : id === 'ENTER' ? '\n' : id.length === 1 ? id.toLowerCase() : '';
      value = value.slice(0, start) + ch + value.slice(end);
      caret = start + ch.length;
    }
    setF((s) => ({ ...s, [k]: value }));
    clearErr(k);
    requestAnimationFrame(() => {
      try { el.setSelectionRange(caret, caret); } catch {}
      if (k === 'message') {
        const before = value.slice(0, caret);
        const col = before.length - before.lastIndexOf('\n') - 1;
        const prev = colRef.current % cpl.current;
        if (id !== 'BACKSPACE' && prev < BELL_COL && col % cpl.current >= BELL_COL) ringBell();
        carriageTo(col, id === 'ENTER');
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sending, press]);

  const send = () => {
    if (sending) return;
    const errs = validate(f);
    if (Object.keys(errs).length) {
      setErrors(errs);
      tw.nope();
      setShake(false);
      requestAnimationFrame(() => setShake(true));
      later(() => setShake(false), 450);
      const first = ['message', 'name', 'email'].find((k) => errs[k]);
      focusField(first);
      return;
    }
    const spam = isSpam(f);
    const letter = { ...f };
    const url = mailtoUrl(letter);
    if (reduced()) {
      if (!spam) openMail(url);
      onSent(letter, url, spam);
      return;
    }
    stageRef.current?.focus({ preventScroll: true });
    let t = 0;
    SEQ.forEach(([name, ms], i) => {
      later(() => {
        setStep(i);
        if (name === 'pull') tw.pull();
        if (name === 'fold1' || name === 'fold2') tw.fold();
        if (name === 'envelope' || name === 'insert') tw.slide();
        if (name === 'flapopen' || name === 'flapclose') tw.flap();
        if (name === 'seal') tw.seal(0.28);
        if (name === 'fly') { tw.whoosh(); if (!spam) openMail(url); }
      }, t);
      t += ms;
    });
    later(() => onSent(letter, url, spam), t);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); if (!sending) onClose(); return; }
    if (trapTab(e, rootRef.current)) return;
    if (e.key === 'Tab') return;
    if (sending) { e.preventDefault(); return; }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    const id = keyIdFor(e.key);
    if (!id) return;
    const t = e.target;
    const isText = t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && t.name !== 'website');

    if (!isText) {
      // Typing while a button has focus goes to the paper instead.
      if (e.key.length === 1 && e.key !== ' ' && !(t instanceof HTMLButtonElement && e.key === 'Enter')) {
        focusField(lastField.current);
        const visual = id === '__any' ? null : id;
        if (visual) press(visual);
        tw.key();
        setStrike((n) => n + 1);
      }
      return;
    }

    if (id !== '__any') press(id);
    if (id === 'ENTER') {
      tw.ret();
      if (t instanceof HTMLTextAreaElement) {
        tw.bell(0.26);
        setDing((d) => d + 1);
        // The value updates after this handler; move the carriage home on the next frame.
        requestAnimationFrame(() => carriageTo(caretCol(t), true));
      } else {
        e.preventDefault();
        nextField(t.name);
      }
      return;
    }
    if (id === '__any') { tw.key(); setStrike((n) => n + 1); return; }
    soundFor(id);
  };

  const toggleSound = () => {
    const next = !soundOn;
    setTypewriterSound(next);
    setSoundOn(next);
    if (next) tw.click();
  };

  const phases = SEQ.slice(0, step + 1).map(([n]) => `is-${n}`).join(' ');

  return (
    <div
      ref={rootRef}
      className={`lt-tw${closing ? ' is-closing' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Write to me"
      onKeyDown={onKeyDown}
    >
      <div className="lt-tw-backdrop" onPointerDown={() => !sending && onClose()} />

      <div className="lt-tw-controls">
        <button type="button" className="lt-ctl" onClick={toggleSound} aria-pressed={soundOn} aria-label={soundOn ? 'Typewriter sound on' : 'Typewriter sound off'} title={soundOn ? 'Sound on' : 'Sound off'}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" />
            {soundOn ? (
              <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            ) : (
              <path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            )}
          </svg>
        </button>
        <button type="button" className="lt-ctl" onClick={() => !sending && onClose()} aria-label="Close">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
      </div>

      <div
        ref={stageRef}
        tabIndex={-1}
        className={`lt-stage ${phases}${sending ? ' is-sending' : ''}${returning ? ' is-returning' : ''}`}
        style={{ '--lt-scale': scale, '--lt-shift': `${shift}px` }}
      >
        <div className={`lt-well${fed ? ' is-fed' : ''}`}>
          <div className="lt-feed">
          <form
            className={`lt-paper${shake ? ' is-shake' : ''}`}
            noValidate
            onSubmit={(e) => { e.preventDefault(); send(); }}
          >
            <PaperFace f={f} errors={errors} editable date={date} refs={refs} on={on} />
            <input className="lt-honey" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={(e) => setF((s) => ({ ...s, website: e.target.value }))} />
            <div className="lt-sendrow">
              <span className="lt-sendhint" aria-hidden="true">{navigator.platform?.includes('Mac') ? '⌘' : 'Ctrl'} + return</span>
              <button type="submit" className="lt-send">Seal &amp; send</button>
            </div>
          </form>
          </div>
        </div>

        <div className="lt-ding" key={`ding-${ding}`} aria-hidden="true">{ding ? 'ding!' : ''}</div>

        <div className="lt-machine">
          <TypewriterArt pressed={pressed} onPress={onArtPress} strike={strike} />
        </div>

        {sending && (
          <div className="lt-seq" aria-hidden="true">
            <div className="lt-flyer">
              <EnvelopeBack />
              <EnvelopeFlap />
              <div className="lt-fold">
                {[0, 1, 2].map((i) => (
                  <div key={i} className={`lt-panel lt-panel--${i}`}>
                    <div className="lt-panel-front">
                      <div className="lt-panel-inner" style={{ top: -i * 200 }}>
                        <div className="lt-paper lt-paper--print">
                          <PaperFace f={f} date={date} />
                        </div>
                      </div>
                    </div>
                    {i !== 1 && <div className="lt-panel-back" />}
                  </div>
                ))}
              </div>
              <EnvelopeFront />
              <div className="lt-sealwrap"><Seal /></div>
            </div>
          </div>
        )}
      </div>

      <p className="lt-hint" aria-hidden="true">Esc to close</p>
      <div className="lt-sr" aria-live="polite">
        {Object.values(errors).filter(Boolean).join(' ')}
        {step >= 0 ? 'Sealing your letter.' : ''}
      </div>
    </div>
  );
}
