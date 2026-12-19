import { useEffect, useRef } from 'react';
import { reducedMotion } from '../lib/motion.jsx';
import { blip, noise, sfx } from '../lib/sound.js';

/*
 * A pixel-art cast that takes turns crossing the top of the hero:
 * a BMTC bus, a Namma Metro train, an auto-rickshaw, a cow, a chef robot,
 * a data packet chased by its ACK, and a kite by day / a satellite by night.
 * Each one can be clicked (or tapped) and reacts with its own sound and a hop.
 *
 * Sprites are character maps; '.' is transparent and every other char is a
 * colour key in PALETTE. All of them face left, the direction they travel.
 */

const H = 34; // logical canvas height in pixels

const PALETTE = {
  day: {
    B: '#2f5bea', b: '#1d3fae', Y: '#ffd23f', y: '#e8b923', W: '#cfe6ff', S: '#ffffff', G: '#2fa84f',
    g: '#23843d', K: '#1f1f1f', M: '#9a9a9a', L: '#fff3b0', w: '#f6f4ee', N: '#8a5a3b', P: '#f2a7b6',
    H: '#efe3c2', C: '#ffffff', s: '#c9ced8', E: '#0b1b4d', Q: '#5bc0ff', R: '#e0565b', O: '#3a3a3a',
  },
  night: {
    B: '#3d63e0', b: '#2a48b0', Y: '#f0c93a', y: '#d4ab1f', W: '#ffe9a3', S: '#c9d6ff', G: '#2a9447',
    g: '#1f7536', K: '#141414', M: '#8a8a8a', L: '#fffbe0', w: '#dcdad2', N: '#6e4a31', P: '#d991a0',
    H: '#d8cdb0', C: '#e9ecf5', s: '#aab0bd', E: '#0b1b4d', Q: '#8fd8ff', R: '#ff6b6b', O: '#2c2c2c',
  },
};

// Built facing right, so it's drawn mirrored.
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
  '.BBBBBbBBBBBBBBBBBBBBbBBBBBL',
  '..OOOBBBBBBBBBBBBBBBBOOO....',
  '..KKKK............KKKK......',
  '..KMMK............KMMK......',
];

const AUTO = [
  '.....YYYYYYYYYY...',
  '....YYYYYYYYYYYY..',
  '....YK.WWWK...KY..',
  '...YK..WWWK...KY..',
  '..YK...WWWK...KY..',
  '.GGGGGGGGGGGGGGGG.',
  'LGGGGGGGGGGGGGGGGG',
  '.GGGGGGGGGGGGGGGGG',
  '.GGggGGGGGGGGggGGG',
  '..KMMK.......KMMK.',
  '..KKKK.......KKKK.',
];

const COW_BODY = [
  '..H..H................',
  '..wwww................',
  '.wKwww................',
  'Pwwwwwwwwwwwwwwwwwww..',
  'PPwwwwNNwwwwwwNNwwwww.',
  '..wwwwNNNwwwwwNNNwwww.',
  '...wwwwwwwwwwwwwwwwww.',
  '....wwwwwwwwwwwwwwww.N',
];
const COW_LEGS = [
  ['....w.w.......w.w.....', '....w.w.......w.w.....', '....K.K.......K.K.....'],
  ['...w...w.....w...w....', '...w...w.....w...w....', '...K...K.....K...K....'],
];

const CHEF_TOP = [
  '.....CCCCCC....',
  '....CCCCCCCC...',
  '.....CCCCCC....',
  '....ssssssss...',
  '....sQQQQQQs...',
  '....sQEQQEQs...',
  '....sQQQQQQs...',
  '....ssssssss...',
  '......ssss.....',
  'OOOOOssssssss..',
  '.OOOKssssssss..',
  '......ssssssss.',
  '......ssssssss.',
];
const CHEF_LEGS = [
  ['......s....s...', '......K....K...'],
  ['.....s......s..', '.....K......K..'],
];

const KITE = [
  '....R....',
  '...RRR...',
  '..RRYRR..',
  '.RRYYYRR.',
  'RRYYYYYRR',
  '.RRYYYRR.',
  '..RRYRR..',
  '...RRR...',
  '....R....',
];

const SAT = [
  'QQQ.....QQQ',
  'QQQ.sss.QQQ',
  'QQQssssSQQQ',
  'QQQ.sss.QQQ',
  'QQQ.....QQQ',
];

function drawMap(ctx, rows, x, y, pal, flip = false) {
  const w = rows[0].length;
  for (let ry = 0; ry < rows.length; ry++) {
    const row = rows[ry];
    for (let rx = 0; rx < w; rx++) {
      const ch = row[rx];
      if (ch === '.' || ch === ' ') continue;
      ctx.fillStyle = pal[ch] || '#f0f';
      ctx.fillRect(Math.round(x) + (flip ? w - 1 - rx : rx), Math.round(y) + ry, 1, 1);
    }
  }
}

const px = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };

/* ---------- The cast ---------- */
// Each actor: width, speed (px per ms, logical), label for the cursor, a draw() and a poke() reaction.

const CAST = {
  bus: {
    w: 28, h: 13, speed: 0.045, label: 'Honk!',
    draw(ctx, a, t, pal, night) {
      const y = 14 + (Math.floor(t / 140) % 2) + a.hop;
      drawMap(ctx, BUS.slice(0, 11), a.x, y, pal, true);
      drawMap(ctx, BUS.slice(11), a.x, 25, pal, true);
      if (Math.floor(t / 90) % 2) { px(ctx, pal.K, a.x + 7, 26, 2, 1); px(ctx, pal.K, a.x + 23, 26, 2, 1); }
      if (night) headlight(ctx, a.x, y + 5);
      exhaust(ctx, a, a.x + 28, 24, night);
    },
    poke() { blip([{ f: 330, t: 0, d: 0.16, type: 'square', v: 0.7 }, { f: 415, t: 0, d: 0.16, type: 'square', v: 0.5 }, { f: 330, t: 0.2, d: 0.22, type: 'square', v: 0.7 }, { f: 415, t: 0.2, d: 0.22, type: 'square', v: 0.5 }], 0.03); },
  },

  auto: {
    w: 18, h: 11, speed: 0.085, label: 'Meep meep',
    draw(ctx, a, t, pal, night) {
      const jitter = Math.floor(t / 70) % 2;
      drawMap(ctx, AUTO.slice(0, 9), a.x, 16 + jitter + a.hop, pal);
      drawMap(ctx, AUTO.slice(9), a.x, 25, pal);
      if (Math.floor(t / 60) % 2) { px(ctx, pal.K, a.x + 3, 25, 2, 1); px(ctx, pal.K, a.x + 14, 25, 2, 1); }
      if (night) headlight(ctx, a.x, 22 + jitter);
      exhaust(ctx, a, a.x + 18, 24, night);
      // speed lines
      for (let i = 0; i < 3; i++) px(ctx, night ? 'rgba(200,210,240,.35)' : 'rgba(120,130,140,.35)', a.x + 22 + i * 5 + (Math.floor(t / 50) % 3), 18 + i * 3, 3, 1);
    },
    poke() { blip([{ f: 1046, t: 0, d: 0.07, type: 'square', v: 0.6 }, { f: 1046, t: 0.11, d: 0.09, type: 'square', v: 0.6 }], 0.03); },
  },

  cow: {
    w: 22, h: 11, speed: 0.018, label: 'Moo',
    draw(ctx, a, t, pal) {
      const step = Math.floor(t / 320) % 2;
      const bob = step;
      drawMap(ctx, COW_BODY, a.x, 15 + bob + a.hop, pal);
      drawMap(ctx, COW_LEGS[step], a.x, 23, pal);
      // tail swish
      px(ctx, pal.N, a.x + 21, 22 + (Math.floor(t / 400) % 2), 1, 2);
    },
    poke() { blip([{ f: 150, to: 110, t: 0, d: 0.55, type: 'sawtooth', v: 0.8 }, { f: 75, to: 56, t: 0, d: 0.55, type: 'triangle', v: 0.6 }], 0.035); },
  },

  chef: {
    w: 15, h: 15, speed: 0.03, label: 'Hungry?',
    draw(ctx, a, t, pal, night) {
      const step = Math.floor(t / 220) % 2;
      drawMap(ctx, CHEF_TOP, a.x, 11 + step + a.hop, pal);
      drawMap(ctx, CHEF_LEGS[step], a.x, 24 + step, pal);
      // blink
      if (Math.floor(t / 1800) % 6 === 0 && (t % 1800) < 150) px(ctx, pal.Q, a.x + 6, 16 + step + a.hop, 4, 1);
      // steam from the pan
      for (let i = 0; i < 3; i++) {
        const k = ((t / 900) + i / 3) % 1;
        const sx = a.x + 1 + i * 1.5 + Math.sin((t / 200) + i) * 1.2;
        const sy = 19 - k * 10;
        px(ctx, night ? `rgba(230,235,255,${0.55 * (1 - k)})` : `rgba(160,170,185,${0.6 * (1 - k)})`, sx, sy, 1, 2);
      }
    },
    poke() { sfx.chirp(); },
  },

  metro: {
    w: 108, h: 11, speed: 0.07, label: 'Ding dong',
    draw(ctx, a, t, pal, night) {
      const purple = night ? '#9b5de5' : '#8a3fd1';
      const dark = night ? '#6c3aa8' : '#6a2fa6';
      const win = night ? '#ffe9a3' : '#e6dcff';
      const y = 13 + a.hop;
      // Elevated track across the width while the train passes.
      const fade = Math.min(1, a.k * 6, (1 - a.k) * 6);
      ctx.globalAlpha = fade;
      px(ctx, night ? '#2b3350' : '#b9c2d0', 0, 25, a.W, 2);
      for (let p = (a.W % 48) / 2; p < a.W; p += 48) px(ctx, night ? '#232a42' : '#c9d0db', p, 27, 3, 7);
      ctx.globalAlpha = 1;
      for (let c = 0; c < 3; c++) {
        const cx = a.x + c * 36;
        px(ctx, pal.s, cx + 1, y, 33, 1);
        px(ctx, purple, cx, y + 1, 35, 9);
        px(ctx, dark, cx, y + 8, 35, 2);
        for (let wx = cx + 3; wx < cx + 33; wx += 5) px(ctx, win, wx, y + 3, 3, 3);
        px(ctx, pal.Y, cx, y + 7, 35, 1);
        px(ctx, pal.K, cx + 4, y + 10, 4, 1); px(ctx, pal.K, cx + 27, y + 10, 4, 1);
      }
      // nose
      px(ctx, purple, a.x - 2, y + 3, 2, 7);
      px(ctx, pal.L, a.x - 2, y + 6, 1, 2);
      if (night) headlight(ctx, a.x - 2, y + 6);
    },
    poke() { blip([{ f: 659, t: 0, d: 0.35, type: 'sine' }, { f: 523, t: 0.32, d: 0.5, type: 'sine' }], 0.05); },
  },

  packet: {
    w: 46, h: 8, speed: 0.11, label: '200 OK',
    draw(ctx, a, t, pal, night) {
      const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#2f5bea';
      const live = getComputedStyle(document.documentElement).getPropertyValue('--live').trim() || '#16a34a';
      const wave = (x) => Math.sin((x + t * 0.05) / 9) * 3;
      const y = 15 + wave(a.x) + a.hop;
      // trail
      for (let i = 1; i < 10; i++) px(ctx, accent, a.x + 9 + i * 3, 18 + wave(a.x + i * 3), 1, 1);
      // envelope
      px(ctx, pal.S, a.x, y, 9, 7);
      px(ctx, accent, a.x, y, 9, 1); px(ctx, accent, a.x, y + 6, 9, 1); px(ctx, accent, a.x, y, 1, 7); px(ctx, accent, a.x + 8, y, 1, 7);
      for (let i = 0; i < 4; i++) { px(ctx, accent, a.x + 1 + i, y + 1 + i, 1, 1); px(ctx, accent, a.x + 7 - i, y + 1 + i, 1, 1); }
      // the ACK chasing it
      const ax = a.x + 38;
      const ay = 16 + wave(ax);
      px(ctx, live, ax, ay, 6, 5);
      px(ctx, pal.S, ax + 1, ay + 2, 4, 1);
    },
    poke() { blip([{ f: 1568, t: 0, d: 0.05, type: 'square', v: 0.5 }, { f: 2093, t: 0.05, d: 0.08, type: 'square', v: 0.5 }], 0.025); },
  },

  kite: {
    w: 9, h: 9, speed: 0.022, label: 'Whoosh', dayOnly: true,
    draw(ctx, a, t, pal) {
      const y = 6 + Math.sin(t / 500) * 3 + a.hop;
      const x = a.x + Math.sin(t / 700) * 2;
      drawMap(ctx, KITE, x, y, pal);
      // tail bows
      for (let i = 0; i < 4; i++) px(ctx, i % 2 ? pal.Y : pal.R, x + 4 + Math.sin(t / 180 + i) * 1.5, y + 10 + i * 2, 1, 1);
      // string trailing down and back
      ctx.strokeStyle = 'rgba(80,80,80,.45)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 8);
      ctx.quadraticCurveTo(x + 30, y + 20, x + 60, H);
      ctx.stroke();
    },
    poke() { noise(0.5, 0.03, 400, 2600); },
  },

  satellite: {
    w: 11, h: 5, speed: 0.016, label: 'Beep', nightOnly: true,
    draw(ctx, a, t, pal) {
      const y = 7 + a.hop;
      drawMap(ctx, SAT, a.x, y, pal);
      if (Math.floor(t / 600) % 2) px(ctx, pal.R, a.x + 5, y - 1, 1, 1);
    },
    poke() { blip([{ f: 1760, t: 0, d: 0.06, type: 'sine' }, { f: 1760, t: 0.18, d: 0.06, type: 'sine' }, { f: 2349, t: 0.36, d: 0.12, type: 'sine' }], 0.04); },
  },
};

function headlight(ctx, x, y) {
  const g = ctx.createLinearGradient(x, 0, x - 22, 0);
  g.addColorStop(0, 'rgba(255,243,176,.55)');
  g.addColorStop(1, 'rgba(255,243,176,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x, y - 1);
  ctx.lineTo(x - 22, y - 4);
  ctx.lineTo(x - 22, y + 5);
  ctx.lineTo(x, y + 2);
  ctx.fill();
}

function exhaust(ctx, a, x, y, night) {
  if (Math.random() < 0.18) a.puffs.push({ x, y: y + Math.random() * 2, r: 1, al: 0.5 });
  for (const p of a.puffs) {
    p.x += 0.35; p.y -= 0.12; p.r += 0.05; p.al -= 0.012;
    if (p.al <= 0) continue;
    ctx.fillStyle = night ? `rgba(180,190,220,${p.al})` : `rgba(140,150,160,${p.al})`;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.ceil(p.r), Math.ceil(p.r));
  }
  while (a.puffs.length && a.puffs[0].al <= 0) a.puffs.shift();
}

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export default function PixelParade() {
  const ref = useRef(null);

  useEffect(() => {
    if (reducedMotion()) return;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let scale = 3, W = 0, raf = 0, timer = 0, actor = null, queue = [];

    const resize = () => {
      scale = innerWidth < 760 ? 2 : 3;
      W = Math.ceil(innerWidth / scale);
      canvas.width = W;
      canvas.height = H;
      canvas.style.width = `${W * scale}px`;
      canvas.style.height = `${H * scale}px`;
    };

    const nextName = () => {
      const night = document.documentElement.dataset.theme === 'dark';
      for (let tries = 0; tries < 20; tries++) {
        if (!queue.length) queue = shuffle(Object.keys(CAST).filter((n) => n !== 'bus')).concat('bus');
        const n = queue.shift();
        const c = CAST[n];
        if ((c.dayOnly && night) || (c.nightOnly && !night)) continue;
        return n;
      }
      return 'bus';
    };

    const start = (name, k0 = 0) => {
      const c = CAST[name];
      actor = { name, c, start: 0, k0, x: W + 10, k: 0, hop: 0, vy: 0, puffs: [], W };
      raf = requestAnimationFrame(run);
    };

    const run = (t) => {
      const a = actor;
      const travel = W + a.c.w + 40;
      const dur = travel / a.c.speed;
      if (!a.start) a.start = t - a.k0 * dur;
      a.k = (t - a.start) / dur;
      a.x = W + 10 - a.k * travel;
      a.W = W;
      // little hop physics when poked
      if (a.hop < 0 || a.vy) { a.vy += 0.35; a.hop = Math.min(0, a.hop + a.vy); if (a.hop === 0) a.vy = 0; }

      ctx.clearRect(0, 0, W, H);
      const night = document.documentElement.dataset.theme === 'dark';
      a.c.draw(ctx, a, t, night ? PALETTE.night : PALETTE.day, night);

      const r = canvas.getBoundingClientRect();
      dispatchEvent(new CustomEvent('eb:actor', { detail: { x: r.left + (a.x + a.c.w / 2) * scale, y: r.top + 20 * scale } }));

      if (a.k < 1) raf = requestAnimationFrame(run);
      else {
        ctx.clearRect(0, 0, W, H);
        actor = null;
        canvas.style.pointerEvents = 'none';
        schedule(innerWidth < 760 ? 5000 : 7000 + Math.random() * 3000);
      }
    };

    const schedule = (ms) => {
      timer = setTimeout(() => {
        if (document.hidden || scrollY > 500 || document.documentElement.classList.contains('bp-playing')) { schedule(1500); return; }
        start(nextName());
      }, ms);
    };

    // Hovering an actor turns the canvas clickable and gives the cursor a label.
    const hit = (cx, cy) => {
      if (!actor) return false;
      const r = canvas.getBoundingClientRect();
      const lx = (cx - r.left) / scale;
      const ly = (cy - r.top) / scale;
      return lx >= actor.x - 4 && lx <= actor.x + actor.c.w + 4 && ly >= 2 && ly <= H;
    };
    const onMove = (e) => {
      const on = hit(e.clientX, e.clientY);
      canvas.style.pointerEvents = on ? 'auto' : 'none';
      if (on) canvas.dataset.cursor = actor.c.label;
    };
    const onPoke = (e) => {
      if (!hit(e.clientX, e.clientY)) return;
      actor.c.poke();
      actor.vy = -2.4;
      actor.hop = -0.01;
    };

    resize();
    addEventListener('resize', resize);
    addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerdown', onPoke);
    // Dev-only: put any actor on screen for screenshots, e.g. __parade('cow', 0.5).
    if (import.meta.env.DEV) window.__parade = (n, k0) => { cancelAnimationFrame(raf); clearTimeout(timer); start(n, k0); };
    // First visit starts with the bus; after that the cast takes turns.
    timer = setTimeout(() => start('bus'), 1600);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      removeEventListener('resize', resize);
      removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onPoke);
    };
  }, []);

  return <canvas ref={ref} className="pixel-bus" aria-hidden="true" />;
}
