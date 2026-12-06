import { useState } from 'react';
import type { Project } from '../lib/project';
import { MOCKUPS } from './Mockups';

export function MockupsView({ p }: { p: Project }) {
  const [focus, setFocus] = useState<string | null>(null);
  const shown = focus ? MOCKUPS.filter((m) => m.id === focus) : MOCKUPS;
  return (
    <div className="mockups-view">
      <div className="toolbar">
        <div className="segmented" role="radiogroup" aria-label="Mockup">
          <button role="radio" aria-checked={!focus} className={!focus ? 'seg active' : 'seg'} onClick={() => setFocus(null)}>All</button>
          {MOCKUPS.map((m) => (
            <button key={m.id} role="radio" aria-checked={focus === m.id} className={focus === m.id ? 'seg active' : 'seg'} onClick={() => setFocus(m.id)}>{m.title}</button>
          ))}
        </div>
      </div>
      <div className={focus ? 'mock-grid single' : 'mock-grid'}>
        {shown.map(({ id, title, C }) => (
          <figure key={id} className={`mock mock-${id}`}>
            <button className="mock-stage" onClick={() => setFocus(focus ? null : id)} aria-label={focus ? 'Show all mockups' : `Enlarge ${title}`}>
              <div className="mock-scale"><C p={p} /></div>
            </button>
            <figcaption>{title}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
