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

/** Ask a hidden YouTube IFrame player for the duration (no API key needed). Resolves null on failure. */
let apiReady;
function loadIframeApi() {
  if (window.YT && YT.Player) return Promise.resolve();
  return apiReady || (apiReady = new Promise((res, rej) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev && prev(); res(); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { apiReady = null; rej(new Error('offline')); };
    document.head.appendChild(s); setTimeout(() => rej(new Error('timeout')), 8000);
  }));
}
export async function playerInfo(id, ms = 9000) {
  try {
    await loadIframeApi();
    return await new Promise(resolve => {
      const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-9999px;top:0;width:200px;height:113px';
      const inner = document.createElement('div'); host.appendChild(inner); document.body.appendChild(host);
      let p, iv, done = false;
      const finish = v => { if (done) return; done = true; clearInterval(iv); try { p && p.destroy(); } catch (e) { /* ignore */ } host.remove(); resolve(v); };
      const check = () => {
        try {
          const d = p.getDuration(); if (d > 0) { const vd = p.getVideoData ? p.getVideoData() : {}; finish({ seconds: d, title: vd.title, author: vd.author }); }
        } catch (e) { /* not ready */ }
      };
      p = new YT.Player(inner, { videoId: id, playerVars: { controls: 0, playsinline: 1, mute: 1 }, events: { onReady: () => { try { p.mute(); p.cueVideoById(id); } catch (e) { /* ignore */ } iv = setInterval(check, 300); }, onError: () => finish(null) } });
      setTimeout(() => finish(null), ms);
    });
  } catch (e) { return null; }
}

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
  // 3) key-less: real duration from the YouTube player itself (runs in parallel with oEmbed)
  const durP = meta.minutes ? Promise.resolve(null) : playerInfo(id);
  // oEmbed (title + channel; CORS-friendly via noembed)
  if (!meta.title) {
    for (const u of [`https://noembed.com/embed?url=${encodeURIComponent(full)}`, `https://www.youtube.com/oembed?url=${encodeURIComponent(full)}&format=json`]) {
      try {
        const r = await fetch(u, { signal: timeout(6000) }); const j = await r.json();
        if (j.title) { meta.title = j.title; meta.author = j.author_name || ''; if (j.thumbnail_url) meta.thumb = j.thumbnail_url; meta.source = 'oembed'; break; }
      } catch (e) { /* try next */ }
    }
  }
  const pi = await durP;
  if (pi) {
    if (pi.seconds) { meta.minutes = Math.max(1, Math.round(pi.seconds / 60)); meta.exact = true; }
    if (!meta.title && pi.title) { meta.title = pi.title; meta.author = pi.author || meta.author; }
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
