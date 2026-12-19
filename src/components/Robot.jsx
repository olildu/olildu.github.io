import { useEffect, useRef, useState } from 'react';

/**
 * Little screen-faced robot. Eyes follow the pointer (or the pixel bus on touch screens),
 * blink every few seconds, go ^ ^ on hover and turn into stars when excited.
 */
export default function Robot({ mood = 'idle', size = 40 }) {
  const ref = useRef(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    const aim = (px, py, radius) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const clamp = (v) => Math.max(-1, Math.min(1, v));
      setLook({ x: clamp((px - (r.left + r.width / 2)) / radius), y: clamp((py - (r.top + r.height / 2)) / radius) });
    };
    const onMove = (e) => aim(e.clientX, e.clientY, 300);
    const onBus = (e) => { if (matchMedia('(pointer: coarse)').matches) aim(e.detail.x, e.detail.y, 180); };
    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('eb:actor', onBus);

    let t;
    const schedule = () => {
      t = setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 120);
        schedule();
      }, 2400 + Math.random() * 3000);
    };
    schedule();
    return () => { removeEventListener('pointermove', onMove); removeEventListener('eb:actor', onBus); clearTimeout(t); };
  }, []);

  const ex = look.x * 4;
  const ey = look.y * 2.5;

  return (
    <svg ref={ref} className={`robot robot--${mood}`} width={size} height={size * 0.75} viewBox="0 0 64 48" aria-hidden="true">
      <defs>
        <radialGradient id="rb-screen" cx="50%" cy="40%" r="75%">
          <stop offset="0" stopColor="#bfe3ff" />
          <stop offset=".55" stopColor="#5b8cff" />
          <stop offset="1" stopColor="#2337a8" />
        </radialGradient>
        <pattern id="rb-scan" width="3" height="2" patternUnits="userSpaceOnUse">
          <rect width="3" height=".7" fill="#000" opacity=".18" />
        </pattern>
      </defs>
      <rect x="1" y="1" width="62" height="46" rx="12" fill="#f4f3ef" />
      <rect x="5" y="5" width="54" height="38" rx="9" fill="url(#rb-screen)" />
      <rect x="5" y="5" width="54" height="38" rx="9" fill="url(#rb-scan)" />
      <rect x="5" y="5" width="54" height="13" rx="9" fill="#fff" opacity=".12" />
      <g transform={`translate(${ex} ${ey})`} className="robot__eyes">
        {mood === 'happy' && (
          <path d="M17 26l5-5 5 5M37 26l5-5 5 5" fill="none" stroke="#0b1b4d" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {mood === 'excited' && (
          <g fill="#fff7c2" stroke="#0b1b4d" strokeWidth="1.2" strokeLinejoin="round">
            <path className="robot__star" d="M22 16l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.4 5-.6z" />
            <path className="robot__star" d="M42 16l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.4 5-.6z" />
          </g>
        )}
        {mood === 'idle' && (
          <g fill="#0b1b4d" style={{ transform: `scaleY(${blink ? 0.1 : 1})`, transformOrigin: '32px 22px', transition: 'transform .12s ease-out' }}>
            <rect x="19" y="16" width="6" height="12" rx="3" />
            <rect x="39" y="16" width="6" height="12" rx="3" />
          </g>
        )}
        {mood === 'excited'
          ? <ellipse cx="32" cy="35" rx="4" ry="3" fill="#0b1b4d" />
          : <rect x="28" y={mood === 'happy' ? 32 : 33} width="8" height="2.4" rx="1.2" fill="#0b1b4d" />}
      </g>
    </svg>
  );
}
