import { useEffect, useRef, useState } from 'react';
import { reducedMotion } from '../lib/motion.jsx';
import { sfx } from '../lib/sound.js';
import './CommitLog.css';

/**
 * Experience as a git log: a dashed branch line that fills as you scroll,
 * with a HEAD marker riding the tip and commits lighting up as it passes them.
 */
export default function CommitLog({ items }) {
  const list = useRef(null);
  const [p, setP] = useState(0);
  const [reached, setReached] = useState(0);

  useEffect(() => {
    if (reducedMotion()) { setP(1); setReached(items.length); return; }
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = list.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const prog = Math.min(1, Math.max(0, (innerHeight * 0.6 - r.top) / r.height));
      setP(prog);
      const stops = [...el.querySelectorAll('.commit')];
      const n = stops.filter((s) => s.offsetTop + 10 <= prog * r.height + 1).length;
      setReached((prev) => { if (n > prev) sfx.tick(); return n; });
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(measure); };
    measure();
    addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { removeEventListener('scroll', on); removeEventListener('resize', on); cancelAnimationFrame(raf); };
  }, [items.length]);

  return (
    <div className="log">
      <p className="log__label">git log --oneline</p>
      <ol className="log__list" ref={list} style={{ '--p': p }}>
        <span className="log__rail" aria-hidden="true" />
        <span className="log__lit" aria-hidden="true" />
        <span className="log__head" aria-hidden="true"><b>HEAD</b></span>
        {items.map((x, i) => (
          <li key={x.company} className={`commit ${i < reached ? 'is-reached' : ''}`}>
            <span className="commit__dot" aria-hidden="true" />
            <div className="commit__row">
              <h3>
                {x.url
                  ? <a href={x.url} target="_blank" rel="noopener noreferrer" data-cursor={`${x.company} ↗`}>{x.company}</a>
                  : x.company}
              </h3>
              <time>{x.dates}</time>
            </div>
            <p className="commit__role">{x.role} <span>· {x.where}</span></p>
            <p className="commit__note">{x.note}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
