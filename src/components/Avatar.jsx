import { useEffect, useRef, useState } from 'react';
import { prefetch } from '../lib/features.js';
import { reducedMotion } from '../lib/motion.jsx';
import { sfx } from '../lib/sound.js';
import { PERSON } from '../data/site.js';

/**
 * Avatar with a design-tool "inspect" frame on hover (handles, layer name, live size).
 * Clicking it opens the About notebook, which flies out of this rect.
 */
export default function Avatar() {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 64, h: 64 });
  const [opened, setOpened] = useState(() => {
    try { return localStorage.getItem('eb-book-opened') === '1'; } catch { return false; }
  });

  // Once the notebook has been opened (from anywhere), the "click me" note retires.
  useEffect(() => {
    const on = () => {
      setOpened(true);
      try { localStorage.setItem('eb-book-opened', '1'); } catch {}
    };
    addEventListener('eb:open-book', on);
    return () => removeEventListener('eb:open-book', on);
  }, []);

  useEffect(() => {
    const el = ref.current;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(el);

    // Once per session, the avatar flies in from the middle of the screen.
    let played = false;
    try { played = sessionStorage.getItem('eb-avatar-intro') === '1'; } catch {}
    const blueprint = document.documentElement.classList.contains('bp-playing');
    if (!played && !blueprint && !reducedMotion() && scrollY < 40) {
      try { sessionStorage.setItem('eb-avatar-intro', '1'); } catch {}
      const r = el.getBoundingClientRect();
      const dx = innerWidth / 2 - (r.left + r.width / 2);
      const dy = innerHeight / 2 - (r.top + r.height / 2);
      document.documentElement.classList.add('intro-playing');
      const a = el.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(.6)`, opacity: 0 },
        { transform: `translate(${dx}px, ${dy}px) scale(2.1)`, opacity: 1, offset: 0.32 },
        { transform: `translate(${dx}px, ${dy}px) scale(2.1)`, opacity: 1, offset: 0.52 },
        { transform: 'none', opacity: 1 },
      ], { duration: 1700, easing: 'cubic-bezier(.65,0,.35,1)' });
      a.onfinish = a.oncancel = () => document.documentElement.classList.remove('intro-playing');
    }
    return () => ro.disconnect();
  }, []);

  const open = () => {
    sfx.open();
    window.dispatchEvent(new CustomEvent('eb:open-book', { detail: { rect: ref.current.getBoundingClientRect() } }));
  };

  return (
    <div className="avatar-wrap">
      <button
        ref={ref}
        className="avatar"
        onClick={open}
        onMouseEnter={() => { sfx.tick(); prefetch('book'); }}
        data-cursor="Open my notebook"
        aria-label="Open the About notebook"
      >
        {/* A little notebook tucked behind the photo; it peeks out to say "there's more here". */}
        <span className="avatar__book" aria-hidden="true">
          <svg viewBox="0 0 40 48" width="34" height="41">
            <rect x="3" y="2" width="34" height="44" rx="4" fill="#1f2a44" />
            <rect x="3" y="2" width="6" height="44" rx="3" fill="#16203a" />
            <rect x="12" y="10" width="19" height="3" rx="1.5" fill="#f2c94c" />
            <rect x="12" y="16" width="13" height="2" rx="1" fill="#8ea2d8" />
            <rect x="31" y="2" width="3" height="44" fill="#e0565b" />
          </svg>
        </span>
        <img src={PERSON.avatar} alt="Ebin Santhosh" width="64" height="64" draggable="false" />
        <span className="inspect" aria-hidden="true">
          <span className="inspect__name">img · avatar</span>
          <i /><i /><i /><i />
          <span className="inspect__size">{size.w} × {size.h}</span>
        </span>
      </button>
      {!opened && (
        <button className="avatar-note" onClick={open} data-cursor="Open my notebook" tabIndex={-1} aria-hidden="true">
          <svg className="avatar-note__arrow" viewBox="0 0 70 40" width="70" height="40">
            <path d="M66 30 C 50 36, 22 34, 8 14" />
            <path d="M4 22 L 8 13 L 17 16" />
          </svg>
          <span>psst… click me,<br />there's a notebook inside</span>
        </button>
      )}
    </div>
  );
}
