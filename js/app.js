import * as store from './store.js';
import * as S from './stats.js';
import { Pond } from './pond.js';
import { confetti } from './confetti.js';
import { frogMarkup, MONTH_COLORS, POSE_LABEL, poseFor, padMarkup, tinyTadpole } from './frog.js';
import * as yt from './youtube.js';
import * as sync from './sync.js';

const APP_VERSION = '1.1.0';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const buzz = (p = 12) => navigator.vibrate && navigator.vibrate(p);
const MOODS = ['😌 Calm', '💪 Strong', '🔥 Energised', '🌈 Joyful', '😴 Sleepy', '🥲 Tight'];
const MINS = [10, 15, 20, 30, 45, 60];
const CHEERS = ['Ribbit yeah! Day {n} locked in!', 'Splash! Day {n} in the bag! 🐸', 'Leap-tastic! Day {n} done!', 'Lily-pad legend! Day {n}!', "You're hopping hot! Day {n}!", 'Zen frog energy! Day {n} ✔'];

const pond = new Pond($('#pond'));
let map = new Map(), shownMonth = 0;

/* ───────── helpers ───────── */
function toast(msg, ms = 3200) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove('show'), ms);
}
const inYear = d => d.startsWith(S.YEAR + '-');
function displayMonth() {
  const t = store.today(), y = +t.slice(0, 4);
  return y < S.YEAR ? 0 : y > S.YEAR ? 11 : +t.slice(5, 7) - 1;
}
const open = id => { $(id).hidden = false; document.body.style.overflow = 'hidden'; };
const close = id => { $(id).hidden = true; if (!document.querySelector('.modal:not([hidden])')) document.body.style.overflow = ''; };
document.addEventListener('click', e => {
  const c = e.target.closest('[data-close]'); if (c) close('#' + c.closest('.modal').id);
  else if (e.target.classList?.contains('modal')) close('#' + e.target.id);
});
// button ripples + haptics
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.big'); if (!b) return;
  buzz(15);
  const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) / 4, s = document.createElement('span');
  s.className = 'rip'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  b.appendChild(s); setTimeout(() => s.remove(), 650);
});

/* ───────── main render ───────── */
function render(opts = {}) {
  const list = store.sessions(), today = store.today();
  map = S.dayMap(list);
  shownMonth = displayMonth();
  const cnt = S.monthCount(map, shownMonth), info = S.stageInfo(cnt);
  pond.setState({ ...info, color: MONTH_COLORS[shownMonth], pose: poseFor(shownMonth) });

  const st = S.streaks(map, today);
  $('#chipStreak').textContent = `🔥 ${st.cur}`;
  $('#chipDays').textContent = `🐸 ${map.size}/365`;
  const dim = S.daysIn(shownMonth), pct = Math.min(100, cnt / S.FROG_DAYS * 100);
  $('#monthBadge').innerHTML = `${S.MONTHS[shownMonth]} · ${info.name}<small>${cnt}/${S.FROG_DAYS} days to full frog${cnt >= S.FROG_DAYS ? ' ✅' : ''}</small><div class="bar"><i style="width:${pct}%"></i></div>`;

  const td = map.get(today);
  $('#todayInfo').textContent = !inYear(today) ? (today < S.YEAR + '-01-01' ? 'The pond opens 1 Jan 2027 🎆' : '2027 complete! 🎉')
    : td ? `✅ Today done · ${td.count} session${td.count > 1 ? 's' : ''} · ${td.minutes} min — add another?` : 'Tap to splash in a session';

  const done = S.doneMonths(map);
  $('#ring').innerHTML = MONTHS_SHORT().map((m, i) => {
    const c = S.monthCount(map, i), d = done[i];
    const cls = ['pad-cell', d ? 'done' : '', i === shownMonth ? 'cur' : '', inYear(today) && i > shownMonth ? 'fut' : ''].join(' ');
    const mid = !d && c > 0 ? `<g transform="translate(40 52) scale(1.1)">${tinyTadpole(MONTH_COLORS[i])}</g>` : '';
    return `<button class="${cls}" data-m="${i}" aria-label="${S.MONTHS[i]} ${c} days"><svg viewBox="0 0 120 90">${padMarkup(i, d)}${mid}</svg><span>${m}</span><em>${d ? '🐸 ✔' : c + '/' + S.FROG_DAYS}</em></button>`;
  }).join('');
  if (!opts.silent) checkRollover.last = today;
  return { done };
}
const MONTHS_SHORT = () => S.MONTHS.map(m => m.slice(0, 3));
$('#ring').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { openMenu('cal'); calMonth = +b.dataset.m; renderTab(); } });

function checkRollover() { // device-local date rolled over → refresh pond
  const t = store.today(); if (checkRollover.last && checkRollover.last !== t) { render(); toast('🌅 New day! Your pond is ready for a fresh flow.'); }
}
setInterval(checkRollover, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkRollover(); });

/* ───────── logging modal ───────── */
let draft;
const newDraft = () => ({ mode: 'video', video: null, poses: new Set(), custom: new Set(), minutes: '', mood: '', date: store.today() });

function openLog(date) {
  const t = store.today();
  if (!date) {
    if (t < S.YEAR + '-01-01') return toast('🎆 The pond opens on 1 Jan 2027! (Try "Test date" in Settings to preview.)', 4500);
    if (t > S.YEAR + '-12-31') return toast('2027 is complete! Add missed days from the calendar.', 4000);
  }
  draft = newDraft(); draft.date = date || t;
  $('#ytInput').value = ''; $('#ytStatus').textContent = ''; $('#ytResults').innerHTML = ''; $('#ytCard').hidden = true;
  $('#minutes').value = ''; $('#notes').value = ''; $('#poseCustom').value = '';
  $('#logDate').value = draft.date; $('#logDate').max = t < S.YEAR + '-12-31' ? t : S.YEAR + '-12-31';
  setMode('video'); drawChips(); open('#logModal');
}
function setMode(m) {
  draft.mode = m;
  document.querySelectorAll('#modeSeg button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  $('#videoPanel').hidden = m !== 'video';
}
$('#modeSeg').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
$('#btnLog').addEventListener('click', () => openLog());

function drawChips() {
  $('#minChips').innerHTML = MINS.map(m => `<button class="tag ${+$('#minutes').value === m ? 'on' : ''}" data-min="${m}">${m}</button>`).join('');
  $('#moodChips').innerHTML = MOODS.map(m => `<button class="tag ${draft.mood === m ? 'on' : ''}" data-mood="${m}">${m}</button>`).join('');
  const all = [...new Set([...yt.POSE_LIST.slice(0, 16), ...draft.custom, ...draft.poses])];
  $('#poseChips').innerHTML = all.map(p => `<button class="tag ${draft.poses.has(p) ? 'on' : ''}" data-pose="${esc(p)}">${esc(p)}</button>`).join('');
}
$('#minChips').addEventListener('click', e => { const b = e.target.closest('[data-min]'); if (b) { $('#minutes').value = b.dataset.min; drawChips(); buzz(8); } });
$('#minutes').addEventListener('input', drawChips);
$('#moodChips').addEventListener('click', e => { const b = e.target.closest('[data-mood]'); if (b) { draft.mood = draft.mood === b.dataset.mood ? '' : b.dataset.mood; drawChips(); buzz(8); } });
$('#poseChips').addEventListener('click', e => { const b = e.target.closest('[data-pose]'); if (b) { const p = b.dataset.pose; draft.poses.has(p) ? draft.poses.delete(p) : draft.poses.add(p); drawChips(); buzz(8); } });
function addCustomPose() { const v = $('#poseCustom').value.trim(); if (!v) return; draft.custom.add(v); draft.poses.add(v); $('#poseCustom').value = ''; drawChips(); }
$('#poseAdd').addEventListener('click', addCustomPose);
$('#poseCustom').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addCustomPose(); } });

async function lookup() {
  const q = $('#ytInput').value.trim(); if (!q) return;
  const st = $('#ytStatus'), res = $('#ytResults');
  res.innerHTML = '';
  if (yt.videoId(q)) {
    st.textContent = '🔎 Fetching video info…';
    const m = await yt.fetchMeta(q); if (!m) return;
    applyVideo(m);
    const dur = m.minutes ? `⏱️ ${m.minutes} min${m.exact ? '' : ' (estimated)'} filled in. ` : '⏱️ Couldn\'t read the length – enter minutes. ';
    st.innerHTML = m.title ? `${dur}${m.poses.length ? 'Auto-tagged ' + m.poses.length + ' pose(s) – adjust below.' : 'Tag poses below if you like.'}` : '📴 Couldn\'t load details (offline or blocked) – type the title yourself, the link is saved.';
  } else if (yt.canSearch()) {
    st.textContent = '🔎 Searching…';
    try {
      const r = await yt.search(q);
      res.innerHTML = r.map((v, i) => `<button class="res" data-i="${i}"><img src="${esc(v.thumb)}" alt=""><span><b>${esc(v.title)}</b><small>${esc(v.author)}${v.minutes ? ' · ' + v.minutes + ' min' : ''}</small></span></button>`).join('');
      res.onclick = ev => { const b = ev.target.closest('.res'); if (b) { const v = r[+b.dataset.i]; res.innerHTML = ''; $('#ytInput').value = 'https://www.youtube.com/watch?v=' + v.id; lookup(); } };
      st.textContent = r.length ? '' : 'No results.';
    } catch (e) { st.textContent = 'Search failed (offline?).'; }
  } else {
    st.innerHTML = `Search runs on YouTube: <a href="${yt.searchUrl(q)}" target="_blank" rel="noopener">open results for “${esc(q)}” ↗</a>, then paste the video link here.`;
  }
}
function applyVideo(m) {
  draft.video = m; $('#ytCard').hidden = false;
  $('#ytThumb').src = m.thumb; $('#ytTitle').value = m.title; $('#ytAuthor').textContent = m.author || 'YouTube video';
  if (m.minutes) $('#minutes').value = m.minutes;   // always use the video's length
  (m.poses || []).forEach(p => draft.poses.add(p));
  drawChips();
}
$('#ytGo').addEventListener('click', lookup);
$('#ytInput').addEventListener('keydown', e => { if (e.key === 'Enter') lookup(); });
$('#ytInput').addEventListener('paste', () => setTimeout(() => yt.videoId($('#ytInput').value) && lookup(), 60));

$('#btnSave').addEventListener('click', () => {
  const minutes = Math.round(+$('#minutes').value);
  if (!(minutes > 0)) { const i = $('#minutes'); i.classList.remove('shake'); void i.offsetWidth; i.classList.add('shake'); i.focus(); return toast('How many minutes did you flow? ⏱️', 2000); }
  const date = $('#logDate').value || draft.date;
  if (!inYear(date)) return toast('Pick a date in 2027 📅', 2200);
  const rec = { date, minutes, mood: draft.mood, notes: $('#notes').value.trim(), poses: [...draft.poses], type: 'free' };
  if (draft.mode === 'video' && draft.video) {
    rec.type = 'video';
    rec.video = { id: draft.video.id, url: draft.video.url, title: $('#ytTitle').value.trim() || draft.video.title || 'YouTube video', author: draft.video.author, thumb: draft.video.thumb };
  } else if (draft.mode === 'video' && yt.videoId($('#ytInput').value)) {
    const id = yt.videoId($('#ytInput').value);
    rec.type = 'video'; rec.video = { id, url: 'https://www.youtube.com/watch?v=' + id, title: $('#ytTitle').value.trim() || 'YouTube video', author: '', thumb: yt.thumbFor(id) };
  }
  close('#logModal'); logSession(rec);
});

/** Persist + celebrate. Day counter only advances when the date is new. */
function logSession(rec) {
  const before = S.dayMap(store.sessions()), mi = +rec.date.slice(5, 7) - 1;
  const wasNewDay = !before.has(rec.date), cBefore = S.monthCount(before, mi);
  const allBefore = S.doneMonths(before).every(Boolean);
  store.addSession(rec);
  const after = S.dayMap(store.sessions()), cAfter = S.monthCount(after, mi);
  const evolved = S.stageInfo(cBefore).stage !== S.stageInfo(cAfter).stage;
  setTimeout(() => {
    render();
    const here = mi === shownMonth, p = pond.clientPos();
    buzz([30, 40, 60]);
    if (!wasNewDay) {
      pond.celebrate(false); confetti.burst(p.x, p.y, { count: 70, speed: 12 });
      return toast('🧘 Bonus flow logged! Your day counter hops forward tomorrow.');
    }
    if (here) pond.celebrate(evolved);
    confetti.explosion(here ? p.x : innerWidth / 2, here ? p.y : innerHeight / 2, evolved ? 1.6 : 1);
    $('#chipDays').classList.remove('pop'); void $('#chipDays').offsetWidth; $('#chipDays').classList.add('pop');
    const n = after.size; let msg = CHEERS[Math.floor(Math.random() * CHEERS.length)].replace('{n}', n);
    if (evolved && cAfter >= S.FROG_DAYS) msg = `🐸 ${S.MONTHS[mi]}'s frog is FULLY GROWN & doing ${POSE_LABEL[poseFor(mi)]}! Day ${n}!`;
    else if (evolved) msg += `  ✨ ${S.stageInfo(cAfter).name}!`;
    toast(msg, 4200);
    if (!allBefore && S.doneMonths(after).every(Boolean)) setTimeout(showFinale, 1800);
  }, 250);
}

/* ───────── finale ───────── */
function showFinale() {
  const cx = 180, cy = 180, R = 122;
  $('#finaleSvg').innerHTML = `<circle cx="180" cy="180" r="48" fill="#ffc83d" opacity=".9"/><text x="180" y="190" font-size="30" font-weight="900" text-anchor="middle" fill="#7a3d00" font-family="system-ui">2027</text>` +
    MONTH_COLORS.map((c, i) => {
      const a = (i / 12) * 6.283 - 1.5708, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
      return `<g transform="translate(${x - 30} ${y - 40}) scale(.5)">${padMarkup(i, true, .75)}</g>`;
    }).join('');
  $('#finale').hidden = false; document.body.style.overflow = 'hidden';
  confetti.fireworks(9000); confetti.explosion(innerWidth / 2, innerHeight / 3, 2); buzz([80, 60, 80, 60, 200]);
  const iv = setInterval(() => { if ($('#finale').hidden) clearInterval(iv); else confetti.explosion(Math.random() * innerWidth, innerHeight * .3, .6); }, 2500);
}
$('#finaleClose').addEventListener('click', () => { $('#finale').hidden = true; document.body.style.overflow = ''; });

/* ───────── menu: calendar / wrapped / settings ───────── */
let tab = 'cal', calMonth = 0;
function openMenu(t) { tab = t; calMonth = shownMonth; open('#menuModal'); renderTab(); }
$('#btnMenu').addEventListener('click', () => openMenu('cal'));
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; renderTab(); } });

function renderTab() {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  $('#menuTitle').textContent = { cal: '2027 Calendar', wrapped: '2027 Wrapped', settings: 'Settings' }[tab];
  const body = $('#tabBody'); body.scrollTop = 0;
  ({ cal: renderCal, wrapped: renderWrapped, settings: renderSettings })[tab](body);
}

function renderCal(body) {
  map = S.dayMap(store.sessions());
  const mi = calMonth, first = (new Date(S.YEAR, mi, 1).getDay() + 6) % 7, dim = S.daysIn(mi), today = store.today();
  let mins = 0, vids = 0, ses = 0, days = 0;
  let cells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<div class="dow">${d}</div>`).join('') + '<div class="day blank"></div>'.repeat(first);
  for (let d = 1; d <= dim; d++) {
    const ds = `${S.YEAR}-${store.pad(mi + 1)}-${store.pad(d)}`, e = map.get(ds);
    if (e) { mins += e.minutes; vids += e.videos; ses += e.count; days++; }
    cells += `<button class="day ${e ? 'done' : ''} ${e && e.count > 1 ? 'multi' : ''} ${ds === today ? 'today' : ''} ${ds > today ? 'fut' : ''}" data-d="${ds}" data-n="×${e ? e.count : 0}">${d}${e ? `<small>${e.minutes}m</small>` : ''}</button>`;
  }
  body.innerHTML = `<div class="cal-nav"><button data-nav="-1">‹</button><b>${S.MONTHS[mi]} 2027</b><button data-nav="1">›</button></div>
    <div class="sumrow"><div class="sum"><b>${days}</b><small>days</small></div><div class="sum"><b>${mins}</b><small>minutes</small></div><div class="sum"><b>${vids}</b><small>videos</small></div></div>
    <div class="cal">${cells}</div>
    <p class="hint" style="text-align:center">${ses} session${ses === 1 ? '' : 's'} this month · tap a day for details</p>`;
  body.onclick = e => {
    const n = e.target.closest('[data-nav]'); if (n) { calMonth = (calMonth + +n.dataset.nav + 12) % 12; return renderCal(body); }
    const d = e.target.closest('[data-d]'); if (d) openDay(d.dataset.d);
  };
}
function openDay(ds) {
  const e = S.dayMap(store.sessions()).get(ds), today = store.today();
  $('#dayTitle').textContent = new Date(ds + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  $('#dayBody').innerHTML = (e ? `<p class="hint">${e.count} session(s) · ${e.minutes} minutes</p>` + e.sessions.map(s => `
      <div class="sess">${s.video ? `<img src="${esc(s.video.thumb)}" alt="">` : '<div style="font-size:30px">🌿</div>'}
      <div class="m"><b>${esc(s.video ? s.video.title : 'Own flow')}</b><small>${s.minutes} min ${esc(s.mood || '')}</small>
      ${s.poses?.length ? `<br><small>${s.poses.map(esc).join(' · ')}</small>` : ''}${s.notes ? `<br><small>“${esc(s.notes)}”</small>` : ''}</div>
      <button data-del="${s.id}" aria-label="Delete session">🗑️</button></div>`).join('') : '<p class="hint">No yoga logged this day.</p>') +
    (ds <= today ? `<button class="btn block" data-add="${ds}">＋ Add a session on this day</button>` : '');
  $('#dayBody').onclick = ev => {
    const del = ev.target.closest('[data-del]'), add = ev.target.closest('[data-add]');
    if (del && confirm('Delete this session?')) { store.deleteSession(del.dataset.del); render(); openDay(ds); renderTab(); }
    if (add) { close('#dayModal'); close('#menuModal'); openLog(ds); }
  };
  open('#dayModal');
}

function renderWrapped(body) {
  const list = store.sessions(); map = S.dayMap(list); const w = S.wrapped(list, map, store.today()), done = S.doneMonths(map);
  const complete = store.today() >= S.YEAR + '-12-31';
  const maxP = Math.max(1, ...w.topPoses.map(p => p.n)), maxM = Math.max(1, ...w.perMonth);
  const hrs = w.hours.toFixed(1);
  body.innerHTML = `
  <div class="wr-hero"><span class="pill">${complete ? '🎉 FINAL' : '👀 LIVE PREVIEW'}</span><div class="n">${w.days}</div><p>days on the mat in 2027</p></div>
  <div class="grid2">
    <div class="sum"><b>${w.longest}</b><small>🔥 longest streak</small></div><div class="sum"><b>${hrs}h</b><small>⏱️ total on the mat</small></div>
    <div class="sum"><b>${w.sessions}</b><small>🧘 sessions</small></div><div class="sum"><b>${w.videoPlays}</b><small>▶️ videos watched</small></div>
  </div>
  <div class="card"><h3>🐸 Frog collection (${done.filter(Boolean).length}/12)</h3>
    <div class="ring" style="grid-template-columns:repeat(6,1fr)">${done.map((d, i) => `<div class="pad-cell ${d ? 'done' : 'fut'}"><svg viewBox="0 0 120 90">${padMarkup(i, d)}</svg><span>${MONTHS_SHORT()[i]}</span><em>${d ? POSE_LABEL[poseFor(i)] : ''}</em></div>`).join('')}</div>
    ${done.every(Boolean) ? '<button class="btn block" id="replay">🎆 Replay grand finale</button>' : ''}</div>
  <div class="card"><h3>🎬 Favourite videos</h3>${w.topVideos.length ? w.topVideos.map(v => `<div class="vrow"><img src="${esc(v.thumb)}" alt=""><div><b>${esc(v.title)}</b><small>${v.plays}× · ${v.minutes} min${v.author ? ' · ' + esc(v.author) : ''}</small></div></div>`).join('') : '<p class="hint">Log a session with a YouTube link and your favourites show up here.</p>'}</div>
  <div class="card"><h3>🧘 Most-practised poses</h3>${w.topPoses.length ? w.topPoses.map(p => `<div class="bar"><span>${esc(p.name)}</span><i style="width:${p.n / maxP * 100}%"></i><em>${p.n}</em></div>`).join('') : '<p class="hint">Tag poses when logging to see them here.</p>'}</div>
  <div class="card"><h3>📈 Minutes by month</h3><div class="mbars">${w.perMonth.map((m, i) => `<div><i style="height:${m / maxM * 100}%"></i>${MONTHS_SHORT()[i][0]}</div>`).join('')}</div></div>
  <div class="card"><h3>✨ Fun facts</h3>
    <div class="stat-line"><span>Current streak</span><b>${w.current} days</b></div>
    <div class="stat-line"><span>Avg session</span><b>${w.avg} min</b></div>
    <div class="stat-line"><span>Biggest month</span><b>${w.bestMonth >= 0 ? S.MONTHS[w.bestMonth] : '—'}</b></div>
    <div class="stat-line"><span>Unique videos</span><b>${w.uniqueVideos}</b></div>
    <div class="stat-line"><span>Top mood</span><b>${esc(w.topMood || '—')}</b></div>
    <div class="stat-line"><span>Year progress</span><b>${(w.days / 365 * 100).toFixed(1)}%</b></div></div>`;
  const r = $('#replay'); if (r) r.onclick = () => { close('#menuModal'); showFinale(); };
}

function renderSettings(body) {
  const sy = sync.getState(), cfgd = sync.configured;
  body.innerHTML = `<div class="settings">
  <div class="card"><h3>☁️ Cloud sync</h3>
    <div class="status" id="syncStatus"></div>
    ${cfgd ? `<input id="authEmail" type="email" placeholder="Email (same on every device)" autocomplete="email"><input id="authPw" type="password" placeholder="Password (6+ chars)" autocomplete="current-password">
    <div class="grid2"><button class="btn" id="btnSignIn">Sign in</button><button class="btn ghost" id="btnCreate">Create account</button></div>
    <div class="grid2" style="margin-top:8px"><button class="btn ghost" id="btnSyncNow">Sync now</button><button class="btn ghost" id="btnSignOut">Sign out</button></div>
    <div class="hint">Anonymous sync is automatic. Create an account (or sign in on your other device) so all devices share one pond.</div>`
      : `<div class="hint">Not connected. Fill in <b>firebaseConfig.js</b> (see README) to sync across devices. Everything works offline meanwhile.</div>`}
  </div>
  <div class="card"><h3>🔄 App updates</h3>
    <div class="status" id="updStatus">Version ${APP_VERSION}</div>
    <button class="btn block" id="btnUpdate">Check for App Updates / Refresh</button>
    <button class="btn ghost block" id="btnForce">Force refresh (clear cache)</button>
    <button class="btn ghost block" id="btnInstall" hidden>📲 Install app</button></div>
  <div class="card"><h3>💾 Backup</h3>
    <div class="grid2"><button class="btn" id="btnExport">Export JSON</button><button class="btn ghost" id="btnImport">Import JSON</button></div>
    <input type="file" id="fileImport" accept="application/json,.json" hidden><div class="status" id="bkStatus"></div></div>
  <div class="card"><h3>🧪 Test date</h3><div class="hint">Preview the pond before 1 Jan 2027 (or time-travel to test growth). Leave empty for the real date. Logged data stays — remove test sessions in the calendar.</div>
    <input type="date" id="testDate" value="${esc(store.settings().testDate)}" min="2027-01-01" max="2027-12-31"></div>
  <p class="hint" style="text-align:center">PondFlow 2027 · v${APP_VERSION} · Today is ${store.today()}</p></div>`;
  sync.onChange(st => { const e = $('#syncStatus'); if (!e) return; const M = { unconfigured: '⚪ Local only', connecting: '🟡 Connecting…', syncing: '🟡 Syncing…', synced: '🟢 Synced', offline: '🟠 Offline – will sync later', signedout: '⚪ Signed out', error: '🔴 Error' };
    e.className = 'status ' + (st.status === 'synced' ? 'ok' : st.status === 'error' ? 'bad' : ''); e.textContent = `${M[st.status] || st.status}${st.email ? ' · ' + st.email : st.status === 'synced' ? ' · anonymous' : ''}${st.error ? ' — ' + st.error : ''}`; });
  const auth = async create => { const em = $('#authEmail').value.trim(), pw = $('#authPw').value; try { await sync.emailAuth(em, pw, create); toast('Signed in ☁️'); } catch (e) { toast(e.message.replace('Firebase: ', ''), 4500); } };
  if (cfgd) {
    $('#btnSignIn').onclick = () => auth(false); $('#btnCreate').onclick = () => auth(true);
    $('#btnSyncNow').onclick = () => { sync.syncNow(); toast('Syncing…', 1500); };
    $('#btnSignOut').onclick = () => sync.signOut().catch(() => {});
  }
  $('#btnExport').onclick = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([store.exportJSON()], { type: 'application/json' }));
    a.download = `pondflow-2027-backup-${store.realToday()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); $('#bkStatus').textContent = '✅ Backup downloaded.';
  };
  $('#btnImport').onclick = () => $('#fileImport').click();
  $('#fileImport').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const n = store.importJSON(await f.text()); render(); $('#bkStatus').className = 'status ok'; $('#bkStatus').textContent = `✅ Imported ${n} new/updated session(s).`; } catch (err) { $('#bkStatus').className = 'status bad'; $('#bkStatus').textContent = '❌ ' + err.message; } e.target.value = ''; };
  $('#testDate').onchange = e => { store.setSetting('testDate', e.target.value); render(); renderTab(); toast(e.target.value ? '🧪 Test date: ' + e.target.value : 'Back to the real date'); };
  $('#btnUpdate').onclick = checkUpdates; $('#btnForce').onclick = forceRefresh;
  if (deferredInstall) { $('#btnInstall').hidden = false; $('#btnInstall').onclick = async () => { deferredInstall.prompt(); deferredInstall = null; }; }
}

/* ───────── PWA / updates ───────── */
let deferredInstall = null, hadController = false;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
if ('serviceWorker' in navigator) {
  hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(console.warn);
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) { toast('✨ Updated! Reloading…', 1500); setTimeout(() => location.reload(), 900); } hadController = true; });
}
async function checkUpdates() {
  const s = $('#updStatus'); if (!('serviceWorker' in navigator)) { s.textContent = 'Service workers not supported here.'; return; }
  s.textContent = '🔎 Checking…';
  try {
    const reg = await navigator.serviceWorker.getRegistration(); if (!reg) { s.textContent = 'Not installed yet – reload once.'; return; }
    await reg.update(); if (reg.waiting) reg.waiting.postMessage('SKIP_WAITING');
    setTimeout(() => { if (s.isConnected) { s.className = 'status ok'; s.textContent = `✅ You're on the latest version (v${APP_VERSION}).`; } }, 3000);
  } catch (e) { s.textContent = navigator.onLine ? 'Check failed: ' + e.message : '📴 You are offline.'; }
}
async function forceRefresh() {
  try { const regs = await navigator.serviceWorker.getRegistrations(); await Promise.all(regs.map(r => r.unregister())); const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch (e) { /* ignore */ }
  location.reload();
}

/* ───────── boot ───────── */
store.subscribe(e => { if (e.source === 'remote') { render({ silent: true }); if (!$('#menuModal').hidden) renderTab(); } });
render();
sync.init();
// Tiny welcome splash so every open feels alive
setTimeout(() => { const p = pond.clientPos(); pond.celebrate(false); confetti.burst(p.x, p.y, { count: 40, speed: 9 }); }, 500);
