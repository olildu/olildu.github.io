import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, Navigate, useParams } from 'react-router-dom';
import LinkChips from '../components/LinkChips.jsx';
import { ThemeToggle } from '../components/Nav.jsx';
import { IChevronLeft, IClose, IMute, ISound } from '../components/Icons.jsx';
import { PROJECTS } from '../data/site.js';
import { CASES } from '../data/cases.js';
import { coarsePointer, reducedMotion, scrollToTarget, useInView } from '../lib/motion.jsx';
import { sfx } from '../lib/sound.js';
import './CaseStudy.css';

const SPY_LINE = 128;

/* ------------------------------------------------------------------ */
/* Case bar (also used by Archive)                                     */
/* ------------------------------------------------------------------ */

/** Fixed header: "‹ Back" pill that grows to show the title once scrolled, and a close button. */
export function CaseBar({ title, back = '/#work' }) {
  const [y, setY] = useState(0);
  useEffect(() => {
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => setY(window.scrollY)); };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); };
  }, []);

  return (
    <header className={`casebar ${y > 24 ? 'is-scrolled' : ''} ${y > 160 ? 'is-titled' : ''}`}>
      <div className="casebar__inner">
        <Link to={back} className="casebar__back" data-cursor="Back to work" onMouseEnter={sfx.tick} onClick={sfx.click}>
          <span className="casebar__chev"><IChevronLeft size={15} /></span>
          <span>Back</span>
          <span className="casebar__title" aria-hidden={y <= 160}>
            <span className="casebar__sep" aria-hidden="true">/</span>
            {title}
          </span>
        </Link>
        <div className="casebar__right">
          <div className="casebar__slot"><ThemeToggle /></div>
          <Link to={back} className="casebar__close" aria-label="Close" data-cursor="Close" onMouseEnter={sfx.tick} onClick={sfx.close}>
            <IClose size={16} />
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

/** `code` and **bold** inside copy strings. */
function Inline({ text }) {
  if (!text) return null;
  const parts = String(text).split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((s, i) => {
    if (s.startsWith('`') && s.endsWith('`') && s.length > 1) return <code key={i}>{s.slice(1, -1)}</code>;
    if (s.startsWith('**') && s.endsWith('**') && s.length > 3) return <strong key={i}>{s.slice(2, -2)}</strong>;
    return <Fragment key={i}>{s}</Fragment>;
  });
}

/** Masked line-rise: the inner span slides up out of an overflow-hidden parent. */
function Rise({ as: Tag = 'div', className = '', delay = 0, children, ...rest }) {
  return (
    <Tag className={`rise ${className}`} data-reveal style={{ '--d': `${delay}ms` }} {...rest}>
      <span className="rise__in">{children}</span>
    </Tag>
  );
}

/** Muted looping video that only plays while at least 35% is on screen. */
function LoopVideo({ src, poster, className = '', label }) {
  const ref = useRef(null);
  const inView = useInView(ref, 0.35);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (inView && !reducedMotion()) v.play().catch(() => {});
    else v.pause();
  }, [inView]);

  if (failed && !poster) return null;
  return (
    <video
      ref={ref}
      className={className}
      src={failed ? undefined : src}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      controlsList="nodownload"
      disablePictureInPicture
      aria-label={label}
      onError={() => setFailed(true)}
    />
  );
}

/** Launch video: plays muted in view, tap to pause, sound only after the visitor asks for it. */
function PausableVideo({ src, poster, caption }) {
  const ref = useRef(null);
  const wrap = useRef(null);
  const inView = useInView(wrap, 0.35);
  const [userPaused, setUserPaused] = useState(false);
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (inView && !userPaused && !reducedMotion()) v.play().catch(() => {});
    else v.pause();
  }, [inView, userPaused]);

  // Leaving the viewport mutes again so sound never plays from offscreen.
  useEffect(() => {
    if (!inView && ref.current && !ref.current.muted) { ref.current.muted = true; setMuted(true); }
  }, [inView]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) { setUserPaused(false); v.play().catch(() => {}); sfx.click(); }
    else { setUserPaused(true); v.pause(); sfx.click(); }
  };

  const toggleSound = (e) => {
    e.stopPropagation();
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted && v.paused) { setUserPaused(false); v.play().catch(() => {}); }
    sfx.tick();
  };

  if (failed) return null;
  return (
    <figure className="cmedia cmedia--wide">
      <div
        ref={wrap}
        className={`pv ${paused ? 'is-paused' : ''}`}
        role="button"
        tabIndex={0}
        aria-label={paused ? 'Play video' : 'Pause video'}
        data-cursor={paused ? 'Play' : 'Pause'}
        onClick={toggle}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } }}
      >
        <video
          ref={ref}
          src={src}
          poster={poster}
          muted
          loop
          playsInline
          preload="none"
          controlsList="nodownload"
          disablePictureInPicture
          onPlay={() => setPaused(false)}
          onPause={() => setPaused(true)}
          onError={() => setFailed(true)}
        />
        <span className="pv__badge" aria-hidden="true">Paused · tap to play</span>
        <button
          type="button"
          className={`pv__sound ${muted ? '' : 'is-on'}`}
          aria-label={muted ? 'Turn sound on' : 'Mute'}
          aria-pressed={!muted}
          data-cursor={muted ? 'Sound on' : 'Mute'}
          onClick={toggleSound}
        >
          {muted ? <IMute size={15} /> : <ISound size={15} />}
        </button>
      </div>
      {caption && <figcaption><Inline text={caption} /></figcaption>}
    </figure>
  );
}

/** An image that opens in the lightbox. Hides its figure if the file is missing. */
function ZoomImg({ src, alt, caption, onZoom, onFail }) {
  const open = (el) => onZoom?.({ el, src, alt, caption });
  return (
    <img
      src={src}
      alt={alt || ''}
      loading="lazy"
      decoding="async"
      draggable={false}
      data-zoom=""
      role="button"
      tabIndex={0}
      data-cursor="Open"
      onClick={(e) => open(e.currentTarget)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e.currentTarget); } }}
      onError={onFail}
    />
  );
}

function MediaFigure({ b, onZoom }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  const fit = b.fit === 'phone' ? 'phone' : 'wide';
  return (
    <figure className={`cmedia cmedia--${fit}`}>
      <div className="cmedia__frame">
        <ZoomImg src={b.src} alt={b.alt} caption={b.caption} onZoom={onZoom} onFail={() => setFailed(true)} />
      </div>
      {b.caption && (
        <figcaption>
          {fit === 'phone' && <span className="cmedia__leader" aria-hidden="true" />}
          <span><Inline text={b.caption} /></span>
        </figcaption>
      )}
    </figure>
  );
}

function GalleryItem({ it, fit, onZoom }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <figure className={`cgallery__item cgallery__item--${fit}`}>
      <div className="cmedia__frame">
        <ZoomImg src={it.src} alt={it.alt} caption={it.caption} onZoom={onZoom} onFail={() => setFailed(true)} />
      </div>
      {it.caption && <figcaption><Inline text={it.caption} /></figcaption>}
    </figure>
  );
}

function Block({ b, onZoom }) {
  switch (b.t) {
    case 'lead':
      return <Rise as="p" className="case-lead" delay={140}><Inline text={b.text} /></Rise>;
    case 'p':
      return <p className="case-p"><Inline text={b.text} /></p>;
    case 'h3':
      return <h3 className="case-h3"><Inline text={b.text} /></h3>;
    case 'callout':
      return (
        <aside className="callout">
          <p className="callout__title">{b.title}</p>
          <p className="callout__body"><Inline text={b.body} /></p>
        </aside>
      );
    case 'metrics':
      return (
        <dl className="metrics" style={{ '--n': b.items.length }}>
          {b.items.map((it) => (
            <div key={it.label} className="metric">
              <dt>{it.label}</dt>
              <dd>{it.value}</dd>
            </div>
          ))}
        </dl>
      );
    case 'media':
      return <MediaFigure b={b} onZoom={onZoom} />;
    case 'gallery':
      return (
        <div className={`cgallery cgallery--${b.fit === 'phone' ? 'phone' : 'wide'}`} style={{ '--n': b.items.length }}>
          {b.items.map((it) => <GalleryItem key={it.src} it={it} fit={b.fit === 'phone' ? 'phone' : 'wide'} onZoom={onZoom} />)}
        </div>
      );
    case 'video':
      if (b.pausable) return <PausableVideo src={b.src} poster={b.poster} caption={b.caption} />;
      return (
        <figure className="cmedia cmedia--wide">
          <div className="cmedia__frame"><LoopVideo src={b.src} poster={b.poster} /></div>
          {b.caption && <figcaption><Inline text={b.caption} /></figcaption>}
        </figure>
      );
    case 'code':
      return (
        <div className="code">
          {b.lang && <span className="code__lang">{b.lang}</span>}
          <pre><code>{b.text}</code></pre>
        </div>
      );
    case 'list':
      return (
        <ul className="case-list">
          {b.items.map((it, i) => <li key={i}><Inline text={it} /></li>)}
        </ul>
      );
    case 'steps':
      return (
        <ol className="steps">
          {b.items.map((it, i) => (
            <li key={i} className="step">
              <span className="step__n">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <p className="step__title">{it.title}</p>
                <p className="step__body"><Inline text={it.body} /></p>
              </div>
            </li>
          ))}
        </ol>
      );
    case 'compare':
      return (
        <div className="compare">
          {[['before', b.before], ['after', b.after]].map(([k, side]) => (
            <div key={k} className={`compare__col compare__col--${k}`}>
              <p className="compare__title">{side.title}</p>
              <ul>{side.items.map((it, i) => <li key={i}><Inline text={it} /></li>)}</ul>
            </div>
          ))}
        </div>
      );
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Lightbox                                                            */
/* ------------------------------------------------------------------ */

function Lightbox({ item, onClose }) {
  const fig = useRef(null);
  const closeBtn = useRef(null);
  const [shown, setShown] = useState(false);
  const closing = useRef(false);
  const still = reducedMotion();

  // FLIP: start the figure over the source image, then release it to the centre.
  useLayoutEffect(() => {
    const f = fig.current;
    if (!f || still) { setShown(true); return; }
    const from = item.el.getBoundingClientRect();
    const to = f.getBoundingClientRect();
    if (!to.width) { setShown(true); return; }
    const s = from.width / to.width;
    f.style.transition = 'none';
    f.style.transform = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${s})`;
    f.style.opacity = '0.4';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      f.style.transition = '';
      f.style.transform = '';
      f.style.opacity = '';
      setShown(true);
    }));
  }, [item, still]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    sfx.close();
    const f = fig.current;
    setShown(false);
    if (f && !still && item.el.isConnected) {
      const from = item.el.getBoundingClientRect();
      const to = f.getBoundingClientRect();
      if (to.width) {
        f.style.transform = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`;
        f.style.opacity = '0';
      }
    }
    setTimeout(onClose, still ? 0 : 380);
  }, [item, onClose, still]);

  useEffect(() => {
    window.__lenis?.stop();
    const prev = document.activeElement;
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') { e.preventDefault(); closeBtn.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.__lenis?.start();
      (item.el.isConnected ? item.el : prev)?.focus?.({ preventScroll: true });
    };
  }, [close, item]);

  return createPortal(
    <div
      className={`lightbox ${shown ? 'is-open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={item.alt || 'Image'}
      onClick={close}
      data-cursor="Close"
      data-lenis-prevent
    >
      <figure ref={fig} className="lightbox__fig" onClick={(e) => e.stopPropagation()} data-cursor="">
        <img src={item.src} alt={item.alt || ''} draggable={false} />
        {item.caption && <figcaption><Inline text={item.caption} /></figcaption>}
      </figure>
      <button ref={closeBtn} type="button" className="lightbox__close" aria-label="Close image" data-cursor="Close" onClick={(e) => { e.stopPropagation(); close(); }}>
        <IClose size={18} />
      </button>
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function CaseStudy() {
  const { slug } = useParams();
  const index = PROJECTS.findIndex((p) => p.slug === slug);
  const project = PROJECTS[index];
  const data = CASES[slug];

  if (!project || !data) return <Navigate to="/404" replace />;
  return <CasePage key={slug} project={project} data={data} index={index} />;
}

function CasePage({ project: p, data, index }) {
  const root = useRef(null);
  const chipRow = useRef(null);
  const sections = data.sections;
  const [active, setActive] = useState(sections[0]?.id);
  const [zoom, setZoom] = useState(null);
  const lock = useRef(0);
  const [anim] = useState(() => !reducedMotion() && !coarsePointer() && window.innerWidth >= 1024);

  const next = PROJECTS[(index + 1) % PROJECTS.length];
  const prev = PROJECTS[(index - 1 + PROJECTS.length) % PROJECTS.length];

  // Title and starting position.
  useEffect(() => {
    document.title = `${p.name} · Ebin Santhosh`;
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [p.name]);

  // Reveal headings and blocks as they come into view (desktop, fine pointer, motion allowed).
  useEffect(() => {
    const el = root.current;
    if (!el || !anim) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      }
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.01 });
    // One frame after mount so the hidden state paints before the first reveal.
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => {
      el.querySelectorAll('[data-reveal]').forEach((n) => io.observe(n));
    }));
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [anim]);

  // Scrollspy: the active section is the last one whose top has passed the spy line.
  useEffect(() => {
    let raf = 0;
    let current = null;
    const measure = () => {
      raf = 0;
      if (performance.now() < lock.current) return;
      const els = sections.map((s) => document.getElementById(s.id)).filter(Boolean);
      if (!els.length) return;
      let id = null;
      for (const e of els) if (e.getBoundingClientRect().top <= SPY_LINE) id = e.id;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) id = els[els.length - 1].id;
      if (id === current) return;
      current = id;
      setActive(id || sections[0].id);
      const url = id ? `${window.location.pathname}#${id}` : window.location.pathname;
      try { window.history.replaceState(window.history.state, '', url); } catch {}
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(measure); };
    measure();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', on); window.removeEventListener('resize', on); };
  }, [sections]);

  // Keep the active chip visible in the mobile row.
  useEffect(() => {
    const row = chipRow.current;
    const chip = row?.querySelector(`[data-id="${active}"]`);
    if (!row || !chip) return;
    const left = chip.offsetLeft - row.clientWidth / 2 + chip.offsetWidth / 2;
    row.scrollTo({ left, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [active]);

  const jump = (e, id) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    sfx.tick();
    lock.current = performance.now() + 1300;
    setActive(id);
    try { window.history.replaceState(window.history.state, '', `${window.location.pathname}#${id}`); } catch {}
    const mt = parseFloat(getComputedStyle(el).scrollMarginTop) || 112;
    // A number, not the element: Lenis already honours scroll-margin-top for elements.
    const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - mt);
    scrollToTarget(y, { offset: 0, duration: 1.1 });
  };

  const onZoom = useCallback((item) => { sfx.open(); setZoom(item); }, []);
  const toTop = () => window.scrollTo({ top: 0, behavior: 'instant' });

  const style = useMemo(() => ({ '--case-accent': p.accent }), [p.accent]);
  const metaStatus = data.meta.find((m) => m.label === 'Status');
  const isLive = p.links?.some((l) => l.kind === 'live');

  return (
    <div ref={root} className={`case ${anim ? 'case--anim' : ''}`} style={style}>
      <CaseBar title={p.name} />

      {/* Side TOC, desktop */}
      <nav className="toc" aria-label="On this page">
        <ol>
          {sections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className={`toc__item ${active === s.id ? 'is-active' : ''}`}
                aria-current={active === s.id ? 'true' : undefined}
                data-cursor={s.label}
                onClick={(e) => jump(e, s.id)}
              >
                <span className="toc__tick" aria-hidden="true" />
                <span className="toc__label">{s.label}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <article className="case__col">
        <header className="case__intro">
          <p className="case__eyebrow" data-reveal-plain>{data.eyebrow}</p>
          <Rise as="h1" className="case__title">{data.title}</Rise>
          <Rise as="p" className="case__subtitle" delay={120}>{data.subtitle}</Rise>

          <div className="case__links">
            <LinkChips links={p.links} size="lg" />
          </div>

          <dl className="case__meta">
            {data.meta.map((m) => (
              <div key={m.label}>
                <dt>{m.label}</dt>
                <dd>
                  {m === metaStatus && isLive && <i className="case__live" aria-hidden="true" />}
                  {m.value}
                </dd>
              </div>
            ))}
          </dl>

          {data.tags?.length > 0 && (
            <ul className="case__tags">
              {data.tags.map((t) => <li key={t}>{t}</li>)}
            </ul>
          )}
        </header>

        <div className={`case__hero ${p.portrait ? 'case__hero--phone' : ''} case-reveal`} data-reveal>
          <div className="case__hero-frame">
            <LoopVideo src={data.hero.video} poster={data.hero.poster} label={`${p.name} in use`} />
          </div>
        </div>

        {/* Section chips, below 1024px */}
        <nav className="toc-chips" aria-label="Sections">
          <div className="toc-chips__row" ref={chipRow}>
            {sections.map((s) => (
              <a
                key={s.id}
                data-id={s.id}
                href={`#${s.id}`}
                className={`toc-chips__chip ${active === s.id ? 'is-active' : ''}`}
                onClick={(e) => jump(e, s.id)}
              >
                {s.label}
              </a>
            ))}
          </div>
        </nav>

        {sections.map((s) => (
          <section key={s.id} id={s.id} className="case-sec" aria-labelledby={`${s.id}-h`}>
            <Rise as="h2" className="case-sec__h" id={`${s.id}-h`}>{s.label}</Rise>
            <div className="case-sec__body">
              {s.blocks.map((b, i) => (
                <div key={i} className={`case-reveal blk blk--${b.t} ${b.fit ? `blk--fit-${b.fit}` : ''}`} data-reveal>
                  <Block b={b} onZoom={onZoom} />
                </div>
              ))}
            </div>
          </section>
        ))}

        <footer className="case-next">
          <Link to={`/work/${next.slug}`} className="case-next__big" style={{ '--next-accent': next.accent }} data-cursor="Next project" onMouseEnter={sfx.tick} onClick={() => { sfx.click(); toTop(); }}>
            <span className="case-next__label">Next project</span>
            <span className="case-next__title">
              {next.name}
              <span className="case-next__arrow" aria-hidden="true">→</span>
            </span>
            <span className="case-next__kind">{next.kind}</span>
          </Link>
          <div className="case-next__row">
            <Link to={`/work/${prev.slug}`} onClick={toTop} onMouseEnter={sfx.tick} data-cursor="Previous">← {prev.name}</Link>
            <Link to="/#work" onMouseEnter={sfx.tick} data-cursor="All work">All work</Link>
          </div>
        </footer>
      </article>

      {zoom && <Lightbox item={zoom} onClose={() => setZoom(null)} />}
    </div>
  );
}
