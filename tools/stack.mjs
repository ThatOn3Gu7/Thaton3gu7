import { doc, f, esc, cassette, grainOverlay } from './lib.mjs';

export function stack(t) {
  const W = 1000, H = 500, dark = t.name === 'dark';
  const tapes = [
    { x: 38, tilt: -1.6, c: t.purple, ink: t.purpleInk, title: 'Kotlin', sub: 'ANDROID · COMPOSE', list: ['Jetpack Compose', 'Material 3', 'Room', 'AniList API'] },
    { x: 356, tilt: 1.1, c: t.cyan, ink: t.cyanInk, title: 'Go', sub: 'TERMINAL · TUI', list: ['Bubble Tea', 'Terminal UIs', 'CLI tools', 'GitHub Actions'] },
    { x: 674, tilt: -0.9, c: t.green, ink: t.greenInk, title: 'Bash', sub: 'SHELL · CLI', list: ['CLI automation', 'Tool installers', 'Package managers', 'System maintenance'] },
  ];
  const sc = 0.96;
  const cols = tapes.map((p, i) => {
    const tape = cassette({ t, accent: p.c, title: p.title, sub: p.sub, side: 'SIDE A', speed: 4 + i });
    const lx = p.x + 6, ly = 270;
    const items = p.list.map((s, j) => `
<text x="${lx}" y="${ly + 40 + j * 28}" font-size="12" fill="${t.ink3}" letter-spacing="1">${j + 1}</text>
<circle cx="${lx + 26}" cy="${ly + 36 + j * 28}" r="3.6" fill="${p.c}"/>
<text x="${lx + 40}" y="${ly + 40 + j * 28}" font-size="15" fill="${t.ink}">${esc(s)}</text>`).join('');
    return `
<g class="fade" style="--l:${(0.1 + i * 0.2).toFixed(1)}s">
<g class="float" style="--d:${6 + i}s;--l:${-i * 1.7}s"><g transform="translate(${p.x} 52) rotate(${p.tilt} 144 90) scale(${sc})">${tape}</g></g>
<text x="${lx}" y="${ly + 4}" font-size="11.5" letter-spacing="3" fill="${p.ink}">SIDE A · TRACKLIST</text>
<path d="M${lx} ${ly + 14}H${lx + 270}" stroke="${t.rule}" stroke-width="1"/>
${items}
</g>`;
  }).join('');

  // "plays on" pills
  const pills = ['Android', 'Termux', 'Linux', 'macOS', 'GitHub Actions'];
  const pw = pills.map((s) => s.length * 8 + 36);
  const total = 108 + pw.reduce((a, b) => a + b + 10, 0);
  let px = (W - total) / 2 + 108;
  const row = pills.map((s, i) => {
    const x = px; px += pw[i] + 10;
    return `<rect x="${f(x)}" y="448" width="${pw[i]}" height="30" rx="15" fill="${dark ? 'rgba(255,255,255,0.04)' : 'rgba(42,36,24,0.04)'}" stroke="${t.rule}"/><circle cx="${f(x + 16)}" cy="463" r="3.4" fill="${t.amber}"/><text x="${f(x + 28)}" y="467.5" font-size="13" fill="${t.ink2}">${esc(s)}</text>`;
  }).join('');
  const rowX = (W - total) / 2;

  const defs = `<radialGradient id="warm" cx="500" cy="170" r="520" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgb(${t.amberRaw})" stop-opacity="${t.glowA * 0.7}"/><stop offset="1" stop-color="rgb(${t.amberRaw})" stop-opacity="0"/></radialGradient>`;
  const body = `
<g clip-path="url(#cardClip)">
<rect width="${W}" height="${H}" fill="${t.page}"/><rect width="${W}" height="${H}" fill="url(#warm)" class="breathe" style="--d:9s"/>
<text x="500" y="30" text-anchor="middle" font-size="11.5" letter-spacing="4" fill="${t.ink3}">THE MIXTAPE · C-60 · NORMAL BIAS</text>
${cols}
<path d="M40 430H960" stroke="${t.rule}" stroke-width="1" opacity=".8"/>
<text x="${f(rowX)}" y="467.5" font-size="12" letter-spacing="3" fill="${t.kicker}">PLAYS ON</text>
${row}
${grainOverlay(W, H, t, dark ? 0.18 : 0.14)}
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="17.5" fill="none" stroke="${t.panelStroke}"/>
</g>`;
  return doc({
    w: W, h: H, t, card: 'none', defs, body,
    title: 'Tech stack — three mixtapes',
    desc: 'Three cassette tapes with turning reels, colour-coded like the stats record. Kotlin: Jetpack Compose, Material 3, Room, AniList API. Go: Bubble Tea, terminal UIs, CLI tools, GitHub Actions. Bash: CLI automation, tool installers, package managers, system maintenance. Plays on Android, Termux, Linux, macOS and GitHub Actions.',
  });
}
