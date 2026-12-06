import type { Project } from '../lib/project';

type Props = {
  projects: Project[];
  currentId: string;
  onOpen: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
};

export function Sidebar({ projects, currentId, onOpen, onCreate, onDelete, onDuplicate }: Props) {
  return (
    <aside className="sidebar">
      <div className="brandmark">
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
          <rect x="1" y="1" width="7" height="16" rx="1.5" fill="currentColor" />
          <rect x="10" y="1" width="7" height="7" rx="1.5" fill="currentColor" opacity=".55" />
          <rect x="10" y="10" width="7" height="7" rx="1.5" fill="currentColor" opacity=".3" />
        </svg>
        BrandForge
      </div>
      <div className="side-head">
        <h2>Projects</h2>
        <button className="icon-btn" onClick={onCreate} aria-label="New project" title="New project">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.6" /></svg>
        </button>
      </div>
      <ul className="project-list">
        {projects.map((p) => (
          <li key={p.id} className={p.id === currentId ? 'project active' : 'project'}>
            <button className="project-open" onClick={() => onOpen(p.id)} aria-current={p.id === currentId}>
              <span className="mini-palette" aria-hidden="true">
                {p.swatches.map((s) => <span key={s.id} style={{ background: s.hex }} />)}
              </span>
              <span className="project-name">{p.name || 'Untitled brand'}</span>
              <span className="project-meta">{new Date(p.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
            </button>
            <span className="project-actions">
              <button className="text-btn" onClick={() => onDuplicate(p.id)} aria-label={`Duplicate ${p.name}`}>Duplicate</button>
              <button className="text-btn danger" onClick={() => onDelete(p.id)} aria-label={`Delete ${p.name}`}>Delete</button>
            </span>
          </li>
        ))}
      </ul>
      <p className="side-foot">Projects are saved in this browser only. Nothing is uploaded.</p>
    </aside>
  );
}
