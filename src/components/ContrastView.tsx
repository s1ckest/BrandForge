import { useState } from 'react';
import type { Notify, Update } from '../App';
import { fixContrast, formatRatio, wcag } from '../lib/contrast';
import { ROLES } from '../lib/palette';
import type { Project } from '../lib/project';
import { fontStack, pairingById } from '../lib/typography';

type Props = { p: Project; update: Update; notify: Notify };

const Badge = ({ ok, label }: { ok: boolean; label: string }) => (
  <span className={ok ? 'badge pass' : 'badge fail'}>
    <span aria-hidden="true">{ok ? '✓' : '✕'}</span> {label}
    <span className="sr-only">{ok ? 'passes' : 'fails'}</span>
  </span>
);

export function ContrastView({ p, update, notify }: Props) {
  const [pair, setPair] = useState<[number, number]>([4, 3]); // Dark text on Light
  const [fg, bg] = pair;
  const f = p.swatches[fg], b = p.swatches[bg];
  const res = wcag(f.hex, b.hex);
  const pairing = pairingById(p.pairingId);

  const fix = (target: number) => {
    if (f.locked) return notify(`${ROLES[fg]} is locked. Unlock it to adjust.`);
    const hex = fixContrast(f.hex, b.hex, target);
    if (!hex) return notify(`No lightness of ${ROLES[fg]} reaches ${target}:1 on ${ROLES[bg]}`);
    update((x) => ({ ...x, swatches: x.swatches.map((s, i) => (i === fg ? { ...s, hex } : s)) }));
    notify(`${ROLES[fg]} adjusted to ${hex}`);
  };

  return (
    <div className="contrast-view">
      <div className="contrast-main">
        <div className="contrast-sample" style={{ background: b.hex, color: f.hex }}>
          <p className="sample-large" style={{ fontFamily: fontStack(pairing.heading), fontWeight: pairing.headingWeight }}>{p.tagline || p.name || 'Large text sample'}</p>
          <p className="sample-normal" style={{ fontFamily: fontStack(pairing.body) }}>
            {p.description || 'Normal body text at 16 pixels. WCAG treats text under 24 px (or 18.66 px bold) as normal text.'}
          </p>
        </div>
        <div className="contrast-report">
          <div className="ratio">
            <span className="ratio-num tabular">{formatRatio(res.ratio)}</span>
            <span className="muted">{ROLES[fg]} text on {ROLES[bg]}</span>
          </div>
          <table className="wcag-table">
            <thead><tr><th scope="col"></th><th scope="col">AA</th><th scope="col">AAA</th></tr></thead>
            <tbody>
              <tr><th scope="row">Normal text</th><td><Badge ok={res.aaNormal} label="4.5:1" /></td><td><Badge ok={res.aaaNormal} label="7:1" /></td></tr>
              <tr><th scope="row">Large text</th><td><Badge ok={res.aaLarge} label="3:1" /></td><td><Badge ok={res.aaaLarge} label="4.5:1" /></td></tr>
            </tbody>
          </table>
          <div className="fix-row">
            <button className="btn" disabled={res.aaNormal} onClick={() => fix(4.5)}>Fix for AA</button>
            <button className="btn" disabled={res.aaaNormal} onClick={() => fix(7)}>Fix for AAA</button>
            <button className="btn" onClick={() => setPair([bg, fg])}>Swap</button>
          </div>
          <p className="panel-note">Fixing changes only the text color's lightness, keeping its hue.</p>
        </div>
      </div>

      <div className="matrix-wrap">
        <table className="matrix" aria-label="Contrast of every text and background pair">
          <thead>
            <tr>
              <th scope="col" className="corner">Text ↓ / Background →</th>
              {p.swatches.map((s, j) => <th key={s.id} scope="col"><span className="dot" style={{ background: s.hex }} />{ROLES[j]}</th>)}
            </tr>
          </thead>
          <tbody>
            {p.swatches.map((t, i) => (
              <tr key={t.id}>
                <th scope="row"><span className="dot" style={{ background: t.hex }} />{ROLES[i]}</th>
                {p.swatches.map((s, j) => {
                  if (i === j) return <td key={s.id} className="cell-empty" />;
                  const w = wcag(t.hex, s.hex);
                  const level = w.aaaNormal ? 'AAA' : w.aaNormal ? 'AA' : w.aaLarge ? 'AA Large' : 'Fail';
                  return (
                    <td key={s.id}>
                      <button className={`cell${fg === i && bg === j ? ' active' : ''}`} style={{ background: s.hex, color: t.hex }} onClick={() => setPair([i, j])} aria-label={`${ROLES[i]} on ${ROLES[j]}: ${formatRatio(w.ratio)}, ${level}`}>
                        <span className="cell-aa">Aa</span>
                        <span className="cell-meta"><span className="tabular">{w.ratio.toFixed(1)}</span><span className={`lvl lvl-${level.replace(' ', '-').toLowerCase()}`}>{level}</span></span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
