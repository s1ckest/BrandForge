import { useCallback, useEffect, useRef, useState } from 'react';
import { ContrastView } from './components/ContrastView';
import { ExportMenu, ExportStage } from './components/Export';
import { GuidelinesView } from './components/GuidelinesView';
import { Inspector } from './components/Inspector';
import { MockupsView } from './components/MockupsView';
import { PaletteView } from './components/PaletteView';
import { Sidebar } from './components/Sidebar';
import { TypeView } from './components/TypeView';
import { generateGuidelines, newProject, type Project } from './lib/project';
import { sampleProjects } from './lib/samples';
import { deleteProject, loadProjects, saveProject } from './lib/storage';

export type View = 'palette' | 'contrast' | 'type' | 'mockups' | 'guidelines';
export type Update = (fn: (p: Project) => Project) => void;
export type Notify = (msg: string) => void;

const VIEWS: { id: View; label: string }[] = [
  { id: 'palette', label: 'Palette' },
  { id: 'contrast', label: 'Contrast' },
  { id: 'type', label: 'Typography' },
  { id: 'mockups', label: 'Mockups' },
  { id: 'guidelines', label: 'Guidelines' },
];
const LAST = 'brandforge:last';

export default function App() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [view, setView] = useState<View>('palette');
  const [selected, setSelected] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const dirty = useRef(new Set<string>());

  const loaded = useRef(false);
  useEffect(() => {
    if (loaded.current) return; // StrictMode runs effects twice in dev; seed samples once
    loaded.current = true;
    loadProjects()
      .then(async (list) => {
        if (!list.length) {
          list = sampleProjects();
          await Promise.all(list.map(saveProject));
        }
        list.sort((a, b) => b.updatedAt - a.updatedAt);
        setProjects(list);
        const last = localStorage.getItem(LAST);
        setCurrentId(list.find((p) => p.id === last)?.id ?? list[0].id);
      })
      .catch((e) => setError(`Could not open local storage (${e?.message ?? e}). Projects will not be saved in this browser.`));
  }, []);

  // Debounced autosave of changed projects.
  useEffect(() => {
    if (!projects || !dirty.current.size) return;
    const t = setTimeout(() => {
      const ids = [...dirty.current];
      dirty.current.clear();
      projects.filter((p) => ids.includes(p.id)).forEach((p) => saveProject(p).catch((e) => setError(`Saving failed: ${e?.message ?? e}`)));
    }, 400);
    return () => clearTimeout(t);
  }, [projects]);

  useEffect(() => { if (currentId) localStorage.setItem(LAST, currentId); }, [currentId]);

  const toastTimer = useRef(0);
  const notify = useCallback<Notify>((msg) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const update = useCallback<Update>(
    (fn) => {
      setProjects((ps) =>
        ps!.map((p) => {
          if (p.id !== currentId) return p;
          const next = fn(p);
          dirty.current.add(p.id);
          return { ...next, guidelines: generateGuidelines(next, next.guidelines), updatedAt: Date.now() };
        }),
      );
    },
    [currentId],
  );

  const create = () => {
    const p = newProject();
    setProjects((ps) => [p, ...(ps ?? [])]);
    dirty.current.add(p.id);
    setCurrentId(p.id);
    setSelected(null);
    setView('palette');
  };
  const remove = async (id: string) => {
    const target = projects?.find((p) => p.id === id);
    if (!target || !confirm(`Delete “${target.name}”? This removes it from this browser and cannot be undone.`)) return;
    await deleteProject(id);
    const rest = projects!.filter((p) => p.id !== id);
    if (!rest.length) rest.push(newProject());
    setProjects(rest);
    if (id === currentId) setCurrentId(rest[0].id);
  };
  const duplicate = (id: string) => {
    const src = projects!.find((p) => p.id === id)!;
    const copy = { ...structuredClone(src), id: newProject().id, name: `${src.name} copy`, createdAt: Date.now(), updatedAt: Date.now() };
    setProjects((ps) => [copy, ...ps!]);
    dirty.current.add(copy.id);
    setCurrentId(copy.id);
  };

  if (error && !projects) return <div className="fatal">{error}</div>;
  const p = projects?.find((x) => x.id === currentId);
  if (!projects || !p) return <div className="fatal">Opening your projects…</div>;

  return (
    <div className="app">
      <Sidebar projects={projects} currentId={p.id} onOpen={(id) => { setCurrentId(id); setSelected(null); }} onCreate={create} onDelete={remove} onDuplicate={duplicate} />
      <header className="topbar">
        <div className="topbar-title">
          <span className="crumb">{p.name || 'Untitled brand'}</span>
        </div>
        <nav className="tabs" role="tablist" aria-label="Workspace views">
          {VIEWS.map((v) => (
            <button key={v.id} role="tab" aria-selected={view === v.id} className={view === v.id ? 'tab active' : 'tab'} onClick={() => setView(v.id)}>
              {v.label}
            </button>
          ))}
        </nav>
        <ExportMenu p={p} notify={notify} onPdf={() => setExporting(true)} busy={exporting} />
      </header>
      <main className="canvas" aria-label="Preview">
        {view === 'palette' && <PaletteView p={p} update={update} selected={selected} onSelect={setSelected} notify={notify} />}
        {view === 'contrast' && <ContrastView p={p} update={update} notify={notify} />}
        {view === 'type' && <TypeView p={p} update={update} />}
        {view === 'mockups' && <MockupsView p={p} />}
        {view === 'guidelines' && <GuidelinesView p={p} update={update} onExport={() => setExporting(true)} busy={exporting} />}
      </main>
      <Inspector p={p} update={update} selected={view === 'palette' ? selected : null} onSelect={setSelected} notify={notify} />
      {exporting && <ExportStage p={p} onDone={(err) => { setExporting(false); notify(err ? `PDF export failed: ${err}` : 'Guidelines PDF downloaded'); }} />}
      {error && <div className="banner" role="alert">{error}<button onClick={() => setError(null)}>Dismiss</button></div>}
      <div className={toast ? 'toast show' : 'toast'} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
