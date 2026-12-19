// Paper sounds for the notebook, built on the shared synth so the dock's mute covers them.
import { blip, isMuted, noise } from '../../lib/sound.js';

export const bookSfx = {
  /** A page sweeping over: a soft rising swish, then a lighter settle. */
  swish(delay = 0) {
    if (isMuted()) return;
    const j = Math.random();
    noise(0.3 + j * 0.08, 0.03, 700 + j * 300, 3800 + j * 900, delay);
    noise(0.16, 0.012, 5200, 2200, delay + 0.2);
  },
  /** The cover landing flat on the table. */
  thud(delay = 0) {
    if (isMuted()) return;
    noise(0.12, 0.035, 420, 120, delay);
    if (delay === 0) blip([{ f: 120, to: 52, t: 0, d: 0.18, type: 'sine' }], 0.09);
  },
  /** The elastic band slipping off the cover. */
  snap() {
    if (isMuted()) return;
    noise(0.05, 0.05, 3600, 1600);
    blip([{ f: 240, to: 92, t: 0, d: 0.1, type: 'triangle' }, { f: 180, to: 140, t: 0.05, d: 0.08, type: 'sine', v: 0.5 }], 0.05);
  },
};
