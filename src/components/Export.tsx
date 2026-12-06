import { toJpeg } from 'html-to-image';
import { useEffect, useRef, useState } from 'react';
import type { Notify } from '../App';
import { download, exportName, guidelinePdf, paletteCss, paletteJson, palettePng } from '../lib/export';
import type { Project } from '../lib/project';
import { MOCKUPS } from './Mockups';

export function ExportMenu({ p, notify, onPdf, busy }: { p: Project; notify: Notify; onPdf: () => void; busy: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', close);
    window.addEventListener('keydown', close);
    return () => { window.removeEventListener('mousedown', close); window.removeEventListener('keydown', close); };
  }, [open]);

  const run = async (kind: string) => {
    setOpen(false);
    try {
      if (kind === 'png') download(exportName(p, 'palette.png'), await palettePng(p));
      if (kind === 'json') download(exportName(p, 'palette.json'), paletteJson(p), 'application/json');
      if (kind === 'css') download(exportName(p, 'palette.css'), paletteCss(p), 'text/css');
      if (kind === 'copy-css') return navigator.clipboard.writeText(paletteCss(p)).then(() => notify('CSS variables copied'));
      if (kind === 'pdf') return onPdf();
      notify(`Downloaded ${kind.toUpperCase()}`);
    } catch (e) {
      notify(`Export failed: ${(e as Error).message}`);
    }
  };

  return (
    <div className="export" ref={ref}>
      <button className="btn primary" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} disabled={busy}>
        {busy ? 'Exporting…' : 'Export'}
      </button>
      {open && (
        <div className="menu" role="menu">
          <span className="menu-group">Palette</span>
          <button role="menuitem" onClick={() => run('png')}>PNG image</button>
          <button role="menuitem" onClick={() => run('json')}>JSON</button>
          <button role="menuitem" onClick={() => run('css')}>CSS variables</button>
          <button role="menuitem" onClick={() => run('copy-css')}>Copy CSS variables</button>
          <span className="menu-group">Guidelines</span>
          <button role="menuitem" onClick={() => run('pdf')}>Brand guidelines PDF</button>
        </div>
      )}
    </div>
  );
}

/** Renders mockups off-screen, rasterises them and builds the guideline PDF. */
export function ExportStage({ p, onDone }: { p: Project; onDone: (err?: string) => void }) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return; // StrictMode runs effects twice in dev
    started.current = true;
    (async () => {
      await document.fonts.ready;
      const shots = [];
      for (let i = 0; i < MOCKUPS.length; i++) {
        const node = refs.current[i]!;
        const dataUrl = await toJpeg(node, { pixelRatio: 2, quality: 0.9, backgroundColor: '#ECECEA' });
        shots.push({ title: MOCKUPS[i].title, dataUrl, w: node.offsetWidth, h: node.offsetHeight });
      }
      download(exportName(p, 'brand-guidelines.pdf'), await guidelinePdf(p, shots));
    })().then(() => onDone(), (e) => onDone((e as Error).message ?? String(e)));
  }, [p, onDone]);
  return (
    <div className="export-stage" aria-hidden="true">
      {MOCKUPS.map(({ id, C }, i) => (
        <div key={id} ref={(el) => { refs.current[i] = el; }} className="export-item"><C p={p} /></div>
      ))}
    </div>
  );
}
