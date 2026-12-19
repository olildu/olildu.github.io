// Packet Run: a one-button canvas game. You are a data packet crossing a network;
// hop through firewall gates, pick up ACK tokens, and keep the latency low.
// Everything is drawn procedurally. Colours come from CSS variables so it re-themes live.

const W = 320;
const H = 200;
const STEP = 1000 / 60;
const MAX_FRAME = 100;

const PX = 64; // packet x
const HALF = 4; // packet half-size (8px square)
const GRAVITY = 0.22;
const HOP = -3.8;
const MAX_FALL = 5;

const GATE_W = 26;
const GATE_SPACING = 152;
const BRICK_H = 7;
const ACK_BONUS = 2;
const ACK_CHANCE = 0.55;
const RESTART_DELAY = 24; // ticks after a crash before a tap restarts

const BEST_KEY = 'eb-packet-best';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);

const speedFor = (score) => 1.8 + Math.min(1.3, score * 0.045);
const gapFor = (score) => Math.max(72, 86 - score * 0.4);

function readBest() {
  try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0; } catch { return 0; }
}
function writeBest(v) {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch {}
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createGame(canvas, { sound }) {
  const ctx = canvas.getContext('2d');
  const reduceMq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

  const colors = { sky: '#e8f0fb', fg: '#9fb0c8', accent: '#2f5bea', ink: '#151515', live: '#16a34a', mono: 'monospace' };
  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const v = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
    colors.sky = v('--game-sky', colors.sky);
    colors.fg = v('--game-fg', colors.fg);
    colors.accent = v('--accent', colors.accent);
    colors.ink = v('--ink', colors.ink);
    colors.live = v('--live', colors.live);
    colors.mono = v('--mono', colors.mono);
  }

  // Backing store: match the displayed size (it stretches on mobile), DPR capped at 2.
  let scale = 1;
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = canvas.clientWidth || W;
    scale = (cssW / W) * dpr;
    const bw = Math.round(W * scale);
    const bh = Math.round(H * scale);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { resize(); render(); }) : null;

  // Background network: a loose mesh of nodes that scrolls slowly behind the play field.
  const MESH_PERIOD = 440;
  const mesh = Array.from({ length: 11 }, (_, i) => ({
    x: i * 40 + rand(0, 22),
    y: rand(22, 178),
    r: Math.random() < 0.25 ? 2.5 : 1.5,
  }));

  const s = {
    state: 'ready', // ready | play | dead | paused
    t: 0,
    y: H / 2,
    vy: 0,
    score: 0,
    best: readBest(),
    newBest: false,
    gates: [],
    acks: [],
    trail: [],
    sparks: [],
    floaters: [],
    bgX: 0,
    latency: 12,
    deadTicks: 0,
    shake: 0,
    flash: 0,
  };

  function reset() {
    s.y = H / 2;
    s.vy = 0;
    s.score = 0;
    s.newBest = false;
    s.gates = [];
    s.acks = [];
    s.sparks = [];
    s.floaters = [];
    s.deadTicks = 0;
    s.shake = 0;
    s.flash = 0;
  }

  function hop() {
    s.vy = HOP;
    sound.hop();
  }

  function input() {
    if (s.state === 'ready') {
      reset();
      s.state = 'play';
      hop();
    } else if (s.state === 'play') {
      hop();
    } else if (s.state === 'paused') {
      s.state = 'play';
      hop();
    } else if (s.state === 'dead' && s.deadTicks >= RESTART_DELAY) {
      reset();
      s.state = 'play';
      hop();
    }
  }

  function addPoints(n, fromAck) {
    const before = Math.floor(s.score / 5);
    s.score += n;
    if (fromAck) sound.ack();
    else if (Math.floor(s.score / 5) > before) sound.tick();
  }

  function spawnGate() {
    const last = s.gates[s.gates.length - 1];
    const x = last ? last.x + GATE_SPACING : W + 40;
    const prevY = last ? last.gapY : H / 2;
    const gapY = clamp(prevY + rand(-62, 62), 52, 148);
    const gate = { x, gapY, gap: gapFor(s.score), passed: false };
    s.gates.push(gate);
    if (last && Math.random() < ACK_CHANCE) {
      s.acks.push({
        x: (last.x + GATE_W + x) / 2,
        y: clamp((prevY + gapY) / 2 + rand(-14, 14), 26, H - 26),
        phase: rand(0, Math.PI * 2),
      });
    }
  }

  function crash() {
    s.state = 'dead';
    s.deadTicks = 0;
    s.vy = 0;
    if (s.score > s.best) {
      s.best = s.score;
      s.newBest = true;
      writeBest(s.best);
    }
    const reduce = reduceMq?.matches;
    s.shake = reduce ? 0 : 5;
    s.flash = reduce ? 0 : 6;
    for (let i = 0; i < 16; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(0.8, 3.2);
      s.sparks.push({ x: PX, y: s.y, vx: Math.cos(a) * sp - 0.6, vy: Math.sin(a) * sp - 1, life: rand(30, 55), size: Math.random() < 0.3 ? 3 : 2 });
    }
    sound.crash();
  }

  function step() {
    s.t++;
    if (s.t % 30 === 0) readColors();

    const playing = s.state === 'play';
    const speed = speedFor(s.score);

    if (s.state === 'ready') {
      s.y = H / 2 + Math.sin(s.t / 18) * 6;
      s.vy = Math.cos(s.t / 18) * 0.33;
    }

    if (s.state === 'ready' || playing) {
      s.bgX += (playing ? speed : 1.2) * 0.3;
      // Bit stream behind the packet.
      if (s.t % 3 === 0) s.trail.push({ x: PX - HALF - 2, y: s.y + rand(-1.5, 1.5), age: 0 });
      const drift = playing ? speed : 1.4;
      for (const b of s.trail) { b.x -= drift; b.age++; }
      s.trail = s.trail.filter((b) => b.age < 26 && b.x > -4);
    }

    if (playing) {
      s.vy = Math.min(MAX_FALL, s.vy + GRAVITY);
      s.y += s.vy;
      if (s.y < HALF + 1) { s.y = HALF + 1; s.vy = 0; }

      const last = s.gates[s.gates.length - 1];
      if (!last || last.x + GATE_SPACING <= W + 30) spawnGate();

      for (const g of s.gates) {
        g.x -= speed;
        if (!g.passed && g.x + GATE_W < PX - HALF) {
          g.passed = true;
          addPoints(1, false);
        }
      }
      s.gates = s.gates.filter((g) => g.x > -GATE_W - 4);

      for (const a of s.acks) {
        a.x -= speed;
        if (!a.got && Math.abs(a.x - PX) < 14 && Math.abs(a.y + Math.sin(s.t / 14 + a.phase) * 2 - s.y) < 10) {
          a.got = true;
          addPoints(ACK_BONUS, true);
          s.floaters.push({ x: a.x, y: a.y - 8, life: 34, text: `+${ACK_BONUS}` });
        }
      }
      s.acks = s.acks.filter((a) => !a.got && a.x > -20);

      if (s.t % 15 === 0) s.latency = Math.round(6 + speed * 2.6 + rand(0, 4) + Math.abs(s.vy) * 0.6);

      // Collisions: floor, then gates (1px forgiveness on each side).
      const top = s.y - HALF + 1;
      const bot = s.y + HALF - 1;
      const left = PX - HALF + 1;
      const right = PX + HALF - 1;
      if (s.y + HALF >= H - 1) {
        s.y = H - HALF - 1;
        crash();
      } else {
        for (const g of s.gates) {
          if (right > g.x && left < g.x + GATE_W) {
            const gt = g.gapY - g.gap / 2;
            const gb = g.gapY + g.gap / 2;
            if (top < gt || bot > gb) { crash(); break; }
          }
        }
      }
    } else if (s.state === 'ready' && s.t % 20 === 0) {
      s.latency = 11 + Math.round(rand(0, 3));
    }

    if (s.state === 'dead') {
      s.deadTicks++;
      for (const b of s.trail) b.age++;
      s.trail = s.trail.filter((b) => b.age < 26);
    }

    for (const p of s.sparks) {
      p.vy += 0.12;
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
    }
    s.sparks = s.sparks.filter((p) => p.life > 0);
    for (const f of s.floaters) { f.y -= 0.5; f.life--; }
    s.floaters = s.floaters.filter((f) => f.life > 0);
    s.shake *= 0.84;
    if (s.shake < 0.3) s.shake = 0;
    if (s.flash > 0) s.flash--;
  }

  // ---------- drawing ----------

  function drawMesh() {
    const pts = mesh.map((n) => ({
      x: ((((n.x - s.bgX) % MESH_PERIOD) + MESH_PERIOD) % MESH_PERIOD) - 60,
      y: n.y,
      r: n.r,
    }));
    ctx.strokeStyle = colors.fg;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      for (const j of [1, 2]) {
        const a = pts[i];
        const b = pts[(i + j) % pts.length];
        const dx = b.x - a.x;
        if (dx > 0 && dx < (j === 1 ? 70 : 100)) {
          ctx.moveTo(Math.round(a.x) + 0.5, Math.round(a.y) + 0.5);
          ctx.lineTo(Math.round(b.x) + 0.5, Math.round(b.y) + 0.5);
        }
      }
    }
    ctx.stroke();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = colors.fg;
    for (const p of pts) {
      ctx.beginPath();
      ctx.arc(Math.round(p.x) + 0.5, Math.round(p.y) + 0.5, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // A firewall column: brick courses anchored to the gap edge, with a darker lip at the gap.
  function drawWall(x, y0, y1, fromBottom) {
    if (y1 - y0 <= 0) return;
    ctx.fillStyle = colors.fg;
    ctx.fillRect(x, y0, GATE_W, y1 - y0);
    ctx.fillStyle = colors.sky;
    ctx.globalAlpha = 0.55;
    const edge = fromBottom ? y0 : y1;
    for (let k = 0; ; k++) {
      const yy = fromBottom ? edge + k * BRICK_H : edge - (k + 1) * BRICK_H;
      if (fromBottom ? yy > y1 : yy + BRICK_H < y0) break;
      // mortar: one horizontal line per course, staggered vertical joints
      const ly = fromBottom ? yy + BRICK_H - 1 : yy;
      if (ly > y0 && ly < y1 - 1) ctx.fillRect(x, ly, GATE_W, 1);
      const off = k % 2 === 0 ? GATE_W / 2 : GATE_W / 4;
      for (let jx = off; jx < GATE_W; jx += GATE_W / 2) {
        const top = Math.max(y0, yy);
        const bot = Math.min(y1, yy + BRICK_H);
        if (bot > top) ctx.fillRect(x + Math.round(jx), top, 1, bot - top);
      }
    }
    ctx.globalAlpha = 1;
    // lip
    ctx.fillStyle = colors.ink;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(x - 2, fromBottom ? y0 : y1 - 4, GATE_W + 4, 4);
    ctx.globalAlpha = 1;
    ctx.fillStyle = colors.fg;
    ctx.fillRect(x - 2, fromBottom ? y0 + 1 : y1 - 3, GATE_W + 4, 2);
  }

  function drawGates() {
    for (const g of s.gates) {
      const x = Math.round(g.x);
      const gt = Math.round(g.gapY - g.gap / 2);
      const gb = Math.round(g.gapY + g.gap / 2);
      drawWall(x, 0, gt, false);
      drawWall(x, gb, H, true);
    }
  }

  function drawAcks() {
    ctx.font = `600 8px ${colors.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const a of s.acks) {
      const x = Math.round(a.x - 12);
      const y = Math.round(a.y + Math.sin(s.t / 14 + a.phase) * 2 - 5.5);
      ctx.fillStyle = colors.live;
      ctx.globalAlpha = 0.16;
      roundRect(ctx, x, y, 24, 11, 5.5);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = colors.live;
      ctx.lineWidth = 1;
      roundRect(ctx, x + 0.5, y + 0.5, 23, 10, 5);
      ctx.stroke();
      ctx.fillStyle = colors.live;
      ctx.fillText('ACK', x + 12, y + 6);
    }
  }

  function drawPacket() {
    for (const b of s.trail) {
      ctx.globalAlpha = (1 - b.age / 26) * 0.75;
      ctx.fillStyle = colors.accent;
      ctx.fillRect(Math.round(b.x), Math.round(b.y) - 1, 2, 2);
    }
    ctx.globalAlpha = 1;
    if (s.state === 'dead') return;

    const tilt = clamp(s.vy * 0.09, -0.5, 0.6);
    ctx.save();
    ctx.translate(PX, Math.round(s.y));
    ctx.rotate(tilt);
    ctx.shadowColor = colors.accent;
    ctx.shadowBlur = 10 * scale;
    ctx.fillStyle = colors.accent;
    roundRect(ctx, -HALF, -HALF, HALF * 2, HALF * 2, 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    // header stripe + status LED
    ctx.fillStyle = colors.sky;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-HALF + 1, -1, HALF * 2 - 2, 1);
    ctx.globalAlpha = 0.95;
    ctx.fillRect(1, -3, 2, 1);
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFx() {
    for (const p of s.sparks) {
      ctx.globalAlpha = clamp(p.life / 30, 0, 1);
      ctx.fillStyle = colors.accent;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.font = `600 10px ${colors.mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of s.floaters) {
      ctx.globalAlpha = clamp(f.life / 20, 0, 1);
      ctx.fillStyle = colors.live;
      ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
    }
    ctx.globalAlpha = 1;
  }

  // A soft sky-coloured chip so HUD text stays legible when a gate scrolls underneath.
  function hudChip(x, w) {
    ctx.fillStyle = colors.sky;
    ctx.globalAlpha = 0.78;
    roundRect(ctx, Math.round(x), 6, Math.ceil(w), 18, 9);
    ctx.fill();
  }

  function drawHud() {
    const dead = s.state === 'dead';
    const scoreText = `${s.score}  ·  best ${s.best}`;
    const latText = dead ? 'timeout' : `${s.latency} ms`;

    ctx.textBaseline = 'middle';
    ctx.font = `12px ${colors.mono}`;
    const sw = ctx.measureText(scoreText).width;
    hudChip(W - 11 - sw - 7, sw + 14);
    ctx.font = `10px ${colors.mono}`;
    const lw = ctx.measureText(latText).width;
    hudChip(6, lw + 23);

    ctx.font = `12px ${colors.mono}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = colors.ink;
    ctx.globalAlpha = 0.72;
    ctx.fillText(scoreText, W - 11, 15);

    // latency readout, purely decorative
    ctx.textAlign = 'left';
    ctx.font = `10px ${colors.mono}`;
    ctx.globalAlpha = 0.6;
    ctx.fillText(latText, 21, 15);
    ctx.globalAlpha = dead ? 0.6 : 0.65 + 0.35 * Math.abs(Math.sin(s.t / 20));
    ctx.fillStyle = dead ? colors.fg : colors.live;
    ctx.beginPath();
    ctx.arc(14, 15, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawMessage(title, sub) {
    ctx.font = `600 13px ${colors.mono}`;
    const tw = ctx.measureText(title).width;
    ctx.font = `11px ${colors.mono}`;
    const sw = ctx.measureText(sub).width;
    const bw = Math.ceil(Math.max(tw, sw) + 28);
    const bh = 46;
    const bx = Math.round((W - bw) / 2);
    const by = Math.round(H / 2 - bh / 2 + 18);
    ctx.fillStyle = colors.sky;
    ctx.globalAlpha = 0.88;
    roundRect(ctx, bx, by, bw, bh, 10);
    ctx.fill();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = colors.fg;
    ctx.lineWidth = 1;
    roundRect(ctx, bx + 0.5, by + 0.5, bw - 1, bh - 1, 10);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = colors.ink;
    ctx.font = `600 13px ${colors.mono}`;
    ctx.fillText(title, W / 2, by + 16);
    ctx.globalAlpha = 0.6;
    ctx.font = `11px ${colors.mono}`;
    ctx.fillText(sub, W / 2, by + 32);
    ctx.globalAlpha = 1;
  }

  function render() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = colors.sky;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    if (s.shake) ctx.translate(Math.round(rand(-s.shake, s.shake)), Math.round(rand(-s.shake, s.shake)));
    drawMesh();
    drawGates();
    drawAcks();
    drawPacket();
    drawFx();
    ctx.restore();

    if (s.flash) {
      ctx.fillStyle = colors.accent;
      ctx.globalAlpha = s.flash * 0.025;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    drawHud();

    if (s.state === 'ready') drawMessage('Packet Run', 'Space or tap to send');
    else if (s.state === 'paused') drawMessage('Paused', 'Tap to resume');
    else if (s.state === 'dead' && s.deadTicks > 10) {
      drawMessage(`Packet dropped. Score ${s.score} · best ${s.best}`, s.newBest ? 'New best! Tap to resend' : 'Tap to resend');
    }
  }

  // ---------- loop ----------

  let raf = 0;
  let last = 0;
  let acc = 0;
  let running = false;

  function frame(now) {
    if (!running) return;
    acc += Math.min(MAX_FRAME, now - last);
    last = now;
    while (acc >= STEP) {
      step();
      acc -= STEP;
    }
    render();
    raf = requestAnimationFrame(frame);
  }

  function resume() {
    if (running) return;
    running = true;
    last = performance.now();
    acc = 0;
    raf = requestAnimationFrame(frame);
  }

  function pause() {
    running = false;
    cancelAnimationFrame(raf);
    if (s.state === 'play') s.state = 'paused';
    render();
  }

  readColors();
  resize();
  ro?.observe(canvas);
  render();

  return {
    input,
    pause,
    resume,
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      ro?.disconnect();
    },
    /** Test hook: read-only snapshot of the state. */
    get state() { return s; },
  };
}
