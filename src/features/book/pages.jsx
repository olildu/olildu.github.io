// The notebook's pages. Six sheets, twelve faces: face 2i is the front of sheet i (a right-hand
// page), face 2i+1 is its back (a left-hand page once turned). Copy comes from src/data/site.js
// wherever it exists there, so the book and the rest of the site never disagree.

import { EXPERIENCE, OPEN_SOURCE, PERSON, PROJECTS, STACK } from '../../data/site.js';
import { Arrow, Beam, Bus, Chat, Check, Envelope, Phone, Ring, Robot, Star, Terminal, Wave } from './doodles.jsx';

const posha = EXPERIENCE.find((e) => e.company === 'Posha');
const smollan = EXPERIENCE.find((e) => e.company.startsWith('Smollan'));
const immich = OPEN_SOURCE.find((o) => o.url.includes('immich'));
const apksim = OPEN_SOURCE.filter((o) => o.url.includes('apksim'));
const nodeterm = OPEN_SOURCE.find((o) => o.url.includes('eneskirca/nodeterm'));
const proj = Object.fromEntries(PROJECTS.map((p) => [p.slug, p]));
const firstLink = (p) => (p.links.find((l) => l.kind === 'github') || p.links[0]).url;

const LANGUAGES = ['Python', 'Dart', 'Java', 'C++', 'JavaScript / TypeScript', 'SQL'];
// The stack list repeats a few languages; the checklist shows each thing once.
const LANG_SET = new Set(['Python', 'Dart', 'Java', 'TypeScript', 'JavaScript', 'SQL']);

function Ext({ href, children, className = '' }) {
  return (
    <a className={`ab-link ${className}`} href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

function Tape({ className = '' }) {
  return <span className={`ab-tape ${className}`} aria-hidden="true" />;
}

/* ---------- covers ---------- */

function Cover() {
  return (
    <div className="ab-cover">
      <div className="ab-cover__mono" aria-hidden="true">
        <span>E</span><span>S</span>
      </div>
      <div className="ab-cover__label">
        <span className="ab-cover__kicker">field notes</span>
        <span className="ab-cover__name">{PERSON.name}</span>
      </div>
      <span className="ab-band" aria-hidden="true" />
    </div>
  );
}

function BackCover() {
  return (
    <div className="ab-cover ab-cover--back">
      <span className="ab-band ab-band--back" aria-hidden="true" />
      <div className="ab-cover__mono ab-cover__mono--small" aria-hidden="true">
        <span>E</span><span>S</span>
      </div>
      <p className="ab-cover__found">
        if found, please return to<br />
        {PERSON.email}
      </p>
    </div>
  );
}

/* ---------- spread 1: hello ---------- */

function Belongs() {
  return (
    <div className="ab-page ab-page--endpaper">
      <p className="ab-belongs">
        this notebook belongs to
        <span className="ab-belongs__name">{PERSON.name}</span>
      </p>
      <figure className="ab-polaroid">
        <Tape className="ab-tape--tl" />
        <Tape className="ab-tape--br" />
        <img src={PERSON.avatar} alt="Ebin Santhosh" draggable="false" />
        <figcaption>that's me</figcaption>
      </figure>
      <p className="ab-margin ab-margin--belongs">
        Bengaluru <Star />
      </p>
    </div>
  );
}

function Hello() {
  return (
    <div className="ab-page">
      <h2 className="ab-h">
        Hi, I'm Ebin <Wave className="ab-h__doodle" />
      </h2>
      <p className="ab-lead">
        I'm a software engineer in Bengaluru, studying IT at Manipal University Jaipur and
        interning at Posha.
      </p>
      <p className="ab-lead">
        I like building <mark className="ab-hl">backends, sync, caching</mark> and{' '}
        <mark className="ab-hl">developer tools</mark>.
      </p>
      <ul className="ab-list ab-list--arrows">
        <li><b>now</b> SWE intern at Posha</li>
        <li><b>before</b> Smollan India, for Google</li>
        <li><b>studying</b> B.Tech IT, class of 2027</li>
        <li><b>open source</b> PRs in immich, apksim, nodeterm</li>
      </ul>
      <div className="ab-term" aria-label="whoami">
        <p><span className="ab-term__ps">$</span> whoami</p>
        <p>ebin santhosh</p>
        <p><span className="ab-term__ps">$</span> cat now.txt</p>
        <p>swe intern @ posha</p>
        <p><span className="ab-term__ps">$</span> <span className="ab-term__cursor" /></p>
      </div>
      <p className="ab-red ab-turn-hint">
        turn the page <Arrow />
      </p>
    </div>
  );
}

/* ---------- spread 2: now and before ---------- */

function RightNow() {
  return (
    <div className="ab-page">
      <p className="ab-kicker">June 2026 → now</p>
      <h2 className="ab-h">Right now</h2>
      <p className="ab-role">
        Software Engineering Intern at <Ext href={posha.url}>Posha</Ext>, {posha.where === 'BLR' ? 'Bengaluru' : posha.where}
      </p>
      <div className="ab-robot-note">
        <Robot className="ab-ink-blue" />
        <p>
          working across a <b>TypeScript GraphQL API</b>, a <b>Java service</b> and the{' '}
          <b>Flutter apps</b> for an AI cooking robot
        </p>
      </div>
      <p className="ab-sub">notes so far</p>
      <ul className="ab-list ab-list--dash">
        <li>fixed a production slowdown: uncancelled GraphQL calls were saturating the connection pool</li>
        <li>cut app start from <span className="ab-strike">8</span> <span className="ab-red">2</span> calls</li>
        <li>built an offline retry queue so saves survive flaky networks</li>
      </ul>
    </div>
  );
}

function Before() {
  return (
    <div className="ab-page">
      <p className="ab-kicker">2024 → May 2026</p>
      <h2 className="ab-h">Before</h2>
      <div className="ab-timeline">
        <div className="ab-timeline__item">
          <p className="ab-role">
            {smollan.role} at Smollan India, for Google <span className="ab-pencil">(remote)</span>
          </p>
          <p>
            built <b>OneHub</b>, the platform Google's deployment teams across the UK, NAMER and
            APAC run on
          </p>
          <p className="ab-stackline">
            FastAPI + Redis caching → latency
            <span className="ab-ringed">−25%<Ring /></span>
          </p>
          <p className="ab-pencil">containers on GCP Cloud Run, shipped through CI/CD</p>
        </div>
        <div className="ab-timeline__item">
          <p className="ab-kicker ab-kicker--inline">2023 → May 2027 (expected)</p>
          <p className="ab-role">B.Tech, Information Technology, Manipal University Jaipur</p>
          <p className="ab-pencil">where most of the side projects started</p>
        </div>
      </div>
    </div>
  );
}

/* ---------- spread 3: things I've built ---------- */

const BUILT = [
  { slug: 'api-atlas', Doodle: Terminal, line: 'lists every REST and GraphQL call a Flutter app makes, just by reading its source' },
  { slug: 'bmtc-live', Doodle: Bus, line: 'every way across Bengaluru by bus and metro, ranked by live arrival' },
  { slug: 'nodeterm', Doodle: Phone, line: 'an iOS Simulator node, an Android emulator helper and record-and-replay UI tests for agents' },
  { slug: 'linkup', Doodle: Chat, line: 'a dating app for college students, with real-time chat and an offline-first Flutter app' },
  { slug: 'hotdrop', Doodle: Beam, line: 'phone to PC file sharing with no cable and no internet: BLE, a hotspot and TLS' },
];

function BuiltItem({ slug, Doodle, line }) {
  const p = proj[slug];
  if (!p) return null;
  return (
    <li className="ab-built">
      <Doodle className="ab-built__doodle" />
      <div>
        <p className="ab-built__name">
          <Ext href={firstLink(p)}>{p.name}</Ext>
          <span className="ab-built__year">{p.year}</span>
        </p>
        <p className="ab-built__line">{line}</p>
        <p className="ab-built__stack">{p.stack}</p>
      </div>
    </li>
  );
}

function BuiltA() {
  return (
    <div className="ab-page">
      <h2 className="ab-h">Things I've built</h2>
      <ol className="ab-built-list">
        {BUILT.slice(0, 3).map((b) => <BuiltItem key={b.slug} {...b} />)}
      </ol>
    </div>
  );
}

function BuiltB() {
  return (
    <div className="ab-page">
      <p className="ab-kicker">(continued)</p>
      <ol className="ab-built-list ab-built-list--b" start={4}>
        {BUILT.slice(3).map((b) => <BuiltItem key={b.slug} {...b} />)}
      </ol>
      <p className="ab-red ab-margin ab-margin--built">
        everything else lives on <Ext href={PERSON.github}>github.com/olildu</Ext>
      </p>
    </div>
  );
}

/* ---------- spread 4: toolbox and open source ---------- */

function Toolbox() {
  return (
    <div className="ab-page">
      <h2 className="ab-h">Toolbox</h2>
      <p className="ab-sub">languages</p>
      <ul className="ab-checks ab-checks--flow">
        {LANGUAGES.map((l) => <li key={l}><Check />{l}</li>)}
      </ul>
      <p className="ab-sub">stack</p>
      <ul className="ab-checks">
        {STACK.filter((s) => !LANG_SET.has(s)).map((s) => <li key={s}><Check />{s}</li>)}
      </ul>
      <p className="ab-margin ab-margin--tools">
        happiest on <mark className="ab-hl">backends, sync, caching, dev tools</mark>
      </p>
    </div>
  );
}

function OpenSource() {
  return (
    <div className="ab-page">
      <h2 className="ab-h">Open source</h2>
      <a className="ab-ticket" href={immich.url} target="_blank" rel="noreferrer">
        <Tape className="ab-tape--ticket" />
        <span className="ab-ticket__top">
          <span>immich-app / immich</span>
          <span className="ab-ticket__stamp">merged</span>
        </span>
        <span className="ab-ticket__pr">PR #29054</span>
        <span className="ab-ticket__body">
          fixed a duplicate login page caused by Android's singleTask warm start
        </span>
        <span className="ab-ticket__foot">
          <span>★ 125k+ stars</span>
          <span>admit one</span>
        </span>
      </a>
      <ul className="ab-list ab-list--arrows">
        <li>
          <b>apksim</b>
          {apksim.map((o) => (
            <span key={o.url}><Ext href={o.url}>#{o.url.split('/').pop()}</Ext>{' '}</span>
          ))}
          <span className="ab-pencil">merged: launch fixes on Mac</span>
        </li>
        <li>
          <b>nodeterm</b>
          <Ext href={nodeterm.url}>#{nodeterm.url.split('/').pop()}</Ext>{' '}
          <span className="ab-pencil">merged: closed sessions by project</span>
        </li>
      </ul>
      <p className="ab-sub">and my own, in the open</p>
      <ul className="ab-list ab-list--arrows">
        {OPEN_SOURCE.filter((o) => o !== immich && o !== nodeterm && !apksim.includes(o)).map((o) => (
          <li key={o.url}>
            <Ext href={o.url}>{o.title.split(':')[0]}</Ext>{' '}
            <span className="ab-pencil">on {o.outlet}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- spread 5: space for you, say hi ---------- */

// PLACEHOLDER: there are no facts yet about hobbies, music or photos, so this page is left
// for Ebin to fill in. Replace the sticky note with real content when it exists.
function SpaceForYou() {
  return (
    <div className="ab-page ab-page--blank" data-placeholder="space-for-you">
      <h2 className="ab-h ab-h--pencil">Space for you</h2>
      <div className="ab-sticky">
        <Tape className="ab-tape--sticky" />
        Ebin: add your own here (hobbies, photos, songs)
      </div>
    </div>
  );
}

function SayHi() {
  return (
    <div className="ab-page ab-page--endpaper">
      <h2 className="ab-h">Say hi</h2>
      <p className="ab-lead">Email is the quickest way to reach me.</p>
      <a className="ab-mail" href={`mailto:${PERSON.email}`}>{PERSON.email}</a>
      <ul className="ab-list ab-list--arrows ab-list--links">
        <li><Ext href={PERSON.github}>GitHub</Ext> <span className="ab-pencil">olildu</span></li>
        <li><Ext href={PERSON.linkedin}>LinkedIn</Ext> <span className="ab-pencil">ebinsanthosh</span></li>
        <li><Ext href={PERSON.resume}>Resume</Ext> <span className="ab-pencil">PDF</span></li>
      </ul>
      <Envelope className="ab-envelope" />
      <p className="ab-red ab-margin ab-margin--thanks">thanks for reading</p>
    </div>
  );
}

/** In face order. `paper` picks the ruling; `title` feeds the toolbar and screen readers. */
export const FACES = [
  { title: 'Cover', kind: 'cover', Page: Cover },
  { title: 'This notebook belongs to', kind: 'endpaper', Page: Belongs },
  { title: "Hi, I'm Ebin", paper: 'grid', Page: Hello },
  { title: 'Right now', paper: 'dots', Page: RightNow },
  { title: 'Before', paper: 'grid', Page: Before },
  { title: "Things I've built", paper: 'dots', Page: BuiltA },
  { title: "Things I've built (continued)", paper: 'dots', Page: BuiltB },
  { title: 'Toolbox', paper: 'grid', Page: Toolbox },
  { title: 'Open source', paper: 'dots', Page: OpenSource },
  { title: 'Space for you', paper: 'grid', Page: SpaceForYou },
  { title: 'Say hi', kind: 'endpaper', Page: SayHi },
  { title: 'Back cover', kind: 'cover', Page: BackCover },
];

export const SHEETS = FACES.length / 2;
