// Typewriter sounds, synthesised on the fly. Each one is a few short filtered
// noise bursts (the mechanical clack) plus a pitched thump for the body.
// The site-wide mute (lib/sound.js) always wins over the local toggle here.
import { getCtx, isMuted, blip, noise } from '../../lib/sound.js';

const KEY = 'eb-typewriter-sound';

function readLocal() {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}

let localOn = readLocal();

export const typewriterSoundOn = () => localOn;

export function setTypewriterSound(on) {
  localOn = on;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {}
}

// Before any gesture the browser refuses audio anyway; skip instead of warning.
const gestured = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;
const audible = () => localOn && !isMuted() && gestured();

// One master bus per context, so the bursts sit at a sane level next to the
// rest of the site.
const buses = new WeakMap();
function bus(c) {
  let g = buses.get(c);
  if (!g) {
    g = c.createGain();
    g.gain.value = 0.5;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 5;
    g.connect(comp).connect(c.destination);
    buses.set(c, g);
  }
  return g;
}

/** A decaying noise burst: samples fall off as (1 - i/N)^shape, then a filter. */
function burst(c, at, dur, type, freq, q, gain, shape = 2) {
  const n = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, shape);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(bus(c));
  src.start(at);
  src.stop(at + dur + 0.01);
}

/** A pitched thump that glides from f1 to f2. */
function tone(c, at, type, f1, f2, dur, gain) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f1, at);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), at + dur);
  g.gain.setValueAtTime(1e-4, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.004);
  g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
  o.connect(g).connect(bus(c));
  o.start(at);
  o.stop(at + dur + 0.02);
}

function play(fn, delay = 0) {
  if (!audible()) return;
  const c = getCtx();
  if (!c) return;
  fn(c, c.currentTime + 0.005 + delay);
}

const jitter = (n) => (Math.random() - 0.5) * n;

export const tw = {
  key() {
    play((c, t) => {
      burst(c, t, 0.02, 'bandpass', 1250 + Math.random() * 350, 1.1, 0.34);
      tone(c, t, 'sine', 165 + jitter(20), 68, 0.05, 0.2);
      burst(c, t + 0.021, 0.028, 'bandpass', 2550 + Math.random() * 650, 1.7, 0.48, 4);
      tone(c, t + 0.021, 'square', 3350 + jitter(200), 2900, 0.012, 0.022);
    });
  },
  space() {
    play((c, t) => {
      burst(c, t, 0.032, 'lowpass', 880, 0.8, 0.42);
      tone(c, t, 'sine', 118, 54, 0.075, 0.24);
    });
  },
  back() {
    play((c, t) => {
      burst(c, t, 0.022, 'bandpass', 1650, 1, 0.3);
      burst(c, t + 0.03, 0.016, 'highpass', 3100, 0.7, 0.18);
    });
  },
  /** Carriage return: a run of ratchet ticks, then the clunk at the stop. */
  ret() {
    play((c, t) => {
      for (let i = 0; i < 9; i++) burst(c, t + i * 0.022, 0.012, 'bandpass', 2150 + i * 65, 2, 0.15);
      burst(c, t + 0.22, 0.05, 'lowpass', 700, 0.7, 0.44);
      tone(c, t + 0.22, 'sine', 140, 58, 0.085, 0.24);
    });
  },
  bell(delay = 0) {
    play((c, t) => {
      tone(c, t, 'sine', 2093, 2087, 1.2, 0.1);
      tone(c, t, 'sine', 4186, 4178, 0.5, 0.024);
      tone(c, t, 'triangle', 3140, 3132, 0.35, 0.012);
    }, delay);
  },
  /** Paper feeding in on open: a soft run of platen clicks. */
  feed() {
    play((c, t) => {
      for (let i = 0; i < 14; i++) burst(c, t + i * 0.05, 0.01, 'bandpass', 1900 + jitter(120), 2.2, 0.12);
    });
  },
  click() {
    play((c, t) => {
      burst(c, t, 0.012, 'highpass', 2400, 0.8, 0.26);
      tone(c, t, 'sine', 620, 300, 0.02, 0.06);
    });
  },
  /** Paper sliding out of the roller. */
  pull() {
    if (!audible()) return;
    noise(0.45, 0.05, 900, 3800);
    play((c, t) => { for (let i = 0; i < 6; i++) burst(c, t + i * 0.035, 0.01, 'bandpass', 2000, 2, 0.08); });
  },
  fold() {
    play((c, t) => {
      burst(c, t, 0.28, 'bandpass', 1500, 0.5, 0.16, 1.5);
      burst(c, t + 0.3, 0.05, 'lowpass', 800, 0.7, 0.2);
    });
  },
  slide() {
    if (!audible()) return;
    noise(0.4, 0.035, 2600, 700);
  },
  flap() {
    play((c, t) => {
      burst(c, t, 0.06, 'bandpass', 1100, 0.7, 0.12, 1.2);
      tone(c, t, 'sine', 300, 180, 0.04, 0.04);
    });
  },
  seal(delay = 0) {
    play((c, t) => {
      tone(c, t, 'sine', 110, 45, 0.16, 0.45);
      burst(c, t, 0.04, 'lowpass', 500, 0.7, 0.35);
    }, delay);
  },
  /** The envelope leaving: wide noise sweeping upward, plus a tiny lift tone. */
  whoosh() {
    play((c, t) => {
      const n = Math.floor(c.sampleRate * 0.7);
      const buf = c.createBuffer(1, n, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 0.9;
      f.frequency.setValueAtTime(300, t);
      f.frequency.exponentialRampToValueAtTime(2400, t + 0.7);
      const g = c.createGain();
      g.gain.setValueAtTime(1e-4, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.25);
      g.gain.exponentialRampToValueAtTime(1e-4, t + 0.7);
      src.connect(f).connect(g).connect(bus(c));
      src.start(t);
      src.stop(t + 0.72);
    });
    if (audible()) blip([{ f: 520, to: 1040, t: 0.05, d: 0.3, type: 'sine', v: 0.4 }], 0.03);
  },
  /** A soft "nope" when the letter isn't ready. */
  nope() {
    if (!audible()) return;
    blip([{ f: 220, to: 180, t: 0, d: 0.09, type: 'triangle' }, { f: 196, to: 150, t: 0.09, d: 0.12, type: 'triangle' }], 0.04);
  },
};
