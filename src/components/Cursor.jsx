import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { reducedMotion } from '../lib/motion.jsx';
import './Cursor.css';

const DEFAULT = 'You';

/** Multiplayer-style cursor: an arrow with a name tag that reads [data-cursor] labels. */
export default function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const ref = useRef(null);
  const [label, setLabel] = useState(DEFAULT);
  const [hidden, setHidden] = useState(true);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    const ok = matchMedia('(pointer: fine)').matches && !reducedMotion();
    setEnabled(ok);
    if (!ok) return;
    document.documentElement.classList.add('hide-cursor');

    let x = -100, y = -100, raf = 0, lastCheck = 0, moved = false;
    const read = () => {
      if (!moved) return;
      const el = document.elementFromPoint(x, y);
      const tagged = el?.closest?.('[data-cursor]');
      const native = el?.closest?.('[data-cursor-native]');
      setHidden(!!native);
      setLabel(tagged?.getAttribute('data-cursor') || DEFAULT);
    };
    const move = (e) => {
      x = e.clientX; y = e.clientY; moved = true;
      if (ref.current) ref.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      setHidden(false);
      const now = performance.now();
      if (now - lastCheck > 40) { lastCheck = now; read(); }
    };
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(read); };
    const leave = () => setHidden(true);
    const down = () => setPressed(true);
    const up = () => setPressed(false);
    const poll = setInterval(read, 500);

    addEventListener('pointermove', move, { passive: true });
    addEventListener('scroll', onScroll, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    addEventListener('pointerdown', down);
    addEventListener('pointerup', up);
    return () => {
      document.documentElement.classList.remove('hide-cursor');
      removeEventListener('pointermove', move);
      removeEventListener('scroll', onScroll);
      document.documentElement.removeEventListener('pointerleave', leave);
      removeEventListener('pointerdown', down);
      removeEventListener('pointerup', up);
      clearInterval(poll);
      cancelAnimationFrame(raf);
    };
  }, []);

  if (!enabled) return null;

  return createPortal(
    <div ref={ref} className={`cursor ${hidden ? 'is-hidden' : ''} ${pressed ? 'is-pressed' : ''}`} aria-hidden="true">
      <svg className="cursor__arrow" width="18" height="20" viewBox="0 0 18 20">
        <path d="M1.5 1.5 16 9.2l-6.4 1.6-3.1 6.7z" />
      </svg>
      <span className={`cursor__tag ${label !== DEFAULT ? 'is-label' : ''}`}>{label}</span>
    </div>,
    document.body,
  );
}
