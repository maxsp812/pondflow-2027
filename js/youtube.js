import { integrations as cfg } from '../firebaseConfig.js';

export const POSE_LIST = ['Mountain', 'Forward Fold', 'Downward Dog', 'Upward Dog', 'Cobra', 'Child\'s Pose', 'Cat-Cow', 'Plank', 'Warrior I', 'Warrior II', 'Warrior III', 'Triangle', 'Tree', 'Eagle', 'Chair', 'Low Lunge', 'Pigeon', 'Lizard', 'Bridge', 'Camel', 'Boat', 'Happy Baby', 'Twist', 'Lotus', 'Crow', 'Half Moon', 'Sun Salutation', 'Savasana'];
const ALIASES = {
  'Child\'s Pose': /child'?s? pose|balasana/, 'Downward Dog': /downward[- ]?(facing )?dog|down dog/, 'Upward Dog': /upward[- ]?(facing )?dog|up dog/,
  'Warrior I': /warrior (1|i)\b/, 'Warrior II': /warrior (2|ii)\b/, 'Warrior III': /warrior (3|iii)\b/, 'Sun Salutation': /sun salutation|surya/,
  'Cat-Cow': /cat[- ]cow/, 'Forward Fold': /forward (fold|bend)/, 'Happy Baby': /happy baby/, 'Half Moon': /half moon/, 'Low Lunge': /low lunge|crescent/, 'Savasana': /savasana|corpse/
};
export function detectPoses(text) {
  const t = (text || '').toLowerCase(), out = [];
  for (const p of POSE_LIST) { const re = ALIASES[p] || new RegExp('\\b' + p.toLowerCase().replace(/[^a-z ]/g, '') + '\\b'); if (re.test(t)) out.push(p); }
  return out;
}

export function videoId(url) {
  const m = (url || '').trim().match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/|v\/)|music\.youtube\.com\/watch\?(?:.*&)?v=)([\w-]{11})/);
  return m ? m[1] : null;
}
export const thumbFor = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const guessMinutes = title => {
  const t = (title || '').toLowerCase(); let m;
  if ((m = t.match(/(\d{1,3})\s*(?:-|\s)?(?:min|minutes|mins)\b/))) return +m[1];
  if ((m = t.match(/(\d+(?:\.\d+)?)\s*(?:hr|hour)/))) return Math.round(+m[1] * 60);
  return 0;
};
const isoToMin = iso => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || ''); return m ? Math.round((+m[1] || 0) * 60 + (+m[2] || 0) + (+m[3] || 0) / 60) : 0; };
const timeout = (ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };

/** Fetch metadata for a YouTube URL. Never throws – falls back to a bare link. */
export async function fetchMeta(url) {
  const id = videoId(url); if (!id) return null;
  const full = `https://www.youtube.com/watch?v=${id}`;
  const meta = { id, url: full, title: '', author: '', thumb: thumbFor(id), minutes: 0, transcript: '', source: 'link' };
  // 1) optional helper (transcript + duration)
  if (cfg.helperUrl) {
    try {
      const r = await fetch(`${cfg.helperUrl}${cfg.helperUrl.includes('?') ? '&' : '?'}v=${id}`, { signal: timeout(8000) });
      if (r.ok) { const j = await r.json(); Object.assign(meta, { title: j.title || '', author: j.author || '', minutes: j.duration ? Math.round(j.duration / 60) : 0, transcript: j.transcript || '', source: 'helper' }); }
    } catch (e) { /* fall through */ }
  }
  // 2) YouTube Data API
  if (cfg.youtubeApiKey && !meta.title) {
    try {
      const r = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${id}&key=${cfg.youtubeApiKey}`, { signal: timeout(8000) });
      const j = await r.json(); const v = j.items?.[0];
      if (v) Object.assign(meta, { title: v.snippet.title, author: v.snippet.channelTitle, minutes: isoToMin(v.contentDetails.duration), source: 'api' });
    } catch (e) { /* fall through */ }
  }
  // 3) key-less oEmbed (title + channel; CORS-friendly via noembed)
  if (!meta.title) {
    for (const u of [`https://noembed.com/embed?url=${encodeURIComponent(full)}`, `https://www.youtube.com/oembed?url=${encodeURIComponent(full)}&format=json`]) {
      try {
        const r = await fetch(u, { signal: timeout(6000) }); const j = await r.json();
        if (j.title) { meta.title = j.title; meta.author = j.author_name || ''; if (j.thumbnail_url) meta.thumb = j.thumbnail_url; meta.source = 'oembed'; break; }
      } catch (e) { /* try next */ }
    }
  }
  if (!meta.minutes) meta.minutes = guessMinutes(meta.title);
  meta.poses = detectPoses(meta.title + ' ' + meta.transcript);
  return meta;
}

export const canSearch = () => !!cfg.youtubeApiKey;
export const searchUrl = q => `https://www.youtube.com/results?search_query=${encodeURIComponent(('yoga with adriene ' + q).trim())}`;
export async function search(q) {
  if (!cfg.youtubeApiKey) return [];
  const s = await (await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=6&q=${encodeURIComponent('yoga with adriene ' + q)}&key=${cfg.youtubeApiKey}`)).json();
  const ids = (s.items || []).map(i => i.id.videoId).join(',');
  const d = ids ? await (await fetch(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${ids}&key=${cfg.youtubeApiKey}`)).json() : { items: [] };
  const dur = Object.fromEntries((d.items || []).map(v => [v.id, isoToMin(v.contentDetails.duration)]));
  return (s.items || []).map(i => ({ id: i.id.videoId, title: i.snippet.title, author: i.snippet.channelTitle, thumb: i.snippet.thumbnails.medium?.url || thumbFor(i.id.videoId), minutes: dur[i.id.videoId] || 0 }));
}
