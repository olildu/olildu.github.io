// "About me" as a pocket field notebook. It flies out of the avatar, opens with real page turns
// and flies back when closed.
//
// Contract with the shell: mount <AboutBook /> once. It renders nothing until a window
// CustomEvent 'eb:open-book' arrives; `event.detail.rect` (the avatar's DOMRect) is where the
// book flies from and back to. The browser Back button closes it.
//
// Geometry: every sheet sits on the right half, hinged on its left edge. Turning a sheet rotates
// it -180deg onto the left. The book slides by translateX(0 / 50% / 100%) so a closed cover, an
// open spread and the back cover each sit centred. Narrow screens show one page at a time: the
// same turns, but the book slides to centre whichever single page is current.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { coarsePointer, reducedMotion } from '../../lib/motion.jsx';
import { FACES, SHEETS } from './pages.jsx';
import { bookSfx } from './sounds.js';
import './AboutBook.css';

const N = SHEETS;
const TURN = 950;
const RIFFLE = 560;
const RIFFLE_GAP = 110;
const FLY_IN = 900;
const FLY_OUT = 760;
const NARROW = '(max-width: 759px)';
const EASE_OUT = 'cubic-bezier(.22,1,.36,1)';
const EASE_BACK = 'cubic-bezier(.55,0,.25,1)';

const isNarrow = () => typeof window !== 'undefined' && matchMedia(NARROW).matches;
const maxPos = (single) => (single ? 2 * N - 1 : N);
const flippedAt = (pos, single) => (single ? Math.ceil(pos / 2) : pos);
const shiftAt = (pos, single) => {
  if (single) return pos % 2 ? 100 : 0;
  if (pos === 0) return 0;
  return pos === N ? 100 : 50;
};
const visibleFaces = (pos, single) => (single ? [pos] : [2 * pos - 1, 2 * pos].filter((k) => k >= 0 && k < 2 * N));
// Spread position <-> single-page position, so resizing across the breakpoint keeps your place.
const toSingle = (s) => (s === 0 ? 0 : s === N ? 2 * N - 1 : 2 * s - 1);
const toSpread = (k) => Math.ceil(k / 2);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The transform that puts the (centred) book over `rect`. */
function flyFrom(rect, el) {
  const b = el.getBoundingClientRect();
  if (!rect || !rect.width || !b.width) return null;
  const dx = rect.left + rect.width / 2 - (b.left + b.width / 2);
  const dy = rect.top + rect.height / 2 - (b.top + b.height / 2);
  const s = Math.min(0.55, Math.max(0.28, rect.width / b.width));
  return { dx, dy, s };
}

function Face({ k, side, visible }) {
  const f = FACES[k];
  const { Page } = f;
  const cls = ['ab-face', `ab-face--${side}`, `ab-face--${f.kind || 'paper'}`];
  if (f.paper) cls.push(`ab-paper--${f.paper}`);
  return (
    <section
      className={cls.join(' ')}
      aria-label={f.title}
      aria-hidden={visible ? undefined : true}
      inert={visible ? undefined : ''}
    >
      <Page />
    </section>
  );
}

export default function AboutBook() {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState('in'); // 'in' | 'open' | 'out'
  const [single, setSingle] = useState(isNarrow);
  const [pos, setPos] = useState(0);
  const [turning, setTurning] = useState({});
  const [shiftDur, setShiftDur] = useState(TURN);
  const [snapping, setSnapping] = useState(false);

  const rootRef = useRef(null);
  const backdropRef = useRef(null);
  const flyRef = useRef(null);
  const tiltRef = useRef(null);
  const rectRef = useRef(null);
  const prevFocusRef = useRef(null);
  const pushedRef = useRef(false);
  const closingRef = useRef(false);
  const openRef = useRef(false);
  const posRef = useRef(0);
  const singleRef = useRef(single);
  const phaseRef = useRef('in');
  const turnKey = useRef(0);
  const timers = useRef(new Set());
  const reduced = useRef(false);

  posRef.current = pos;
  singleRef.current = single;
  phaseRef.current = phase;

  const later = useCallback((fn, ms) => {
    const id = setTimeout(() => { timers.current.delete(id); fn(); }, ms);
    timers.current.add(id);
  }, []);

  /* ---------- turning ---------- */

  const go = useCallback((target, { dur = TURN, stagger = 0, silent = false } = {}) => {
    const sgl = singleRef.current;
    const from = posRef.current;
    const to = Math.max(0, Math.min(maxPos(sgl), target));
    if (to === from) return 0;
    const rm = reduced.current;
    const d = rm ? 1 : dur;
    const gap = rm ? 0 : stagger;
    const f0 = flippedAt(from, sgl);
    const f1 = flippedAt(to, sgl);

    // Opening the cover: the elastic slips off first, then the cover swings.
    const opensCover = f0 === 0 && f1 > 0;
    const lead = opensCover && !rm ? 150 : 0;
    if (opensCover) {
      if (!silent) bookSfx.snap();
      if (!rm) { setSnapping(true); later(() => setSnapping(false), 420); }
    }

    const ids = [];
    if (f1 > f0) for (let i = f0; i < f1; i++) ids.push([i, 1, i - f0]);
    else for (let i = f0 - 1; i >= f1; i--) ids.push([i, -1, f0 - 1 - i]);

    if (ids.length) {
      const key = ++turnKey.current;
      setTurning((t) => {
        const next = { ...t };
        for (const [i, dir, n] of ids) next[i] = { dir, delay: lead + n * gap, dur: d, key };
        return next;
      });
      for (const [i, , n] of ids) {
        const delay = lead + n * gap;
        if (!silent) bookSfx.swish(delay / 1000);
        later(() => setTurning((t) => {
          if (t[i]?.key !== key) return t;
          const next = { ...t };
          delete next[i];
          return next;
        }), delay + d + 30);
      }
    }
    const total = lead + Math.max(0, ids.length - 1) * gap + d;
    if (f1 === 0 && f0 > 0 && !silent) bookSfx.thud(total / 1000 - 0.05);
    setShiftDur(ids.length ? total : d);
    setPos(to);
    posRef.current = to;
    return total;
  }, [later]);

  const next = useCallback(() => { if (phaseRef.current === 'open') go(posRef.current + 1); }, [go]);
  const prev = useCallback(() => { if (phaseRef.current === 'open') go(posRef.current - 1); }, [go]);

  /* ---------- open / close ---------- */

  useEffect(() => {
    const onOpen = (e) => {
      if (openRef.current) return;
      openRef.current = true;
      closingRef.current = false;
      reduced.current = reducedMotion();
      rectRef.current = e?.detail?.rect || null;
      prevFocusRef.current = document.activeElement;
      const sgl = isNarrow();
      singleRef.current = sgl;
      setSingle(sgl);
      setTurning({});
      setPos(0);
      posRef.current = 0;
      setPhase('in');
      setOpen(true);
    };
    window.addEventListener('eb:open-book', onOpen);
    return () => window.removeEventListener('eb:open-book', onOpen);
  }, []);

  const finishClose = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current.clear();
    openRef.current = false;
    setOpen(false);
    setTurning({});
    const el = prevFocusRef.current;
    if (el && typeof el.focus === 'function') el.focus({ preventScroll: true });
  }, []);

  const runClose = useCallback(async () => {
    if (!openRef.current || closingRef.current) return;
    closingRef.current = true;
    setPhase('out');
    phaseRef.current = 'out';
    const rm = reduced.current;

    // Riffle every page shut, back to the cover.
    const f = flippedAt(posRef.current, singleRef.current);
    if (f > 0) {
      const t = go(0, { dur: RIFFLE, stagger: RIFFLE_GAP });
      if (!rm) await wait(t + 60);
    }

    const fly = flyRef.current;
    const bd = backdropRef.current;
    if (rm || !fly) { finishClose(); return; }
    const to = flyFrom(rectRef.current, fly);
    const end = to
      ? `translate(${to.dx}px, ${to.dy}px) scale(${to.s}) rotateZ(-4deg)`
      : 'translateY(24px) scale(.92)';
    bd?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'ease', fill: 'forwards' });
    const a = fly.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: 'translateY(-10px) scale(1.02) rotateZ(-1deg)', opacity: 1, offset: 0.22 },
        { transform: end, opacity: 1, offset: 0.86 },
        { transform: end, opacity: 0 },
      ],
      { duration: FLY_OUT, easing: EASE_BACK, fill: 'forwards' },
    );
    a.onfinish = finishClose;
    a.oncancel = finishClose;
  }, [go, finishClose]);

  const requestClose = useCallback(() => {
    if (!openRef.current || closingRef.current) return;
    if (pushedRef.current) {
      // Let Back do the work, so the history entry we pushed is consumed either way.
      pushedRef.current = false;
      history.back();
      later(() => { if (!closingRef.current) runClose(); }, 400);
    } else {
      runClose();
    }
  }, [runClose, later]);

  // Mount: lock the page, push a history entry, fly in.
  useLayoutEffect(() => {
    if (!open) return undefined;
    const html = document.documentElement;
    const body = document.body;
    const saved = { html: html.style.overflow, body: body.style.overflow, pad: body.style.paddingRight };
    const sbw = window.innerWidth - html.clientWidth;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    if (sbw > 0) body.style.paddingRight = `${sbw}px`;
    window.__lenis?.stop();

    try {
      history.pushState({ ...(history.state || {}), ebBook: true }, '');
      pushedRef.current = true;
    } catch { pushedRef.current = false; }

    const fly = flyRef.current;
    const bd = backdropRef.current;
    const done = () => {
      if (closingRef.current) return;
      setPhase('open');
      phaseRef.current = 'open';
      rootRef.current?.focus({ preventScroll: true });
    };
    if (reduced.current || !fly) {
      done();
    } else {
      const from = flyFrom(rectRef.current, fly);
      const start = from
        ? `translate(${from.dx}px, ${from.dy}px) scale(${from.s}) rotateZ(-4deg)`
        : 'translateY(28px) scale(.9)';
      bd?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease' });
      fly.animate(
        [
          { transform: start, opacity: from ? 1 : 0 },
          { transform: 'translateY(-14px) scale(1.03) rotateZ(-1deg)', opacity: 1, offset: 0.72 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: FLY_IN, easing: EASE_OUT },
      ).onfinish = () => { bookSfx.thud(); done(); };
    }

    const onPop = () => {
      pushedRef.current = false;
      runClose();
    };
    window.addEventListener('popstate', onPop);

    return () => {
      window.removeEventListener('popstate', onPop);
      html.style.overflow = saved.html;
      body.style.overflow = saved.body;
      body.style.paddingRight = saved.pad;
      window.__lenis?.start();
      // Unmounted while open (say, a route change): drop our history entry quietly.
      if (pushedRef.current) { pushedRef.current = false; }
    };
  }, [open, runClose]);

  // Clear any pending timers if the component itself goes away.
  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);

  /* ---------- breakpoint ---------- */

  useEffect(() => {
    const mq = matchMedia(NARROW);
    const onChange = () => {
      const sgl = mq.matches;
      if (sgl === singleRef.current) return;
      const p = posRef.current;
      const np = sgl ? toSingle(p) : toSpread(p);
      singleRef.current = sgl;
      posRef.current = np;
      setTurning({});
      setShiftDur(1);
      setSingle(sgl);
      setPos(np);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  /* ---------- keyboard ---------- */

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); requestClose(); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); next(); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); return; }
      if (e.key === 'Tab') {
        const root = rootRef.current;
        if (!root) return;
        const els = [...root.querySelectorAll('a[href], button:not([disabled])')].filter((el) => !el.closest('[inert]'));
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        const a = document.activeElement;
        if (e.shiftKey && (a === first || a === root || !root.contains(a))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (a === last || !root.contains(a))) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, next, prev, requestClose]);

  /* ---------- wheel block, tilt ---------- */

  useEffect(() => {
    const root = rootRef.current;
    if (!open || !root) return undefined;
    const block = (e) => e.preventDefault();
    root.addEventListener('wheel', block, { passive: false });
    root.addEventListener('touchmove', block, { passive: false });

    let raf = 0;
    const cur = { x: 0, y: 0 };
    const tgt = { x: 0, y: 0 };
    const canTilt = !reduced.current && !coarsePointer();
    const loop = () => {
      cur.x += (tgt.x - cur.x) * 0.08;
      cur.y += (tgt.y - cur.y) * 0.08;
      const t = tiltRef.current;
      if (t) t.style.transform = `rotateX(${(-cur.y * 3).toFixed(3)}deg) rotateY(${(cur.x * 4).toFixed(3)}deg)`;
      if (Math.abs(tgt.x - cur.x) > 0.001 || Math.abs(tgt.y - cur.y) > 0.001) raf = requestAnimationFrame(loop);
      else raf = 0;
    };
    const onMove = (e) => {
      if (!canTilt || e.pointerType !== 'mouse') return;
      const f = flippedAt(posRef.current, singleRef.current);
      const live = phaseRef.current === 'open' && f > 0 && f < N;
      tgt.x = live ? (e.clientX / window.innerWidth - 0.5) * 2 : 0;
      tgt.y = live ? (e.clientY / window.innerHeight - 0.5) * 2 : 0;
      if (!raf) raf = requestAnimationFrame(loop);
    };
    root.addEventListener('pointermove', onMove);
    return () => {
      root.removeEventListener('wheel', block);
      root.removeEventListener('touchmove', block);
      root.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [open]);

  // Settle the tilt whenever the book closes on either cover.
  const flipped = flippedAt(pos, single);
  useEffect(() => {
    if ((flipped === 0 || flipped === N) && tiltRef.current) tiltRef.current.style.transform = '';
  }, [flipped]);

  /* ---------- pointer: tap halves, swipe ---------- */

  const down = useRef(null);
  const onPointerDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    if (e.target.closest('a, button')) { down.current = null; return; }
    down.current = { x: e.clientX, y: e.clientY, type: e.pointerType };
  };
  const onPointerUp = (e) => {
    const d = down.current;
    down.current = null;
    if (!d || phaseRef.current !== 'open') return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    const thr = d.type === 'touch' ? 36 : 40;
    if (Math.abs(dx) > thr && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) next(); else prev();
      return;
    }
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) return;

    const book = flyRef.current?.getBoundingClientRect();
    if (!book) return;
    const p = posRef.current;
    const sgl = singleRef.current;
    const last = maxPos(sgl);
    const W = book.width;
    const cx = book.left + W / 2;
    const rw = sgl || p === 0 || p === last ? W : 2 * W;
    const left = cx - rw / 2;
    const inY = e.clientY >= book.top && e.clientY <= book.bottom;
    const inX = e.clientX >= left && e.clientX <= left + rw;
    if (!inY || (!sgl && !inX)) { requestClose(); return; }
    if (sgl && !inX) { if (e.clientX < left) prev(); else next(); return; }
    if (p === 0) { next(); return; }
    if (p === last) { prev(); return; }
    if ((e.clientX - left) / rw < 0.38) prev(); else next();
  };

  if (!open) return null;

  const last = maxPos(single);
  const shift = shiftAt(pos, single);
  const vis = new Set(visibleFaces(pos, single));
  const peek = pos === 0 && phase === 'open';
  const coarse = coarsePointer();
  // A block (page edges + shadow) sits under a stack only while a sheet rests on it.
  let restLeft = 0;
  let restRight = 0;
  for (let i = 0; i < N; i++) {
    if (turning[i]) continue;
    if (i < flipped) restLeft++; else restRight++;
  }
  const current = [...vis].map((k) => FACES[k].title).join(', ');

  return createPortal(
    <div
      ref={rootRef}
      className={[
        'ab',
        `ab--${phase}`,
        single ? 'ab--single' : 'ab--spread',
        peek ? 'ab--peek' : '',
        snapping ? 'is-snapping' : '',
      ].join(' ')}
      role="dialog"
      aria-modal="true"
      aria-label="About Ebin, a notebook"
      tabIndex={-1}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { down.current = null; }}
    >
      <div ref={backdropRef} className="ab-backdrop" aria-hidden="true" />

      <div className="ab-stage">
        <div ref={flyRef} className="ab-fly">
          <div ref={tiltRef} className="ab-tilt">
            <div
              className="ab-book"
              data-pos={pos}
              style={{ transform: `translateX(${shift}%)`, '--shift-dur': `${shiftDur}ms` }}
            >
              <div className={`ab-block ab-block--right ${restRight === 0 || flipped >= N - 1 ? 'is-board' : ''} ${restRight === 0 ? 'is-gone' : ''}`} />
              <div className={`ab-block ab-block--left ${flipped <= 1 || flipped === N ? 'is-board' : ''} ${restLeft === 0 ? 'is-gone' : ''}`} />
              {Array.from({ length: N }, (_, i) => {
                const t = turning[i];
                const isFlipped = i < flipped;
                const z = t ? (t.dir > 0 ? 100 + i : 100 + N - i) : isFlipped ? i + 1 : N - i;
                return (
                  <div
                    key={i}
                    className={`ab-sheet ${isFlipped ? 'is-flipped' : ''} ${t ? 'is-turning' : ''} ${i === 0 ? 'is-cover' : ''}`}
                    style={{ zIndex: z, '--dur': `${t ? t.dur : TURN}ms`, '--delay': `${t ? t.delay : 0}ms` }}
                  >
                    <Face k={2 * i} side="front" visible={vis.has(2 * i)} />
                    <Face k={2 * i + 1} side="back" visible={vis.has(2 * i + 1)} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="ab-toolbar" role="toolbar" aria-label="Notebook controls">
        <button type="button" className="ab-btn" onClick={prev} disabled={pos === 0} aria-label="Previous page">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6" /></svg>
        </button>
        <span className="ab-count" aria-live="polite">
          <span className="sr-only">{current}. </span>
          {pos === 0 ? 'cover' : pos === last ? 'back' : `${pos} / ${last - 1}`}
        </span>
        <button type="button" className="ab-btn" onClick={next} disabled={pos === last} aria-label="Next page">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6" /></svg>
        </button>
        <span className="ab-sep" aria-hidden="true" />
        <button type="button" className="ab-btn ab-btn--text" onClick={requestClose}>
          <kbd>esc</kbd> close
        </button>
      </div>

      <p className="ab-hint" aria-hidden="true">
        {single || coarse ? 'Tap the book and swipe to flip' : pos === 0 ? 'Click the cover to open · ← → to turn' : '← → to turn · click either page'}
      </p>
    </div>,
    document.body,
  );
}
