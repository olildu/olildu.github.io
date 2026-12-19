import {
  siFlutter, siDart, siPython, siFastapi, siTypescript, siGraphql, siRedis, siPostgresql, siDocker,
  siGooglecloud, siNodedotjs, siKotlin, siSocketdotio, siGithubactions, siGit, siLinux,
} from 'simple-icons';
import { STACK } from '../data/site.js';
import './Marquee.css';

const ICONS = {
  Flutter: siFlutter, Dart: siDart, Python: siPython, FastAPI: siFastapi, TypeScript: siTypescript,
  GraphQL: siGraphql, Redis: siRedis, PostgreSQL: siPostgresql, Docker: siDocker, 'Google Cloud': siGooglecloud,
  'Node.js': siNodedotjs, Kotlin: siKotlin, 'Socket.io': siSocketdotio, 'GitHub Actions': siGithubactions,
  Git: siGit, Linux: siLinux,
};
const iconFor = (name) => ICONS[name];

// Brands whose colour is near-black need inverting on the dark theme.
const isDark = (hex) => {
  const n = parseInt(hex, 16);
  return ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 < 60;
};

function Row({ hidden }) {
  return (
    <ul className="tools__row" aria-hidden={hidden || undefined}>
      {STACK.map((name) => {
        const ic = iconFor(name);
        if (!ic) return null;
        return (
          <li key={name} className={`tool ${isDark(ic.hex) ? 'tool--dark' : ''}`} style={{ '--brand': `#${ic.hex}` }} data-cursor={name}>
            <svg viewBox="0 0 24 24" width="22" height="22" role="img" aria-label={name}><path d={ic.path} /></svg>
            <span>{name}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Logos of the tools I use, scrolling forever; hover pauses and brings back their colour. */
export default function Marquee() {
  return (
    <div className="tools" aria-label="Tools I use">
      <div className="tools__track">
        <Row />
        <Row hidden />
      </div>
    </div>
  );
}
