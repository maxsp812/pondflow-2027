// Tiny canvas confetti engine (no dependencies).
const COLORS = ['#ff7a59', '#ffc83d', '#3fbf6a', '#2fc4ff', '#ff6fa5', '#8a63ff', '#ffffff', '#a3d93a'];
let canvas, ctx, W = 0, H = 0, P = [], raf = 0, last = 0;

function init() {
  canvas = document.getElementById('fxCanvas'); ctx = canvas.getContext('2d');
  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = innerWidth; H = innerHeight; canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize(); addEventListener('resize', resize);
}
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function spawn(x, y, o) {
  const a = (o.angle ?? -90) * Math.PI / 180, sp = o.spread ?? 360;
  const ang = a + ((Math.random() - 0.5) * sp) * Math.PI / 180;
  const v = (o.speed ?? 14) * (0.45 + Math.random() * 0.75);
  P.push({
    x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, g: o.gravity ?? 0.38,
    w: 6 + Math.random() * 7, h: 4 + Math.random() * 6, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4,
    c: (o.colors || COLORS)[Math.floor(Math.random() * (o.colors || COLORS).length)],
    shape: Math.random() < 0.3 ? 'c' : Math.random() < 0.15 ? 's' : 'r', life: 1, decay: 0.006 + Math.random() * 0.008, wob: Math.random() * 6
  });
}
function tick(now) {
  const dt = Math.min(2, (now - last) / 16.67 || 1); last = now;
  ctx.clearRect(0, 0, W, H);
  for (const p of P) {
    p.vx *= 0.985; p.vy = p.vy * 0.985 + p.g * dt; p.x += p.vx * dt + Math.sin(p.wob += 0.1) * 0.6; p.y += p.vy * dt; p.r += p.vr * dt;
    p.life -= p.decay * dt;
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5)); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
    if (p.shape === 'c') { ctx.beginPath(); ctx.arc(0, 0, p.w / 2.2, 0, 6.28); ctx.fill(); }
    else if (p.shape === 's') { ctx.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57, b = a + 0.628; ctx.lineTo(Math.cos(a) * p.w * .7, Math.sin(a) * p.w * .7); ctx.lineTo(Math.cos(b) * p.w * .3, Math.sin(b) * p.w * .3); } ctx.fill(); }
    else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
  P = P.filter(p => p.life > 0 && p.y < H + 40);
  raf = P.length ? requestAnimationFrame(tick) : 0;
  if (!P.length) ctx.clearRect(0, 0, W, H);
}
function go() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }

export const confetti = {
  burst(x, y, o = {}) { if (!canvas) init(); const n = Math.round((o.count ?? 120) * (reduce() ? 0.25 : 1)); for (let i = 0; i < n; i++) spawn(x, y, o); go(); },
  /** Big celebration: central explosion + two side cannons + rain. */
  explosion(x, y, big = 1) {
    if (!canvas) init();
    this.burst(x, y, { count: 160 * big, speed: 17, gravity: 0.35 });
    setTimeout(() => this.burst(0, H, { count: 90 * big, angle: -55, spread: 50, speed: 24 }), 120);
    setTimeout(() => this.burst(W, H, { count: 90 * big, angle: -125, spread: 50, speed: 24 }), 120);
    setTimeout(() => { for (let i = 0; i < 70 * big; i++) spawn(Math.random() * W, -20, { angle: 90, spread: 40, speed: 4, gravity: 0.12 }); go(); }, 350);
  },
  fireworks(ms = 6000) {
    if (!canvas) init();
    const id = setInterval(() => this.burst(W * (0.15 + Math.random() * 0.7), H * (0.12 + Math.random() * 0.4), { count: 90, speed: 12, colors: [COLORS[Math.floor(Math.random() * COLORS.length)], '#ffc83d', '#fff'], gravity: 0.25 }), 380);
    setTimeout(() => clearInterval(id), ms);
    return id;
  }
};
