// Firebase (Firestore + Auth) sync adapter. Local storage stays the source of truth;
// Firestore mirrors it. If firebaseConfig.js still has placeholders, this module is a no-op.
import { cfg } from '../firebaseConfig.js';
import * as store from './store.js';

const V = '10.12.2', B = `https://www.gstatic.com/firebasejs/${V}/`;
export const configured = !!cfg.apiKey && !/^YOUR_/.test(cfg.apiKey);

let au, fs, auth, db, user = null, unsub = null, explicitOut = false, started = false;
const remote = new Map(), listeners = new Set();
const state = { status: configured ? 'connecting' : 'unconfigured', email: null, anon: true, error: '', last: 0 };
const set = p => { Object.assign(state, p); listeners.forEach(f => f(state)); };
export const onChange = f => { listeners.add(f); f(state); };
export const getState = () => state;

export async function init() {
  if (!configured || started) return;
  try {
    const [app, a, f] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')]);
    au = a; fs = f; started = true;
    const fbApp = app.initializeApp(cfg); auth = au.getAuth(fbApp); db = fs.getFirestore(fbApp);
    au.onAuthStateChanged(auth, onUser);
    addEventListener('online', reconcile);
    store.subscribe(e => { if (e.source === 'local') push(e.ids); });
  } catch (e) {
    set({ status: 'offline', error: 'Cloud unavailable right now – working offline.' });
    addEventListener('online', () => init(), { once: true });
  }
}

function onUser(u) {
  if (unsub) { unsub(); unsub = null; }
  remote.clear();
  if (!u) {
    user = null;
    if (explicitOut) return set({ status: 'signedout', email: null, anon: true });
    return au.signInAnonymously(auth).catch(e => set({ status: 'error', error: e.message }));
  }
  user = u; set({ status: 'syncing', email: u.email, anon: u.isAnonymous, error: '' });
  unsub = fs.onSnapshot(fs.collection(db, 'users', u.uid, 'sessions'), snap => {
    const arr = []; remote.clear();
    snap.forEach(d => { const v = d.data(); remote.set(d.id, v.updatedAt || 0); arr.push(v); });
    store.mergeRemote(arr); reconcile();
    set({ status: snap.metadata.fromCache ? 'offline' : 'synced', last: Date.now() });
  }, err => set({ status: 'error', error: err.message }));
}

function reconcile() {
  if (!user || !db) return;
  const ids = store.allRaw().filter(s => (remote.has(s.id) ? remote.get(s.id) : -1) < (s.updatedAt || 0)).map(s => s.id);
  if (ids.length) push(ids);
}
async function push(ids) {
  if (!user || !db) return;
  for (const id of ids) {
    const s = store.allRaw().find(x => x.id === id); if (!s) continue;
    try {
      await fs.setDoc(fs.doc(db, 'users', user.uid, 'sessions', id), JSON.parse(JSON.stringify(s)));
      remote.set(id, s.updatedAt); set({ status: 'synced', last: Date.now() });
    } catch (e) { set({ status: 'offline', error: 'Will retry when online.' }); }
  }
}

export const syncNow = () => { if (!configured) return; if (!started) return init(); reconcile(); };
export async function emailAuth(email, pw, create) {
  if (!started) throw new Error('Cloud sync not ready yet');
  explicitOut = false;
  if (create) {
    if (user && user.isAnonymous) { await au.linkWithCredential(user, au.EmailAuthProvider.credential(email, pw)); onUser(auth.currentUser); }
    else await au.createUserWithEmailAndPassword(auth, email, pw);
  } else await au.signInWithEmailAndPassword(auth, email, pw);
}
export async function signOut() { explicitOut = true; await au.signOut(auth); }
export async function anonymousAgain() { explicitOut = false; await au.signInAnonymously(auth); }
