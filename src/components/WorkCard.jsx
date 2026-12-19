import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import LinkChips from './LinkChips.jsx';
import { Reveal, useInView } from '../lib/motion.jsx';
import { prefetch } from '../lib/features.js';
import { mediaUrl } from '../data/site.js';
import { sfx } from '../lib/sound.js';
import './WorkCard.css';

/** Project card: the whole card opens the case study; link chips go straight to GitHub / the live site. */
export default function WorkCard({ project: p, index }) {
  const frame = useRef(null);
  const video = useRef(null);
  const inView = useInView(frame, 0.25);
  const navigate = useNavigate();
  const to = `/work/${p.slug}`;

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (inView) v.play().catch(() => {});
    else v.pause();
  }, [inView]);

  // Opt into the page-push View Transition for this navigation only.
  const open = (e) => {
    sfx.click();
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();
    document.documentElement.dataset.vt = '1';
    setTimeout(() => delete document.documentElement.dataset.vt, 1400);
    navigate(to, { unstable_viewTransition: true });
  };

  return (
    <Reveal as="article" className={`work ${index % 2 ? 'work--flip' : ''}`} style={{ '--accent-card': p.accent }}>
      <Link
        to={to}
        className="work__frame"
        ref={frame}
        data-cursor="Case study"
        onClick={open}
        onMouseEnter={() => { sfx.tick(); prefetch('case'); }}
        onFocus={() => prefetch('case')}
        aria-label={`${p.name} case study`}
      >
        <div className={`work__media ${p.portrait ? 'work__media--portrait' : ''}`}>
          <video ref={video} src={mediaUrl(p.media, 'loop.mp4')} poster={mediaUrl(p.media, 'poster.jpg')} muted loop playsInline preload="metadata" />
        </div>
      </Link>
      <div className="work__body">
        <p className="work__kind">{p.kind} · {p.year}</p>
        <h3 className="work__title">
          <Link to={to} onClick={open} data-cursor="Case study">
            {p.name}<span className="work__arrow" aria-hidden="true">→</span>
          </Link>
        </h3>
        <p className="work__stack">{p.stack}</p>
        <p className="work__desc">{p.desc}</p>
        <LinkChips links={p.links} />
      </div>
    </Reveal>
  );
}
