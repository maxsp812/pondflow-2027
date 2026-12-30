import { frogMarkup, shade } from './frog.js';

const NS = 'http://www.w3.org/2000/svg';
const SURF = 130;            // water surface y
const PADX = 255, PADY = 132; // current month's lily pad

const SCENE = `
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fdcff"/><stop offset="1" stop-color="#fff3d1"/></linearGradient>
  <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fe0ff"/><stop offset=".5" stop-color="#2f9bd8"/><stop offset="1" stop-color="#1a5fa8"/></linearGradient>
  <radialGradient id="sun"><stop offset="0" stop-color="#fff7b0"/><stop offset="1" stop-color="#ffc83d"/></radialGradient>
</defs>
<rect width="360" height="${SURF + 2}" fill="url(#sky)"/>
<circle class="sunglow" cx="66" cy="44" r="40" fill="#fff3a0" opacity=".45"/>
<circle cx="66" cy="44" r="24" fill="url(#sun)"/>
<g class="cloud" fill="#fff" opacity=".9"><ellipse cx="170" cy="36" rx="30" ry="10"/><ellipse cx="190" cy="30" rx="20" ry="11"/><ellipse cx="150" cy="32" rx="16" ry="8"/></g>
<g class="cloud" fill="#fff" opacity=".7" style="animation-duration:55s"><ellipse cx="300" cy="70" rx="24" ry="8"/><ellipse cx="315" cy="65" rx="15" ry="8"/></g>
<!-- reeds -->
<g class="sway" style="animation-delay:-1s"><path d="M18 ${SURF} Q14 90 24 52" stroke="#2f9e57" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="24" cy="48" rx="5" ry="13" fill="#8a5a3c"/></g>
<g class="sway"><path d="M34 ${SURF} Q40 96 34 66" stroke="#3fbf6a" stroke-width="4" fill="none" stroke-linecap="round"/></g>
<g class="sway" style="animation-delay:-2s"><path d="M345 ${SURF} Q352 90 340 56" stroke="#2f9e57" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="340" cy="52" rx="5" ry="12" fill="#8a5a3c"/></g>
<rect y="${SURF}" width="360" height="200" fill="url(#water)"/>
<polygon points="40,${SURF} 90,${SURF} 150,320 60,320" fill="#fff" opacity=".07"/>
<polygon points="200,${SURF} 240,${SURF} 330,320 250,320" fill="#fff" opacity=".06"/>
<g class="wave"><path d="M0 ${SURF} Q45 ${SURF - 9} 90 ${SURF} T180 ${SURF} T270 ${SURF} T360 ${SURF} T450 ${SURF} T540 ${SURF} T630 ${SURF} T720 ${SURF} V${SURF + 14} H0Z" fill="#fff" opacity=".28"/></g>
<g class="wave b"><path d="M0 ${SURF + 8} Q45 ${SURF - 1} 90 ${SURF + 8} T180 ${SURF + 8} T270 ${SURF + 8} T360 ${SURF + 8} T450 ${SURF + 8} T540 ${SURF + 8} T630 ${SURF + 8} T720 ${SURF + 8} V${SURF + 24} H0Z" fill="#fff" opacity=".12"/></g>
<!-- seabed -->
<ellipse cx="180" cy="326" rx="230" ry="24" fill="#e8c88a" opacity=".9"/>
<circle cx="60" cy="308" r="7" fill="#b9a27a"/><circle cx="75" cy="312" r="5" fill="#c9b48c"/><circle cx="300" cy="310" r="8" fill="#b9a27a"/>
<g class="sway"><path d="M120 316 Q108 285 122 262 M124 316 Q136 290 126 270" stroke="#2fb36a" stroke-width="5" fill="none" stroke-linecap="round"/></g>
<g class="sway" style="animation-delay:-1.4s"><path d="M236 316 Q226 290 240 270 M240 316 Q252 296 244 280" stroke="#2a9a52" stroke-width="5" fill="none" stroke-linecap="round"/></g>
<!-- this month's lily pad -->
<g transform="translate(${PADX} ${PADY})">
  <ellipse cx="0" cy="4" rx="58" ry="13" fill="#1f7a41" opacity=".8"/>
  <ellipse cx="0" cy="0" rx="58" ry="12" fill="#47c26e"/>
  <ellipse cx="0" cy="-2" rx="44" ry="8" fill="#63d98a" opacity=".6"/>
  <path d="M0 0 L54 -3 M0 0 L-52 -4 M0 0 L30 9" stroke="#2a9a52" stroke-width="1.5" opacity=".6"/>
  <g id="flower" opacity="0"><circle cx="-34" cy="-6" r="7" fill="#ff8fb3"/><circle cx="-34" cy="-9" r="4" fill="#ffe27a"/></g>
</g>
<g id="crit"></g>
<g id="fx"></g>`;

const rnd = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent && parent.appendChild(e); return e; };

export class Pond {
  constructor(svg) {
    this.svg = svg; svg.setAttribute('viewBox', '0 0 360 320'); svg.innerHTML = SCENE;
    this.cr = svg.querySelector('#crit'); this.fx = svg.querySelector('#fx'); this.flower = svg.querySelector('#flower');
    this.cfg = null; this.pulse = 0; this.parts = []; this.bt = 0; this.pos = { x: 180, y: 200 };
    this.t0 = performance.now(); this.last = this.t0; this.lastHop = -1; this.landed = -1; this.sp = 0;
    this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
    svg.addEventListener('pointerdown', e => {
      const r = svg.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * 360, y = (e.clientY - r.top) / r.height * 320;
      if (y > SURF) { this.ripple(x, y); this.bubbleAt(x, y, 4); } else this.ripple(x, SURF);
      navigator.vibrate && navigator.vibrate(8);
    });
  }

  /** cfg: {stage, progress, color, pose} */
  setState(c) {
    const old = this.cfg; this.cfg = c;
    if (!old || old.stage !== c.stage || old.color !== c.color || old.pose !== c.pose) this.build();
    this.flower.setAttribute('opacity', c.stage >= 4 ? 1 : 0);
  }

  build() {
    const { stage, color, pose } = this.cfg; const d = shade(color, -0.3), lt = shade(color, 0.55), hi = shade(color, 0.25);
    this.tail = this.bl = this.fl = null;
    if (stage <= 2) {
      this.cr.innerHTML = `
        <path class="tail" fill="${color}"/>
        <g class="bl"><path d="M0 0 Q-9 8 -4 15 L-10 17 M-4 15 L0 18" stroke="${d}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>
        <ellipse rx="15" ry="11" fill="${color}"/><ellipse cx="2" cy="4" rx="9" ry="5" fill="${lt}"/><ellipse cx="-1" cy="-6" rx="8" ry="3" fill="${hi}" opacity=".7"/>
        <g class="fl"><path d="M0 0 Q7 6 4 12 L9 14 M4 12 L2 17" stroke="${d}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>
        <circle cx="8" cy="-3" r="3.6" fill="#fff"/><circle cx="9.2" cy="-3" r="1.8" fill="#12425e"/><circle cx="9.8" cy="-3.7" r=".6" fill="#fff"/>
        <path d="M6 3 Q10 7 14 2" stroke="#12425e" stroke-width="1.5" fill="none" stroke-linecap="round"/><circle cx="3" cy="2" r="2" fill="#ff8fb3" opacity=".7"/>`;
      this.tail = this.cr.querySelector('.tail'); this.bl = this.cr.querySelector('.bl'); this.fl = this.cr.querySelector('.fl');
    } else {
      this.cr.innerHTML = `<g class="frog">${frogMarkup(color, stage === 3 ? 'sit' : pose)}</g>`;
    }
    this.pulse = 1.2;
  }

  clientPos() {
    const r = this.svg.getBoundingClientRect(); const p = this.cfg?.stage === 4 ? { x: PADX, y: 70 } : this.pos;
    return { x: r.left + p.x / 360 * r.width, y: r.top + p.y / 320 * r.height };
  }

  ripple(x, y) {
    const e = el('ellipse', { class: 'ripple', cx: x, cy: y, rx: 9, ry: y <= SURF + 6 ? 2.6 : 6 }, this.fx);
    setTimeout(() => e.remove(), 1800);
  }
  bubbleAt(x, y, n = 1) {
    for (let i = 0; i < n; i++) {
      const r = 1.6 + Math.random() * 3.2;
      const e = el('circle', { r, fill: 'rgba(255,255,255,.35)', stroke: 'rgba(255,255,255,.9)', 'stroke-width': 1 }, this.fx);
      this.parts.push({ e, x: x + (Math.random() - .5) * 10, y, vx: (Math.random() - .5) * 6, vy: -18 - Math.random() * 14, life: 1, type: 'b' });
    }
  }
  spark(x, y, n = 8, txt = '✨') {
    for (let i = 0; i < n; i++) {
      const e = el('text', { 'font-size': 10 + Math.random() * 9, 'text-anchor': 'middle' }, this.fx); e.textContent = txt;
      const a = Math.random() * 6.28, v = 30 + Math.random() * 60;
      this.parts.push({ e, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 1, type: 's' });
    }
  }
  drops(x, y, n = 22) {
    for (let i = 0; i < n; i++) {
      const e = el('circle', { r: 1.8 + Math.random() * 2.4, fill: '#d9f4ff' }, this.fx);
      this.parts.push({ e, x, y, vx: (Math.random() - .5) * 130, vy: -90 - Math.random() * 120, life: 1, type: 'd' });
    }
  }

  /** Called when the user completes a new day. */
  celebrate(evolved = false) {
    this.pulse = evolved ? 1.7 : 1;
    const p = this.cfg?.stage === 4 ? { x: PADX, y: SURF } : this.pos;
    [0, 150, 320, 520].forEach((ms, i) => setTimeout(() => this.ripple(p.x + (i % 2 ? 18 : -18) * i, i < 2 ? Math.max(p.y, SURF) : SURF), ms));
    this.drops(p.x, Math.max(SURF, Math.min(p.y, SURF + 10)), evolved ? 40 : 26);
    this.bubbleAt(p.x, p.y, 10);
    if (evolved) this.spark(p.x, p.y - 10, 14);
  }

  tailPath(L, amp, t, freq) {
    const n = 9, top = [], bot = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = -11 - L * k, y = amp * k * Math.sin(t * freq - i * 0.75), hw = 6.5 * (1 - k) + 0.6;
      top.push(`${x.toFixed(1)} ${(y - hw).toFixed(1)}`); bot.unshift(`${x.toFixed(1)} ${(y + hw).toFixed(1)}`);
    }
    return 'M-8 -5 L' + top.join(' L') + ' L' + bot.join(' L') + ' L-8 5Z';
  }

  loop(now) {
    requestAnimationFrame(this.loop);
    const t = (now - this.t0) / 1000, dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    this.pulse *= Math.pow(0.04, dt);
    const c = this.cfg; if (!c) return;
    const pl = 1 + this.pulse * 0.28;
    if (c.stage <= 2) this.swim(t, dt, c, pl);
    else if (c.stage === 3) this.hop(t, c, pl);
    else this.sit(t, dt, c, pl);
    // particles
    for (const p of this.parts) {
      p.life -= dt * (p.type === 'b' ? 0.28 : p.type === 's' ? 0.8 : 0.9);
      if (p.type === 'd') p.vy += 330 * dt; else if (p.type === 's') p.vy += 60 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.type === 'd' && p.y > SURF + 2 && p.vy > 0) { p.life = 0; this.ripple(p.x, SURF + 1); }
      if (p.type === 'b' && p.y < SURF + 3) p.life = 0;
      if (p.type === 's') { p.e.setAttribute('x', p.x); p.e.setAttribute('y', p.y); } else { p.e.setAttribute('cx', p.x); p.e.setAttribute('cy', p.y); }
      p.e.setAttribute('opacity', Math.max(0, p.life));
    }
    this.parts = this.parts.filter(p => p.life > 0 || (p.e.remove(), false));
  }

  swim(t, dt, c, pl) {
    const s = c.stage, pr = c.progress, sp = [1, 1.5, 2][s], ph = t * 0.5 * sp;
    const x = 190 + 130 * Math.sin(ph), y = 215 + 38 * Math.sin(ph * 1.7 + 1), dir = Math.cos(ph) >= 0 ? 1 : -1;
    const sc = ([1.7, 2.0, 2.2][s] + 0.25 * pr) * pl;
    const L = s === 0 ? 26 + 8 * pr : s === 1 ? 38 - 4 * pr : 30 - 15 * pr;
    this.tail.setAttribute('d', L < 3 ? '' : this.tailPath(L, 9 + 3 * s, t, 7 * sp));
    const bs = s === 0 ? 0 : s === 1 ? 0.45 + 0.55 * pr : 1, fs = s < 2 ? 0 : 0.45 + 0.55 * pr;
    this.bl.setAttribute('transform', `translate(-6 6) scale(${bs}) rotate(${22 * Math.sin(t * 8 * sp)})`);
    this.fl.setAttribute('transform', `translate(7 6) scale(${fs}) rotate(${-18 * Math.sin(t * 8 * sp + 1)})`);
    this.cr.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${dir * sc} ${sc}) rotate(${(Math.sin(t * 7 * sp) * 3).toFixed(1)})`);
    this.pos = { x, y };
    this.bt -= dt; if (this.bt < 0) { this.bt = 0.55 / sp + Math.random() * 0.4; this.bubbleAt(x - dir * 12 * sc, y - 8, 1); }
  }

  hop(t, c, pl) {
    const P = 2.4, k = Math.floor(t / P), u = (t % P) / P, sc = (0.5 + 0.12 * c.progress) * pl;
    const xa = 70 + 220 * rnd(k), xb = 70 + 220 * rnd(k + 1);
    let x, y, sx = 1, sy = 1;
    if (u < 0.45) {
      const a = u / 0.45; x = xa + (xb - xa) * a; y = SURF + 5 - Math.sin(a * Math.PI) * 58;
      sy = 1 + 0.18 * Math.sin(a * Math.PI); sx = 1 / sy;
      if (this.lastHop !== k) { this.lastHop = k; this.ripple(xa, SURF + 1); this.drops(xa, SURF, 6); }
    } else {
      const r = (u - 0.45) / 0.55; x = xb; y = SURF + 5; sy = 1 - 0.14 * Math.exp(-r * 6) * Math.cos(r * 12); sx = 1 / sy;
      if (this.landed !== k) { this.landed = k; this.ripple(xb, SURF + 1); this.drops(xb, SURF, 8); }
    }
    this.cr.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(sx * sc).toFixed(3)} ${(sy * sc).toFixed(3)}) translate(-50 -95)`);
    this.pos = { x, y: y - 20 };
  }

  sit(t, dt, c, pl) {
    const s = 1.2 * (1 + this.pulse * 0.12), br = 1 + 0.025 * Math.sin(t * 2.2), hop = Math.max(0, this.pulse) * -14 * Math.abs(Math.sin(t * 9));
    this.cr.setAttribute('transform', `translate(${PADX} ${PADY - 3 + hop}) scale(${s} ${s * br}) translate(-50 -95)`);
    this.pos = { x: PADX, y: 70 };
    this.bt -= dt; if (this.bt < 0) { this.bt = 2.2 + Math.random() * 2; this.spark(PADX + (Math.random() - .5) * 70, 60 + Math.random() * 30, 1, Math.random() < .5 ? '✨' : '💚'); }
  }
}
