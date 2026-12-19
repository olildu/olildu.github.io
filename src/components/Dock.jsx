import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Robot from './Robot.jsx';
import { IArrowUp, IFile, IFolder, IGitHub, ILinkedIn, IMail, IMute, ISound } from './Icons.jsx';
import { isMuted, onMuteChange, setMuted, sfx } from '../lib/sound.js';
import { scrollToTarget } from '../lib/motion.jsx';
import { prefetch } from '../lib/features.js';
import { PERSON } from '../data/site.js';
import './Dock.css';

const LINES = [
  "Beep. I'm Bit. I keep an eye on this page.",
  'Try the gamepad up top. My best is 41.',
  "Click Ebin's photo. There's a notebook in there.",
  'The bus tracker is live. Real buses, right now.',
  'Things cross the top of the page. Click them.',
  'Night mode makes the city light up. Try the moon.',
  'Every sound here is made in code. No audio files.',
  'Want to say hi? The envelope opens a typewriter.',
  'Each project has a GitHub chip. Go read the code.',
];

export default function Dock() {
  const [mood, setMood] = useState('idle');
  const [bubble, setBubble] = useState(null);
  const [muted, setMutedState] = useState(isMuted);
  const lineIdx = useRef(0);
  const timers = useRef([]);

  useEffect(() => onMuteChange(setMutedState), []);
  useEffect(() => {
    // Warm the letter and notebook chunks a little after load.
    const id = setTimeout(() => { prefetch('letter'); prefetch('book'); }, 2500);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // First visit: if nobody has found the notebook after a while, Bit points it out.
  useEffect(() => {
    let seen = false;
    try { seen = localStorage.getItem('eb-book-opened') === '1' || sessionStorage.getItem('eb-nudged') === '1'; } catch {}
    if (seen) return;
    const t = setTimeout(() => {
      try {
        if (localStorage.getItem('eb-book-opened') === '1') return;
        sessionStorage.setItem('eb-nudged', '1');
      } catch {}
      if (location.pathname !== '/' || scrollY > 400 || document.documentElement.classList.contains('overlay-open')) return;
      say("Psst. Click Ebin's photo, there's a notebook in there.");
    }, 8000);
    return () => clearTimeout(t);
  }, []);

  const say = (line) => {
    timers.current.forEach(clearTimeout);
    sfx.chirp();
    setMood('excited');
    setBubble(line);
    timers.current = [
      setTimeout(() => setMood('happy'), 700),
      setTimeout(() => { setBubble(null); setMood('idle'); }, 4200),
    ];
  };

  const talk = () => {
    say(LINES[lineIdx.current % LINES.length]);
    lineIdx.current += 1;
  };

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    if (!next) sfx.boop();
  };

  const openLetter = () => { sfx.open(); window.dispatchEvent(new CustomEvent('eb:open-letter')); };

  return (
    <nav className="dock" aria-label="Quick links">
      {bubble && <div className="dock__bubble" role="status" key={bubble}>{bubble}</div>}
      <button
        className="dock__robot"
        onClick={talk}
        onMouseEnter={() => { sfx.tick(); if (mood === 'idle') setMood('happy'); }}
        onMouseLeave={() => { if (mood === 'happy' && !bubble) setMood('idle'); }}
        data-cursor="Say hi to Bit"
        aria-label="Say hi to Bit, the robot"
      >
        <Robot mood={mood} />
      </button>
      <span className="dock__sep" />
      <Link to="/archive" className="dock__btn" data-cursor="Archive" aria-label="Archive" onMouseEnter={sfx.tick} onClick={sfx.click}><IFolder size={17} /></Link>
      <button className="dock__btn" data-cursor="Write to me" aria-label="Write to me" onMouseEnter={sfx.tick} onClick={openLetter}><IMail size={17} /></button>
      <a className="dock__btn" href={PERSON.resume} target="_blank" rel="noopener noreferrer" data-cursor="Resume ↗" aria-label="Resume" onMouseEnter={sfx.tick}><IFile size={17} /></a>
      <a className="dock__btn" href={PERSON.linkedin} target="_blank" rel="noopener noreferrer" data-cursor="LinkedIn ↗" aria-label="LinkedIn" onMouseEnter={sfx.tick}><ILinkedIn size={17} /></a>
      <a className="dock__btn" href={PERSON.github} target="_blank" rel="noopener noreferrer" data-cursor="GitHub ↗" aria-label="GitHub" onMouseEnter={sfx.tick}><IGitHub size={17} /></a>
      <button className="dock__btn" onClick={toggleSound} data-cursor={muted ? 'Sound off' : 'Sound on'} aria-label={muted ? 'Turn sound on' : 'Turn sound off'} aria-pressed={!muted} onMouseEnter={sfx.tick}>
        {muted ? <IMute size={17} /> : <ISound size={17} />}
      </button>
      <span className="dock__sep" />
      <button className="dock__top" onClick={() => { sfx.click(); scrollToTarget(0, { offset: 0 }); }} data-cursor="Back to top" onMouseEnter={sfx.tick}>
        <IArrowUp size={14} /> Top
      </button>
    </nav>
  );
}
