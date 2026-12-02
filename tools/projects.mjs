import { doc, f, esc, vinyl, grainOverlay } from './lib.mjs';

const KF = `
@keyframes hopA{0%,18%{transform:translateY(0)}22%,42%{transform:translateY(14px)}46%,66%{transform:translateY(28px)}70%,90%{transform:translateY(14px)}100%{transform:translateY(0)}}
@keyframes hopB{0%,38%{opacity:0}46%,92%{opacity:1}100%{opacity:0}}
@keyframes shake{0%,55%,100%{transform:rotate(0)}60%{transform:rotate(-9deg)}65%{transform:rotate(9deg)}70%{transform:rotate(-7deg)}75%{transform:rotate(6deg)}80%{transform:rotate(-3deg)}85%{transform:rotate(0)}}
@keyframes beam{0%,55%,100%{opacity:.1}60%,82%{opacity:.9}}
@keyframes load{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes pulse{0%{transform:scale(1);opacity:.7}100%{transform:scale(1.75);opacity:0}}
.pulse{animation:pulse 2.6s ease-out infinite}
@keyframes grow{0%,100%{transform:scaleY(.55)}50%{transform:scaleY(1)}}
.hopA{animation:hopA 9s steps(1,end) infinite;animation-timing-function:ease-in-out}.hopB{animation:hopB 9s ease-in-out infinite}
.shake{animation:shake 4.6s ease-in-out infinite}.beam{animation:beam 4.6s ease-in-out infinite}
.load{transform-box:fill-box;transform-origin:0 50%;animation:load 5s ease-in-out infinite}
.grow{transform-box:fill-box;transform-origin:50% 100%;animation:grow 3s ease-in-out var(--l,0s) infinite}`;

// ---- 160×160 sleeve artwork, one per project ---------------------------------------------
const art = {
  nazo: (t) => `
<rect width="160" height="160" fill="url(#aBg)"/>
<g fill="#ece3cc" opacity=".9">${[0, 1, 2, 3, 4].map((i) => `<rect class="grow" style="--l:${-i * 0.5}s" x="${20 + i * 14}" y="${44 - 7 - i * 5}" width="9" height="${7 + i * 5}" rx="2"/>`).join('')}</g>
<g class="float" style="--d:4s"><text x="80" y="124" text-anchor="middle" class="s" font-size="104" fill="#ece3cc">?</text></g>
${[[128, 34, 9], [24, 112, 6], [138, 96, 5]].map(([x, y, r], i) => `<path class="blink" style="--d:${2.4 + i}s;animation-delay:${-i}s" d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="#fff"/>`).join('')}`,
  twinpane: (t) => {
    const pane = (x, hl) => `<rect x="${x}" y="20" width="64" height="104" rx="5" fill="rgba(0,0,0,.38)" stroke="#27d3e6" stroke-opacity=".55"/><rect x="${x}" y="20" width="64" height="12" rx="5" fill="#27d3e6" opacity=".25"/>
${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${x + 8}" y="${40 + i * 12.5}" width="${[34, 44, 26, 38, 30, 42, 22][i]}" height="5" rx="2.5" fill="#ece3cc" opacity=".55"/>`).join('')}${hl}`;
    return `<rect width="160" height="160" fill="url(#aBg)"/>
${pane(12, '<rect class="hopA" x="14" y="36.5" width="60" height="12" rx="3" fill="#27d3e6" opacity=".4"/>')}
${pane(84, '<rect class="hopB" x="86" y="49" width="60" height="12" rx="3" fill="#27d3e6" opacity=".4"/>')}
<path d="M78 72h4m-2 -3l3 3l-3 3" stroke="#27d3e6" fill="none" stroke-width="1.4" stroke-linecap="round"/>`;
  },
  ghapk: (t) => `
<rect width="160" height="160" fill="url(#aBg)"/>
${[['#56e39f', 0], ['#56e39f', 1], ['run', 2], ['#ff7b72', 3], ['#56e39f', 4]].map(([c, i]) => {
    const y = 26 + i * 20;
    const dot = c === 'run' ? `<g class="spin" style="transform-origin:24px ${y}px;--d:1.4s"><circle cx="24" cy="${y}" r="5" fill="none" stroke="#f2b25c" stroke-width="2" stroke-dasharray="16 16"/></g>` : `<circle cx="24" cy="${y}" r="4.5" fill="${c}"/>`;
    return `${i === 1 ? '<rect x="10" y="' + (y - 10) + '" width="140" height="20" rx="4" fill="#56e39f" opacity=".14"/>' : ''}${dot}<rect x="38" y="${y - 3}" width="${[70, 84, 56, 76, 62][i]}" height="5" rx="2.5" fill="#ece3cc" opacity=".6"/><text x="150" y="${y + 3.5}" text-anchor="end" font-size="8.5" fill="#9198a1">#${[142, 141, 140, 139, 138][i]}</text>`;
  }).join('')}
<rect x="12" y="130" width="136" height="16" rx="4" fill="rgba(0,0,0,.4)" stroke="#56e39f" stroke-opacity=".4"/>
<rect class="load" x="14" y="132" width="132" height="12" rx="3" fill="#56e39f" opacity=".7"/>
<text x="12" y="125" font-size="8.5" letter-spacing=".6" fill="#9198a1">↓ app-release.apk</text>`,
  shouze: (t) => `
<rect width="160" height="160" fill="url(#aBg)"/>
<g class="spin" style="transform-origin:130px 30px;--d:6s"><path d="M130 18a12 12 0 1 1 -11 7.5" fill="none" stroke="#ece3cc" stroke-width="2.6" stroke-linecap="round"/><path d="M114 20l5 6l7 -4" fill="none" stroke="#ece3cc" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g>
${[0, 1, 2].map((i) => `<g transform="translate(14 ${54 + i * 30})"><rect width="20" height="24" rx="3" fill="#ece3cc" opacity="${0.85 - i * 0.15}"/><rect x="28" y="3" width="${[70, 56, 82][i]}" height="5" rx="2.5" fill="#ece3cc" opacity=".8"/><rect x="28" y="14" width="104" height="5" rx="2.5" fill="rgba(0,0,0,.35)"/><rect class="load" style="animation-delay:${-i * 1.3}s" x="28" y="14" width="${[78, 52, 92][i]}" height="5" rx="2.5" fill="#f4d9ff"/></g>`).join('')}`,
  shakeit: (t) => `
<rect width="160" height="160" fill="url(#aBg)"/>
<path class="beam" d="M80 52L28 -10H132Z" fill="#fff3c8"/>
<g class="shake" style="transform-origin:80px 100px"><g transform="translate(80 100)"><rect x="-26" y="-48" width="52" height="96" rx="9" fill="#14110c" stroke="#ece3cc" stroke-width="2"/><rect x="-21" y="-40" width="42" height="76" rx="3" fill="#2b2113"/><circle cx="0" cy="-30" r="5" class="beam" fill="#fff3c8"/><circle cx="0" cy="-8" r="13" fill="none" stroke="#f2b25c" stroke-width="2"/><path d="M-3 -16h6l-1 7h3l-6 12l1 -8h-3Z" fill="#f2b25c"/><rect x="-8" y="41" width="16" height="2.4" rx="1.2" fill="#ece3cc" opacity=".6"/></g></g>
<path d="M18 92q-6 8 0 16M10 88q-10 12 0 24M142 92q6 8 0 16M150 88q10 12 0 24" fill="none" stroke="#ece3cc" stroke-width="2" stroke-linecap="round" opacity=".5"/>`,
  projectr: (t) => `
<rect width="160" height="160" fill="url(#aBg)"/>
<text x="14" y="30" font-size="10" fill="#89E051">$ projectr install</text>
${Array.from({ length: 12 }, (_, i) => { const c = i % 4, r = Math.floor(i / 4); const on = [0, 1, 2, 4, 6, 7, 9].includes(i); return `<rect x="${14 + c * 34}" y="${44 + r * 30}" width="28" height="22" rx="4" fill="${on ? '#89E051' : 'rgba(255,255,255,.08)'}" opacity="${on ? 0.8 : 1}" ${on ? `class="blink" style="--d:${3 + (i % 4)}s;animation-delay:${-i * 0.4}s"` : ''}/>`; }).join('')}
<rect x="14" y="136" width="${132}" height="3" rx="1.5" fill="rgba(255,255,255,.1)"/><rect class="load" x="14" y="136" width="132" height="3" rx="1.5" fill="#89E051"/>`,
  utilitykit: (t) => `
<rect width="160" height="160" fill="url(#aBg)"/>
${[[14, 98, 60, 28, 0.9], [78, 98, 68, 28, 0.6], [14, 66, 44, 28, 0.55], [62, 66, 84, 28, 0.85], [30, 34, 56, 28, 0.8], [90, 34, 40, 28, 0.5]].map(([x, y, w, h, o], i) => `<g class="float" style="--d:${5 + (i % 3)}s;--l:${-i * 0.8}s"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#a3d977" opacity="${o}"/><circle cx="${x + 9}" cy="${y + 14}" r="3" fill="#0f1a08" opacity=".5"/></g>`).join('')}`,
};

const P = {
  nazo: { name: 'Nazo', slug: 'Nazo', c: '#A97BFF', ink: 't.purpleInk', bg: ['#1a1236', '#6b44c9'], lines: ['An anime quiz game for Android — test your knowledge', 'across Easy to Otaku Master tiers, with timed rounds,', 'offline play, AI-generated quizzes and in-app updates.'], chips: [['Kotlin', 'purple'], ['Jetpack Compose'], ['Android'], ['GPL-3.0']] },
  twinpane: { name: 'TwinPane', slug: 'TwinPane', c: '#27d3e6', ink: 't.cyanInk', bg: ['#062229', '#0d5666'], lines: ['A lightweight dual-pane terminal file manager for', 'Android (Termux) and Linux — keyboard and touch', 'support, search, previews and careful file operations.'], chips: [['Go', 'cyan'], ['Bubble Tea'], ['Termux'], ['Linux'], ['MIT']] },
  ghapk: { name: 'ghapk', slug: 'ghapk', c: '#56e39f', ink: 't.kicker', bg: ['#04100b', '#10382a'], lines: ['A LazyGit-style terminal UI for browsing GitHub Actions', 'runs, finding the right APK for your device, and', 'downloading or installing it. Termux, Linux & macOS.'], chips: [['Go', 'cyan'], ['GitHub Actions'], ['TUI'], ['Android']] },
  shouze: { name: 'Shouze', slug: 'Shouze', c: '#C58BFF', ink: 't.purpleInk', bg: ['#251046', '#8a4fd0'], lines: ['Offline-first anime & manga tracker', 'for Android, with two-way AniList', 'sync. Search, track and sync your', 'library anywhere.'], chips: [['Kotlin', 'purple'], ['Compose'], ['Room'], ['AniList']] },
  shakeit: { name: 'ShakeIT', slug: 'ShakeIT', c: '#f2b25c', ink: 't.amber', bg: ['#2a1a05', '#b7761c'], lines: ['A lightweight Android flashlight', 'utility that toggles the torch when', 'you shake your phone.'], chips: [['Kotlin', 'purple'], ['Compose'], ['Material 3']] },
  projectr: { name: 'ProjectR', slug: 'ProjectR', c: '#89E051', ink: 't.greenInk', bg: ['#07140b', '#1e4a1a'], archived: true, lines: ['Interactive Bash tool installer for', 'Linux, macOS & Termux. 240+ tools,', '15+ package managers, presets and', 'profiles, plus CLI automation.'], chips: [['Bash', 'green'], ['Termux'], ['Linux'], ['MIT']] },
  utilitykit: { name: 'UtilityKit', slug: 'UtilityKit', c: '#a3d977', ink: 't.greenInk', bg: ['#0c1608', '#3a5a1c'], archived: true, lines: ['Modular Bash toolkit for developer', 'automation — cache cleaning, system', 'maintenance, file management & more.'], chips: [['Bash', 'green'], ['Termux'], ['macOS'], ['MIT']] },
};

const chipsSvg = (t, chips, x, y, ink) => {
  let cx = x, out = '';
  for (const [label, dot] of chips) {
    const w = Math.round(label.length * 7.3 + (dot ? 34 : 22));
    out += `<rect x="${cx}" y="${y}" width="${w}" height="24" rx="12" fill="${t.name === 'dark' ? 'rgba(255,255,255,0.045)' : 'rgba(42,36,24,0.045)'}" stroke="${t.rule}"/>`;
    if (dot) out += `<circle cx="${cx + 14}" cy="${y + 12}" r="4" fill="${t[dot]}"/>`;
    out += `<text x="${cx + (dot ? 25 : 11)}" y="${y + 16}" font-size="12" fill="${t.ink2}">${esc(label)}</text>`;
    cx += w + 7;
  }
  return out;
};

const resolveInk = (t, k) => t[k.replace('t.', '')];

function sleeve(t, key, id) {
  const p = P[key];
  return { defs: `<linearGradient id="aBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.bg[0]}"/><stop offset="1" stop-color="${p.bg[1]}"/></linearGradient>`, art: art[key](t) };
}

function strip(key, no, side) {
  return (t) => {
    const p = P[key], W = 1000, H = 220, dark = t.name === 'dark';
    const ink = resolveInk(t, p.ink);
    const v = vinyl({ id: 'pv', cx: 214, cy: 112, r: 72, t, spin: 14, wobble: false, label: ({ cx, cy, lr }) => `<circle cx="${cx}" cy="${cy}" r="${f(lr * 0.78)}" fill="${p.c}"/><circle cx="${cx}" cy="${cy}" r="${f(lr * 0.78)}" fill="none" stroke="#000" stroke-opacity=".2"/><path d="M${cx - lr * 0.5} ${cy - lr * 0.2}h${lr}" stroke="#000" stroke-opacity=".25" stroke-width="1.4"/>` });
    const s = sleeve(t, key);
    const defs = `${v.defs}${s.defs}<clipPath id="sleeveClip"><rect x="0" y="0" width="160" height="160" rx="6"/></clipPath>
<radialGradient id="glow" cx="110" cy="110" r="360" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${p.c}" stop-opacity="${dark ? 0.16 : 0.16}"/><stop offset="1" stop-color="${p.c}" stop-opacity="0"/></radialGradient><style>${KF}</style>`;
    const desc = p.lines.map((l, i) => `<text x="300" y="${126 + i * 21}" class="sr" font-size="16" fill="${t.ink2}">${esc(l)}</text>`).join('');
    const body = `
<g clip-path="url(#cardClip)">
<rect width="${W}" height="${H}" fill="${t.page}"/><rect width="${W}" height="${H}" fill="url(#glow)"/>
${v.body}
<g transform="translate(38 30)"><rect x="4" y="10" width="160" height="160" rx="6" fill="${t.shadow}" filter="url(#drop)"/><g clip-path="url(#sleeveClip)">${s.art}<rect width="160" height="160" fill="none" stroke="rgba(255,255,255,.18)"/></g>
<text x="80" y="153" text-anchor="middle" font-size="9.5" letter-spacing="3.4" fill="#ece3cc" opacity=".85">${esc(p.name.toUpperCase())}</text></g>
<g class="fade" style="--l:.1s"><text x="300" y="54" font-size="12.5" letter-spacing="3" fill="${ink}">${esc(side)}</text>
<text x="298" y="98" class="s" font-size="44" fill="${t.ink}">${esc(p.name)}</text></g>
${desc}
${chipsSvg(t, p.chips, 300, 182, ink)}
<g transform="translate(920 100)"><circle class="pulse" r="34" fill="none" stroke="${p.c}" stroke-width="2" style="transform-origin:0 0"/><circle r="34" fill="${p.c}"/><path d="M-9 -14L16 0L-9 14Z" fill="#0d1117"/>
<text y="64" text-anchor="middle" font-size="11" letter-spacing="2.6" fill="${t.ink2}">VIEW REPO</text></g>
${grainOverlay(W, H, t, dark ? 0.16 : 0.12)}
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="17.5" fill="none" stroke="${t.panelStroke}"/>
</g>`;
    return doc({ w: W, h: H, t, card: 'none', defs, body, title: `${p.name} — featured project`, desc: `${p.name}: ${p.lines.join(' ')} Tech: ${p.chips.map((c) => c[0]).join(', ')}.` });
  };
}

function card(key, side) {
  return (t) => {
    const p = P[key], W = 490, H = 232, dark = t.name === 'dark';
    const ink = resolveInk(t, p.ink);
    const s = sleeve(t, key);
    const defs = `${s.defs}<clipPath id="sleeveClip"><rect x="0" y="0" width="160" height="160" rx="6"/></clipPath>
<radialGradient id="glow" cx="80" cy="100" r="300" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${p.c}" stop-opacity="0.14"/><stop offset="1" stop-color="${p.c}" stop-opacity="0"/></radialGradient><style>${KF}</style>`;
    const desc = p.lines.map((l, i) => `<text x="170" y="${112 + i * 20}" class="sr" font-size="14.5" fill="${t.ink2}">${esc(l)}</text>`).join('');
    const stamp = p.archived ? `<g transform="translate(410 38) rotate(-7)"><rect x="-44" y="-13" width="88" height="26" rx="4" fill="none" stroke="${t.amber}" stroke-width="1.8" opacity=".9"/><rect x="-40" y="-9" width="80" height="18" rx="2" fill="none" stroke="${t.amber}" stroke-width=".7" opacity=".7"/><text y="4.5" text-anchor="middle" font-size="11.5" font-weight="700" letter-spacing="2.2" fill="${t.amber}">ARCHIVED</text></g>` : '';
    const body = `
<g clip-path="url(#cardClip)">
<rect width="${W}" height="${H}" fill="${t.page}"/><rect width="${W}" height="${H}" fill="url(#glow)"/>
<g transform="translate(22 32) scale(.78)" ${p.archived ? 'opacity=".88"' : ''}><rect x="4" y="10" width="160" height="160" rx="6" fill="${t.shadow}" filter="url(#drop)"/><g clip-path="url(#sleeveClip)">${s.art}<rect width="160" height="160" fill="none" stroke="rgba(255,255,255,.18)"/></g></g>
<text x="170" y="52" font-size="12" letter-spacing="3" fill="${ink}">${esc(side)}</text>
<text x="168" y="86" class="s" font-size="34" fill="${t.ink}">${esc(p.name)}</text>
${desc}
${chipsSvg(t, p.chips, 170, 188, ink)}
${stamp}
${grainOverlay(W, H, t, dark ? 0.16 : 0.12)}
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="17.5" fill="none" stroke="${t.panelStroke}"/>
</g>`;
    return doc({ w: W, h: H, t, card: 'none', defs, body, title: `${p.name}${p.archived ? ' (archived)' : ''}`, desc: `${p.name}${p.archived ? ', archived project' : ''}: ${p.lines.join(' ')} Tech: ${p.chips.map((c) => c[0]).join(', ')}.` });
  };
}

export default function projects() {
  return {
    'proj-nazo': strip('nazo', '01', 'SIDE A · 01 · FEATURED'),
    'proj-twinpane': strip('twinpane', '02', 'SIDE A · 02 · FEATURED'),
    'proj-ghapk': strip('ghapk', '03', 'SIDE A · 03 · FEATURED'),
    'proj-shouze': card('shouze', 'SIDE B · 01'),
    'proj-shakeit': card('shakeit', 'SIDE B · 02'),
    'proj-projectr': card('projectr', 'SIDE B · 03'),
    'proj-utilitykit': card('utilitykit', 'SIDE B · 04'),
  };
}
