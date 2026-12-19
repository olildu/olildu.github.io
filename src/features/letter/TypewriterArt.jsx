// The typewriter, drawn by hand in SVG. The carriage group (roller, knobs,
// return lever, bail) reads --lt-shift so it slides with the paper.
import { memo } from 'react';

const PITCH = 44;

function row(keys, y, offset = 0) {
  const n = keys.length;
  return keys.map((k, i) => ({ id: k, label: k, x: 360 + offset + (i - (n - 1) / 2) * PITCH, y }));
}

const KEYS = [
  ...row(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], 142, -22),
  { id: 'BACKSPACE', label: '←', x: 580, y: 142, w: 44 },
  ...row(['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'], 173, 8),
  ...row(['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'], 204, -6),
  { id: 'ENTER', label: 'return', x: 592, y: 204, w: 76 },
  { id: 'SHIFT', label: 'shift', x: 140, y: 235, w: 72 },
  ...row(['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.'], 235, 16),
];

/** Map a KeyboardEvent.key to one of the drawn keys. */
export function keyIdFor(key) {
  if (!key) return null;
  if (key === ' ') return 'SPACE';
  if (key === 'Backspace' || key === 'Delete') return 'BACKSPACE';
  if (key === 'Enter') return 'ENTER';
  if (key === 'Shift') return 'SHIFT';
  if (key.length !== 1) return null;
  const up = key.toUpperCase();
  if (KEYS.some((k) => k.id === up)) return up;
  if (key === '<') return ',';
  if (key === '>') return '.';
  if (key === '!') return '1';
  if (key === '@') return '2';
  if (key === '?') return '.';
  return '__any';
}

const typebars = Array.from({ length: 25 }, (_, i) => {
  const a = Math.PI + 0.22 + (i / 24) * (Math.PI - 0.44);
  return {
    x1: 360 + Math.cos(a) * 98, y1: 118 + Math.sin(a) * 50,
    x2: 360 + Math.cos(a) * 58, y2: 118 + Math.sin(a) * 30,
  };
});

const knurl = Array.from({ length: 14 }, (_, i) => (i / 14) * Math.PI * 2);

function Knob({ cx }) {
  return (
    <g>
      <circle cx={cx} cy={25} r={21} className="tw-knob" />
      {knurl.map((a, i) => (
        <line key={i} x1={cx + Math.cos(a) * 15} y1={25 + Math.sin(a) * 15} x2={cx + Math.cos(a) * 20} y2={25 + Math.sin(a) * 20} className="tw-knurl" />
      ))}
      <circle cx={cx} cy={25} r={7} fill="url(#tw-chrome)" />
    </g>
  );
}

function Key({ k, down, onPress }) {
  const pill = Boolean(k.w);
  const press = (e) => { e.preventDefault(); onPress(k.id); };
  return (
    <g className={`tw-key${down ? ' is-down' : ''}`} transform={`translate(${k.x} ${k.y})`} onPointerDown={press}>
      <rect className="tw-stem" x={-3} y={2} width={6} height={15} rx={2} />
      <g className="tw-keytop">
        {pill ? (
          <>
            <rect x={-k.w / 2} y={-13} width={k.w} height={26} rx={13} fill="url(#tw-chrome)" />
            <rect className="tw-cap" x={-k.w / 2 + 3.5} y={-9.5} width={k.w - 7} height={19} rx={9.5} />
            <text className="tw-legend tw-legend--small" y={3.5}>{k.label}</text>
          </>
        ) : (
          <>
            <circle r={16} fill="url(#tw-chrome)" />
            <circle className="tw-cap" r={12.5} />
            <text className="tw-legend" y={4.5}>{k.label}</text>
          </>
        )}
      </g>
    </g>
  );
}

function TypewriterArt({ pressed, onPress, strike }) {
  const spaceDown = pressed.has('SPACE');
  return (
    <svg className="tw" viewBox="0 0 720 290" width="720" height="290" aria-hidden="true">
      <defs>
        <linearGradient id="tw-chrome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4f6f8" />
          <stop offset="0.55" stopColor="#b9bfc6" />
          <stop offset="1" stopColor="#868d95" />
        </linearGradient>
        <linearGradient id="tw-rubber" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a4a4d" />
          <stop offset="0.35" stopColor="#1f1f21" />
          <stop offset="1" stopColor="#0c0c0d" />
        </linearGradient>
        <linearGradient id="tw-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--tw-body-a)' }} />
          <stop offset="1" style={{ stopColor: 'var(--tw-body-b)' }} />
        </linearGradient>
        <linearGradient id="tw-capfill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf9ef" />
          <stop offset="1" stopColor="#e4d9c1" />
        </linearGradient>
      </defs>

      {/* Rail the carriage rides on. */}
      <rect x={58} y={44} width={604} height={14} rx={5} className="tw-rail" />

      <g className="tw-carriage">
        <path d="M94 16 L34 8" className="tw-lever" />
        <circle cx={30} cy={8} r={6} fill="url(#tw-chrome)" />
        <Knob cx={64} />
        <Knob cx={656} />
        <rect x={84} y={11} width={14} height={28} rx={3} fill="url(#tw-chrome)" />
        <rect x={622} y={11} width={14} height={28} rx={3} fill="url(#tw-chrome)" />
        <rect x={96} y={8} width={528} height={34} rx={17} fill="url(#tw-rubber)" />
        <rect x={104} y={12} width={512} height={4} rx={2} fill="#ffffff" opacity="0.12" />
        <line x1={112} y1={33} x2={608} y2={33} className="tw-bail" />
        <rect x={228} y={29} width={28} height={8} rx={4} fill="#202022" />
        <rect x={464} y={29} width={28} height={8} rx={4} fill="#202022" />
      </g>

      {/* Body */}
      <rect x={48} y={279} width={74} height={10} rx={4} className="tw-foot" />
      <rect x={598} y={279} width={74} height={10} rx={4} className="tw-foot" />
      <path d="M58 58 H662 Q678 58 681 74 L706 262 Q709 284 688 284 H32 Q11 284 14 262 L39 74 Q42 58 58 58 Z" fill="url(#tw-body)" className="tw-shell" />
      <path d="M58 58 H662 Q678 58 681 74 L688 120 H32 L39 74 Q42 58 58 58 Z" className="tw-hood" />
      <path d="M44 66 H676" className="tw-shine" />

      {/* Type basket and the bar that strikes on each key. */}
      <path d="M252 120 A108 56 0 0 1 468 120 Z" className="tw-basket" />
      {typebars.map((b, i) => (
        <line key={i} {...b} className="tw-typebar" />
      ))}
      <path d="M300 74 Q330 68 352 70 M368 70 Q390 68 420 74" className="tw-ribbon" />
      <path d="M350 62 H370 L365 74 H355 Z" fill="url(#tw-chrome)" />
      <line key={strike} x1={360} y1={118} x2={360} y2={74} className={`tw-strike${strike ? ' is-on' : ''}`} />

      {/* Ribbon spools */}
      {[176, 544].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={90} r={24} className="tw-spoolwell" />
          <circle cx={cx} cy={90} r={16} className="tw-spool" />
          <circle cx={cx} cy={90} r={4} fill="url(#tw-chrome)" />
        </g>
      ))}

      {/* Maker's plate */}
      <rect x={88} y={100} width={58} height={13} rx={3} fill="url(#tw-chrome)" />
      <text x={117} y={109.5} className="tw-plate">No. 06</text>
      <g className="tw-vents">
        {[0, 1, 2, 3].map((i) => <line key={i} x1={582} y1={100 + i * 4} x2={632} y2={100 + i * 4} />)}
      </g>

      {/* Keyboard */}
      <path d="M50 126 H670 L693 262 Q695 277 680 277 H40 Q25 277 27 262 Z" className="tw-deck" />
      {KEYS.map((k) => (
        <Key key={k.id} k={k} down={pressed.has(k.id)} onPress={onPress} />
      ))}
      <g className={`tw-key${spaceDown ? ' is-down' : ''}`} onPointerDown={(e) => { e.preventDefault(); onPress('SPACE'); }}>
        <rect className="tw-stem" x={258} y={264} width={6} height={9} />
        <rect className="tw-stem" x={456} y={264} width={6} height={9} />
        <g className="tw-keytop">
          <rect x={226} y={256} width={268} height={17} rx={8.5} fill="url(#tw-chrome)" />
          <rect className="tw-cap" x={229.5} y={259} width={261} height={11} rx={5.5} />
        </g>
      </g>
    </svg>
  );
}

export default memo(TypewriterArt);
