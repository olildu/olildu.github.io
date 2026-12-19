// Mobile and touch "Write to me": a plain bottom sheet form.
import { useEffect, useRef, useState } from 'react';
import { ROLES, emptyLetter, validate, isSpam, mailtoUrl, openMail } from './mail.js';
import { trapTab } from './trap.js';
import { tw } from './sounds.js';

export default function ContactSheet({ closing, onClose, onSent }) {
  const [f, setF] = useState(emptyLetter);
  const [errors, setErrors] = useState({});
  const [drag, setDrag] = useState(0);
  const rootRef = useRef(null);
  const sheetRef = useRef(null);
  const refs = useRef({});
  const dragFrom = useRef(null);

  useEffect(() => { sheetRef.current?.focus({ preventScroll: true }); }, []);

  const set = (k) => (e) => {
    const v = e.target.value;
    setF((s) => ({ ...s, [k]: v }));
    setErrors((er) => (er[k] ? { ...er, [k]: undefined } : er));
  };

  const submit = (e) => {
    e.preventDefault();
    const errs = validate(f);
    if (Object.keys(errs).length) {
      setErrors(errs);
      const first = ['name', 'email', 'message'].find((k) => errs[k]);
      refs.current[first]?.focus();
      return;
    }
    const letter = { ...f };
    const url = mailtoUrl(letter);
    const spam = isSpam(letter);
    tw.whoosh();
    // Opened straight from the tap so the browser allows it.
    if (!spam) openMail(url);
    onSent(letter, url, spam);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
    trapTab(e, rootRef.current);
  };

  // Drag the handle down to dismiss.
  const onDown = (e) => { dragFrom.current = e.clientY; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const onMove = (e) => { if (dragFrom.current != null) setDrag(Math.max(0, e.clientY - dragFrom.current)); };
  const onUp = () => {
    if (dragFrom.current == null) return;
    dragFrom.current = null;
    if (drag > 110) onClose(); else setDrag(0);
  };

  const err = (k) => errors[k] ? <span className="cs-err" id={`cs-err-${k}`}>{errors[k]}</span> : null;
  const aria = (k) => ({ 'aria-invalid': Boolean(errors[k]), 'aria-describedby': errors[k] ? `cs-err-${k}` : undefined });

  return (
    <div ref={rootRef} className={`cs${closing ? ' is-closing' : ''}`} onKeyDown={onKeyDown}>
      <div className="cs-backdrop" onClick={onClose} />
      <div
        ref={sheetRef}
        className="cs-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cs-title"
        tabIndex={-1}
        style={drag ? { transform: `translateY(${drag}px)`, transition: 'none' } : undefined}
      >
        <div className="cs-grab" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <span />
        </div>
        <button type="button" className="cs-close" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>

        <h2 id="cs-title" className="cs-title">Write to me</h2>
        <p className="cs-sub">A project, a role or just hello. I read everything.</p>

        <form className="cs-form" noValidate onSubmit={submit}>
          <label className="cs-field">
            <span>Name</span>
            <input ref={(el) => (refs.current.name = el)} name="name" autoComplete="name" value={f.name} onChange={set('name')} {...aria('name')} />
            {err('name')}
          </label>
          <label className="cs-field">
            <span>Email</span>
            <input ref={(el) => (refs.current.email = el)} name="email" type="email" inputMode="email" autoComplete="email" value={f.email} onChange={set('email')} {...aria('email')} />
            {err('email')}
          </label>
          <div className="cs-field">
            <span id="cs-role">I'm a</span>
            <div className="cs-chips" role="radiogroup" aria-labelledby="cs-role">
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={f.role === r}
                  className="cs-chip"
                  onClick={() => setF((s) => ({ ...s, role: s.role === r ? '' : r }))}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
          <label className="cs-field">
            <span>Message</span>
            <textarea ref={(el) => (refs.current.message = el)} name="message" rows={5} value={f.message} onChange={set('message')} placeholder="Hi Ebin..." {...aria('message')} />
            {err('message')}
          </label>
          <input className="lt-honey" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set('website')} />
          <button type="submit" className="cs-send">Write it in my mail app</button>
          <p className="cs-note">Opens your mail app with the letter ready to send.</p>
        </form>
      </div>
    </div>
  );
}
