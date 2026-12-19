import { useEffect, useState } from 'react';
import { reducedMotion } from './motion.jsx';
import { sfx } from './sound.js';

const listeners = new Set();
const current = () => document.documentElement.dataset.theme || 'light';

function apply(t) {
  const root = document.documentElement;
  root.dataset.theme = t;
  root.style.colorScheme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0e0e0e' : '#ffffff');
  listeners.forEach((fn) => fn(t));
}

/** Switch theme with a circular wipe that grows out of `origin` (an element). */
export function setTheme(t, origin) {
  if (t === current()) return;
  try { localStorage.setItem('eb-theme', t); } catch {}
  t === 'dark' ? sfx.night() : sfx.day();

  if (!document.startViewTransition || reducedMotion() || document.documentElement.dataset.vt) {
    document.documentElement.classList.add('theme-fade');
    apply(t);
    setTimeout(() => document.documentElement.classList.remove('theme-fade'), 450);
    return;
  }

  const r = origin?.getBoundingClientRect();
  const x = r ? r.left + r.width / 2 : innerWidth - 40;
  const y = r ? r.top + r.height / 2 : 30;
  const max = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const vt = document.startViewTransition(() => apply(t));
  vt.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${max}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' },
    );
  });
}

export function useTheme() {
  const [theme, set] = useState(current);
  useEffect(() => {
    listeners.add(set);
    // Follow the OS only while the visitor hasn't picked a theme.
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onOs = (e) => {
      let stored = null;
      try { stored = localStorage.getItem('eb-theme'); } catch {}
      if (!stored) apply(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', onOs);
    return () => { listeners.delete(set); mq.removeEventListener('change', onOs); };
  }, []);
  return theme;
}
