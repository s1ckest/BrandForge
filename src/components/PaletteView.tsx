import { useEffect, useRef, useState, type DragEvent } from 'react';
import type { Notify, Update } from '../App';
import { describeColor, formatHsl, formatRgb, hexToRgb, rgbToHsl } from '../lib/color';
import { readableOn } from '../lib/contrast';
import { readImage } from '../lib/export';
import { generatePalette, HARMONIES, moveItem, regeneratePalette, ROLES, type Harmony } from '../lib/palette';
import { uid, type ImageAsset, type Project } from '../lib/project';
import { classifyExtracted } from '../lib/quantize';

type Props = { p: Project; update: Update; selected: number | null; onSelect: (i: number | null) => void; notify: Notify };

export const copy = (text: string, notify: Notify) =>
  navigator.clipboard.writeText(text).then(() => notify(`Copied ${text}`), () => notify('Clipboard is not available in this browser'));

/** Apply a new full palette, keeping locked slots. */
const applyPalette = (p: Project, hexes: string[]): Project => ({
  ...p,
  swatches: p.swatches.map((s, i) => (s.locked ? s : { ...s, hex: hexes[i] })),
});

export function PaletteView({ p, update, selected, onSelect, notify }: Props) {
  const [drag, setDrag] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  const regenerate = () => update((x) => ({ ...x, seed: x.seed + 1, swatches: regeneratePalette(x.swatches, x.harmony, x.seed + 1) }));
  const setHarmony = (h: Harmony) => update((x) => applyPalette({ ...x, harmony: h }, generatePalette(x.swatches[0].hex, h)));
  const regen = useRef(regenerate);
  regen.current = regenerate;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.code !== 'Space' || /INPUT|TEXTAREA|SELECT|BUTTON/.test(t.tagName) || t.isContentEditable) return;
      e.preventDefault();
      regen.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const drop = (to: number) => {
    if (drag === null || drag === to) return;
    update((x) => ({ ...x, swatches: moveItem(x.swatches, drag, to) }));
    if (selected === drag) onSelect(to);
    setDrag(null);
    setOver(null);
  };

  return (
    <div className="palette-view">
      <div className="toolbar">
        <div className="segmented" role="radiogroup" aria-label="Harmony">
          {HARMONIES.map((h) => (
            <button key={h.id} role="radio" aria-checked={p.harmony === h.id} className={p.harmony === h.id ? 'seg active' : 'seg'} onClick={() => setHarmony(h.id)}>
              {h.label}
            </button>
          ))}
        </div>
        <span className="toolbar-hint">{HARMONIES.find((h) => h.id === p.harmony)?.hint}</span>
        <button className="btn primary" onClick={regenerate} title="Regenerate unlocked colors (Space)">
          Regenerate <kbd>Space</kbd>
        </button>
      </div>

      <div className="swatches" role="list" aria-label="Palette. Drag to reorder; roles follow position.">
        {p.swatches.map((s, i) => {
          const ink = readableOn(s.hex);
          const rgb = hexToRgb(s.hex)!;
          return (
            <div
              key={s.id}
              role="listitem"
              className={`swatch${selected === i ? ' selected' : ''}${over === i && drag !== i ? ' drop-target' : ''}${drag === i ? ' dragging' : ''}`}
              style={{ background: s.hex, color: ink }}
              draggable
              onDragStart={(e: DragEvent) => { setDrag(i); e.dataTransfer.effectAllowed = 'move'; }}
              onDragOver={(e) => { e.preventDefault(); setOver(i); }}
              onDragLeave={() => setOver((o) => (o === i ? null : o))}
              onDrop={(e) => { e.preventDefault(); drop(i); }}
              onDragEnd={() => { setDrag(null); setOver(null); }}
              onClick={() => onSelect(selected === i ? null : i)}
            >
              <div className="swatch-top">
                <span className="swatch-role">{ROLES[i]}</span>
                <button
                  className={s.locked ? 'lock on' : 'lock'}
                  style={{ color: ink }}
                  aria-pressed={s.locked}
                  aria-label={s.locked ? `Unlock ${ROLES[i]}` : `Lock ${ROLES[i]}`}
                  title={s.locked ? 'Locked: regenerate keeps this color' : 'Lock this color'}
                  onClick={(e) => { e.stopPropagation(); update((x) => ({ ...x, swatches: x.swatches.map((y) => (y.id === s.id ? { ...y, locked: !y.locked } : y)) })); }}
                >
                  <LockIcon locked={s.locked} />
                </button>
              </div>
              <div className="swatch-info">
                <span className="swatch-name">{describeColor(s.hex)}</span>
                <button className="swatch-hex" style={{ color: ink }} onClick={(e) => { e.stopPropagation(); copy(s.hex, notify); }} title="Copy HEX" aria-label={`Copy ${s.hex}`}>{s.hex}</button>
                <button className="swatch-sub" style={{ color: ink }} onClick={(e) => { e.stopPropagation(); copy(formatRgb(rgb), notify); }} title="Copy RGB" aria-label={`Copy ${formatRgb(rgb)}`}>{formatRgb(rgb)}</button>
                <button className="swatch-sub" style={{ color: ink }} onClick={(e) => { e.stopPropagation(); copy(formatHsl(rgbToHsl(rgb)), notify); }} title="Copy HSL" aria-label={`Copy ${formatHsl(rgbToHsl(rgb))}`}>{formatHsl(rgbToHsl(rgb))}</button>
              </div>
              <div className="swatch-move">
                <button style={{ color: ink }} disabled={i === 0} aria-label={`Move ${ROLES[i]} left`} onClick={(e) => { e.stopPropagation(); update((x) => ({ ...x, swatches: moveItem(x.swatches, i, i - 1) })); onSelect(i - 1); }}>‹</button>
                <button style={{ color: ink }} disabled={i === p.swatches.length - 1} aria-label={`Move ${ROLES[i]} right`} onClick={(e) => { e.stopPropagation(); update((x) => ({ ...x, swatches: moveItem(x.swatches, i, i + 1) })); onSelect(i + 1); }}>›</button>
              </div>
            </div>
          );
        })}
      </div>

      <Sources p={p} update={update} notify={notify} selected={selected} />
    </div>
  );
}

function LockIcon({ locked }: { locked: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
      <rect x="2.5" y="6.5" width="9" height="6" rx="1" fill={locked ? 'currentColor' : 'none'} />
      <path d={locked ? 'M4.5 6.5V4.5a2.5 2.5 0 0 1 5 0v2' : 'M4.5 6.5V4.5a2.5 2.5 0 0 1 4.9-.7'} />
    </svg>
  );
}

const ACCEPT = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml'];

function Sources({ p, update, notify, selected }: { p: Project; update: Update; notify: Notify; selected: number | null }) {
  const [hover, setHover] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const add = async (files: FileList | File[]) => {
    const list = [...files].filter((f) => ACCEPT.includes(f.type));
    if (!list.length) return notify('Drop PNG, JPEG, WebP, GIF or SVG images');
    if (list.some((f) => f.size > 25e6)) return notify('Images must be under 25 MB');
    setBusy(true);
    try {
      const assets: ImageAsset[] = [];
      for (const f of list) {
        const { dataUrl, colors } = await readImage(f);
        assets.push({ id: uid(), name: f.name, dataUrl, colors });
      }
      update((x) => ({ ...x, images: [...x.images, ...assets], logoId: x.logoId ?? (/logo/i.test(assets[0].name) ? assets[0].id : null) }));
      notify(`Extracted colors from ${assets.length} image${assets.length > 1 ? 's' : ''}`);
    } catch (e) {
      notify(`Could not read that image: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const build = (img: ImageAsset) => {
    const c = classifyExtracted(img.colors);
    if (!c) return;
    update((x) => {
      const hexes = generatePalette(c.dominant, x.harmony);
      if (c.accent) hexes[2] = c.accent;
      return applyPalette(x, hexes);
    });
    notify('Palette built from image');
  };
  const useColor = (hex: string) => {
    const i = selected ?? 0;
    update((x) => (x.swatches[i].locked ? x : { ...x, swatches: x.swatches.map((s, j) => (j === i ? { ...s, hex } : s)) }));
    notify(p.swatches[i].locked ? `${ROLES[i]} is locked` : `${hex} set as ${ROLES[i]}`);
  };

  return (
    <section className="sources" aria-label="Source images">
      <div
        className={`dropzone${hover ? ' hover' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setHover(true); }}
        onDragLeave={() => setHover(false)}
        onDrop={(e) => { e.preventDefault(); setHover(false); add(e.dataTransfer.files); }}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current?.click(); } }}
        role="button"
        tabIndex={0}
        aria-label="Add logos or reference images"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M10 13V3M6 7l4-4 4 4M3 13v4h14v-4" /></svg>
        <strong>{busy ? 'Extracting…' : 'Drop logos or photos'}</strong>
        <span>or click to browse. Processed on this device.</span>
        <input ref={input} type="file" accept={ACCEPT.join(',')} multiple hidden onChange={(e) => { if (e.target.files) add(e.target.files); e.target.value = ''; }} />
      </div>
      {p.images.map((img) => {
        const c = classifyExtracted(img.colors);
        return (
          <figure key={img.id} className="source">
            <img src={img.dataUrl} alt={img.name} />
            <figcaption>
              <div className="source-head">
                <span className="source-name" title={img.name}>{img.name}</span>
                <button className="text-btn danger" onClick={() => update((x) => ({ ...x, images: x.images.filter((i) => i.id !== img.id), logoId: x.logoId === img.id ? null : x.logoId }))} aria-label={`Remove ${img.name}`}>Remove</button>
              </div>
              <div className="chips">
                {img.colors.map((col) => (
                  <button
                    key={col.hex}
                    className="chip"
                    style={{ background: col.hex, flexGrow: Math.max(col.weight, 0.06) }}
                    title={`${col.hex} · ${Math.round(col.weight * 100)}% of image${col.hex === c?.dominant ? ' · dominant' : ''}${col.hex === c?.accent ? ' · accent' : ''}. Click to use as ${ROLES[selected ?? 0]}.`}
                    aria-label={`Use ${col.hex} as ${ROLES[selected ?? 0]}`}
                    onClick={() => useColor(col.hex)}
                  >
                    {(col.hex === c?.dominant || col.hex === c?.accent) && <span style={{ color: readableOn(col.hex) }}>{col.hex === c?.dominant ? 'D' : 'A'}</span>}
                  </button>
                ))}
              </div>
              <div className="source-actions">
                <button className="btn" onClick={() => build(img)}>Build palette</button>
                <label className="check">
                  <input type="checkbox" checked={p.logoId === img.id} onChange={(e) => update((x) => ({ ...x, logoId: e.target.checked ? img.id : null }))} />
                  Use as logo
                </label>
              </div>
            </figcaption>
          </figure>
        );
      })}
    </section>
  );
}
