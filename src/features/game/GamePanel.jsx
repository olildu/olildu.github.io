import { useEffect, useRef } from 'react';
import { blip, noise, isMuted } from '../../lib/sound.js';
import { createGame } from './packetRun.js';
import './GamePanel.css';

/**
 * Packet Run: a one-button game in the nav dropdown. The nav mounts this only while
 * open, so mounting starts the loop and unmounting stops it.
 */
export default function GamePanel({ onClose }) {
  const panelRef = useRef(null);
  const canvasRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const canvas = canvasRef.current;
    const panel = panelRef.current;
    const game = createGame(canvas, {
      sound: {
        hop() {
          if (isMuted()) return;
          blip([{ f: 540, to: 820, t: 0, d: 0.06, type: 'square', v: 0.45 }], 0.022);
        },
        ack() {
          if (isMuted()) return;
          blip([
            { f: 1318, t: 0, d: 0.06, type: 'triangle' },
            { f: 1760, t: 0.055, d: 0.12, type: 'triangle' },
          ], 0.035);
        },
        tick() {
          if (isMuted()) return;
          blip([
            { f: 880, t: 0, d: 0.04, type: 'triangle', v: 0.8 },
            { f: 1175, t: 0.045, d: 0.07, type: 'triangle', v: 0.8 },
          ], 0.03);
        },
        crash() {
          if (isMuted()) return;
          noise(0.32, 0.05, 2600, 140);
          blip([{ f: 260, to: 55, t: 0, d: 0.28, type: 'sawtooth', v: 0.5 }], 0.03);
        },
      },
    });

    // Dev-only handle so automated screenshots can steer the packet.
    if (import.meta.env?.DEV) canvas.__packetRun = game;

    const isToggle = (el) =>
      el instanceof Element && el.closest('[aria-controls="game-panel"], [data-game-toggle]');

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRef.current?.();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Space' || e.key === ' ' || e.key === 'ArrowUp') {
        // Never scroll the page (or click a focused button) while the panel is open.
        e.preventDefault();
        if (!e.repeat) game.input();
      }
    };
    const onKeyUp = (e) => {
      if (e.code === 'Space' || e.key === ' ' || e.key === 'ArrowUp') e.preventDefault();
    };
    const onDocPointerDown = (e) => {
      if (panel.contains(e.target) || isToggle(e.target)) return;
      closeRef.current?.();
    };
    const onCanvasPointerDown = (e) => {
      if (e.button !== undefined && e.button > 0) return;
      e.preventDefault();
      game.input();
    };
    const onVisibility = () => {
      if (document.hidden) game.pause();
      else game.resume();
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    document.addEventListener('pointerdown', onDocPointerDown, true);
    canvas.addEventListener('pointerdown', onCanvasPointerDown);
    document.addEventListener('visibilitychange', onVisibility);
    if (!document.hidden) game.resume();

    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      document.removeEventListener('pointerdown', onDocPointerDown, true);
      canvas.removeEventListener('pointerdown', onCanvasPointerDown);
      document.removeEventListener('visibilitychange', onVisibility);
      game.destroy();
    };
  }, []);

  return (
    <div ref={panelRef} id="game-panel" className="game-panel" role="dialog" aria-label="Packet Run mini-game">
      <canvas
        ref={canvasRef}
        className="game-panel__canvas"
        width={320}
        height={200}
        tabIndex={-1}
        aria-label="Packet Run. Press Space or tap to hop."
      />
      <p className="game-panel__hint">Space or tap to hop · Esc to close</p>
    </div>
  );
}
