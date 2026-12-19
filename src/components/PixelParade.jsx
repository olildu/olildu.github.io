import { useEffect, useRef } from 'react';
import { reducedMotion } from '../lib/motion.jsx';
import { CAST, H, PALETTE, shuffle } from './pixel/sprites.js';

/*
 * A pixel-art cast that takes turns crossing the top of the hero:
 * a BMTC bus, a Namma Metro train, an auto-rickshaw, a cow, a chef robot,
 * a data packet chased by its ACK, and a kite by day / a satellite by night.
 * Each one can be clicked (or tapped) and reacts with its own sound and a hop.
 *
 * Sprites are character maps; '.' is transparent and every other char is a
 * colour key in PALETTE. All of them face left, the direction they travel.
 */

const ROAD_CAST = ['bus', 'auto', 'cyclist', 'walker', 'cow', 'chef'];

/**
 * variant 'sky': the strip across the top of the hero, one actor at a time, leftwards.
 * variant 'road': traffic on the road behind the footer, either direction, only while visible.
 */
export default function PixelParade({ variant = 'sky' }) {
  const ref = useRef(null);
  const road = variant === 'road';

  useEffect(() => {
    if (reducedMotion()) return;
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let scale = 3, W = 0, raf = 0, timer = 0, actor = null, queue = [], visible = !road;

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
        if (!queue.length) {
          queue = road ? shuffle(ROAD_CAST) : shuffle(Object.keys(CAST).filter((n) => n !== 'bus' && !CAST[n].roadOnly)).concat('bus');
        }
        const n = queue.shift();
        const c = CAST[n];
        if ((c.dayOnly && night) || (c.nightOnly && !night)) continue;
        return n;
      }
      return 'bus';
    };

    const start = (name, k0 = 0) => {
      const c = CAST[name];
      // On the road, half the traffic drives the other way (drawn mirrored).
      const flip = road && Math.random() < 0.5;
      actor = { name, c, start: 0, k0, x: W + 10, k: 0, hop: 0, vy: 0, dogHop: 0, dogVy: 0, puffs: [], W, flip };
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
      if (a.dogHop < 0 || a.dogVy) { a.dogVy += 0.4; a.dogHop = Math.min(0, a.dogHop + a.dogVy); if (a.dogHop === 0) a.dogVy = 0; }

      ctx.clearRect(0, 0, W, H);
      const night = document.documentElement.dataset.theme === 'dark';
      ctx.save();
      if (a.flip) { ctx.translate(W, 0); ctx.scale(-1, 1); }
      a.c.draw(ctx, a, t, night ? PALETTE.night : PALETTE.day, night);
      ctx.restore();

      if (!road) {
        const r = canvas.getBoundingClientRect();
        dispatchEvent(new CustomEvent('eb:actor', { detail: { x: r.left + (a.x + a.c.w / 2) * scale, y: r.top + 20 * scale } }));
      }

      if (a.k < 1) raf = requestAnimationFrame(run);
      else {
        ctx.clearRect(0, 0, W, H);
        actor = null;
        canvas.style.pointerEvents = 'none';
        schedule(road ? 2500 + Math.random() * 3000 : innerWidth < 760 ? 5000 : 7000 + Math.random() * 3000);
      }
    };

    const schedule = (ms) => {
      timer = setTimeout(() => {
        const idle = road ? !visible : scrollY > 500 || document.documentElement.classList.contains('bp-playing');
        if (document.hidden || idle) { schedule(1500); return; }
        start(nextName());
      }, ms);
    };

    // Hovering an actor turns the canvas clickable and gives the cursor a label.
    const hit = (cx, cy) => {
      if (!actor) return false;
      const r = canvas.getBoundingClientRect();
      let lx = (cx - r.left) / scale;
      const ly = (cy - r.top) / scale;
      if (actor.flip) lx = W - lx;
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
      actor.dogVy = -2.8;
      actor.dogHop = -0.01;
    };

    resize();
    addEventListener('resize', resize);
    addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerdown', onPoke);
    let io;
    if (road) {
      io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.2 });
      io.observe(canvas);
    }
    // Dev-only: put any actor on screen for screenshots, e.g. __parade('cow', 0.5) or __road('walker', 0.4, true).
    if (import.meta.env.DEV) {
      window[road ? '__road' : '__parade'] = (n, k0, flip) => {
        cancelAnimationFrame(raf); clearTimeout(timer); start(n, k0);
        if (flip !== undefined) actor.flip = flip;
      };
    }
    // The sky opens with the bus; after that the cast takes turns.
    timer = road ? setTimeout(() => schedule(0), 800) : setTimeout(() => start('bus'), 1600);
    return () => {
      io?.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      removeEventListener('resize', resize);
      removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onPoke);
    };
  }, [road]);

  return <canvas ref={ref} className={road ? 'pixel-road' : 'pixel-bus'} aria-hidden="true" />;
}
