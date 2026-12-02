import { doc, f, esc, rng, grainOverlay } from './lib.mjs';

export function about(t) {
  const W = 1000, H = 440, dark = t.name === 'dark';
  const paper = dark ? '#efe8d4' : '#fffdf6';
  const ink = '#2a2418', ink2 = '#6b5f43';

  // receipt ----------------------------------------------------------------
  const RX = 0, RW = 292, pad = 22, cw = 7.5; // monospace 12.5px ≈ 7.5px per char
  let y = 52;
  let rc = '';
  const center = (s, size = 12.5, weight = '', ls = 0) => { rc += `<text x="${RW / 2}" y="${y}" text-anchor="middle" font-size="${size}" ${weight ? `font-weight="${weight}"` : ''} letter-spacing="${ls}" fill="${ink}">${esc(s)}</text>`; y += 18; };
  const sep = () => { rc += `<path d="M${pad} ${y - 8}H${RW - pad}" stroke="${ink2}" stroke-width="1.2" stroke-dasharray="4 4" opacity=".6"/>`; y += 12; };
  const item = (l, v, first = true) => {
    const x1 = pad, x2 = RW - pad;
    rc += `<text x="${x1}" y="${y}" font-size="12.5" fill="${ink2}">${esc(l)}</text><text x="${x2}" y="${y}" font-size="12.5" text-anchor="end" fill="${ink}">${esc(v)}</text>`;
    const a = x1 + l.length * cw + 6, b = x2 - v.length * cw - 6;
    if (l && b - a > 8) rc += `<path d="M${f(a)} ${y - 3}H${f(b)}" stroke="${ink2}" stroke-width="1.4" stroke-dasharray="1 4" stroke-linecap="round" opacity=".6"/>`;
    y += 20;
  };
  center('THATON3GU7', 16, '700', 3.5);
  center('· CORNER CAFÉ ·', 11, '', 3.2);
  y += 2; center('EST. OCTOBER 2023', 10.5, '', 1.6); y -= 2;
  sep(); y += 4;
  item('APPS', 'Kotlin · Compose');
  item('TUIs', 'Go · Bubble Tea');
  item('SCRIPTS', 'Bash');
  item('RUNS ON', 'Android · Termux');
  item('', 'Linux · macOS');
  sep(); y += 4;
  item('SUBTOTAL', 'useful features');
  item('SERVICE', 'clear interfaces');
  item('TIP', 'a ★ on any repo');
  sep(); y += 6;
  center('THANK YOU — COME AGAIN', 11, '700', 1.2);
  const br = rng(9); let bx = 54, bars = '';
  while (bx < RW - 54) { const w = 1 + Math.floor(br() * 3); bars += `<rect x="${bx}" y="${y - 4}" width="${w}" height="26" fill="${ink}"/>`; bx += w + 1 + Math.floor(br() * 3); }
  const RH = y + 46;
  // zig-zag edges
  const zig = (yy, dir) => { let p = `M0 ${yy}`; for (let x = 0; x < RW; x += 10) p += `l5 ${dir * 6}l5 ${-dir * 6}`; return p; };
  const receiptPath = `${zig(0, -1).replace(/^M0 0/, 'M0 6')}`;
  let outline = 'M0 6'; for (let x = 0; x < RW; x += 10) outline += `l5 -6l5 6`;
  outline += `V${RH - 6}`; for (let x = RW; x > 0; x -= 10) outline += `l-5 6l-5 -6`;
  outline += 'Z';

  const receipt = `
<g transform="translate(0 0)">
<path d="${outline}" fill="${t.shadow}" filter="url(#drop)" opacity=".8" transform="translate(5 12)"/>
<path d="${outline}" fill="${paper}" stroke="${dark ? '#b8ab88' : '#e1d6bb'}" stroke-width="1"/>
<rect x="0" y="6" width="${RW}" height="${RH - 12}" fill="url(#thermal)"/>
${rc}${bars}
<text x="${RW / 2}" y="${y + 36}" text-anchor="middle" font-size="9" letter-spacing="3" fill="${ink2}">*THATON3GU7*</text>
</g>`;

  // left copy ------------------------------------------------------------
  const k = (txt, c) => `<tspan fill="${c}">${txt}</tspan>`;
  const big = [
    `I build ${k('Android apps', t.purpleInk)} and ${k('terminal', t.cyanInk)}`,
    `${k('tools', t.cyanInk)} — from Kotlin apps with`,
    `${k('Jetpack Compose', t.purpleInk)} to ${k('Go-powered', t.cyanInk)}`,
    `${k('TUIs', t.cyanInk)} and command-line utilities.`,
  ].map((l, i) => `<text x="56" y="${134 + i * 38}" class="s" font-size="30" fill="${t.ink}">${l}</text>`).join('');
  const small = [
    'Most of my projects are practical software for',
    'Android, Termux and Linux — with an emphasis on',
    'useful features, clear interfaces, and a good',
    'day-to-day experience.',
  ].map((l, i) => `<text x="56" y="${316 + i * 25}" class="sr" font-size="17" fill="${t.ink2}">${l}</text>`).join('');

  const defs = `
<linearGradient id="thermal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".05"/><stop offset=".2" stop-color="#fff" stop-opacity=".18"/><stop offset=".8" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".07"/></linearGradient>
<radialGradient id="warm" cx="800" cy="210" r="380" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgb(${t.amberRaw})" stop-opacity="${t.glowA * 1.1}"/><stop offset="1" stop-color="rgb(${t.amberRaw})" stop-opacity="0"/></radialGradient>
<style>@keyframes print{from{transform:translateY(40px);opacity:.3}to{transform:none;opacity:1}}.print{animation:print 1.6s cubic-bezier(.2,.8,.2,1) .3s both}</style>`;

  const body = `
<g clip-path="url(#cardClip)">
<rect width="${W}" height="${H}" fill="${t.page}"/><rect width="${W}" height="${H}" fill="url(#warm)" class="breathe" style="--d:8s"/>
<!-- coffee ring stain -->
<g fill="none" stroke="rgb(${t.amberRaw})" stroke-linecap="round" opacity="${dark ? 0.2 : 0.3}"><path d="M560 392a34 34 0 1 1 30 -30" stroke-width="3"/><path d="M557 390a39 39 0 1 1 36 -34" stroke-width="1.2"/></g>
<g class="fade" style="--l:.1s"><text x="56" y="80" font-size="13" letter-spacing="3" fill="${t.kicker}">SIDE A · LINER NOTES</text></g>
<g class="fade" style="--l:.3s">${big}</g>
<g class="fade" style="--l:.7s">${small}</g>
<g class="print"><g style="transform-origin:790px 18px;--d:8s" class="sway"><g transform="translate(646 18) rotate(1.8)">${receipt}</g></g></g>
${grainOverlay(W, H, t, dark ? 0.18 : 0.14)}
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="17.5" fill="none" stroke="${t.panelStroke}"/>
</g>`;
  return doc({
    w: W, h: H, t, card: 'none', defs, body,
    title: 'About Sahil R.',
    desc: 'I build Android apps and terminal tools — from Kotlin apps with Jetpack Compose to Go-powered TUIs and command-line utilities. Most of my projects are practical software for Android, Termux and Linux, with an emphasis on useful features, clear interfaces, and a good day-to-day experience. Shown beside a café receipt: apps in Kotlin and Compose, TUIs in Go and Bubble Tea, scripts in Bash, running on Android, Termux, Linux and macOS.',
  });
}
