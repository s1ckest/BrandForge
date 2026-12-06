import type { Update } from '../App';
import { describeColor, formatHsl, formatRgb, hexToRgb, rgbToHsl } from '../lib/color';
import { formatRatio } from '../lib/contrast';
import { ROLES } from '../lib/palette';
import { accessiblePairs, generateSection, inkOn, roles, type Project } from '../lib/project';
import { fontStack, pairingById } from '../lib/typography';
import { Mark } from './Mockups';

type Props = { p: Project; update: Update; onExport: () => void; busy: boolean };

export function GuidelinesView({ p, update, onExport, busy }: Props) {
  const r = roles(p);
  const pairing = pairingById(p.pairingId);
  const head = { fontFamily: fontStack(pairing.heading), fontWeight: pairing.headingWeight };
  const edit = (id: string, body: string) => update((x) => ({ ...x, guidelines: x.guidelines.map((g) => (g.id === id ? { ...g, body, edited: true } : g)) }));
  const reset = (id: string) => update((x) => ({ ...x, guidelines: x.guidelines.map((g) => (g.id === id ? { ...g, body: generateSection(x, id), edited: false } : g)) }));

  const sectionEl = (id: string) => {
    const g = p.guidelines.find((s) => s.id === id);
    if (!g) return null;
    return (
      <section className="g-section" key={id}>
        <div className="g-section-head">
          <h2 style={{ ...head, color: r.dark }}>{g.title}</h2>
          {g.edited ? (
            <button className="text-btn" onClick={() => reset(id)}>Reset to generated</button>
          ) : (
            <span className="g-auto">Updates with your brand</span>
          )}
        </div>
        <textarea
          className="g-text"
          value={g.body}
          onChange={(e) => edit(id, e.target.value)}
          aria-label={`${g.title} text`}
          rows={Math.max(3, g.body.split('\n').length + Math.ceil(g.body.length / 90))}
        />
      </section>
    );
  };

  return (
    <div className="guidelines-view">
      <div className="toolbar">
        <span className="toolbar-hint">Click any paragraph to edit it. Edited sections stop auto-updating until you reset them.</span>
        <button className="btn primary" onClick={onExport} disabled={busy}>{busy ? 'Building PDF…' : 'Export PDF'}</button>
      </div>
      <article className="doc" style={{ color: r.dark }}>
        <header className="doc-cover" style={{ background: r.primary }}>
          <Mark p={p} size={44} bg={r.light} color={r.primary} />
          <h1 style={{ ...head, color: inkOn(p, r.primary) }}>{p.name || 'Your brand'}</h1>
          {p.tagline && <p style={{ color: inkOn(p, r.primary) }}>{p.tagline}</p>}
        </header>
        <div className="doc-body" style={{ background: r.light }}>
          {sectionEl('story')}
          {sectionEl('voice')}
          <section className="g-section">
            <h2 style={{ ...head, color: r.dark }}>Color palette</h2>
            <div className="g-swatches">
              {p.swatches.map((s, i) => {
                const rgb = hexToRgb(s.hex)!;
                return (
                  <div key={s.id} className="g-swatch">
                    <div style={{ background: s.hex }} />
                    <strong>{ROLES[i]}</strong>
                    <span>{describeColor(s.hex)}</span>
                    <span className="tabular">{s.hex}</span>
                    <span className="tabular">{formatRgb(rgb)}</span>
                    <span className="tabular">{formatHsl(rgbToHsl(rgb))}</span>
                  </div>
                );
              })}
            </div>
          </section>
          {sectionEl('color')}
          <section className="g-section">
            <h3 style={{ ...head, color: r.dark }}>Accessible combinations</h3>
            <ul className="g-pairs">
              {accessiblePairs(p).slice(0, 8).map((x) => (
                <li key={`${x.fg}-${x.bg}`}>
                  <span className="g-pair-chip" style={{ background: p.swatches[x.bg].hex, color: p.swatches[x.fg].hex }}>Aa</span>
                  {ROLES[x.fg]} on {ROLES[x.bg]} <span className="tabular">{formatRatio(x.ratio)}</span> <strong>{x.level}</strong>
                </li>
              ))}
            </ul>
          </section>
          {sectionEl('type')}
          {sectionEl('logo')}
          {sectionEl('imagery')}
        </div>
      </article>
    </div>
  );
}
