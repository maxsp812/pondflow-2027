// Frog artwork. All markup lives in a 100x100 box (feet on the ground at y≈95).
export const MONTH_COLORS = ['#3ddc84', '#ff7a59', '#ffc13b', '#ff5fa2', '#8a63ff', '#2fc4ff', '#ff9f1c', '#00c2a8', '#e63946', '#a3d93a', '#c77dff', '#f2d12e'];
export const POSE_ORDER = ['lotus', 'tree', 'warrior', 'downdog', 'cobra', 'star'];
export const POSE_LABEL = { lotus: 'Lotus', tree: 'Tree', warrior: 'Warrior', downdog: 'Downward Dog', cobra: 'Cobra', star: 'Star', sit: 'Sitting' };
export const poseFor = mi => POSE_ORDER[mi % POSE_ORDER.length];

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

const POSES = {
  sit:     { legs: 'M34 74 Q18 90 40 94 M66 74 Q82 90 60 94', arms: 'M34 60 L30 86 M66 60 L70 86' },
  lotus:   { legs: 'M34 72 Q12 92 50 90 M66 72 Q88 92 50 90', arms: 'M32 58 Q14 68 24 84 M68 58 Q86 68 76 84' },
  tree:    { legs: 'M43 74 L43 95 M57 74 L74 82 L46 85', arms: 'M32 56 Q20 30 50 8 M68 56 Q80 30 50 8' },
  warrior: { legs: 'M36 74 L12 92 M64 74 L86 80 L88 95', arms: 'M32 58 L3 55 M68 58 L97 55' },
  downdog: { t: 'rotate(28 50 78)', legs: 'M36 74 L26 96 M64 74 L74 96', arms: 'M32 58 L22 94 M68 58 L78 94' },
  cobra:   { legs: 'M36 76 L6 92 M64 76 L94 92', arms: 'M34 60 L28 93 M66 60 L72 93' },
  star:    { legs: 'M38 74 L16 96 M62 74 L84 96', arms: 'M32 56 L8 20 M68 56 L92 20' }
};

export function frogMarkup(color, pose = 'sit') {
  const P = POSES[pose] || POSES.sit, d = shade(color, -0.28), belly = shade(color, 0.6), hi = shade(color, 0.3);
  const limb = s => `<path d="${s}" stroke="${d}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  return `<g transform="${P.t || ''}">
    ${limb(P.legs)}
    <ellipse cx="50" cy="62" rx="22" ry="18" fill="${color}"/>
    <ellipse cx="50" cy="66" rx="13" ry="11" fill="${belly}"/>
    <circle cx="38" cy="56" r="3" fill="${d}" opacity=".5"/><circle cx="62" cy="58" r="2.5" fill="${d}" opacity=".5"/>
    <ellipse cx="50" cy="41" rx="20" ry="16" fill="${color}"/>
    <ellipse cx="50" cy="33" rx="12" ry="5" fill="${hi}" opacity=".6"/>
    <circle cx="38" cy="27" r="8" fill="${color}"/><circle cx="62" cy="27" r="8" fill="${color}"/>
    <circle cx="38" cy="27" r="6" fill="#fff"/><circle cx="62" cy="27" r="6" fill="#fff"/>
    <circle cx="39.5" cy="28" r="3.2" fill="#12425e"/><circle cx="60.5" cy="28" r="3.2" fill="#12425e"/>
    <circle cx="40.5" cy="26.8" r="1.1" fill="#fff"/><circle cx="61.5" cy="26.8" r="1.1" fill="#fff"/>
    <path d="M40 44 Q50 53 60 44" stroke="#12425e" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="32" cy="43" r="3.6" fill="#ff8fb3" opacity=".75"/><circle cx="68" cy="43" r="3.6" fill="#ff8fb3" opacity=".75"/>
    ${limb(P.arms)}
  </g>`;
}

export function tinyTadpole(color) {
  return `<g><path d="M30 0 Q18 -6 8 2 Q18 6 30 0Z" fill="${color}" transform="translate(0 0)"/><ellipse cx="36" cy="0" rx="8" ry="6" fill="${color}"/><circle cx="39" cy="-2" r="2" fill="#fff"/><circle cx="39.5" cy="-2" r="1" fill="#12425e"/></g>`;
}

/** Mini lily pad (viewBox 0 0 120 90). Pass a month index to place the frog. */
export function padMarkup(mi, done, scale = 0.62) {
  const color = MONTH_COLORS[mi];
  const frog = done ? `<g transform="translate(${60 - 50 * scale} ${64 - 95 * scale}) scale(${scale})">${frogMarkup(color, poseFor(mi))}</g>` : '';
  return `<ellipse cx="60" cy="68" rx="52" ry="17" fill="#2a9a52"/><ellipse cx="60" cy="64" rx="52" ry="17" fill="#47c26e"/>
    <path d="M60 64 L104 56 M60 64 L16 58 M60 64 L84 78 M60 64 L36 78" stroke="#2a9a52" stroke-width="1.6" opacity=".6"/>${frog}`;
}
