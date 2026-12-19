import { useEffect, useRef } from 'react';
import { reducedMotion } from '../lib/motion.jsx';

// 28x13 pixel bus. Each char maps to a colour in PALETTE ('.' is empty).
const BUS = [
  '............................',
  '..BBBBBBBBBBBBBBBBBBBBBBBB..',
  '.BBYYYYBBBBBBBBBBBBBBBBBBBB.',
  '.BWWWBWWWBWWWBWWWBWWWBWWWBB.',
  '.BWWWBWWWBWWWBWWWBWWWBWWWBBL',
  '.BWWWBWWWBWWWBWWWBWWWBWWWBBL',
  '.BBBBBBBBBBBBBBBBBBBBBBBBBB.',
  '.SSSSSSSSSSSSSSSSSSSSSSSSSS.',
  '.BBBBBBBBBBBBBBBBBBBBBBBBBB.',
  '.BBBBBDBBBBBBBBBBBBBBDBBBBBL',
  '..GGGBBBBBBBBBBBBBBBBGGG....',
  '..KKKK............KKKK......',
  '..KMMK............KMMK......',
];
const PALETTE_DAY = { B: '#2f5bea', Y: '#ffd23f', W: '#cfe6ff', S: '#ffffff', D: '#1d3fae', G: '#3b3b3b', K: '#1f1f1f', M: '#9a9a9a', L: '#fff3b0', R: '#ff4d4d' };
const PALETTE_NIGHT = { ...PALETTE_DAY, B: '#3d63e0', W: '#ffe9a3', S: '#c9d6ff', L: '#fffbe0' };

/** A pixel city bus that drives across the top of the hero every so often. */
export default function PixelBus() {
  const ref = useRef(null);

  useEffect(() => {
    if (reducedMotion()) return;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let raf = 0, start = 0, timer = 0, scale = 3, W = 0;
    const puffs = [];

    const resize = () => {
      scale = innerWidth < 760 ? 2 : 3;
      W = Math.ceil(innerWidth / scale);
      canvas.width = W;
      canvas.height = 34;
      canvas.style.width = `${W * scale}px`;
      canvas.style.height = `${34 * scale}px`;
    };

    const draw = (x, t, night) => {
      const pal = night ? PALETTE_NIGHT : PALETTE_DAY;
      const bob = Math.floor(t / 140) % 2; // suspension bounce
      const y0 = 14 + bob;
      BUS.forEach((row, ry) => {
        for (let rx = 0; rx < row.length; rx++) {
          const ch = row[rx];
          if (ch === '.') continue;
          // Wheels sit still while the body bobs; hub pixels blink to fake rotation.
          const wheel = ch === 'K' || ch === 'M';
          let c = pal[ch];
          if (ch === 'M' && Math.floor(t / 90) % 2) c = pal.K;
          ctx.fillStyle = c;
          ctx.fillRect(Math.round(x) - rx + 27, (wheel ? 14 : y0) + ry, 1, 1);
        }
      });
      // Headlight beam at night (bus drives right-to-left, so the front is on the left).
      if (night) {
        const g = ctx.createLinearGradient(Math.round(x), 0, Math.round(x) - 22, 0);
        g.addColorStop(0, 'rgba(255,243,176,.55)');
        g.addColorStop(1, 'rgba(255,243,176,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(Math.round(x), y0 + 4);
        ctx.lineTo(Math.round(x) - 22, y0 + 1);
        ctx.lineTo(Math.round(x) - 22, y0 + 10);
        ctx.lineTo(Math.round(x), y0 + 6);
        ctx.fill();
      }
    };

    const run = (t) => {
      if (!start) start = t;
      const dur = 4200 + W * 4;
      const k = (t - start) / dur;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const night = document.documentElement.dataset.theme === 'dark';
      const x = W + 30 - k * (W + 70);

      // Exhaust puffs trail from the back.
      if (Math.random() < 0.18) puffs.push({ x: x + 28, y: 24 + Math.random() * 2, r: 1, a: 0.5 });
      for (const p of puffs) {
        p.x += 0.35; p.y -= 0.12; p.r += 0.05; p.a -= 0.012;
        if (p.a <= 0) continue;
        ctx.fillStyle = night ? `rgba(180,190,220,${p.a})` : `rgba(140,150,160,${p.a})`;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.ceil(p.r), Math.ceil(p.r));
      }
      while (puffs.length && puffs[0].a <= 0) puffs.shift();

      draw(x, t, night);

      const r = canvas.getBoundingClientRect();
      dispatchEvent(new CustomEvent('eb:bus', { detail: { x: r.left + (x + 14) * scale, y: r.top + 20 * scale } }));

      if (k < 1) raf = requestAnimationFrame(run);
      else { ctx.clearRect(0, 0, canvas.width, canvas.height); start = 0; puffs.length = 0; schedule(innerWidth < 760 ? 7000 : 11000); }
    };

    const schedule = (ms) => {
      timer = setTimeout(() => {
        // Only drive while the hero is on screen and the tab is visible.
        if (document.hidden || scrollY > 500) { schedule(1500); return; }
        raf = requestAnimationFrame(run);
      }, ms);
    };

    resize();
    addEventListener('resize', resize);
    schedule(1600);
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); removeEventListener('resize', resize); };
  }, []);

  return <canvas ref={ref} className="pixel-bus" aria-hidden="true" />;
}
