import { useEffect, useRef } from 'react';
import { coarsePointer, reducedMotion } from '../lib/motion.jsx';
import { blip, sfx } from '../lib/sound.js';
import { PALETTE, drawMap, px } from './pixel/sprites.js';

/*
 * Pixel life in the empty side margins on wide screens. It only ever draws
 * outside the content frame, so it never covers text:
 *  - a little robot rappelling down the left guide line as you scroll (a scroll meter)
 *  - a pigeon perched on the right guide line that flies off when the cursor gets close
 *  - butterflies by day, fireflies by night, that drift and scatter from the cursor
 */

const S = 3; // pixel scale

const CLIMBER = [
  '..s.s..',
  '..s.s..',
  'sssssss',
  'sQQQQQs',
  'sQEQEQs',
  'sQQQQQs',
  'sssssss',
];
const CLIMBER_WAVE = [
  '..s....s',
  '..s...s.',
  'sssssss.',
  'sQQQQQs.',
  'sQEQEQs.',
  'sQQQQQs.',
  'sssssss.',
];
const CLIMBER_LEGS = [
  ['.s...s.', '.K...K.'],
  ['..s.s..', '..K.K..'],
];

const PIGEON = [
  '.AA....',
  'AKAA...',
  '.AAAAA.',
  '.AAaAAA',
  '..AAAA.',
  '..o.o..',
];
const PIGEON_PECK = [
  '.......',
  '..AA...',
  '.AKAAA.',
  '.AAaAAA',
  '..AAAA.',
  '..o.o..',
];

const BUTTERFLY_COLOURS = ['#f97316', '#3b82f6', '#ec4899', '#eab308', '#8b5cf6'];

function frameBounds() {
  const W = innerWidth;
  const home = document.querySelector('.home__frame');
  let left, right;
  if (home) {
    const r = home.getBoundingClientRect();
    left = r.left; right = r.right;
  } else {
    // Case and archive pages: media breaks out to ~1040px around the centre.
    left = W / 2 - 540; right = W / 2 + 540;
  }
  // Things that live in the margins and must stay clear.
  const avoid = [...document.querySelectorAll('.index, .toc')]
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0);
  return { left, right, avoid };
}

export default function GutterLife() {
  const ref = useRef(null);

  useEffect(() => {
    const desktop = matchMedia('(min-width: 1100px)');
    if (reducedMotion() || coarsePointer()) return;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const root = document.documentElement;

    let W = 0, Hh = 0, raf = 0, last = 0, tick = 0, bounds = frameBounds();
    let mouse = { x: -999, y: -999 };
    let lastScroll = 0, scrollAt = 0, progress = 0;

    const climber = { y: 30, spin: 0, waveAt: 0 };
    const pigeon = { state: 'gone', x: 0, y: 0, vx: 0, vy: 0, at: performance.now() + 4000, perchY: 0, peck: 0 };
    let bugs = [];

    const zones = () => {
      const z = [];
      const l = bounds.left / S, r = bounds.right / S;
      if (l > 26) z.push({ x0: 6, x1: l - 8 });
      if (W - r > 26) z.push({ x0: r + 8, x1: W - 6 });
      return z;
    };
    const blocked = (x, y) => bounds.avoid.some((r) => x * S > r.left - 30 && x * S < r.right + 30 && y * S > r.top - 30 && y * S < r.bottom + 30);

    const spawnBugs = () => {
      const zs = zones();
      bugs = [];
      if (!zs.length) return;
      for (let i = 0; i < 7; i++) {
        const z = zs[i % zs.length];
        bugs.push({
          x: z.x0 + Math.random() * (z.x1 - z.x0),
          y: 40 + Math.random() * (Hh - 90),
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          z,
          c: BUTTERFLY_COLOURS[i % BUTTERFLY_COLOURS.length],
          ph: Math.random() * 6.28,
        });
      }
    };

    const resize = () => {
      W = Math.ceil(innerWidth / S);
      Hh = Math.ceil(innerHeight / S);
      canvas.width = W; canvas.height = Hh;
      canvas.style.width = `${W * S}px`; canvas.style.height = `${Hh * S}px`;
      bounds = frameBounds();
      spawnBugs();
    };

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      progress = max > 0 ? scrollY / max : 0;
      if (Math.abs(scrollY - lastScroll) > 2) scrollAt = performance.now();
      lastScroll = scrollY;
      bounds = frameBounds();
    };

    const pigeonX = () => bounds.right / S - 3;

    // ---- hit testing so the critters can be hovered and clicked ----
    const climberBox = () => ({ x: bounds.left / S - 3.5, y: climber.y, w: 8, h: 10 });
    const pigeonBox = () => ({ x: pigeon.x - 1, y: pigeon.y - 1, w: 9, h: 8 });
    const inBox = (b, x, y) => x >= b.x - 2 && x <= b.x + b.w + 2 && y >= b.y - 2 && y <= b.y + b.h + 2;
    const showClimber = () => bounds.left / S > 14;

    const onMove = (e) => {
      mouse = { x: e.clientX / S, y: e.clientY / S };
      let label = null;
      if (showClimber() && inBox(climberBox(), mouse.x, mouse.y)) label = 'Just hanging';
      else if (pigeon.state === 'perched' && inBox(pigeonBox(), mouse.x, mouse.y)) label = 'Coo';
      canvas.style.pointerEvents = label ? 'auto' : 'none';
      if (label) canvas.dataset.cursor = label;
      // Get close to the pigeon and it takes off.
      if (pigeon.state === 'perched' && Math.hypot(mouse.x - pigeon.x, mouse.y - pigeon.y) < 26 && !label) flyOff();
    };
    const onDown = (e) => {
      const x = e.clientX / S, y = e.clientY / S;
      if (showClimber() && inBox(climberBox(), x, y)) { climber.spin = 1; sfx.chirp(); }
      else if (pigeon.state === 'perched' && inBox(pigeonBox(), x, y)) flyOff(true);
    };
    const flyOff = (coo) => {
      if (coo) blip([{ f: 420, to: 360, t: 0, d: 0.18, type: 'sine' }, { f: 400, to: 330, t: 0.22, d: 0.22, type: 'sine' }], 0.04);
      else blip([{ f: 900, to: 1400, t: 0, d: 0.06, type: 'triangle', v: 0.5 }], 0.02);
      pigeon.state = 'flying';
      pigeon.vx = 1.1 + Math.random() * 0.6;
      pigeon.vy = -1.4;
    };

    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden || !desktop.matches || root.classList.contains('overlay-open')) { ctx.clearRect(0, 0, W, Hh); return; }
      if (t - last < 33) return;
      last = t;
      // Pages change under this canvas (it lives in the shell), so keep re-measuring the margins.
      if (++tick % 15 === 0) {
        const before = zones().map((z) => Math.round(z.x0 + z.x1)).join();
        bounds = frameBounds();
        if (zones().map((z) => Math.round(z.x0 + z.x1)).join() !== before) spawnBugs();
      }
      ctx.clearRect(0, 0, W, Hh);
      const night = root.dataset.theme === 'dark';
      const pal = night ? PALETTE.night : PALETTE.day;

      // ---- butterflies / fireflies ----
      for (const b of bugs) {
        const dx = b.x - mouse.x, dy = b.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 24) { b.vx += (dx / d) * 0.35; b.vy += (dy / d) * 0.35; }
        b.ph += 0.05;
        b.vx += Math.sin(b.ph * 0.7 + b.y * 0.05) * 0.02 + (Math.random() - 0.5) * 0.04;
        b.vy += Math.cos(b.ph * 0.5 + b.x * 0.05) * 0.02 + (Math.random() - 0.5) * 0.04;
        const sp = Math.hypot(b.vx, b.vy), max = d < 24 ? 1.6 : 0.45;
        if (sp > max) { b.vx *= max / sp; b.vy *= max / sp; }
        b.x += b.vx; b.y += b.vy;
        if (b.x < b.z.x0) { b.x = b.z.x0; b.vx = Math.abs(b.vx); }
        if (b.x > b.z.x1) { b.x = b.z.x1; b.vx = -Math.abs(b.vx); }
        if (b.y < 30) { b.y = 30; b.vy = Math.abs(b.vy); }
        if (b.y > Hh - 40) { b.y = Hh - 40; b.vy = -Math.abs(b.vy); }
        if (blocked(b.x, b.y)) continue;
        if (night) {
          const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(b.ph * 1.6));
          const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 5);
          g.addColorStop(0, `rgba(220,255,140,${0.55 * a})`);
          g.addColorStop(1, 'rgba(220,255,140,0)');
          ctx.fillStyle = g;
          ctx.fillRect(b.x - 5, b.y - 5, 10, 10);
          px(ctx, `rgba(240,255,190,${a})`, b.x, b.y);
        } else {
          const open = Math.floor(b.ph * 3) % 2;
          px(ctx, '#3a3a3a', b.x, b.y - 1, 1, 3);
          if (open) {
            px(ctx, b.c, b.x - 3, b.y - 2, 3, 2); px(ctx, b.c, b.x + 1, b.y - 2, 3, 2);
            px(ctx, b.c, b.x - 2, b.y, 2, 1); px(ctx, b.c, b.x + 1, b.y, 2, 1);
          } else {
            px(ctx, b.c, b.x - 1, b.y - 2, 1, 3); px(ctx, b.c, b.x + 1, b.y - 2, 1, 3);
          }
        }
      }

      // ---- the rappelling robot on the left guide line ----
      if (showClimber()) {
        const target = 26 + progress * (Hh - 70);
        climber.y += (target - climber.y) * 0.12;
        const cx = Math.round(bounds.left / S) - 3;
        const moving = t - scrollAt < 220;
        // rope
        ctx.fillStyle = night ? 'rgba(220,225,240,.45)' : 'rgba(90,90,90,.45)';
        ctx.fillRect(cx + 3, 0, 1, Math.round(climber.y));
        let waving = false;
        if (!moving && t - scrollAt > 1600) {
          if (!climber.waveAt) climber.waveAt = t;
          waving = Math.floor((t - climber.waveAt) / 260) % 6 < 3 && (t - climber.waveAt) % 4200 < 1600;
        } else climber.waveAt = 0;
        ctx.save();
        if (climber.spin > 0) {
          climber.spin -= 0.06;
          ctx.translate(cx + 3.5, climber.y + 5);
          ctx.rotate((1 - climber.spin) * Math.PI * 2);
          ctx.translate(-(cx + 3.5), -(climber.y + 5));
        }
        drawMap(ctx, waving && Math.floor(t / 200) % 2 ? CLIMBER_WAVE : CLIMBER, cx, climber.y, pal);
        drawMap(ctx, CLIMBER_LEGS[moving ? Math.floor(t / 120) % 2 : 0], cx, climber.y + 7, pal);
        ctx.restore();
      }

      // ---- the pigeon on the right guide line ----
      if (pigeon.state === 'gone' && t > pigeon.at) {
        pigeon.state = 'landing';
        pigeon.perchY = 50 + Math.random() * (Hh - 130);
        pigeon.x = W + 8; pigeon.y = pigeon.perchY - 50;
      }
      if (pigeon.state === 'landing') {
        const tx = pigeonX(), ty = pigeon.perchY;
        pigeon.x += (tx - pigeon.x) * 0.06; pigeon.y += (ty - pigeon.y) * 0.06;
        if (Math.hypot(tx - pigeon.x, ty - pigeon.y) < 0.6) { pigeon.state = 'perched'; pigeon.x = tx; pigeon.y = ty; }
      }
      if (pigeon.state === 'perched') { pigeon.x = pigeonX(); if (Math.random() < 0.01) pigeon.peck = t; }
      if (pigeon.state === 'flying') {
        pigeon.x += pigeon.vx; pigeon.y += pigeon.vy; pigeon.vy -= 0.02;
        if (pigeon.y < -20 || pigeon.x > W + 20) { pigeon.state = 'gone'; pigeon.at = t + 12000 + Math.random() * 10000; }
      }
      if (pigeon.state !== 'gone' && !blocked(pigeon.x, pigeon.y)) {
        const flapping = pigeon.state !== 'perched';
        const pecking = t - pigeon.peck < 300;
        // Faces left when landing or perched, right when flying away.
        drawMap(ctx, pecking ? PIGEON_PECK : PIGEON, pigeon.x, pigeon.y, pal, pigeon.state === 'flying');
        if (flapping) {
          const up = Math.floor(t / 90) % 2;
          px(ctx, pal.a, pigeon.x + 2, pigeon.y + (up ? -2 : 3), 4, 1);
          px(ctx, pal.A, pigeon.x + 3, pigeon.y + (up ? -1 : 4), 3, 1);
        }
      }
    };

    resize();
    onScroll();
    addEventListener('resize', resize);
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerdown', onDown);
    // Layout settles after fonts and lazy pages load; re-measure a couple of times.
    const t1 = setTimeout(resize, 600);
    const t2 = setTimeout(resize, 2000);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1); clearTimeout(t2);
      removeEventListener('resize', resize);
      removeEventListener('scroll', onScroll);
      removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
    };
  }, []);

  return <canvas ref={ref} className="gutter-life" aria-hidden="true" />;
}
