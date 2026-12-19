import { createContext, useContext, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';

export const reducedMotion = () =>
  typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const coarsePointer = () =>
  typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches;

const LenisContext = createContext(null);
export const useLenis = () => useContext(LenisContext);

/** Smooth wheel scrolling (lerp .15). Native scroll on touch screens and for reduced motion. */
export function LenisProvider({ children }) {
  const [lenis, setLenis] = useState(null);

  useEffect(() => {
    if (reducedMotion() || coarsePointer()) return;
    const l = new Lenis({ lerp: 0.15, wheelMultiplier: 1 });
    let id;
    const raf = (t) => { l.raf(t); id = requestAnimationFrame(raf); };
    id = requestAnimationFrame(raf);
    setLenis(l);
    window.__lenis = l;
    return () => { cancelAnimationFrame(id); l.destroy(); window.__lenis = null; setLenis(null); };
  }, []);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}

/** Scroll to an element or y position through Lenis when it is running. */
export function scrollToTarget(target, { offset = -88, duration = 1.2 } = {}) {
  const l = window.__lenis;
  if (l) { l.scrollTo(target, { offset, duration }); return; }
  if (typeof target === 'number') { window.scrollTo({ top: target, behavior: reducedMotion() ? 'auto' : 'smooth' }); return; }
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({ top: y, behavior: reducedMotion() ? 'auto' : 'smooth' });
}

/** Fades, rises and unblurs its child once it enters the viewport. */
export function Reveal({ as: Tag = 'div', delay = 0, className = '', children, ...rest }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion()) { setInView(true); return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setInView(true); io.disconnect(); }
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal ${inView ? 'is-in' : ''} ${className}`}
      style={{ '--d': `${delay}ms`, ...(rest.style || {}) }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** True while the element is at least `threshold` visible. Used to play videos only in view. */
export function useInView(ref, threshold = 0.35) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, threshold]);
  return inView;
}
