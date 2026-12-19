import { useEffect, useState } from 'react';
import Nav from '../components/Nav.jsx';
import Avatar from '../components/Avatar.jsx';
import StatusCard from '../components/StatusCard.jsx';
import Marquee from '../components/Marquee.jsx';
import WorkCard from '../components/WorkCard.jsx';
import CommitLog from '../components/CommitLog.jsx';
import PixelParade from '../components/PixelParade.jsx';
import Blueprint from '../components/Blueprint.jsx';
import { Meadow } from '../components/Sky.jsx';
import { ICopy, IGrid, IUser, ICommit, IBranch } from '../components/Icons.jsx';
import { Reveal } from '../lib/motion.jsx';
import { sfx } from '../lib/sound.js';
import { EXPERIENCE, OPEN_SOURCE, PERSON, PROJECTS } from '../data/site.js';
import './Home.css';

const SECTIONS = [
  { id: 'intro', label: 'Intro', Icon: IUser },
  { id: 'work', label: 'Work', Icon: IGrid },
  { id: 'experience', label: 'Experience', Icon: ICommit },
  { id: 'opensource', label: 'Open source', Icon: IBranch },
];

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PERSON.email);
      sfx.copy();
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      location.href = `mailto:${PERSON.email}`;
    }
  };
  return (
    <button className="copy-email" onClick={copy} data-cursor={copied ? 'Copied!' : 'Copy email'} onMouseEnter={sfx.tick}>
      <span>{PERSON.email}</span>
      {copied ? <em>Copied</em> : <ICopy size={13} />}
    </button>
  );
}

function SectionIndex() {
  // Right-edge tick index for wide screens; mirrors the nav.
  const [active, setActive] = useState('intro');
  useEffect(() => {
    const on = () => {
      let cur = 'intro';
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= innerHeight * 0.4) cur = s.id;
      }
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = SECTIONS.at(-1).id;
      setActive(cur);
    };
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  return (
    <nav className="index" aria-hidden="true">
      {SECTIONS.map((s, i) => (
        <a key={s.id} href={`#${s.id}`} className={active === s.id ? 'is-active' : ''} tabIndex={-1}>
          <span className="index__num">0{i + 1}</span>
          <span className="index__tick" />
          <span className="index__label">{s.label}</span>
        </a>
      ))}
    </nav>
  );
}

export default function Home() {
  useEffect(() => { document.title = 'Ebin Santhosh, Software Engineer'; }, []);

  return (
    <div className="home">
      <Blueprint />
      <Nav items={SECTIONS} />
      <PixelParade />
      <SectionIndex />

      <main className="home__frame">
        <section id="intro" className="intro">
          <div className="intro__main">
            <Reveal data-bp="avatar"><Avatar /></Reveal>
            <Reveal delay={80} data-bp>
              <h1 className="intro__name">Hey, I'm {PERSON.name}</h1>
              <p className="intro__role">
                {PERSON.role}
                <span className="flag" data-tip="India" data-cursor="Bengaluru, India" tabIndex={0} aria-label="India">
                  <svg viewBox="0 0 18 12" width="18" height="12" aria-hidden="true">
                    <rect width="18" height="4" fill="#ff9933" />
                    <rect y="4" width="18" height="4" fill="#fff" />
                    <rect y="8" width="18" height="4" fill="#138808" />
                    <circle cx="9" cy="6" r="1.4" fill="none" stroke="#000080" strokeWidth=".5" />
                  </svg>
                </span>
              </p>
            </Reveal>
            <Reveal delay={160} data-bp>
              <p className="intro__bio">
                I build the parts of software people don't see: APIs, sync, caching, and the tools that show what an app is actually doing.
                Right now I'm a software engineering intern at <mark className="hl hl--blue">Posha</mark>, on the apps and services behind an AI cooking robot.
              </p>
            </Reveal>
            <Reveal delay={240} data-bp>
              <p className="intro__bio">
                I've shipped across <mark className="hl hl--green">backend, mobile and dev tooling</mark>, from FastAPI services for Google's
                deployment teams to a static analyser for Flutter apps. I'm in the final year of my <mark className="hl hl--peach">B.Tech in IT</mark> at Manipal University Jaipur.
              </p>
            </Reveal>
            <Reveal delay={320} data-bp>
              <div className="intro__links">
                <a href={PERSON.linkedin} target="_blank" rel="noopener noreferrer" data-cursor="LinkedIn ↗" onMouseEnter={sfx.tick}>LinkedIn</a>
                <span aria-hidden="true">·</span>
                <a href={PERSON.github} target="_blank" rel="noopener noreferrer" data-cursor="GitHub ↗" onMouseEnter={sfx.tick}>GitHub</a>
                <span aria-hidden="true">·</span>
                <a href={PERSON.resume} target="_blank" rel="noopener noreferrer" data-cursor="Resume ↗" onMouseEnter={sfx.tick}>Resume</a>
                <span aria-hidden="true">·</span>
                <CopyEmail />
              </div>
            </Reveal>
          </div>
          <Reveal delay={400} className="intro__side" data-bp>
            <StatusCard />
          </Reveal>
        </section>

        <Reveal delay={420} data-bp><Marquee /></Reveal>

        <section id="work" className="section section--wide">
          <Reveal><h2 className="eyebrow">Selected work</h2></Reveal>
          <div className="work-list">
            {PROJECTS.map((p, i) => <WorkCard key={p.slug} project={p} index={i} />)}
          </div>
        </section>

        <div className="split">
          <section id="experience" className="section">
            <Reveal><h2 className="eyebrow">Experience</h2></Reveal>
            <Reveal><CommitLog items={EXPERIENCE} /></Reveal>
          </section>

          <section id="opensource" className="section">
            <Reveal><h2 className="eyebrow">Open source</h2></Reveal>
            <ul className="os">
              {OPEN_SOURCE.map((o, i) => (
                <Reveal as="li" key={o.url} delay={i * 60}>
                  <a href={o.url} target="_blank" rel="noopener noreferrer" data-cursor={`${o.outlet} ↗`} onMouseEnter={sfx.tick}>
                    <span className="os__title">{o.title}</span>
                    <span className="os__outlet">{o.outlet} ↗</span>
                  </a>
                </Reveal>
              ))}
            </ul>
            <Reveal className="elsewhere">
              <h2 className="eyebrow">Elsewhere</h2>
              <dl>
                <div><dt>Code</dt><dd><a href={PERSON.github} target="_blank" rel="noopener noreferrer" data-cursor="GitHub ↗">github.com/olildu</a></dd></div>
                <div><dt>Work</dt><dd><a href={PERSON.linkedin} target="_blank" rel="noopener noreferrer" data-cursor="LinkedIn ↗">linkedin.com/in/ebinsanthosh</a></dd></div>
                <div><dt>Resume</dt><dd><a href={PERSON.resume} target="_blank" rel="noopener noreferrer" data-cursor="Resume ↗">One page, PDF</a></dd></div>
                <div><dt>Mail</dt><dd><button className="elsewhere__mail" onClick={() => window.dispatchEvent(new CustomEvent('eb:open-letter'))} data-cursor="Write to me">{PERSON.email}</button></dd></div>
              </dl>
            </Reveal>
          </section>
        </div>

        <Reveal as="footer" className="foot">
          <p>Thanks for stopping by.</p>
          <p className="foot__muted">
            Built from scratch with React, a lot of WebAudio and no templates.{' '}
            <button className="foot__link" onClick={() => window.dispatchEvent(new CustomEvent('eb:open-book', { detail: {} }))} data-cursor="Open the notebook">More about me</button>
            {' · '}© {new Date().getFullYear()}
          </p>
        </Reveal>
      </main>
      <Meadow />
      <PixelParade variant="road" />
    </div>
  );
}
