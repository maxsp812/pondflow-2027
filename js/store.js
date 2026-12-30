// Offline-first local store. Every change is written to localStorage immediately.
const KEY = 'pondflow2027.v1';
const listeners = new Set();
const fresh = () => ({ v: 1, sessions: [], settings: { testDate: '', theme: 'seasonal', weatherOptIn: false, bonusRescue: false } });

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.sessions)) return { ...fresh(), ...d, settings: { ...fresh().settings, ...d.settings } };
  } catch (e) { /* ignore */ }
  return fresh();
}
let data = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { console.warn('save failed', e); } };
const emit = (source, ids = []) => listeners.forEach(f => f({ source, ids }));

export const subscribe = f => (listeners.add(f), () => listeners.delete(f));
export const pad = n => String(n).padStart(2, '0');
export const dateStr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const realToday = () => dateStr(new Date());
/** "Today" = device local date (or the test-date override from Settings). */
export const today = () => data.settings.testDate || realToday();
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const allRaw = () => data.sessions;                       // includes tombstones (for sync)
export const sessions = () => data.sessions.filter(s => !s.deleted);
export const settings = () => data.settings;

export function addSession(p) {
  const now = Date.now();
  const s = { id: uid(), createdAt: now, updatedAt: now, deleted: false, ...p };
  data.sessions.push(s); save(); emit('local', [s.id]);
  return s;
}
export function deleteSession(id) {
  const s = data.sessions.find(x => x.id === id);
  if (!s) return;
  s.deleted = true; s.updatedAt = Date.now(); save(); emit('local', [id]);
}
/** Merge sessions from cloud/import. Newest updatedAt wins per session id. */
export function mergeRemote(list) {
  const changed = [];
  for (const r of list) {
    if (!r || !r.id || !/^\d{4}-\d\d-\d\d$/.test(r.date || '')) continue;
    const l = data.sessions.find(x => x.id === r.id);
    if (!l) { data.sessions.push(r); changed.push(r.id); }
    else if ((r.updatedAt || 0) > (l.updatedAt || 0)) { Object.assign(l, r); changed.push(r.id); }
  }
  if (changed.length) { save(); emit('remote', changed); }
  return changed;
}
export function setSetting(k, v) { data.settings[k] = v; save(); emit('settings'); }

export function exportJSON() {
  return JSON.stringify({ app: 'PondFlow2027', version: 1, exportedAt: new Date().toISOString(), sessions: data.sessions }, null, 2);
}
export function importJSON(text) {
  const o = JSON.parse(text);
  const arr = Array.isArray(o) ? o : o.sessions;
  if (!Array.isArray(arr)) throw new Error('No sessions found in file');
  const clean = arr.map(s => ({ updatedAt: Date.now(), ...s }));
  const changed = mergeRemote(clean);
  if (changed.length) emit('local', changed);   // push imported data to the cloud too
  return changed.length;
}
