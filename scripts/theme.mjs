// Shared look for every picture in this README: neuron lines, frosted glass
// and electric blue, on a dark background.

export const T = {
  bg0: "#05080f",
  bg1: "#0a1630",
  line: "#21477f", // the still branches
  glow: "#86d7ff", // the moving pulses (same glow as the website)
  blue: "#2f7dff", // website button gradient
  blueDeep: "#1d4fd8",
  text: "#eef5ff",
  text2: "#a9bedf",
  muted: "#7187aa",
  glassStroke: "rgba(180, 210, 255, 0.30)",
  font: `'Avenir Next', Avenir, 'Segoe UI', 'Trebuchet MS', Helvetica, Arial, sans-serif`,
  mono: `'SF Mono', SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace`,
};

// Seeded random numbers, so the branches come out the same every time the pictures are rebuilt
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const r1 = (n) => Math.round(n * 10) / 10;

// Same branching as the website's canvas: wobbly lines that split into 1-2 shorter branches
export function network({ origin, angles, length, depth = 2, seed = 1 }) {
  const rand = rng(seed);
  const paths = [];
  function branch(start, angle, len, d) {
    const pts = [start];
    const segs = Math.max(4, Math.floor(len / 60));
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const bend = angle + (rand() - 0.5) * 0.4 + Math.sin(t * Math.PI) * 0.25;
      pts.push({ x: start.x + Math.cos(bend) * len * t, y: start.y + Math.sin(bend) * len * t });
    }
    paths.push(pts);
    if (d <= 0) return;
    const end = pts[pts.length - 1];
    const n = 1 + Math.floor(rand() * 2);
    for (let i = 0; i < n; i++) {
      const spread = (rand() * 0.9 + 0.35) * (rand() < 0.5 ? -1 : 1);
      branch(end, angle + spread, len * (0.55 + rand() * 0.2), d - 1);
    }
  }
  angles.forEach((a) => branch(origin, a, length, depth));
  return paths;
}

export const pathD = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${r1(p.x)} ${r1(p.y)}`).join("");

export const pathLen = (pts) =>
  pts.reduce((s, p, i) => (i ? s + Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) : 0), 0);

// Still branches plus glowing pulses that run along them (CSS animation, works in GitHub's image view)
export function networkLayers(paths, { id, tail = 150, speed = 1, opacity = 1 }) {
  let css = "";
  let base = "";
  let pulses = "";
  paths.forEach((pts, i) => {
    const d = pathD(pts);
    const L = pathLen(pts);
    const dur = r1((L / 120) * (1.15 - (i % 4) * 0.1) / speed + 1.2);
    const delay = -r1(((i * 0.37) % 1) * dur);
    const gap = Math.ceil(L + tail + 40);
    const k = `${id}${i}`;
    css += `@keyframes ${k}{from{stroke-dashoffset:${tail}}to{stroke-dashoffset:${-Math.ceil(L)}}}`;
    css += `.${k}{animation:${k} ${dur}s linear ${delay}s infinite}`;
    base += `<path d="${d}"/>`;
    const still = -Math.round(L * 0.45); // where the pulse sits if motion is turned off
    pulses += `<path class="${k}" d="${d}" stroke-dasharray="${tail} ${gap}" stroke-dashoffset="${still}"/>`;
    pulses += `<path class="${k} trail" d="${d}" stroke-dasharray="${Math.round(tail * 0.5)} ${gap}" stroke-dashoffset="${still}" style="animation-delay:${r1(delay + dur * 0.08)}s"/>`;
  });
  return {
    css,
    base: `<g fill="none" stroke="${T.line}" stroke-width="2" stroke-linejoin="round" opacity="${opacity}">${base}</g>`,
    pulses: `<g fill="none" stroke="${T.glow}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)" opacity="${opacity}">${pulses}</g>`,
  };
}

// Common defs: background gradient, glow, blur and glass fills
export function commonDefs(w, h) {
  return `
  <linearGradient id="bg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${w}" y2="${h}">
    <stop offset="0" stop-color="${T.bg0}"/><stop offset="1" stop-color="${T.bg1}"/>
  </linearGradient>
  <radialGradient id="haze" gradientUnits="userSpaceOnUse" cx="${w * 0.85}" cy="${h}" r="${Math.max(w, h) * 0.6}">
    <stop offset="0" stop-color="${T.blue}" stop-opacity="0.22"/><stop offset="1" stop-color="${T.blue}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#ffffff" stop-opacity="0.13"/>
    <stop offset="0.45" stop-color="#ffffff" stop-opacity="0.04"/>
    <stop offset="1" stop-color="#ffffff" stop-opacity="0.07"/>
  </linearGradient>
  <radialGradient id="fog"><stop offset="0" stop-color="#a8c4ee" stop-opacity="0.16"/><stop offset="1" stop-color="#a8c4ee" stop-opacity="0"/></radialGradient>
  <linearGradient id="tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${T.blue}"/><stop offset="1" stop-color="${T.blueDeep}"/></linearGradient>
  <linearGradient id="ink" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${T.glow}"/><stop offset="1" stop-color="${T.blue}"/></linearGradient>
  <filter id="glow" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
    <feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="frost" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="9"/></filter>`;
}

export const commonCss = `
  .trail{opacity:.35}
  .fogA{animation:fogA 18s ease-in-out infinite alternate}
  .fogB{animation:fogB 22s ease-in-out infinite alternate}
  @keyframes fogA{to{transform:translate(60px,18px)}}
  @keyframes fogB{to{transform:translate(-50px,-14px)}}
  .beat{animation:beat 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
  @keyframes beat{0%,100%{opacity:.55;transform:scale(1)}50%{opacity:1;transform:scale(1.35)}}
  @media (prefers-reduced-motion: reduce){*{animation:none!important}}`;

// A frosted-glass panel: the background and branches behind it are redrawn blurred, then tinted
export function glassPanel({ id, x, y, w, h, r, behind, behindOpacity = 1 }) {
  return `
  <clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>
  <g clip-path="url(#${id})">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#bg)"/>
    <g filter="url(#frost)" opacity="${behindOpacity}">${behind}</g>
    <ellipse class="fogA" cx="${x + w * 0.3}" cy="${y + h * 0.35}" rx="${w * 0.45}" ry="${h * 0.6}" fill="url(#fog)"/>
    <ellipse class="fogB" cx="${x + w * 0.75}" cy="${y + h * 0.8}" rx="${w * 0.4}" ry="${h * 0.5}" fill="url(#fog)"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#glass)"/>
  </g>
  <rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="${r}" fill="none" stroke="${T.glassStroke}"/>
  <rect x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${h - 3}" rx="${r - 1}" fill="none" stroke="#ffffff" stroke-opacity="0.07"/>`;
}

export function frame(w, h, r, body, css = "", label = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<defs>${commonDefs(w, h)}
  <clipPath id="card"><rect width="${w}" height="${h}" rx="${r}"/></clipPath>
</defs>
<style>${commonCss}${css}</style>
<g clip-path="url(#card)">
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <rect width="${w}" height="${h}" fill="url(#haze)"/>
  ${body}
</g>
</svg>
`;
}
