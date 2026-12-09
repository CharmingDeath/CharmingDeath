// Builds the pictures that don't change on their own: banner, contact pills, footer.
// Run: node scripts/build-cards.mjs   (writes into assets/)

import { writeFileSync, mkdirSync } from "node:fs";
import { T, esc, network, networkLayers, glassPanel, frame } from "./theme.mjs";

const OUT = new URL("../assets/", import.meta.url);
mkdirSync(OUT, { recursive: true });
const save = (name, svg) => writeFileSync(new URL(name, OUT), svg);

const PI = Math.PI;

// ---------- Banner ----------
function banner() {
  const W = 1200, H = 420;
  const a = network({ origin: { x: W - 18, y: H - 18 }, angles: [PI * 0.95, PI * 1.1, PI * 1.25], length: 360, depth: 2, seed: 7 });
  const b = network({ origin: { x: 14, y: 14 }, angles: [PI * 0.06, PI * 0.2, PI * 0.36], length: 300, depth: 2, seed: 21 });
  const L = networkLayers([...a, ...b], { id: "n" });
  const P = { x: 52, y: 52, w: 690, h: 316, r: 34 };

  const lines = [
    "new to code, aiming to be a savant one day",
    "fluent in bugs, learning everything else",
    "one tab of code, forty tabs of docs",
    "professional keyboard enthusiast",
  ];
  const cycle = lines.length * 3.2;
  const css = `${L.css}
  .tag{opacity:0;animation:tag ${cycle}s infinite}
  @keyframes tag{0%{opacity:0;transform:translateY(10px)}3%{opacity:1;transform:translateY(0)}22%{opacity:1;transform:translateY(0)}25%{opacity:0;transform:translateY(-10px)}100%{opacity:0}}
  @media (prefers-reduced-motion: reduce){.tag0{opacity:1}}
  .cur{animation:cur 1.1s steps(1) infinite}@keyframes cur{50%{opacity:0}}`;

  const tags = lines
    .map((t, i) => `<text class="tag tag${i}" style="animation-delay:${(i * 3.2).toFixed(1)}s" x="${P.x + 46}" y="${P.y + 196}" font-size="23" fill="${T.text2}">${esc(t)}</text>`)
    .join("");

  // glowing nodes where branches meet, on the open side of the banner
  const nodes = a
    .filter((_, i) => i % 3 === 1)
    .slice(0, 5)
    .map((p, i) => {
      const q = p[0];
      return `<circle class="beat" style="animation-delay:${(i * 0.5).toFixed(1)}s" cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="4.5" fill="${T.glow}" filter="url(#glow)"/>`;
    })
    .join("");

  const body = `
  ${L.base}${L.pulses}${nodes}
  ${glassPanel({ id: "panel", ...P, behind: L.base + L.pulses })}
  <g font-family="${T.font}">
    <rect x="${P.x + 46}" y="${P.y + 44}" width="196" height="34" rx="17" fill="${T.glow}" fill-opacity="0.10" stroke="${T.glow}" stroke-opacity="0.35"/>
    <text x="${P.x + 64}" y="${P.y + 67}" font-family="${T.mono}" font-size="15" fill="${T.glow}">@CharmingDeath</text>
    <text x="${P.x + 44}" y="${P.y + 150}" font-size="66" font-weight="600" fill="${T.text}" letter-spacing="-1">Hey, I'm <tspan fill="url(#ink)">Josh</tspan>.</text>
    ${tags}
    <circle class="beat" cx="${P.x + 53}" cy="${P.y + 255}" r="5" fill="${T.glow}" filter="url(#glow)"/>
    <text x="${P.x + 70}" y="${P.y + 261}" font-family="${T.mono}" font-size="15" fill="${T.muted}">learning to code · <tspan fill="${T.text2}">United Kingdom</tspan><tspan class="cur" fill="${T.glow}"> _</tspan></text>
  </g>`;
  save("banner.svg", frame(W, H, 28, body, css, "Hey, I'm Josh. New to code, aiming to be a savant one day."));
}

// ---------- Contact pills ----------
const PILL_ICONS = {
  case: `<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V5.8c0-.9.7-1.6 1.6-1.6h2.8c.9 0 1.6.7 1.6 1.6v1.7M3.5 12.5h17"/>`,
  camera: `<rect x="3.5" y="6.5" width="17" height="13" rx="3.5"/><circle cx="12" cy="13" r="3.4"/><path d="M8.5 6.5l1.4-2.2h4.2l1.4 2.2"/>`,
  mail: `<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.5 7l7.5 6 7.5-6"/>`,
};

function pill(file, icon, label, seed) {
  const H = 56;
  const W = Math.round(76 + label.length * 10.4 + 26);
  const net = network({ origin: { x: W - 6, y: H - 4 }, angles: [PI * 1.0, PI * 1.15], length: 120, depth: 1, seed });
  const L = networkLayers(net, { id: "p", tail: 60, opacity: 0.8 });
  const body = `
  ${L.base}${L.pulses}
  ${glassPanel({ id: "g", x: 3, y: 3, w: W - 6, h: H - 6, r: (H - 6) / 2, behind: L.base + L.pulses })}
  <circle cx="30" cy="28" r="18" fill="url(#tile)"/>
  <g transform="translate(19.5 17.5) scale(0.875)" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${PILL_ICONS[icon]}</g>
  <text x="60" y="34.5" font-family="${T.font}" font-size="18" font-weight="600" fill="${T.text}">${esc(label)}</text>`;
  save(file, frame(W, H, H / 2, body, L.css, label));
}

// ---------- Footer ----------
function footer() {
  const W = 1200, H = 150;
  const a = network({ origin: { x: W - 10, y: H - 8 }, angles: [PI * 1.02, PI * 1.12, PI * 1.24], length: 300, depth: 2, seed: 41 });
  const b = network({ origin: { x: 10, y: H - 8 }, angles: [-PI * 0.02, -PI * 0.12, -PI * 0.24], length: 300, depth: 2, seed: 43 });
  const L = networkLayers([...a, ...b], { id: "f" });
  const G = { x: W / 2 - 330, y: 28, w: 660, h: 94, r: 47 };
  const body = `
  ${L.base}${L.pulses}
  ${glassPanel({ id: "g", ...G, behind: L.base + L.pulses })}
  <g font-family="${T.font}" text-anchor="middle">
    <text x="${W / 2}" y="70" font-size="28" font-weight="600" fill="${T.text}">you scrolled all the way down. <tspan fill="url(#ink)">respect.</tspan></text>
    <text x="${W / 2}" y="100" font-family="${T.mono}" font-size="15" fill="${T.text2}">thanks for stopping by · come back soon</text>
  </g>`;
  save("footer.svg", frame(W, H, 24, body, L.css, "You scrolled all the way down. Respect."));
}

banner();
pill("pill-linkedin.svg", "case", "LinkedIn", 53);
pill("pill-instagram.svg", "camera", "Instagram", 55);
pill("pill-email.svg", "mail", "Email", 57);
footer();
console.log("built banner, 3 pills, footer");
