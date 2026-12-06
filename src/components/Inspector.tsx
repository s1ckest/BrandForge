import { useEffect, useState } from 'react';
import type { Notify, Update } from '../App';
import { describeColor, formatHsl, formatRgb, hexToRgb, hslToRgb, normalizeHex, rgbToHex, rgbToHsl } from '../lib/color';
import { ROLES } from '../lib/palette';
import type { Project } from '../lib/project';
import { copy } from './PaletteView';

type Props = { p: Project; update: Update; selected: number | null; onSelect: (i: number | null) => void; notify: Notify };

export function Inspector({ p, update, selected, onSelect, notify }: Props) {
  const swatch = selected !== null ? p.swatches[selected] : null;
  return (
    <aside className="inspector" aria-label="Properties">
      {swatch && selected !== null ? (
        <ColorPanel key={swatch.id} p={p} index={selected} update={update} notify={notify} onClose={() => onSelect(null)} />
      ) : (
        <BrandPanel p={p} update={update} />
      )}
    </aside>
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function BrandPanel({ p, update }: { p: Project; update: Update }) {
  const set = (k: 'name' | 'tagline' | 'description' | 'industry') => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    update((x) => ({ ...x, [k]: e.target.value }));
  return (
    <div className="panel">
      <h2 className="panel-title">Brand</h2>
      <Field label="Name"><input value={p.name} onChange={set('name')} maxLength={60} /></Field>
      <Field label="Tagline"><input value={p.tagline} onChange={set('tagline')} maxLength={90} placeholder="What you promise, in one line" /></Field>
      <Field label="Description" hint="Used in previews and guidelines, and to rank typography.">
        <textarea value={p.description} onChange={set('description')} rows={5} maxLength={600} placeholder="What you do and who it is for" />
      </Field>
      <Field label="Industry and keywords" hint="For example: bakery, skincare, fintech, law firm.">
        <input value={p.industry} onChange={set('industry')} maxLength={80} />
      </Field>
      <h3 className="panel-sub">Palette</h3>
      <div className="role-list">
        {p.swatches.map((s, i) => (
          <div key={s.id} className="role-row">
            <span className="dot" style={{ background: s.hex }} />
            <span>{ROLES[i]}</span>
            <span className="muted tabular">{s.hex}</span>
          </div>
        ))}
      </div>
      <p className="panel-note">Select a swatch on the canvas to edit it.</p>
    </div>
  );
}

function ColorPanel({ p, index, update, notify, onClose }: { p: Project; index: number; update: Update; notify: Notify; onClose: () => void }) {
  const s = p.swatches[index];
  const rgb = hexToRgb(s.hex)!;
  const hsl = rgbToHsl(rgb);
  const [hexDraft, setHexDraft] = useState(s.hex);
  useEffect(() => setHexDraft(s.hex), [s.hex]);

  const setHex = (hex: string) => update((x) => ({ ...x, swatches: x.swatches.map((y, i) => (i === index ? { ...y, hex } : y)) }));
  const setHsl = (k: 'h' | 's' | 'l', v: number) => setHex(rgbToHex(hslToRgb({ ...hsl, [k]: v })));
  const setRgb = (k: 'r' | 'g' | 'b', v: number) => setHex(rgbToHex({ ...rgb, [k]: Math.max(0, Math.min(255, v || 0)) }));
  const commitHex = () => {
    const n = normalizeHex(hexDraft);
    if (n) setHex(n);
    else setHexDraft(s.hex);
  };

  const sliders: { k: 'h' | 's' | 'l'; label: string; max: number; track: string }[] = [
    { k: 'h', label: 'Hue', max: 360, track: `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 360].map((h) => rgbToHex(hslToRgb({ h, s: hsl.s, l: hsl.l }))).join(',')})` },
    { k: 's', label: 'Saturation', max: 100, track: `linear-gradient(90deg, ${rgbToHex(hslToRgb({ ...hsl, s: 0 }))}, ${rgbToHex(hslToRgb({ ...hsl, s: 100 }))})` },
    { k: 'l', label: 'Lightness', max: 100, track: `linear-gradient(90deg, #000, ${rgbToHex(hslToRgb({ ...hsl, l: 50 }))}, #fff)` },
  ];

  return (
    <div className="panel">
      <div className="panel-head">
        <h2 className="panel-title">{ROLES[index]}</h2>
        <button className="text-btn" onClick={onClose}>Done</button>
      </div>
      <div className="big-chip" style={{ background: s.hex }} />
      <p className="color-name">{describeColor(s.hex)}</p>

      <div className="value-row">
        <span className="field-label">HEX</span>
        <input className="tabular" value={hexDraft} onChange={(e) => setHexDraft(e.target.value)} onBlur={commitHex} onKeyDown={(e) => e.key === 'Enter' && commitHex()} aria-label="HEX value" disabled={s.locked} />
        <button className="text-btn" onClick={() => copy(s.hex, notify)}>Copy</button>
      </div>
      <div className="value-row">
        <span className="field-label">RGB</span>
        <div className="triple">
          {(['r', 'g', 'b'] as const).map((k) => (
            <input key={k} type="number" min={0} max={255} className="tabular" value={Math.round(rgb[k])} onChange={(e) => setRgb(k, +e.target.value)} aria-label={k.toUpperCase()} disabled={s.locked} />
          ))}
        </div>
        <button className="text-btn" onClick={() => copy(formatRgb(rgb), notify)}>Copy</button>
      </div>
      <div className="value-row">
        <span className="field-label">HSL</span>
        <span className="tabular value-text">{formatHsl(hsl)}</span>
        <button className="text-btn" onClick={() => copy(formatHsl(hsl), notify)}>Copy</button>
      </div>

      {sliders.map((sl) => (
        <label key={sl.k} className="slider">
          <span className="slider-label"><span>{sl.label}</span><span className="tabular muted">{Math.round(hsl[sl.k])}</span></span>
          <input type="range" min={0} max={sl.max} step={1} value={Math.round(hsl[sl.k])} onChange={(e) => setHsl(sl.k, +e.target.value)} style={{ background: sl.track }} disabled={s.locked} />
        </label>
      ))}

      <div className="native-picker">
        <label className="btn">
          System picker
          <input type="color" value={s.hex.toLowerCase()} onChange={(e) => setHex(e.target.value.toUpperCase())} disabled={s.locked} />
        </label>
        <button className={s.locked ? 'btn active' : 'btn'} aria-pressed={s.locked} onClick={() => update((x) => ({ ...x, swatches: x.swatches.map((y, i) => (i === index ? { ...y, locked: !y.locked } : y)) }))}>
          {s.locked ? 'Locked' : 'Lock color'}
        </button>
      </div>
      {s.locked && <p className="panel-note">Unlock to edit. Locked colors survive regeneration.</p>}
    </div>
  );
}
