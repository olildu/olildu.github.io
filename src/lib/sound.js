// Every sound on the site is synthesised here with WebAudio; there are no audio files.
// Features with their own sounds (letter, game) import getCtx/isMuted/blip/noise from here
// so the dock's mute toggle silences everything.

let ctx = null;
const listeners = new Set();

function readMuted() {
  try { return localStorage.getItem('eb-sound') === 'off'; } catch { return false; }
}
let muted = readMuted();

export function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export const isMuted = () => muted;

export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('eb-sound', m ? 'off' : 'on'); } catch {}
  listeners.forEach((fn) => fn(m));
}

export function onMuteChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Browsers only allow audio after a gesture, so unlock on the first one.
if (typeof window !== 'undefined') {
  const unlock = () => { getCtx(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}

/** notes: [{ f, to?, t, d, type?, v? }] — frequency, glide target, start, duration, wave, volume. */
export function blip(notes, gain = 0.05) {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  const t0 = c.currentTime + 0.01;
  for (const n of notes) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = n.type ?? 'sine';
    o.frequency.setValueAtTime(n.f, t0 + n.t);
    if (n.to) o.frequency.exponentialRampToValueAtTime(n.to, t0 + n.t + n.d);
    const peak = (n.v ?? 1) * gain;
    g.gain.setValueAtTime(1e-4, t0 + n.t);
    g.gain.exponentialRampToValueAtTime(peak, t0 + n.t + 0.008);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + n.t + n.d);
    o.connect(g).connect(c.destination);
    o.start(t0 + n.t);
    o.stop(t0 + n.t + n.d + 0.02);
  }
}

/** White noise through a bandpass that sweeps from -> to. */
export function noise(dur, gain = 0.03, from = 4000, to = 300, delay = 0) {
  if (muted) return;
  const c = getCtx();
  if (!c) return;
  const t0 = c.currentTime + 0.01 + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 0.9;
  bp.frequency.setValueAtTime(from, t0);
  bp.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(1e-4, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);
  src.connect(bp).connect(g).connect(c.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

let lastTick = 0;

export const sfx = {
  /** Hover tick, rate-limited so sweeping across the dock doesn't buzz. */
  tick() {
    const now = performance.now();
    if (now - lastTick < 45) return;
    lastTick = now;
    blip([{ f: 1900, t: 0, d: 0.025, type: 'triangle', v: 0.7 }], 0.025);
  },
  click() { blip([{ f: 520, to: 880, t: 0, d: 0.07, type: 'triangle' }], 0.04); },
  nav() { blip([{ f: 880, t: 0, d: 0.05, type: 'triangle' }, { f: 1320, t: 0.05, d: 0.07, type: 'triangle' }], 0.03); },
  copy() { blip([{ f: 988, t: 0, d: 0.07, type: 'triangle' }, { f: 1480, t: 0.07, d: 0.14, type: 'triangle' }], 0.04); },
  open() { noise(0.22, 0.02, 1800, 5200); blip([{ f: 440, to: 880, t: 0.02, d: 0.12, type: 'triangle' }], 0.035); },
  close() { noise(0.2, 0.02, 4200, 900); blip([{ f: 700, to: 350, t: 0, d: 0.12, type: 'triangle' }], 0.03); },
  day() {
    noise(0.4, 0.018, 600, 5000);
    blip([523, 659, 784, 1046].map((f, i) => ({ f, t: i * 0.06, d: 0.18, type: 'sine' })), 0.035);
  },
  night() {
    noise(0.45, 0.018, 5000, 500);
    blip([1046, 784, 659, 523].map((f, i) => ({ f, t: i * 0.07, d: 0.22, type: 'sine' })), 0.03);
  },
  /** Robot chatter: a random little phrase of square-wave chirps. */
  chirp() {
    const base = [660, 784, 880, 988, 1175, 1318];
    const n = 3 + Math.floor(Math.random() * 3);
    const notes = Array.from({ length: n }, (_, i) => {
      const f = base[Math.floor(Math.random() * base.length)];
      return { f, to: Math.random() < 0.3 ? f * 1.5 : undefined, t: i * 0.075, d: 0.065, type: 'square', v: 0.6 };
    });
    blip(notes, 0.03);
  },
  boop() { blip([{ f: 330, to: 990, t: 0, d: 0.16, type: 'square', v: 0.5 }], 0.03); },
};
