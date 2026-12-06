import type { Project } from './project';

// Projects live only in this browser's IndexedDB; nothing is sent anywhere.
const DB = 'brandforge', STORE = 'projects';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); resolve(req.result); };
    t.onerror = t.onabort = () => { db.close(); reject(t.error); };
  });
}

export const loadProjects = () => tx<Project[]>('readonly', (s) => s.getAll() as IDBRequest<Project[]>);
export const saveProject = (p: Project) => tx('readwrite', (s) => s.put(p));
export const deleteProject = (id: string) => tx('readwrite', (s) => s.delete(id));
