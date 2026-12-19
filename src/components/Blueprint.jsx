import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { coarsePointer, reducedMotion } from '../lib/motion.jsx';
import './Blueprint.css';

/** Text line boxes inside an element, merged per visual line. */
function lineBoxes(el) {
  const out = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const n = walker.currentNode;
    if (!n.textContent.trim()) continue;
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      if (r.width < 2) continue;
      const same = out.find((o) => Math.abs(o.top - r.top) < 4);
      if (same) {
        const right = Math.max(same.left + same.width, r.right);
        same.left = Math.min(same.left, r.left);
        same.width = right - same.left;
        same.height = Math.max(same.height, r.height);
      } else out.push({ left: r.left, top: r.top, width: r.width, height: r.height });
    }
  }
  return out;
}

/**
 * First visit on a desktop: the page draws itself as a wireframe (guides, boxes, skeleton text),
 * then the real content fades in over it.
 */
export default function Blueprint() {
  const [shapes, setShapes] = useState(null);

  useLayoutEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem('eb-blueprint') === '1'; } catch {}
    if (seen || reducedMotion() || coarsePointer() || innerWidth <= 760 || scrollY > 40 || location.hash) return;
    try { sessionStorage.setItem('eb-blueprint', '1'); } catch {}

    const root = document.documentElement;
    root.classList.add('bp-playing');

    const els = [...document.querySelectorAll('[data-bp]')].filter((el) => el.getBoundingClientRect().top < innerHeight);
    const frame = document.querySelector('.home__frame')?.getBoundingClientRect();
    const nav = document.querySelector('.nav__track')?.getBoundingClientRect();
    const navR = document.querySelector('.nav__right')?.getBoundingClientRect();

    const verticals = frame ? [frame.left, frame.right] : [];
    const edges = [];
    const boxes = [];
    const bars = [];
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      for (const y of [r.top, r.bottom]) if (!edges.some((e) => Math.abs(e - y) < 7)) edges.push(y);
      if (el.dataset.bp === 'avatar' || el.querySelector('.status')) {
        boxes.push({ left: r.left, top: r.top, width: r.width, height: r.height, radius: el.dataset.bp === 'avatar' ? 14 : 18 });
      }
      if (!el.querySelector('.status')) bars.push(...lineBoxes(el));
    });
    if (nav) boxes.push({ left: nav.left, top: nav.top, width: nav.width, height: nav.height, radius: 999 });
    if (navR) boxes.push({ left: navR.left, top: navR.top, width: navR.width, height: navR.height, radius: 999 });

    setShapes({ verticals, edges, boxes, bars });

    const t1 = setTimeout(() => {
      root.classList.remove('bp-playing');
      root.classList.add('bp-reveal');
    }, 1450);
    const t2 = setTimeout(() => setShapes((s) => s && { ...s, out: true }), 1550);
    const t3 = setTimeout(() => { root.classList.remove('bp-reveal'); setShapes(null); }, 2950);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); root.classList.remove('bp-playing', 'bp-reveal'); };
  }, []);

  if (!shapes) return null;

  return createPortal(
    <div className={`bp ${shapes.out ? 'is-out' : ''}`} aria-hidden="true">
      {shapes.verticals.map((x, i) => (
        <span key={`v${i}`} className="bp__v" style={{ left: x, animationDelay: `${i * 90}ms` }} />
      ))}
      {shapes.edges.map((y, i) => (
        <span key={`h${i}`} className={`bp__h ${i % 2 ? 'from-right' : ''}`} style={{ top: y, animationDelay: `${260 + i * 45}ms` }} />
      ))}
      {shapes.boxes.map((b, i) => (
        <span key={`b${i}`} className="bp__box" style={{ left: b.left, top: b.top, width: b.width, height: b.height, borderRadius: b.radius, animationDelay: `${420 + i * 80}ms` }} />
      ))}
      {shapes.bars.map((b, i) => (
        <span key={`t${i}`} className="bp__bar" style={{ left: b.left, top: b.top + b.height * 0.32, width: b.width, height: b.height * 0.36, animationDelay: `${700 + i * 28}ms` }} />
      ))}
    </div>,
    document.body,
  );
}
