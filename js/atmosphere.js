// Living Atmosphere: theme mode (seasonal/light/dark/neon), time of day, and optional Open-Meteo weather.
const W_KEY = 'pondflow2027.weather.v1';
const CACHE_MS = 30 * 60 * 1000;

export const THEMES = [
  { id: 'seasonal', icon: '🌿', label: 'Seasonal' },
  { id: 'light',    icon: '☀️', label: 'Light' },
  { id: 'dark',     icon: '🌙', label: 'Dark' },
  { id: 'neon',     icon: '⚡', label: 'Neon' }
];

export function timeOfDay(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 10) return 'morning';
  if (hour >= 10 && hour < 17) return 'day';
  if (hour >= 17 && hour < 21) return 'evening';
  return 'night';
}

export function seasonForMonth(mi) {
  if (mi === 11 || mi <= 1) return 'winter';
  if (mi <= 4) return 'spring';
  if (mi <= 7) return 'summer';
  return 'autumn';
}

/** Seasonal UK/Retford-friendly default weather when offline or geolocation not opted-in. */
export function fallbackWeather(mi, tod) {
  if (mi === 0 || mi === 1) return { kind: 'snow', label: 'Crisp & snowy', live: false };
  if (mi === 2 || mi === 3) return { kind: 'rain', label: 'Spring showers', live: false };
  if (mi === 4) return { kind: 'clear', label: 'Blossom breeze', live: false };
  if (mi >= 5 && mi <= 7) return { kind: 'clear', label: tod === 'night' ? 'Warm starry night' : 'Sunlit & warm', live: false };
  if (mi === 8 || mi === 9) return { kind: 'mist', label: 'Misty autumn', live: false };
  if (mi === 10) return { kind: 'rain', label: 'Cosy drizzle', live: false };
  return { kind: 'frost', label: 'Twinkling frost', live: false };
}

function wmoToKind(code) {
  if (code === 0 || code === 1) return { kind: 'clear', label: 'Clear skies' };
  if (code === 2 || code === 3) return { kind: 'cloud', label: 'Soft clouds' };
  if (code === 45 || code === 48) return { kind: 'mist', label: 'Misty pond' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return { kind: 'rain', label: 'Raindrops' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { kind: 'snow', label: 'Snowfall' };
  return { kind: 'clear', label: 'Calm air' };
}

export function getCachedWeather() {
  try {
    const c = JSON.parse(localStorage.getItem(W_KEY));
    if (c && Date.now() - c.ts < CACHE_MS) return c.data;
  } catch (e) { /* ignore */ }
  return null;
}

export async function fetchLiveWeather(force = false) {
  if (!force) {
    const cached = getCachedWeather();
    if (cached) return cached;
  }
  if (!navigator.geolocation || !navigator.onLine) return null;
  try {
    const pos = await new Promise((res, rej) =>
      navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000, maximumAge: 600000 })
    );
    const { latitude, longitude } = pos.coords;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(3)}&longitude=${longitude.toFixed(3)}&current=weather_code,temperature_2m`;
    const r = await fetch(url);
    if (!r.ok) return null;
    const j = await r.json();
    const cur = j.current || {};
    const mapped = wmoToKind(cur.weather_code ?? 0);
    const data = {
      ...mapped,
      temp: typeof cur.temperature_2m === 'number' ? Math.round(cur.temperature_2m) : null,
      live: true
    };
    try { localStorage.setItem(W_KEY, JSON.stringify({ ts: Date.now(), data })); } catch (e) { /* ignore */ }
    return data;
  } catch (e) {
    return null;
  }
}

export function resolveAtmosphere(theme, mi, liveWeather = null) {
  const tod = timeOfDay();
  const season = seasonForMonth(mi);
  const weather = liveWeather || fallbackWeather(mi, tod);

  // Set root attributes so CSS themes & time-of-day palettes apply seamlessly
  const root = document.documentElement;
  root.dataset.theme = theme || 'seasonal';
  root.dataset.tod = theme === 'seasonal' ? tod : (theme === 'dark' || theme === 'neon' ? 'night' : 'day');
  root.dataset.season = season;
  root.dataset.weather = weather.kind;

  // Determine pond sky/water palette + ambient particle type
  let skyTop = '#9fdcff', skyBot = '#fff3d1', watTop = '#7fe0ff', watMid = '#2f9bd8', watBot = '#1a5fa8';
  let stars = false, sun = true, moon = false;

  if (theme === 'neon') {
    skyTop = '#070414'; skyBot = '#1a0938'; watTop = '#0e1738'; watMid = '#080e28'; watBot = '#040615';
    stars = true; sun = false; moon = true;
  } else if (theme === 'dark' || (theme === 'seasonal' && tod === 'night')) {
    skyTop = '#0d1b3e'; skyBot = '#213563'; watTop = '#1f4f82'; watMid = '#133258'; watBot = '#0a1c36';
    stars = true; sun = false; moon = true;
  } else if (theme === 'seasonal' && tod === 'morning') {
    skyTop = '#a9d8ff'; skyBot = '#ffd8be'; watTop = '#7ed9f8'; watMid = '#2c93d1'; watBot = '#18599b';
  } else if (theme === 'seasonal' && tod === 'evening') {
    skyTop = '#4b4c8f'; skyBot = '#ff9d76'; watTop = '#6fa4d8'; watMid = '#2d5c9a'; watBot = '#183260';
    stars = true;
  }

  // Subtle ambient particle mode
  let particle = 'none';
  if (theme === 'neon') {
    particle = 'neon';
  } else if (theme === 'dark') {
    particle = 'fireflies';
  } else if (theme === 'seasonal') {
    if (weather.kind === 'snow') particle = 'snow';
    else if (weather.kind === 'rain') particle = 'rain';
    else if (mi === 0 || mi === 1) particle = 'snow';
    else if (mi === 2 || mi === 3 || mi === 4) particle = 'blossom';
    else if (mi >= 5 && mi <= 7) particle = tod === 'night' || tod === 'evening' ? 'fireflies' : 'sunbeams';
    else if (mi >= 8 && mi <= 10) particle = 'leaves';
    else particle = 'frost';
  }

  return { theme, tod, season, weather, skyTop, skyBot, watTop, watMid, watBot, stars, sun, moon, particle };
}
