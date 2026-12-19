import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { GamePanel, prefetch } from '../lib/features.js';
import { scrollToTarget } from '../lib/motion.jsx';
import { setTheme, useTheme } from '../lib/theme.js';
import { sfx } from '../lib/sound.js';
import { IGamepad, IMoon, ISun } from './Icons.jsx';
import Safe from './Safe.jsx';
import './Nav.css';

export function useScrolled(threshold = 24) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > threshold);
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, [threshold]);
  return scrolled;
}

/** Which section is under the 40% line. The last one wins at the page bottom. */
export function useScrollSpy(ids) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const line = innerHeight * 0.4;
      let cur = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) cur = id;
      }
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = ids[ids.length - 1];
      setActive(cur);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(measure); };
    measure();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, [ids]);
  return active;
}

export function ThemeToggle() {
  const theme = useTheme();
  const sun = useRef(null);
  const moon = useRef(null);
  return (
    <div className="theme" role="group" aria-label="Theme">
      <span className={`theme__knob ${theme === 'dark' ? 'is-dark' : ''}`} aria-hidden="true" />
      <button ref={sun} className={theme === 'light' ? 'is-on' : ''} aria-pressed={theme === 'light'} aria-label="Light theme" data-cursor="Day" onMouseEnter={sfx.tick} onClick={() => setTheme('light', sun.current)}>
        <ISun size={15} />
      </button>
      <button ref={moon} className={theme === 'dark' ? 'is-on' : ''} aria-pressed={theme === 'dark'} aria-label="Dark theme" data-cursor="Night" onMouseEnter={sfx.tick} onClick={() => setTheme('dark', moon.current)}>
        <IMoon size={15} />
      </button>
    </div>
  );
}

export function GameButton() {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  return (
    <div className="game" ref={wrap}>
      <button
        className={`round-btn ${open ? 'is-open' : ''}`}
        aria-label="Play Packet Run"
        aria-expanded={open}
        aria-controls="game-panel"
        data-game-toggle
        data-cursor={open ? 'Close game' : 'Play a game'}
        onMouseEnter={() => { sfx.tick(); prefetch('game'); }}
        onClick={() => { open ? sfx.close() : sfx.open(); setOpen(!open); }}
      >
        <IGamepad size={19} />
      </button>
      {open && (
        <div className="game__drop">
          <Safe>
            <GamePanel onClose={() => setOpen(false)} />
          </Safe>
        </div>
      )}
    </div>
  );
}

/** Home nav: a sliding pill that follows the section you're reading. */
export default function Nav({ items }) {
  const scrolled = useScrolled();
  const ids = useRef(items.map((i) => i.id)).current;
  const active = useScrollSpy(ids);
  const track = useRef(null);
  const refs = useRef({});
  const [pill, setPill] = useState({ x: 0, w: 0, ready: false });

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[active];
      if (el) setPill({ x: el.offsetLeft, w: el.offsetWidth, ready: true });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);
    document.fonts?.ready.then(measure);
    // The active item grows an icon, so measure again once that transition ends.
    const t = setTimeout(measure, 460);
    return () => { ro.disconnect(); clearTimeout(t); };
  }, [active]);

  const go = (e, id) => {
    e.preventDefault();
    sfx.nav();
    history.replaceState(null, '', id === ids[0] ? '/' : `#${id}`);
    if (id === ids[0]) scrollToTarget(0, { offset: 0 });
    else scrollToTarget(`#${id}`);
  };

  return (
    <header className={`nav ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="nav__inner">
        <nav className="nav__track" ref={track} aria-label="Sections">
          <span className="nav__pill" style={{ transform: `translateX(${pill.x}px)`, width: pill.w, opacity: pill.ready ? 1 : 0 }} />
          {items.map(({ id, label, Icon }) => (
            <a
              key={id}
              ref={(el) => { refs.current[id] = el; }}
              href={`#${id}`}
              className={`nav__item ${active === id ? 'is-active' : ''}`}
              aria-current={active === id ? 'true' : undefined}
              onClick={(e) => go(e, id)}
              onMouseEnter={sfx.tick}
            >
              <span className="nav__icon"><Icon size={14} /></span>
              <span className="nav__label">{label}</span>
            </a>
          ))}
        </nav>
        <div className="nav__right">
          <GameButton />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
