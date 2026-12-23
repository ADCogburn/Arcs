import { useEffect, useState } from 'react';
import { flipArc, type Arc } from './arc/arc';
import { starterArc } from './arc/starter';
import { Canvas } from './canvas/Canvas';
import { HEADER_HEIGHT } from './canvas/geometry';

/** Tall, narrow screens such as phones start top to bottom. */
function openingArc(): Arc {
  return innerHeight - HEADER_HEIGHT > innerWidth * 1.2 ? flipArc(starterArc) : starterArc;
}

export function App() {
  const [arc, setArc] = useState(openingArc);
  const [notice, setNotice] = useState({ text: '', shown: false });

  useEffect(() => {
    if (!notice.shown) return;
    const timer = setTimeout(() => setNotice((n) => ({ ...n, shown: false })), 2400);
    return () => clearTimeout(timer);
  }, [notice]);

  const notBuilt = (what: string) => setNotice({ text: `${what} isn't built yet.`, shown: true });

  return (
    <>
      <header className="top-bar">
        <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
          <path d="M6 21C6 9 22 9 22 21" fill="none" stroke="#6fdc9b" strokeWidth="2.5" />
          <rect x="2" y="17" width="8" height="8" rx="2" fill="#edf5ec" />
          <rect x="18" y="17" width="8" height="8" rx="2" fill="#edf5ec" />
          <rect x="10" y="4" width="8" height="8" rx="2" fill="#6fdc9b" />
        </svg>
        <b className="brand">OSRS Arcs</b>
        <i className="divider" />
        <h1>{arc.name}</h1>
        <button type="button" className="button primary" onClick={() => notBuilt('Sharing')}>
          Share
        </button>
      </header>
      <Canvas arc={arc} onArcChange={setArc} onAddItem={() => notBuilt('Adding items')} />
      <div role="status" className={`notice${notice.shown ? ' shown' : ''}`}>
        {notice.text}
      </div>
    </>
  );
}
