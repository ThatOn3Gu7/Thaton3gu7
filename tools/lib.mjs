// Shared palette + drawing helpers for the profile artwork.
// Everything here emits plain SVG 1.1 + CSS animation (no JS, no external
// resources, no web fonts) so it renders inside a GitHub <img>.

export const THEMES = {
  dark: {
    name: 'dark', page: '#0d1117', panel: '#121821', panelStroke: 'rgba(255,255,255,0.09)',
    ink: '#e6edf3', ink2: '#9198a1', ink3: '#6e7681', rule: '#3d444d',
    kicker: '#56e39f', amber: '#f2b25c', amberRaw: '242,178,92',
    cream: '#ece3cc', creamInk: '#2a2418', creamDeep: '#b8ab88',
    vinyl: '#090a0e', groove: '#1a1d26',
    purple: '#A97BFF', cyan: '#27d3e6', green: '#89E051', blue: '#3178C6',
    purpleInk: '#A97BFF', cyanInk: '#27d3e6', greenInk: '#89E051',
    wood1: '#2e2219', wood2: '#17110d', glowA: 0.22, grain: '236,227,204', grainO: 0.5,
    bloom: 0.10, shadow: 'rgba(0,0,0,0.55)', heroA: '#10151d', heroB: '#17130f',
    chrome: '#b9c0cc',
  },
  light: {
    name: 'light', page: '#ffffff', panel: '#fbf7ee', panelStroke: '#e4dac3',
    ink: '#1f2328', ink2: '#59636e', ink3: '#848d97', rule: '#c7ced6',
    kicker: '#1a7f4b', amber: '#b86f12', amberRaw: '214,150,60',
    cream: '#ece3cc', creamInk: '#2a2418', creamDeep: '#b8ab88',
    vinyl: '#0d0f14', groove: '#1d212b',
    purple: '#A97BFF', cyan: '#27d3e6', green: '#89E051', blue: '#3178C6',
    purpleInk: '#7b4fd6', cyanInk: '#0a7f96', greenInk: '#3d8a17',
    wood1: '#4a3828', wood2: '#2c2018', glowA: 0.30, grain: '90,60,30', grainO: 0.30,
    bloom: 0.16, shadow: 'rgba(60,35,10,0.35)', heroA: '#fbf7ee', heroB: '#f1e4c8',
    chrome: '#6b7380',
  },
};

export const f = (n) => Math.round(n * 10) / 10;
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// CSS shared by every asset. Animations only touch transform/opacity/stroke-dashoffset.
export const COMMON_CSS = `
text{font-family:ui-monospace,'SF Mono','JetBrains Mono',Menlo,Consolas,'DejaVu Sans Mono',monospace}
.s{font-family:Georgia,'Iowan Old Style','Palatino Linotype','Times New Roman',serif;font-style:italic}
.sr{font-family:Georgia,'Iowan Old Style','Palatino Linotype','Times New Roman',serif}
.spin{animation:spin var(--d,40s) linear infinite}
.spinr{animation:spin var(--d,40s) linear infinite reverse}
.ping{animation:ping 2.8s ease-out infinite}
.eq{transform-box:fill-box;transform-origin:50% 100%;animation:eq var(--d,1.2s) ease-in-out var(--l,0s) infinite alternate}
.steam{animation:steam 5.5s ease-in-out var(--l,0s) infinite;opacity:0}
.fade{animation:fadeUp 1.1s cubic-bezier(.2,.7,.2,1) var(--l,0s) both}
.breathe{animation:breathe var(--d,6s) ease-in-out infinite alternate}
.blink{animation:blink var(--d,3s) ease-in-out infinite}
.drift{animation:drift var(--d,18s) ease-in-out infinite alternate}
.sway{animation:sway var(--d,9s) ease-in-out infinite alternate}
.float{animation:float var(--d,7s) ease-in-out var(--l,0s) infinite alternate}
.dash{animation:dash var(--d,6s) linear infinite}
.mote{animation:mote var(--d,14s) ease-in-out var(--l,0s) infinite;opacity:0}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes ping{0%{transform:scale(.5);opacity:.95}100%{transform:scale(3.4);opacity:0}}
@keyframes eq{0%{transform:scaleY(.22)}100%{transform:scaleY(1)}}
@keyframes steam{0%{transform:translateY(8px) scaleX(.9);opacity:0}25%{opacity:.55}100%{transform:translateY(-34px) scaleX(1.25);opacity:0}}
@keyframes fadeUp{from{opacity:.28;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes breathe{from{opacity:.55}to{opacity:1}}
@keyframes blink{0%,100%{opacity:1}46%{opacity:1}50%{opacity:.35}54%{opacity:1}72%{opacity:.7}76%{opacity:1}}
@keyframes drift{from{transform:translateX(-26px)}to{transform:translateX(26px)}}
@keyframes sway{from{transform:rotate(-.7deg)}to{transform:rotate(.7deg)}}
@keyframes float{from{transform:translateY(-3px)}to{transform:translateY(3px)}}
@keyframes dash{to{stroke-dashoffset:-120}}
@keyframes mote{0%{transform:translate(0,0);opacity:0}20%{opacity:.8}80%{opacity:.5}100%{transform:translate(var(--dx,12px),-70px);opacity:0}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.steam,.mote{opacity:.3!important}}
`;

// Full document wrapper. `card` draws the rounded background like the stats SVGs.
export function doc({ w, h, title, desc, t, css = '', defs = '', body, card = 'page', rx = 18 }) {
  const bg = card === 'none' ? '' :
    `<rect width="${w}" height="${h}" rx="${rx}" fill="${card === 'panel' ? t.panel : t.page}"/>`;
  const g = t.grain.split(',').map((n) => (+n / 255).toFixed(3));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>
<defs>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 ${g[0]}  0 0 0 0 ${g[1]}  0 0 0 0 ${g[2]}  1.5 0 0 0 -.62"/></filter>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="soft2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="drop" x="-30%" y="-30%" width="170%" height="170%"><feGaussianBlur stdDeviation="7"/></filter>
${defs}
<clipPath id="cardClip"><rect width="${w}" height="${h}" rx="${rx}"/></clipPath>
</defs>
<style>${COMMON_CSS}${css}</style>
${bg}
${body}
</svg>
`;
}

export const grainOverlay = (w, h, t, op) =>
  `<rect width="${w}" height="${h}" filter="url(#grain)" opacity="${op != null ? op : t.grainO * 0.5}"/>`;

// A little equalizer: n bars, each animating at its own pace.
export function equalizer(x, y, n, color, { bw = 3, gap = 3, h = 16, seed = 3 } = {}) {
  const r = rng(seed);
  let s = '';
  for (let i = 0; i < n; i++) {
    const d = (0.7 + r() * 0.9).toFixed(2), l = (-r() * 2).toFixed(2);
    s += `<rect class="eq" style="--d:${d}s;--l:${l}s" x="${f(x + i * (bw + gap))}" y="${y - h}" width="${bw}" height="${h}" rx="${bw / 2}" fill="${color}"/>`;
  }
  return s;
}

// Coffee steam wisps rising from (x,y). Staggered S-curves.
export function steam(x, y, color = '#fff', { s = 1, op = 1, n = 3 } = {}) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const dx = (i - (n - 1) / 2) * 13 * s;
    out += `<g class="steam" style="--l:${(-i * 1.8).toFixed(1)}s" opacity="${Math.min(op,1)}"><path d="M${f(x + dx)} ${y} c ${f(-7 * s)} ${f(-12 * s)} ${f(7 * s)} ${f(-22 * s)} 0 ${f(-34 * s)} s ${f(-6 * s)} ${f(-14 * s)} ${f(2 * s)} ${f(-24 * s)}" fill="none" stroke="${color}" stroke-width="${f(3.6 * s)}" stroke-linecap="round" filter="url(#soft2)"/></g>`;
  }
  return out;
}

// Wobbling spiral groove (nod to the stats record: the groove wobbles on "active" arcs).
export function grooveWobble(cx, cy, r, { seed = 1, color, amp = 3, op = 0.6, sw = 1.3, k = 24 }) {
  const rand = rng(seed);
  const ph = [rand() * 6.28, rand() * 6.28, rand() * 6.28];
  let d = '';
  const steps = 360;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const env = Math.max(0, Math.sin(a * 2 + ph[0]) * 0.8 + 0.35);
    const rr = r + env * amp * (Math.sin(a * k + ph[1]) * 0.7 + Math.sin(a * (k * 1.7) + ph[2]) * 0.4)
      + Math.sin(a * 3 + ph[0]) * 0.8;
    d += `${i ? 'L' : 'M'}${f(cx + Math.cos(a) * rr)} ${f(cy + Math.sin(a) * rr)}`;
  }
  return `<path d="${d}Z" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round" opacity="${op}"/>`;
}

// A vinyl record. Returns { defs, body }. `label` draws inside the rotating label.
export function vinyl({ id, cx, cy, r, t, spin = 40, label, wobble = true, seed = 5 }) {
  const lr = r * 0.34;
  let grooves = '';
  for (let rr = r * 0.4; rr < r * 0.95; rr += Math.max(2.6, r * 0.021)) {
    grooves += `<circle cx="${cx}" cy="${cy}" r="${f(rr)}"/>`;
  }
  const wedge = (a0, a1) => {
    const p = (a) => `${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)}`;
    return `M${cx} ${cy}L${p(a0)}A${r} ${r} 0 0 1 ${p(a1)}Z`;
  };
  const defs = `
<clipPath id="${id}Clip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
<radialGradient id="${id}Sheen" cx="${cx}" cy="${cy}" r="${r}" gradientUnits="userSpaceOnUse"><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#fff" stop-opacity=".11"/><stop offset="1" stop-color="#fff" stop-opacity=".02"/></radialGradient>
<path id="${id}LblTop" d="M${f(cx - lr * 0.72)} ${cy}A${f(lr * 0.72)} ${f(lr * 0.72)} 0 0 1 ${f(cx + lr * 0.72)} ${cy}" fill="none"/>
<path id="${id}LblBot" d="M${f(cx - lr * 0.84)} ${cy}A${f(lr * 0.84)} ${f(lr * 0.84)} 0 0 0 ${f(cx + lr * 0.84)} ${cy}" fill="none"/>`;
  const wob = wobble ? [
    grooveWobble(cx, cy, r * 0.5, { seed, color: t.purple, amp: r * 0.02, op: 0.7 }),
    grooveWobble(cx, cy, r * 0.62, { seed: seed + 1, color: t.cyan, amp: r * 0.022, op: 0.6 }),
    grooveWobble(cx, cy, r * 0.74, { seed: seed + 2, color: t.green, amp: r * 0.02, op: 0.5 }),
    grooveWobble(cx, cy, r * 0.86, { seed: seed + 3, color: t.cyan, amp: r * 0.016, op: 0.4 }),
  ].join('') : '';
  const body = `
<g style="transform-origin:${cx}px ${cy}px;--d:${spin}s" class="spin">
<circle cx="${cx}" cy="${cy}" r="${r}" fill="${t.vinyl}"/>
<circle cx="${cx}" cy="${cy}" r="${f(r - 4)}" fill="none" stroke="${t.groove}" stroke-width="7"/>
<g fill="none" stroke="rgba(255,255,255,0.03)" stroke-width=".8">${grooves}</g>
${wob}
<g clip-path="url(#${id}Clip)" style="transform-origin:${cx}px ${cy}px;--d:${f(spin * 1.15)}s" class="spinr"><path d="${wedge(-0.55, -0.1)}" fill="url(#${id}Sheen)"/><path d="${wedge(Math.PI - 0.55, Math.PI - 0.1)}" fill="url(#${id}Sheen)"/></g>
<circle cx="${cx}" cy="${cy}" r="${f(lr + 3)}" fill="#0a0b0f"/>
<circle cx="${cx}" cy="${cy}" r="${f(lr)}" fill="${t.cream}"/>
<circle cx="${cx}" cy="${cy}" r="${f(lr * 0.9)}" fill="none" stroke="#b8ab88" stroke-width=".7" stroke-dasharray="1.5 2.5"/>
${label ? label({ cx, cy, lr, id }) : ''}
<circle cx="${cx}" cy="${cy}" r="${f(Math.max(2.4, lr * 0.07))}" fill="#12141a"/>
</g>
<circle cx="${cx}" cy="${cy}" r="${f(r - 0.5)}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>`;
  return { defs, body };
}

// Cassette, 300x190 in local coordinates. Caller positions it with a transform.
export function cassette({ t, accent, title, side = 'SIDE A', sub, speed = 5 }) {
  const W = 300, H = 190;
  const reel = (cx, cy, dir) => `
<g transform="translate(${cx} ${cy}) scale(.76)">
<circle r="25" fill="#0c0d11"/>
<circle r="21" fill="#5a3a22" opacity=".95"/>
<g class="${dir}" style="transform-origin:0px 0px;--d:${speed}s">
<circle r="14" fill="#e8e2d2"/>
${[0, 60, 120, 180, 240, 300].map((a) => `<rect x="-2.2" y="-14" width="4.4" height="7.5" fill="#232730" transform="rotate(${a})"/>`).join('')}
<circle r="6" fill="#232730"/><circle r="2.4" fill="#e8e2d2"/>
</g></g>`;
  return `
<rect x="6" y="14" width="${W - 12}" height="${H - 6}" rx="14" fill="${t.shadow}" filter="url(#drop)" opacity=".7"/>
<rect x="0" y="0" width="${W}" height="${H}" rx="13" fill="#1a1d24" stroke="rgba(255,255,255,.10)"/>
<rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="11" fill="none" stroke="${accent}" stroke-opacity=".3"/>
<rect x="16" y="14" width="${W - 32}" height="104" rx="7" fill="${t.cream}"/>
<path d="M16 21a7 7 0 0 1 7-7H${W - 23}a7 7 0 0 1 7 7V36H16Z" fill="${accent}"/>
<text x="26" y="30" font-size="11" letter-spacing="2.4" fill="#12141a" font-weight="700">${esc(side)}</text>
<text x="${W - 26}" y="30" font-size="10" letter-spacing="2" fill="#12141a" text-anchor="end" opacity=".75">C-60</text>
<text x="26" y="62" class="s" font-size="27" fill="${t.creamInk}">${esc(title)}</text>
<text x="${W - 26}" y="54" font-size="10" letter-spacing="1.1" fill="#6b5f43" text-anchor="end">${esc(sub)}</text>
<path d="M26 99H92M26 107H92M208 99H${W - 26}M208 107H${W - 26}" stroke="#b8ab88" stroke-width=".8"/>
<rect x="98" y="68" width="104" height="46" rx="23" fill="#0a0b0f" stroke="#2a2f3a" stroke-width="1.5"/>
${reel(124, 91, 'spin')}${reel(176, 91, 'spin')}
<path d="M52 ${H - 4}L70 124H${W - 70}L${W - 52} ${H - 4}Z" fill="#101218" stroke="rgba(255,255,255,.10)"/>
<rect x="108" y="146" width="84" height="14" rx="7" fill="#0a0b0f" stroke="#2a2f3a"/>
<circle cx="122" cy="153" r="4" fill="#07080b"/><circle cx="178" cy="153" r="4" fill="#07080b"/><circle cx="150" cy="153" r="2.2" fill="#07080b"/>
${[[12, 12], [W - 12, 12], [12, H - 12], [W - 12, H - 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#2a2f3a"/><path d="M${x - 1.8} ${y}h3.6" stroke="#0a0b0f" stroke-width=".8"/>`).join('')}`;
}
