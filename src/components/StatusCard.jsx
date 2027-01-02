import { useEffect, useState } from 'react';
import { sfx } from '../lib/sound.js';
import './StatusCard.css';

function useBengaluruTime() {
  const fmt = () => new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).format(new Date());
  const [t, setT] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setT(fmt()), 1000);
    return () => clearInterval(id);
  }, []);
  return t;
}

function dayPhase() {
  const h = Number(new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false }).format(new Date()));
  if (h >= 23 || h < 6) return 'probably asleep';
  if (h < 10) return 'morning coffee';
  if (h < 19) return 'at work';
  return 'side projects';
}

/** A little "where I'm at" panel for wide screens. Facts only, plus a live clock. */
export default function StatusCard() {
  const time = useBengaluruTime();
  const [hh, mm, ss] = time.split(':');
  return (
    <aside className="status" aria-label="Current status">
      <div className="status__bar">
        <i /><i /><i />
        <span>~/ebin/status</span>
      </div>
      <dl className="status__rows">
        <div className="status__clock">
          <dt>Bengaluru</dt>
          <dd>
            <span className="status__time">{hh}<b>:</b>{mm}<small>{ss}</small></span>
            <span className="status__phase">IST · {dayPhase()}</span>
          </dd>
        </div>
        <div>
          <dt>Now</dt>
          <dd>Software engineering intern at <strong>Posha</strong>, on the apps and services behind an AI cooking robot.</dd>
        </div>
        <div>
          <dt>Latest ship</dt>
          <dd>
            <a href="https://pub.dev/packages/api_atlas" target="_blank" rel="noopener noreferrer" data-cursor="pub.dev ↗" onMouseEnter={sfx.tick}>api_atlas</a>
            , a CLI that lists every backend call in a Flutter app.
          </dd>
        </div>
        <div>
          <dt>Open source</dt>
          <dd>
            <span className="status__merged">merged</span>
            <a href="https://github.com/immich-app/immich/pull/29054" target="_blank" rel="noopener noreferrer" data-cursor="immich#29054 ↗" onMouseEnter={sfx.tick}>immich #29054</a>
            {', '}
            <a href="https://github.com/aglose/apksim/pull/1294" target="_blank" rel="noopener noreferrer" data-cursor="apksim#1294 ↗" onMouseEnter={sfx.tick}>apksim{'\u00a0'}#1294</a>
            {', '}
            <a href="https://github.com/aglose/apksim/pull/1423" target="_blank" rel="noopener noreferrer" data-cursor="apksim#1423 ↗" onMouseEnter={sfx.tick}>#1423</a>
            {', '}
            <a href="https://github.com/eneskirca/nodeterm/pull/1544" target="_blank" rel="noopener noreferrer" data-cursor="nodeterm#1544 ↗" onMouseEnter={sfx.tick}>nodeterm{'\u00a0'}#1544</a>
          </dd>
        </div>
        <div>
          <dt>Studying</dt>
          <dd>B.Tech IT, Manipal University Jaipur, class of 2027.</dd>
        </div>
      </dl>
    </aside>
  );
}
