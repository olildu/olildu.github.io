import { useEffect, useMemo, useRef } from 'react';
import { reducedMotion } from '../lib/motion.jsx';
import './Sky.css';

// Small seeded RNG so the skyline is the same on every visit.
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Sky at the top of every page: gradient, sun or moon, painted clouds, and a canvas of motion. */
export default function Sky({ compact = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const root = document.documentElement;
    let W = 0, H = 0, stars = [], clouds = [], shoot = null, nextShoot = 0, raf = 0, last = 0, visible = true;

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = rng(7);
      stars = Array.from({ length: Math.round((W * H) / 5200) }, () => {
        const big = r() < 0.12;
        return { x: r() * W, y: r() * H, r: big ? 1.1 + r() * 0.5 : 0.4 + r() * 0.6, p: r() * 6.28, tw: 0.01 + r() * 0.025 };
      });
      clouds = Array.from({ length: 6 }, (_, i) => {
        const s = 0.6 + r() * 0.65;
        return { x: (i / 6) * W + r() * 120, y: 40 + r() * (H * 0.45), s, a: 0.45 + r() * 0.35, v: (0.08 + r() * 0.14) * 2, seed: r() };
      });
      nextShoot = performance.now() + 3000 + Math.random() * 4000;
    };

    const drawCloud = (c) => {
      const R = 46 * c.s;
      const blobs = [[0, 0, 1], [R * 0.9, R * 0.15, 0.8], [-R * 0.85, R * 0.2, 0.75], [R * 0.2, -R * 0.35, 0.7]];
      for (const [dx, dy, k] of blobs) {
        const g = ctx.createRadialGradient(c.x + dx, c.y + dy, 0, c.x + dx, c.y + dy, R * k);
        g.addColorStop(0, `rgba(255,255,255,${c.a})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(c.x + dx, c.y + dy, R * k, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      if (!visible || root.classList.contains('overlay-open')) return;
      if (t - last < 32) return; // ~30fps is plenty for ambience
      last = t;
      ctx.clearRect(0, 0, W, H);
      const dark = root.dataset.theme === 'dark';

      if (dark) {
        for (const s of stars) {
          s.p += s.tw * 2;
          s.x -= 0.06;
          if (s.x < -2) s.x = W + 2;
          const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.p));
          ctx.fillStyle = `rgba(235,240,255,${a})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        if (!shoot && t > nextShoot) shoot = { x: W * (0.3 + Math.random() * 0.7), y: H * Math.random() * 0.35, life: 1 };
        if (shoot) {
          const g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x + 90, shoot.y - 36);
          g.addColorStop(0, `rgba(255,255,255,${0.9 * shoot.life})`);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(shoot.x, shoot.y);
          ctx.lineTo(shoot.x + 90, shoot.y - 36);
          ctx.stroke();
          shoot.x -= 14; shoot.y += 5.6; shoot.life -= 0.044;
          if (shoot.life <= 0) { shoot = null; nextShoot = t + 5000 + Math.random() * 6000; }
        }
      } else if (W > 760) {
        for (const c of clouds) {
          c.x -= c.v;
          if (c.x < -160 * c.s) c.x = W + 160 * c.s;
          drawCloud(c);
        }
      }
    };

    resize();
    if (!reducedMotion()) raf = requestAnimationFrame(frame);
    else { visible = true; frame(1e9); cancelAnimationFrame(raf); }

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(canvas);
    const onVis = () => { visible = !document.hidden; };
    document.addEventListener('visibilitychange', onVis);
    addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className={`sky ${compact ? 'sky--compact' : ''}`} aria-hidden="true">
      <div className="sky__wash" />
      <div className="sky__orb" />
      <svg className="sky__clouds" viewBox="0 0 1440 400" preserveAspectRatio="xMidYMin slice">
        <g fill="currentColor">
          <path d="M120 150c-20-34 26-60 60-40 14-40 82-40 96 0 34-14 70 12 58 40z" opacity=".55" />
          <path d="M980 96c-18-30 22-52 52-36 12-34 72-34 84 0 30-12 62 10 52 36z" opacity=".45" />
          <path d="M1210 210c-14-22 16-38 40-26 10-26 56-26 64 0 24-10 48 8 40 26z" opacity=".35" />
          <path d="M520 240c-12-20 14-34 34-23 8-22 46-22 54 0 20-8 40 7 34 23z" opacity=".3" />
        </g>
      </svg>
      <canvas ref={canvasRef} className="sky__motion" />
    </div>
  );
}

/** Hills, a city skyline and rain trees rising behind the footer. */
export function Meadow() {
  const { buildings, windows } = useMemo(() => {
    const r = rng(42);
    const b = [];
    const w = [];
    let x = 360;
    while (x < 1100) {
      const bw = 26 + Math.floor(r() * 34);
      const bh = 40 + Math.floor(r() * (x > 620 && x < 820 ? 120 : 70));
      b.push({ x, w: bw, h: bh, antenna: r() < 0.2 });
      for (let wy = 300 - bh + 10; wy < 292; wy += 12) {
        for (let wx = x + 5; wx < x + bw - 6; wx += 9) {
          if (r() < 0.32) w.push({ x: wx, y: wy, d: r() });
        }
      }
      x += bw + 2 + Math.floor(r() * 6);
    }
    return { buildings: b, windows: w };
  }, []);

  return (
    <div className="meadow" aria-hidden="true">
      <svg viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice">
        <path className="m-far" d="M0 250 C 160 200 300 230 420 215 S 700 180 860 205 S 1180 190 1440 230 V420 H0Z" />
        <g className="m-city">
          {buildings.map((b, i) => (
            <g key={i}>
              <rect x={b.x} y={300 - b.h} width={b.w} height={b.h + 20} rx="1.5" />
              {b.antenna && <rect x={b.x + b.w / 2 - 1} y={300 - b.h - 14} width="2" height="14" />}
            </g>
          ))}
        </g>
        <g className="m-windows">
          {windows.map((w, i) => (
            <rect key={i} x={w.x} y={w.y} width="4" height="5" style={{ animationDelay: `${w.d * 6}s` }} />
          ))}
        </g>
        <path className="m-mid" d="M0 300 C 200 262 330 300 520 282 S 860 250 1040 286 S 1300 270 1440 292 V420 H0Z" />
        <g className="m-trees">
          {[90, 150, 230, 1180, 1250, 1330, 1395].map((x, i) => (
            <g key={x} transform={`translate(${x} ${274 - (i % 3) * 6})`}>
              <rect x="-2" y="0" width="4" height="26" />
              <ellipse cx="0" cy="-4" rx={26 + (i % 2) * 8} ry={16 + (i % 3) * 3} />
            </g>
          ))}
        </g>
        <path className="m-near" d="M0 326 C 240 312 420 330 640 322 S 1020 308 1220 324 S 1380 318 1440 322 V420 H0Z" />
        <path className="m-road" d="M0 320 C 360 312 700 324 1060 316 S 1360 314 1440 318" />
        <path className="m-verge" d="M0 352 C 300 344 640 358 980 350 S 1320 346 1440 352 V420 H0Z" />
      </svg>
    </div>
  );
}
