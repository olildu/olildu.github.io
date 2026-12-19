import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import LinkChips from '../components/LinkChips.jsx';
import { IFolder } from '../components/Icons.jsx';
import { Reveal } from '../lib/motion.jsx';
import { ARCHIVE } from '../data/site.js';
import { sfx } from '../lib/sound.js';
import { CaseBar } from './CaseStudy.jsx';
import './Archive.css';

/** Smaller and older projects that don't get a full case study. */
export default function Archive() {
  useEffect(() => {
    document.title = 'Archive · Ebin Santhosh';
    if (!window.location.hash) window.scrollTo(0, 0);
  }, []);

  return (
    <div className="archive">
      <CaseBar title="Archive" back="/#work" />

      <main className="archive__col">
        <Reveal as="p" className="archive__kicker">Archive</Reveal>
        <Reveal as="h1" className="archive__title" delay={80}>Smaller and older projects</Reveal>
        <Reveal as="p" className="archive__lede" delay={160}>
          Projects that taught me something but don’t need a full write-up. The main work is on the home page.
        </Reveal>

        {ARCHIVE.length ? (
          <div className="archive__grid">
            {ARCHIVE.map((a, i) => (
              <Reveal key={a.name} delay={200 + i * 60} className={`acell ${a.wide ? 'is-wide' : ''}`}>
                <article className="acard">
                <div className="acard__top">
                  <span className="acard__index">{String(i + 1).padStart(2, '0')}</span>
                  <span className="acard__kind">{a.kind}</span>
                </div>
                <h2 className="acard__name">{a.name}</h2>
                <p className="acard__desc">{a.desc}</p>
                <div className="acard__foot">
                  {a.meta && <p className="acard__meta">{a.meta}</p>}
                  <LinkChips links={a.links} />
                </div>
                </article>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="archive__empty">
            <IFolder size={22} />
            <p>Nothing in here yet</p>
            <Link to="/#work" className="archive__pill">See selected work</Link>
          </div>
        )}

        <Reveal className="archive__foot" delay={120}>
          <Link to="/#work" className="archive__pill" data-cursor="Selected work" onMouseEnter={sfx.tick} onClick={sfx.click}>
            ← See selected work
          </Link>
        </Reveal>
      </main>
    </div>
  );
}
