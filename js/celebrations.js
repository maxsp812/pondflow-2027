import { confetti } from './confetti.js';
import { frogMarkup, MONTH_COLORS, padMarkup, poseFor, POSE_LABEL } from './frog.js';
import { MONTHS } from './stats.js';

const WEEKLY_TITLES = [
  'WELL DONE!',
  '7 DAYS STRONG!',
  'RIBBIT YEAH!',
  'UNSTOPPABLE FROG!',
  'STREAK MASTER!',
  'SPLASH-TACULAR!'
];

const MONTHLY_THEMES = [
  { name: 'January', bg: 'radial-gradient(circle at 50% 30%, #2c6ea8, #0d2342)', title: 'January Frost Conquered! ❄️', sub: 'Wintry sparkles & icy aurora glow for your first full frog!', p: 'snow', colors: ['#e0f7ff', '#80e5ff', '#a8ffea', '#ffffff'] },
  { name: 'February', bg: 'radial-gradient(circle at 50% 30%, #8e3b63, #2c1230)', title: 'February Thaw Complete! 🏮', sub: 'Cosy hearts, warm lanterns & frosted ripples!', p: 'hearts', colors: ['#ff8fb3', '#ffc83d', '#ffd6e7', '#ff5fa2'] },
  { name: 'March', bg: 'radial-gradient(circle at 50% 30%, #2c8a5e, #0f3a29)', title: 'March Blossoms Awake! 🌸', sub: 'Spring blossom swirl, bouncing raindrops & fresh sprouts!', p: 'blossom', colors: ['#ffb7d5', '#7be495', '#ffe5f0', '#5fd0ff'] },
  { name: 'April', bg: 'linear-gradient(160deg, #ff9ab8, #ffd86b 45%, #5fd0ff)', title: 'April Meadow Rainbow! 🌈', sub: 'Blooming petals & sunlit spring rainbow!', p: 'petals', colors: ['#ff7a59', '#ffc83d', '#3fbf6a', '#5fd0ff', '#c77dff'] },
  { name: 'May', bg: 'radial-gradient(circle at 50% 30%, #3ca65c, #164f2a)', title: 'May Wildflower Magic! 🦋', sub: 'Vibrant wildflower confetti & dancing butterflies!', p: 'butterflies', colors: ['#ffc83d', '#ff6fa5', '#8a63ff', '#7be495'] },
  { name: 'June', bg: 'radial-gradient(circle at 50% 25%, #ffbd3b, #e07b18 55%, #1f6fa8)', title: 'Midsummer Sunbeams! ☀️', sub: 'Shimmering golden pond ripples & solstice glow!', p: 'sunbeams', colors: ['#fff3a0', '#ffc83d', '#ff9a4d', '#ffffff'] },
  { name: 'July', bg: 'radial-gradient(circle at 50% 30%, #00a896, #05445e)', title: 'High-Summer Tropical Glow! 🌴', sub: 'Glowing waves, warm sunshine & dancing fireflies!', p: 'fireflies', colors: ['#ffe66d', '#00f5d4', '#ff7a59', '#ffffff'] },
  { name: 'August', bg: 'radial-gradient(circle at 50% 25%, #ff7a59, #522b66 60%, #121536)', title: 'August Golden Festival! 🌠', sub: 'Golden-hour glow & shooting stars across the pond!', p: 'meteors', colors: ['#ffc83d', '#ff7a59', '#ffe8a3', '#c77dff'] },
  { name: 'September', bg: 'radial-gradient(circle at 50% 30%, #c96a2b, #4a2312)', title: 'September Harvest Breeze! 🍂', sub: 'Warm amber breeze & swirling autumn leaves!', p: 'leaves', colors: ['#ff9f1c', '#e63946', '#ffc83d', '#a3d93a'] },
  { name: 'October', bg: 'radial-gradient(circle at 50% 30%, #5c2a75, #160c24)', title: 'October Twilight Lanterns! 🎃', sub: 'Playful spooky-cosy glowing lanterns & twilight mist!', p: 'lanterns', colors: ['#ff9f1c', '#c77dff', '#ffc83d', '#ff5fa2'] },
  { name: 'November', bg: 'radial-gradient(circle at 50% 30%, #243b6b, #0c1326)', title: 'November Bonfire & Frost! ✨', sub: 'Starlit bonfire sparks & crisp frosty shimmer!', p: 'sparks', colors: ['#ff7a59', '#ffc83d', '#bfeaff', '#ffffff'] },
  { name: 'December', bg: 'radial-gradient(circle at 50% 30%, #1d4d8f, #091730)', title: 'December Winter Magic! 🎄', sub: 'Festive snowfall & twinkling fairy lights!', p: 'fairy', colors: ['#ff5fa2', '#ffc83d', '#3ddc84', '#ffffff', '#5fd0ff'] }
];

function ensureOverlay() {
  let el = document.getElementById('celebOverlay');
  if (!el) {
    el = document.createElement('div');
    el.id = 'celebOverlay';
    el.className = 'celeb-overlay';
    el.hidden = true;
    document.body.appendChild(el);
  }
  return el;
}

function startParticleCanvas(canvas, kind, colors) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let W = innerWidth, H = innerHeight;
  const resize = () => {
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  const items = Array.from({ length: 55 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    vx: (Math.random() - 0.5) * (kind === 'meteors' ? 6 : 1.8),
    vy: kind === 'sparks' || kind === 'lanterns' || kind === 'fireflies' ? -(0.6 + Math.random() * 1.8) : (0.8 + Math.random() * 2.2),
    r: 4 + Math.random() * 8,
    a: Math.random() * 6.28,
    va: (Math.random() - 0.5) * 0.08,
    c: colors[Math.floor(Math.random() * colors.length)],
    ph: Math.random() * 6.28
  }));
  let raf = 0;
  const tick = now => {
    const t = now / 1000;
    ctx.clearRect(0, 0, W, H);
    for (const p of items) {
      p.x += p.vx + Math.sin(t * 1.6 + p.ph) * 0.6;
      p.y += p.vy;
      p.a += p.va;
      if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
      if (p.y < -20) { p.y = H + 20; p.x = Math.random() * W; }
      if (p.x > W + 20) p.x = -20;
      if (p.x < -20) p.x = W + 20;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      ctx.fillStyle = p.c;
      if (kind === 'snow' || kind === 'frost' || kind === 'fairy') {
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 4 + p.ph);
        ctx.beginPath(); ctx.arc(0, 0, p.r * 0.5, 0, 6.28); ctx.fill();
      } else if (kind === 'hearts') {
        ctx.font = `${Math.round(p.r * 1.8)}px system-ui`;
        ctx.fillText('💛', -p.r * 0.5, p.r * 0.5);
      } else if (kind === 'butterflies') {
        ctx.font = `${Math.round(p.r * 1.8)}px system-ui`;
        ctx.fillText('🦋', -p.r * 0.5, p.r * 0.5);
      } else if (kind === 'leaves') {
        ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.5, 0, 0, 6.28); ctx.fill();
      } else if (kind === 'lanterns') {
        ctx.globalAlpha = 0.85;
        ctx.fillRect(-p.r * 0.5, -p.r * 0.7, p.r, p.r * 1.3);
      } else if (kind === 'meteors') {
        ctx.strokeStyle = p.c; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-p.vx * 5, -p.vy * 5); ctx.stroke();
      } else if (kind === 'fireflies' || kind === 'sparks') {
        ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 5 + p.ph));
        ctx.beginPath(); ctx.arc(0, 0, p.r * 0.45, 0, 6.28); ctx.fill();
      } else {
        ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.ellipse(0, 0, p.r * 0.8, p.r * 0.45, 0, 0, 6.28); ctx.fill();
      }
      ctx.restore();
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

/** Weekly 7-day streak milestone overlay. */
export function playWeekly(streakCount) {
  const el = ensureOverlay();
  const title = WEEKLY_TITLES[Math.floor(streakCount / 7 - 1) % WEEKLY_TITLES.length] || 'WELL DONE!';
  const color = MONTH_COLORS[new Date().getMonth()];
  el.style.background = 'radial-gradient(circle at 50% 35%, #2f9bd8, #0f3a66)';
  el.innerHTML = `
    <canvas class="celeb-bg"></canvas>
    <div class="celeb-card">
      <div class="celeb-pill">🔥 ${streakCount}-DAY STREAK MILESTONE</div>
      <h1 class="celeb-title">${title}</h1>
      <p class="celeb-sub">Another full week on the mat! Your pond is buzzing with pride.</p>
      <div class="celeb-frogs">
        <svg viewBox="0 0 100 100" class="bounce-frog d1">${frogMarkup(color, 'star')}</svg>
        <svg viewBox="0 0 100 100" class="bounce-frog d2">${frogMarkup('#ffc83d', 'warrior')}</svg>
        <svg viewBox="0 0 100 100" class="bounce-frog d3">${frogMarkup('#ff6fa5', 'tree')}</svg>
      </div>
      <button class="big celeb-btn" id="celebClose">Keep Flowing! 🐸</button>
    </div>`;
  el.hidden = false;
  document.body.style.overflow = 'hidden';
  const stop = startParticleCanvas(el.querySelector('.celeb-bg'), 'sparks', ['#ffc83d', '#ffffff', '#7be495', '#5fd0ff']);
  confetti.explosion(innerWidth / 2, innerHeight / 3, 1.8);
  el.querySelector('#celebClose').onclick = () => { stop(); el.hidden = true; document.body.style.overflow = ''; };
}

/** Unique custom-themed celebration for each of the 12 months (0..11). */
export function playMonthly(mi) {
  const el = ensureOverlay();
  const T = MONTHLY_THEMES[mi] || MONTHLY_THEMES[0];
  const color = MONTH_COLORS[mi];
  const pose = poseFor(mi);
  el.style.background = T.bg;
  el.innerHTML = `
    <canvas class="celeb-bg"></canvas>
    <div class="celeb-card">
      <div class="celeb-pill">🪷 ${MONTHS[mi].toUpperCase()} MASTERED · ${POSE_LABEL[pose].toUpperCase()} POSE</div>
      <h1 class="celeb-title">${T.title}</h1>
      <p class="celeb-sub">${T.sub}</p>
      <div class="celeb-hero-pad">
        <svg viewBox="0 0 120 95">${padMarkup(mi, true, 0.78)}</svg>
      </div>
      <button class="big celeb-btn" id="celebClose">Ribbit Yeah! 🐸</button>
    </div>`;
  el.hidden = false;
  document.body.style.overflow = 'hidden';
  const stop = startParticleCanvas(el.querySelector('.celeb-bg'), T.p, T.colors);
  confetti.explosion(innerWidth / 2, innerHeight / 3, 2);
  setTimeout(() => confetti.burst(innerWidth * 0.25, innerHeight * 0.4, { count: 90, colors: T.colors }), 400);
  setTimeout(() => confetti.burst(innerWidth * 0.75, innerHeight * 0.4, { count: 90, colors: T.colors }), 650);
  el.querySelector('#celebClose').onclick = () => { stop(); el.hidden = true; document.body.style.overflow = ''; };
}

/** Secret 365-Day Grand Finale ("Go Absolutely Crazy"). */
export function playFinale(w, doneMonthsArr) {
  const el = ensureOverlay();
  el.style.background = 'radial-gradient(circle at 50% 35%, #2f3bd8, #12093a 60%, #050214)';
  const cx = 180, cy = 175, R = 122;
  const ringSvg = `<circle cx="180" cy="175" r="50" fill="url(#finGold)" opacity=".95"/>
    <defs><radialGradient id="finGold"><stop offset="0" stop-color="#fff8b0"/><stop offset="1" stop-color="#ff9f1c"/></radialGradient></defs>
    <text x="180" y="172" font-size="26" font-weight="900" text-anchor="middle" fill="#6b2e00" font-family="system-ui">365</text>
    <text x="180" y="194" font-size="13" font-weight="900" text-anchor="middle" fill="#6b2e00" font-family="system-ui">DAYS!</text>` +
    MONTH_COLORS.map((c, i) => {
      const a = (i / 12) * 6.283 - 1.5708, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
      return `<g transform="translate(${x - 30} ${y - 40}) scale(.52)"><g class="dance-pad" style="animation-delay:${(i * 0.12).toFixed(2)}s">${padMarkup(i, true, 0.78)}</g></g>`;
    }).join('');

  const topVid = w.topVideos?.[0]?.title || 'Your Favourite Flows';
  const topPose = w.topPoses?.[0]?.name || 'Sun Salutation';
  const bestMo = w.bestMonth >= 0 ? MONTHS[w.bestMonth] : 'Every Month';

  el.innerHTML = `
    <canvas class="celeb-bg"></canvas>
    <div class="celeb-card finale-wide">
      <div class="celeb-pill">🎆 SECRET 365-DAY GRAND FINALE 🎆</div>
      <h1 class="kinetic-title"><span>PONDFLOW</span> <span>2027</span> <span>LEGEND!</span></h1>
      <p class="celeb-sub">All 365 days &amp; all 12 frogs united on the pond!</p>
      <svg class="finale-ring" viewBox="0 0 360 350">${ringSvg}</svg>
      <div class="finale-stats">
        <div class="fstat" style="animation-delay:.15s"><b>${w.days}</b><small>Days</small></div>
        <div class="fstat" style="animation-delay:.3s"><b>${w.longest}</b><small>Best Streak</small></div>
        <div class="fstat" style="animation-delay:.45s"><b>${w.hours.toFixed(1)}h</b><small>On Mat</small></div>
        <div class="fstat" style="animation-delay:.6s"><b>${w.sessions}</b><small>Sessions</small></div>
      </div>
      <div class="finale-highlights">
        <div>🎬 <b>Top Video:</b> ${String(topVid).replace(/</g, '&lt;')}</div>
        <div>🧘 <b>Signature Pose:</b> ${String(topPose).replace(/</g, '&lt;')} · 🌟 <b>Peak Month:</b> ${bestMo}</div>
      </div>
      <button class="big celeb-btn" id="celebClose">Bow &amp; Celebrate! 🐸🎆</button>
    </div>`;
  el.hidden = false;
  document.body.style.overflow = 'hidden';

  const stop = startParticleCanvas(el.querySelector('.celeb-bg'), 'meteors', ['#ffc83d', '#ff6fa5', '#00f5d4', '#ffffff', '#7be495']);
  const fw = confetti.fireworks(12000);
  confetti.explosion(innerWidth / 2, innerHeight / 3, 2.4);
  const iv = setInterval(() => {
    if (el.hidden) return clearInterval(iv);
    confetti.explosion(Math.random() * innerWidth, innerHeight * 0.28, 0.8);
  }, 2200);

  el.querySelector('#celebClose').onclick = () => {
    stop(); clearInterval(fw); clearInterval(iv);
    el.hidden = true; document.body.style.overflow = '';
  };
}
