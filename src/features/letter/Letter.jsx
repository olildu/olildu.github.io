// "Write to me". Mounted once by the shell; stays empty until a window
// 'eb:open-letter' event arrives. Desktop with a fine pointer gets the
// typewriter, everything else gets the bottom sheet.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Typewriter from './Typewriter.jsx';
import ContactSheet from './ContactSheet.jsx';
import { copyText, letterText, openMail } from './mail.js';
import { tw } from './sounds.js';
import './Letter.css';

const DESKTOP = '(min-width: 900px) and (hover: hover) and (pointer: fine)';
const CLOSE_MS = 260;
const TOAST_MS = 9000;

/** While open: stop Lenis, lock scroll, pause page videos, and put focus back afterwards. */
function useOverlayEffects(active) {
  useEffect(() => {
    if (!active) return undefined;
    const prevFocus = document.activeElement;
    window.__lenis?.stop();

    const html = document.documentElement;
    const body = document.body;
    const gap = window.innerWidth - html.clientWidth;
    const prev = { html: html.style.overflow, body: body.style.overflow, pad: body.style.paddingRight };
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    if (gap > 0) body.style.paddingRight = `${gap}px`;

    const paused = [...document.querySelectorAll('video')].filter((v) => !v.paused && !v.ended);
    paused.forEach((v) => v.pause());

    return () => {
      html.style.overflow = prev.html;
      body.style.overflow = prev.body;
      body.style.paddingRight = prev.pad;
      window.__lenis?.start();
      paused.forEach((v) => { if (v.isConnected) v.play().catch(() => {}); });
      if (prevFocus && prevFocus.focus && prevFocus.isConnected) prevFocus.focus({ preventScroll: true });
    };
  }, [active]);
}

function Toast({ toast, onDone }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    setCopied(false);
    const id = setTimeout(onDone, TOAST_MS);
    return () => clearTimeout(id);
  }, [toast.id, onDone]);

  const copy = async () => {
    const ok = await copyText(letterText(toast.letter));
    if (ok) { tw.click(); setCopied(true); }
  };

  return (
    <div className="lt-toast" role="status" key={toast.id}>
      <p>Your mail app should open with the letter. Send it from there.</p>
      <div className="lt-toast-actions">
        <button type="button" onClick={copy}>{copied ? 'Copied to clipboard' : 'Copy the letter instead'}</button>
        <button type="button" onClick={() => openMail(toast.url)}>Open mail again</button>
        <button type="button" className="lt-toast-x" onClick={onDone} aria-label="Dismiss">
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
      </div>
    </div>
  );
}

export default function Letter() {
  const [open, setOpen] = useState(null); // { mode, id }
  const [closing, setClosing] = useState(false);
  const [toast, setToast] = useState(null);
  const closeTimer = useRef(0);

  useEffect(() => {
    const onOpen = () => {
      clearTimeout(closeTimer.current);
      setClosing(false);
      setOpen((cur) => cur ?? { mode: matchMedia(DESKTOP).matches ? 'typewriter' : 'sheet', id: Date.now() });
    };
    window.addEventListener('eb:open-letter', onOpen);
    return () => { window.removeEventListener('eb:open-letter', onOpen); clearTimeout(closeTimer.current); };
  }, []);

  useOverlayEffects(Boolean(open));

  const close = useCallback(() => {
    setClosing(true);
    clearTimeout(closeTimer.current);
    const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    closeTimer.current = setTimeout(() => { setOpen(null); setClosing(false); }, rm ? 0 : CLOSE_MS);
  }, []);

  const onSent = useCallback((letter, url, spam) => {
    close();
    // A filled honeypot gets a quiet close and nothing else.
    if (!spam) setToast({ id: Date.now(), letter, url });
  }, [close]);

  const dismissToast = useCallback(() => setToast(null), []);

  if (!open && !toast) return null;

  return createPortal(
    <div className="lt-root">
      {open && open.mode === 'typewriter' && <Typewriter key={open.id} closing={closing} onClose={close} onSent={onSent} />}
      {open && open.mode === 'sheet' && <ContactSheet key={open.id} closing={closing} onClose={close} onSent={onSent} />}
      {toast && <Toast toast={toast} onDone={dismissToast} />}
    </div>,
    document.body,
  );
}
