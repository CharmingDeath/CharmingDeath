// Draws assets/stats.svg from live GitHub data: contributions, streaks, busiest day,
// repos, top languages and an animated contribution graph, in the same style as the rest.
// The GitHub Action runs this every day. Locally: GITHUB_TOKEN=... node scripts/build-stats.mjs
// or with saved data: node scripts/build-stats.mjs --data path/to/data.json

import { writeFileSync, readFileSync } from "node:fs";
import { T, esc, network, networkLayers, glassPanel, frame } from "./theme.mjs";

const LOGIN = process.env.GH_LOGIN || "CharmingDeath";

// Flutter projects carry a lot of generated platform code; leave it out of "top languages"
const SKIP_LANGUAGES = new Set(["C++", "CMake", "C", "Swift", "Kotlin", "Objective-C", "Ruby", "Shell", "Batchfile", "Dockerfile"]);

// Contribution graph colours: one blue, dim to bright (brighter = more contributions)
const RAMP = ["#0f1b31", "#173d78", "#1f5fc0", "#3a8cff", "#86d7ff"];

async function fromGitHub() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("Set GITHUB_TOKEN, or pass --data file.json");
  const query = `query($login:String!){user(login:$login){
    all:repositories(ownerAffiliations:OWNER,privacy:PUBLIC){totalCount}
    repositories(ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false,first:100){nodes{name stargazerCount languages(first:20){edges{size node{name}}}}}
    contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}
  }}`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "profile-stats" },
    body: JSON.stringify({ query, variables: { login: LOGIN } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors || json));
  const u = json.data.user;
  return {
    publicRepos: u.all.totalCount,
    repos: u.repositories.nodes.map((r) => ({
      name: r.name,
      stars: r.stargazerCount,
      langs: Object.fromEntries(r.languages.edges.map((e) => [e.node.name, e.size])),
    })),
    days: u.contributionsCollection.contributionCalendar.weeks
      .flatMap((w) => w.contributionDays)
      .map((d) => ({ date: d.date, count: d.contributionCount })),
  };
}

function crunch(data) {
  const days = [...data.days].sort((a, b) => a.date.localeCompare(b.date));
  const total = days.reduce((s, d) => s + d.count, 0);
  const active = days.filter((d) => d.count > 0).length;
  const best = days.reduce((b, d) => (d.count > b.count ? d : b), { count: 0, date: null });
  let longest = 0, run = 0;
  for (const d of days) { run = d.count > 0 ? run + 1 : 0; longest = Math.max(longest, run); }
  let current = 0;
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--; // today isn't over yet
  for (; i >= 0 && days[i].count > 0; i--) current++;

  const bytes = {};
  // this profile repo's own scripts aren't counted in your languages
  for (const r of data.repos) {
    if (r.name.toLowerCase() === LOGIN.toLowerCase()) continue;
    for (const [k, v] of Object.entries(r.langs)) if (!SKIP_LANGUAGES.has(k)) bytes[k] = (bytes[k] || 0) + v;
  }
  const sum = Object.values(bytes).reduce((s, v) => s + v, 0) || 1;
  const langs = Object.entries(bytes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, v]) => ({ name, pct: (v / sum) * 100 }));
  const stars = data.repos.reduce((s, r) => s + r.stars, 0);
  return { days, total, active, best, longest, current, langs, stars, publicRepos: data.publicRepos };
}

const fmt = (n) => n.toLocaleString("en-GB");
const shortDate = (iso) =>
  new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

function draw(s) {
  const W = 1200, H = 610;
  const PI = Math.PI;
  const net = [
    ...network({ origin: { x: W - 14, y: H - 14 }, angles: [PI * 0.97, PI * 1.12, PI * 1.28], length: 420, depth: 2, seed: 61 }),
    ...network({ origin: { x: 14, y: 14 }, angles: [PI * 0.05, PI * 0.2, PI * 0.36], length: 360, depth: 2, seed: 67 }),
  ];
  const L = networkLayers(net, { id: "s" });
  const G = { x: 16, y: 16, w: W - 32, h: H - 32, r: 24 };
  const X0 = 56, X1 = W - 56;

  // header
  const updated = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });
  let out = `
  <rect x="${X0}" y="44" width="250" height="32" rx="16" fill="${T.glow}" fill-opacity="0.10" stroke="${T.glow}" stroke-opacity="0.35"/>
  <text x="${X0 + 18}" y="65" font-family="${T.mono}" font-size="14" fill="${T.glow}">github.com/${esc(LOGIN)}</text>
  <text x="${X1}" y="65" text-anchor="end" font-family="${T.mono}" font-size="14" fill="${T.muted}">updated ${esc(updated)}</text>`;

  // stat tiles
  const tiles = [
    { v: fmt(s.total), l: "Contributions, last 12 months" },
    { v: s.best.count ? fmt(s.best.count) : "0", l: s.best.date ? `Busiest day · ${shortDate(s.best.date)}` : "Busiest day" },
    { v: `${s.current} ${s.current === 1 ? "day" : "days"}`, l: `Current streak · best ${s.longest}` },
    { v: fmt(s.publicRepos), l: s.stars ? `Public repos · ${fmt(s.stars)} stars` : "Public repos" },
  ];
  const tw = (X1 - X0 - 3 * 16) / 4;
  tiles.forEach((t, i) => {
    const x = X0 + i * (tw + 16);
    out += `
  <rect x="${x}" y="100" width="${tw}" height="116" rx="18" fill="#ffffff" fill-opacity="0.05" stroke="${T.glassStroke}"/>
  <text x="${x + 22}" y="160" font-size="44" font-weight="600" fill="${T.text}" letter-spacing="-1">${esc(t.v)}</text>
  <text x="${x + 22}" y="193" font-size="15" fill="${T.text2}">${esc(t.l)}</text>`;
  });

  // contribution graph
  const first = new Date(s.days[0].date + "T12:00:00Z");
  const offset = first.getUTCDay(); // rows run Sunday..Saturday like GitHub
  const weeks = Math.ceil((offset + s.days.length) / 7);
  const gx = X0 + 44, gy = 272;
  const step = Math.min(18, (X1 - gx) / weeks);
  const cell = step - 4;
  const max = Math.max(1, ...s.days.map((d) => d.count));
  const level = (c) => (c <= 0 ? 0 : Math.min(4, Math.ceil((c / max) * 4)));
  const pos = (i) => {
    const k = i + offset;
    return { x: gx + Math.floor(k / 7) * step, y: gy + (k % 7) * step, col: Math.floor(k / 7) };
  };
  const SWEEP = 9;
  let cells = "", flashes = "", months = "", lastMonth = -1;
  const activePts = [];
  s.days.forEach((d, i) => {
    const p = pos(i);
    const lv = level(d.count);
    cells += `<rect x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" rx="3.5" fill="${RAMP[lv]}"${lv >= 3 ? ' filter="url(#glow)"' : ""}/>`;
    if (lv > 0) {
      activePts.push({ x: p.x + cell / 2, y: p.y + cell / 2 });
      const delay = ((p.col / weeks) * SWEEP * 0.8).toFixed(2);
      flashes += `<rect class="fl" style="animation-delay:${delay}s" x="${(p.x - 1).toFixed(1)}" y="${(p.y - 1).toFixed(1)}" width="${(cell + 2).toFixed(1)}" height="${(cell + 2).toFixed(1)}" rx="4.5" fill="${T.glow}"/>`;
    }
    const m = new Date(d.date + "T12:00:00Z").getUTCMonth();
    if (m !== lastMonth && (i + offset) % 7 === 0) {
      if (p.col < weeks - 2) months += `<text x="${p.x.toFixed(1)}" y="${gy - 10}" font-family="${T.mono}" font-size="12" fill="${T.muted}">${new Date(d.date + "T12:00:00Z").toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" })}</text>`;
      lastMonth = m;
    }
  });
  const dayLabels = [["Mon", 1], ["Wed", 3], ["Fri", 5]]
    .map(([t, r]) => `<text x="${X0}" y="${(gy + r * step + cell - 3).toFixed(1)}" font-family="${T.mono}" font-size="12" fill="${T.muted}">${t}</text>`)
    .join("");

  // a neuron running through every active day, with a pulse travelling along it
  let neuron = "";
  if (activePts.length > 1) {
    const d = activePts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
    const len = activePts.reduce((a, p, i) => (i ? a + Math.hypot(p.x - activePts[i - 1].x, p.y - activePts[i - 1].y) : 0), 0);
    const tail = 90;
    neuron = `<path d="${d}" fill="none" stroke="${T.glow}" stroke-opacity="0.28" stroke-width="1.5" stroke-linejoin="round"/>
    <path class="np" d="${d}" fill="none" stroke="${T.glow}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${tail} ${Math.ceil(len + tail + 40)}" stroke-dashoffset="${-Math.round(len * 0.5)}" filter="url(#glow)"/>`;
    L.css += `@keyframes np{from{stroke-dashoffset:${tail}}to{stroke-dashoffset:${-Math.ceil(len)}}}.np{animation:np ${Math.max(4, len / 160).toFixed(1)}s linear infinite}`;
  }
  const gw = weeks * step - 4;
  L.css += `
  .sweep{animation:sweep ${SWEEP}s linear infinite}
  @keyframes sweep{from{transform:translateX(-60px)}80%,to{transform:translateX(${(gw + 60).toFixed(0)}px)}}
  .fl{opacity:0;animation:fl ${SWEEP}s linear infinite}
  @keyframes fl{0%{opacity:0}2%{opacity:.75}9%{opacity:0}100%{opacity:0}}`;
  const legendX = gx + gw;
  const legend = RAMP.map((c, i) => `<rect x="${(legendX - (5 - i) * 18 + 4).toFixed(1)}" y="${gy + 7 * step + 6}" width="14" height="14" rx="3.5" fill="${c}"/>`).join("")
    + `<text x="${(legendX - 5 * 18 - 4).toFixed(1)}" y="${gy + 7 * step + 18}" text-anchor="end" font-family="${T.mono}" font-size="12" fill="${T.muted}">less</text>`
    + `<text x="${(legendX + 8).toFixed(1)}" y="${gy + 7 * step + 18}" font-family="${T.mono}" font-size="12" fill="${T.muted}">more</text>`;

  out += `
  ${months}${dayLabels}
  <clipPath id="grid"><rect x="${gx - 2}" y="${gy - 2}" width="${gw + 4}" height="${7 * step}"/></clipPath>
  <g clip-path="url(#grid)"><rect class="sweep" x="${gx - 60}" y="${gy - 2}" width="60" height="${7 * step}" fill="url(#sweepGrad)"/></g>
  ${cells}${neuron}${flashes}${legend}
  <defs><linearGradient id="sweepGrad" x1="0" x2="1"><stop offset="0" stop-color="${T.glow}" stop-opacity="0"/><stop offset="1" stop-color="${T.glow}" stop-opacity="0.16"/></linearGradient></defs>`;

  // top languages: one blue, bar length = share of code
  const ly = 470;
  out += `<text x="${X0}" y="${ly}" font-size="15" fill="${T.text2}">Top languages</text>`;
  const lw = (X1 - X0 - 3 * 32) / 4;
  s.langs.forEach((l, i) => {
    const x = X0 + i * (lw + 32);
    out += `
  <text x="${x}" y="${ly + 32}" font-size="17" font-weight="600" fill="${T.text}">${esc(l.name)}</text>
  <text x="${x + lw}" y="${ly + 32}" text-anchor="end" font-family="${T.mono}" font-size="14" fill="${T.text2}">${l.pct < 1 ? "<1" : Math.round(l.pct)}%</text>
  <rect x="${x}" y="${ly + 44}" width="${lw}" height="8" rx="4" fill="${RAMP[1]}" fill-opacity="0.55"/>
  <rect x="${x}" y="${ly + 44}" width="${Math.max(8, (lw * l.pct) / 100).toFixed(1)}" height="8" rx="4" fill="${RAMP[3]}"/>`;
  });

  // savant meter
  const my = 548;
  const pct = Math.min(100, (s.active / 365) * 100);
  out += `
  <text x="${X0}" y="${my}" font-family="${T.mono}" font-size="14" fill="${T.text2}">savant.exe loading<tspan class="cur" fill="${T.glow}">…</tspan></text>
  <text x="${X1}" y="${my}" text-anchor="end" font-family="${T.mono}" font-size="14" fill="${T.text2}">${s.active} of 365 days coded · ${pct < 1 && pct > 0 ? "<1" : Math.round(pct)}%</text>
  <rect x="${X0}" y="${my + 12}" width="${X1 - X0}" height="10" rx="5" fill="${RAMP[1]}" fill-opacity="0.55"/>
  <rect x="${X0}" y="${my + 12}" width="${Math.max(10, ((X1 - X0) * pct) / 100).toFixed(1)}" height="10" rx="5" fill="url(#ink)" filter="url(#glow)"/>`;
  L.css += `.cur{animation:cur 1.2s steps(1) infinite}@keyframes cur{50%{opacity:0}}`;

  const body = `
  ${L.base}${L.pulses}
  ${glassPanel({ id: "g", ...G, behind: L.base + L.pulses, behindOpacity: 0.55 })}
  <g font-family="${T.font}">${out}</g>`;
  const label = `${LOGIN}'s GitHub stats: ${s.total} contributions in the last 12 months, busiest day ${s.best.count}, current streak ${s.current} ${s.current === 1 ? "day" : "days"}, ${s.publicRepos} public repos. Top languages: ${s.langs.map((l) => `${l.name} ${Math.round(l.pct)}%`).join(", ")}.`;
  return frame(W, H, 26, body, L.css, label);
}

const dataArg = process.argv.indexOf("--data");
const data = dataArg > -1 ? JSON.parse(readFileSync(process.argv[dataArg + 1], "utf8")) : await fromGitHub();
const stats = crunch(data);
writeFileSync(new URL("../assets/stats.svg", import.meta.url), draw(stats));
console.log(`stats.svg: ${stats.total} contributions, ${stats.active} active days, streak ${stats.current}/${stats.longest}, langs ${stats.langs.map((l) => l.name).join(", ")}`);
