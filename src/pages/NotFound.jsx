import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Robot from '../components/Robot.jsx';
import { sfx } from '../lib/sound.js';
import './NotFound.css';

export default function NotFound() {
  useEffect(() => { document.title = 'Not found · Ebin Santhosh'; }, []);
  return (
    <main className="nf">
      <div className="nf__card">
        <div className="nf__robot"><Robot mood="idle" size={72} /></div>
        <p className="nf__code">404 · route not found</p>
        <h1>This page took a wrong turn.</h1>
        <p className="nf__copy">The link might be old, or the URL has a typo. Bit checked every route and came back empty.</p>
        <pre className="nf__trace">{`GET ${typeof location !== 'undefined' ? location.pathname : '/'}\n→ 404 Not Found`}</pre>
        <div className="nf__actions">
          <Link to="/#work" className="nf__btn nf__btn--dark" onClick={sfx.click} data-cursor="See the work">See the work</Link>
          <Link to="/" className="nf__btn" onClick={sfx.click} data-cursor="Home">Back to home</Link>
        </div>
      </div>
    </main>
  );
}
