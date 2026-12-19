import { GitHubMark, IPackage } from './Icons.jsx';
import { sfx } from '../lib/sound.js';
import './LinkChips.css';

/** Where a project lives: live site, GitHub, package registry. Used on cards and case pages. */
export default function LinkChips({ links, size = 'md' }) {
  if (!links?.length) return null;
  return (
    <div className={`chips chips--${size}`}>
      {links.map((l) => (
        <a
          key={l.url}
          className={`chip chip--${l.kind}`}
          href={l.url}
          target="_blank"
          rel="noopener noreferrer"
          data-cursor={`${l.label} ↗`}
          onMouseEnter={sfx.tick}
          onClick={(e) => e.stopPropagation()}
        >
          {l.kind === 'live' && <i className="chip__dot" aria-hidden="true" />}
          {l.kind === 'github' && <GitHubMark />}
          {l.kind === 'package' && <IPackage size={13} />}
          <span>{l.label}</span>
          {l.kind === 'live' && <span className="chip__host">{new URL(l.url).host}</span>}
          <span className="chip__ext" aria-hidden="true">↗</span>
        </a>
      ))}
    </div>
  );
}
