import type { Update } from '../App';
import { briefText, roles, type Project } from '../lib/project';
import { FONTS, fontStack, rankPairings, TYPE_SCALE } from '../lib/typography';

export function TypeView({ p, update }: { p: Project; update: Update }) {
  const ranked = rankPairings(briefText(p), roles(p).primary);
  const r = roles(p);
  const current = ranked.find((x) => x.pairing.id === p.pairingId)!.pairing;
  return (
    <div className="type-view">
      <section className="specimen" style={{ background: r.light, color: r.dark }} aria-label="Type specimen">
        <div className="specimen-meta">
          <span>{current.heading} {current.headingWeight}</span>
          <span>{current.body} 400</span>
        </div>
        {TYPE_SCALE.map((s) => {
          const heading = s.size >= 25;
          return (
            <div key={s.name} className="scale-row">
              <span className="scale-label">{s.name}<br /><span className="tabular">{s.size}/{Math.round(s.size * s.line)}</span></span>
              <span style={{ fontFamily: fontStack(heading ? current.heading : current.body), fontWeight: heading ? current.headingWeight : 400, fontSize: s.size, lineHeight: s.line }}>
                {heading ? p.tagline || p.name || 'The quick brown fox' : p.description || 'Body copy sets the rhythm of every page. Keep lines between 45 and 75 characters.'}
              </span>
            </div>
          );
        })}
        <p className="specimen-note">{current.rationale}</p>
      </section>
      <section className="pairings" aria-label="Suggested pairings">
        <h2 className="section-title">Pairings ranked for {p.name || 'this brand'}</h2>
        <div className="pairing-list" role="radiogroup">
          {ranked.map(({ pairing, reasons }, idx) => (
            <button key={pairing.id} role="radio" aria-checked={pairing.id === p.pairingId} className={pairing.id === p.pairingId ? 'pairing active' : 'pairing'} onClick={() => update((x) => ({ ...x, pairingId: pairing.id }))}>
              <span className="pairing-rank tabular">{idx + 1}</span>
              <span className="pairing-head" style={{ fontFamily: fontStack(pairing.heading), fontWeight: pairing.headingWeight }}>{p.name || pairing.name}</span>
              <span className="pairing-body" style={{ fontFamily: fontStack(pairing.body) }}>{pairing.name}: {pairing.heading} with {pairing.body}</span>
              {reasons.length > 0 && <span className="pairing-why">{reasons.join(' · ')}</span>}
              <span className="pairing-lic">OFL-1.1 · {FONTS[pairing.heading].designer}; {FONTS[pairing.body].designer}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
