export const YEAR = 2027;
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const daysIn = mi => new Date(YEAR, mi + 1, 0).getDate();

// Growth stage thresholds = unique days completed in the month.
export const RANGES = [[0, 5], [6, 12], [13, 19], [20, 26], [27, 31]];
export const STAGE_NAMES = ['Swimmy Tadpole', 'Back Legs Sprouting', 'Front Legs Arriving', 'Hoppy Froglet', 'Yoga Frog!'];
export const FROG_DAYS = 27;

export function stageInfo(count) {
  let stage = RANGES.findIndex(([a, b]) => count >= a && count <= b);
  if (stage < 0) stage = count > 31 ? 4 : 0;
  const [lo, hi] = RANGES[stage];
  const progress = Math.max(0, Math.min(1, (count - lo) / (hi - lo + 1)));
  return { stage, progress, name: STAGE_NAMES[stage] };
}

/** Map<date, {date, minutes, count, videos, sessions[]}> for 2027 only. */
export function dayMap(list) {
  const m = new Map();
  for (const s of list) {
    if (!s.date.startsWith(YEAR + '-')) continue;
    let d = m.get(s.date);
    if (!d) { d = { date: s.date, minutes: 0, count: 0, videos: 0, sessions: [] }; m.set(s.date, d); }
    d.minutes += +s.minutes || 0; d.count++; if (s.video) d.videos++; d.sessions.push(s);
  }
  return m;
}
export function monthCount(map, mi) {
  const p = `${YEAR}-${String(mi + 1).padStart(2, '0')}-`;
  let c = 0; for (const k of map.keys()) if (k.startsWith(p)) c++;
  return c;
}
export const doneMonths = map => Array.from({ length: 12 }, (_, i) => monthCount(map, i) >= FROG_DAYS);

const dn = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
const ds = n => new Date(n * 864e5).toISOString().slice(0, 10);

/** 1-based day of year (1..365). */
export function dayOfYear(dateStr) {
  const m = +dateStr.slice(5, 7), d = +dateStr.slice(8, 10), y = +dateStr.slice(0, 4);
  const start = Date.UTC(y, 0, 1), cur = Date.UTC(y, m - 1, d);
  return Math.max(1, Math.min(365, Math.round((cur - start) / 864e5) + 1));
}

/** Total extra/bonus sessions logged on already-completed 2027 days. */
export function bonusCount(map) {
  let extra = 0;
  for (const d of map.values()) if (d.count > 1) extra += d.count - 1;
  return extra;
}

export function effectiveDays(map, rescueActive) {
  return Math.min(365, map.size + (rescueActive ? bonusCount(map) : 0));
}

export function streaks(map, today) {
  const days = [...map.keys()].sort();
  let best = 0, run = 0, prev = null;
  for (const d of days) { const n = dn(d); run = prev !== null && n - prev === 1 ? run + 1 : 1; best = Math.max(best, run); prev = n; }
  let cur = 0, n = dn(today); if (!map.has(today)) n -= 1;
  while (map.has(ds(n))) { cur++; n--; }
  return { best, cur };
}

export function wrapped(list, map, today) {
  const days = map.size;
  let minutes = 0, sessions = 0, videoPlays = 0;
  const vids = new Map(), poses = new Map(), perMonth = Array(12).fill(0), moods = new Map();
  for (const d of map.values()) {
    minutes += d.minutes; sessions += d.count;
    perMonth[+d.date.slice(5, 7) - 1] += d.minutes;
    for (const s of d.sessions) {
      if (s.mood) moods.set(s.mood, (moods.get(s.mood) || 0) + 1);
      if (s.video) {
        videoPlays++;
        const k = s.video.id || s.video.title;
        const v = vids.get(k) || { ...s.video, plays: 0, minutes: 0 };
        v.plays++; v.minutes += +s.minutes || 0; vids.set(k, v);
      }
      for (const p of s.poses || []) {
        const k = p.toLowerCase(); const e = poses.get(k) || { name: p, n: 0 }; e.n++; poses.set(k, e);
      }
    }
  }
  const top = (m, f) => [...m.values()].sort((a, b) => f(b) - f(a));
  const st = streaks(map, today);
  const fav = perMonth.indexOf(Math.max(...perMonth));
  return {
    days, minutes, hours: minutes / 60, sessions, videoPlays, uniqueVideos: vids.size,
    longest: st.best, current: st.cur,
    topVideos: top(vids, v => v.plays * 1000 + v.minutes).slice(0, 5),
    topPoses: top(poses, p => p.n).slice(0, 8),
    perMonth, bestMonth: minutes ? fav : -1,
    topMood: [...moods.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '',
    avg: sessions ? Math.round(minutes / sessions) : 0
  };
}
