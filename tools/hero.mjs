import { doc, f, rng, vinyl, steam, equalizer, grainOverlay, esc } from './lib.mjs';

export function hero(t) {
  const W = 1000, H = 460;
  const isDark = t.name === 'dark';
  const cx = 710, cy = 232, R = 166;

  const rec = vinyl({
    id: 'rec', cx, cy, r: R, t, spin: 38, seed: 11,
    label: ({ cx, cy, lr, id }) => `
<text font-size="6.6" letter-spacing="1.8" fill="#6b5f43"><textPath href="#${id}LblTop" startOffset="50%" text-anchor="middle">KOTLIN · GO · BASH</textPath></text>
<text font-size="6.4" letter-spacing="1.6" fill="#6b5f43"><textPath href="#${id}LblBot" startOffset="50%" text-anchor="middle">SIDE A · 33 RPM</textPath></text>
<text x="${cx}" y="${cy - 2}" text-anchor="middle" class="s" font-size="15.5" fill="#2a2418">SAHIL R.</text>
<text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="7.4" fill="#6b5f43">@ThatOn3Gu7</text>`,
  });

  // venetian-blind light: diagonal stripes drifting slowly across the table
  let blinds = '';
  for (let i = -6; i < 16; i++) blinds += `<rect x="${i * 86}" y="-400" width="40" height="1400"/>`;

  // dust motes caught in the light
  const r = rng(21);
  let motes = '';
  for (let i = 0; i < 14; i++) {
    const x = 520 + r() * 440, y = 120 + r() * 300;
    motes += `<circle class="mote" style="--d:${(11 + r() * 9).toFixed(1)}s;--l:${(-r() * 14).toFixed(1)}s;--dx:${f(-14 + r() * 28)}px" cx="${f(x)}" cy="${f(y)}" r="${f(0.9 + r() * 1.3)}" fill="${isDark ? '#ffd9a0' : '#fff7e0'}"/>`;
  }

  // wood grain on the plinth
  const wr = rng(4);
  let grain = '';
  for (let i = 0; i < 26; i++) {
    const y = 44 + wr() * 372, x1 = 528 + wr() * 120, x2 = x1 + 90 + wr() * 220;
    grain += `<path d="M${f(x1)} ${f(y)}Q${f((x1 + x2) / 2)} ${f(y + wr() * 5 - 2.5)} ${f(x2)} ${f(y + wr() * 3)}"/>`;
  }

  const rows = [
    ['01', t.purple, 'Kotlin', 'Android apps'],
    ['02', t.cyan, 'Go', 'Terminal tools'],
    ['03', t.green, 'Bash', 'Developer utilities'],
  ];
  const tracks = rows.map(([n, c, name, what], i) => {
    const y = 326 + i * 29;
    return `<g class="fade" style="--l:${(1.2 + i * 0.18).toFixed(2)}s">
<text x="56" y="${y}" font-size="13" fill="${t.ink3}" letter-spacing="1">${n}</text>
<circle cx="97" cy="${y - 4.5}" r="4.5" fill="${c}"/>
<text x="112" y="${y}" font-size="15" fill="${t.ink}">${name}</text>
<path d="M176 ${y - 3}H318" stroke="${t.rule}" stroke-width="1.6" stroke-dasharray="1 5" stroke-linecap="round"/>
<text x="330" y="${y + 1}" class="s" font-size="18" fill="${t.ink2}">${what}</text></g>`;
  }).join('');

  const defs = `${rec.defs}
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="0.2"><stop offset="0" stop-color="${t.heroA}"/><stop offset=".55" stop-color="${t.heroA}"/><stop offset="1" stop-color="${t.heroB}"/></linearGradient>
<radialGradient id="lamp" cx="715" cy="215" r="470" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgb(${t.amberRaw})" stop-opacity="${t.glowA * 1.5}"/><stop offset=".55" stop-color="rgb(${t.amberRaw})" stop-opacity="${t.glowA * 0.45}"/><stop offset="1" stop-color="rgb(${t.amberRaw})" stop-opacity="0"/></radialGradient>
<linearGradient id="walnut" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.wood1}"/><stop offset="1" stop-color="${t.wood2}"/></linearGradient>
<radialGradient id="platter" cx=".5" cy=".5" r=".5"><stop offset=".9" stop-color="#1a1410"/><stop offset="1" stop-color="#0c0907"/></radialGradient>
<linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e5e9ef"/><stop offset=".5" stop-color="#9aa3b0"/><stop offset="1" stop-color="#d4d9e0"/></linearGradient>
<radialGradient id="coffee" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#8a5a36"/><stop offset=".6" stop-color="#4a2b17"/><stop offset="1" stop-color="#2c170b"/></radialGradient>
<radialGradient id="cupG" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fbf6e8"/><stop offset="1" stop-color="#cfc4a6"/></radialGradient>
<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${isDark ? 0.35 : 0.10}"/></radialGradient>
<linearGradient id="lightFade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".35" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="1"/></linearGradient>
<mask id="lightMask"><rect width="${W}" height="${H}" fill="url(#lightFade)"/></mask>
<style>@keyframes prog{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes thumb{from{transform:translateX(0)}to{transform:translateX(380px)}}.prog{transform-box:fill-box;transform-origin:0 50%;animation:prog 48s linear infinite}.thumb{animation:thumb 48s linear infinite}</style>`;

  const body = `
<g clip-path="url(#cardClip)">
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<rect width="${W}" height="${H}" fill="url(#lamp)" class="breathe" style="--d:7s"/>
<g mask="url(#lightMask)"><g transform="rotate(-18 500 230)"><g class="drift" style="--d:22s" fill="rgb(${t.amberRaw})" opacity="${isDark ? 0.055 : 0.12}">${blinds}</g></g></g>

<!-- turntable plinth -->
<rect x="526" y="52" width="420" height="388" rx="22" fill="${t.shadow}" filter="url(#drop)" opacity=".8" transform="translate(0 14)"/>
<rect x="520" y="36" width="420" height="388" rx="22" fill="url(#walnut)" stroke="rgba(255,255,255,0.10)"/>
<rect x="523" y="39" width="414" height="382" rx="19" fill="none" stroke="rgba(255,255,255,0.05)"/>
<g fill="none" stroke="rgba(255,235,200,0.07)" stroke-width="1">${grain}</g>
${[[540, 56], [920, 56], [540, 404], [920, 404]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#0b0806"/><circle cx="${x}" cy="${y}" r="3" fill="#8a8f99"/><path d="M${x - 2} ${y}h4" stroke="#2a2d33" stroke-width=".9"/>`).join('')}
<circle cx="${cx}" cy="${cy}" r="${R + 10}" fill="url(#platter)" stroke="rgba(255,255,255,.08)"/>
${rec.body}

<!-- controls -->
<g transform="translate(560 392)">
<circle r="11" fill="#0b0806" stroke="rgba(255,255,255,.12)"/><circle r="7" fill="url(#metal)"/><path d="M0 -6V-1" stroke="#222" stroke-width="1.6" stroke-linecap="round" transform="rotate(35)"/>
<text x="22" y="4" font-size="9.5" letter-spacing="1.6" fill="rgba(255,235,200,.55)">33 · 45</text>
</g>
<circle cx="700" cy="392" r="3.2" fill="${t.amber}" class="blink" style="--d:4s"/>
<circle cx="700" cy="392" r="8" fill="${t.amber}" opacity=".22" class="breathe" style="--d:2.6s"/>

<!-- tonearm -->
<g style="transform-origin:895px 78px;--d:11s" class="sway">
<path d="M895 78L920 50" stroke="#2b2b30" stroke-width="12" stroke-linecap="round"/>
<path d="M895 78L812 157" stroke="${isDark ? '#c8cdd6' : '#d6dae1'}" stroke-width="5" stroke-linecap="round"/>
<path d="M895 78L812 157" stroke="rgba(255,255,255,.55)" stroke-width="1.2" stroke-linecap="round" transform="translate(-1 -1)"/>
<g transform="translate(812 157) rotate(-38)"><rect x="-6" y="-7" width="30" height="14" rx="3" fill="#15161a" stroke="#6b7380" stroke-width="1"/><rect x="18" y="-4" width="5" height="8" fill="${t.amber}"/></g>
<circle cx="790" cy="170" r="2.8" fill="#27d3e6"/>
<circle class="ping" style="transform-origin:790px 170px" cx="790" cy="170" r="3.4" fill="none" stroke="#27d3e6" stroke-width="1.4"/>
</g>
<circle cx="895" cy="78" r="22" fill="#121318" stroke="rgba(255,255,255,.14)"/><circle cx="895" cy="78" r="15" fill="url(#metal)"/><circle cx="895" cy="78" r="5" fill="#15161a"/>

<!-- coffee, seen from above -->
<g transform="translate(948 414)">
<ellipse cx="6" cy="10" rx="64" ry="62" fill="${t.shadow}" filter="url(#drop)"/>
<circle r="60" fill="url(#cupG)" stroke="#b8ab88" stroke-width="1"/><circle r="50" fill="none" stroke="#b8ab88" stroke-width=".8" opacity=".7"/>
<rect x="30" y="-8" width="46" height="16" rx="8" fill="#ece3cc" stroke="#b8ab88" transform="rotate(28 30 0) translate(2 20)" opacity="0"/>
<path d="M36 -26a22 22 0 0 1 36 6" fill="none" stroke="#f5efdd" stroke-width="9" stroke-linecap="round" transform="translate(-6 8) rotate(18)"/>
<circle r="38" fill="#fbf6e8" stroke="#b8ab88" stroke-width=".8"/>
<circle r="30" fill="url(#coffee)"/>
<path d="M0 12C-14 3 -14 -9 -7 -9C-3 -9 0 -6 0 -3C0 -6 3 -9 7 -9C14 -9 14 3 0 12Z" fill="#ece3cc" opacity=".82"/>
<path d="M-24 -10A26 26 0 0 1 -8 -26" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>
<g transform="translate(-52 34) rotate(-32)"><rect x="-17" y="-2" width="34" height="4" rx="2" fill="#c6c9d0"/><ellipse cx="19" cy="0" rx="6" ry="4.4" fill="#d6d9df"/></g>
</g>
${steam(948, 372, isDark ? '#f3ead2' : '#8a7a5a', { s: 1.05, op: isDark ? 1.4 : 1.2 })}

${motes}

<!-- text block -->
<g class="fade" style="--l:.15s">
${equalizer(56, 76, 5, t.kicker, { bw: 3, gap: 3, h: 15, seed: 8 })}
<text x="88" y="73" font-size="13" letter-spacing="3" fill="${t.kicker}">NOW PLAYING · @THATON3GU7</text>
</g>
<g class="fade" style="--l:.35s">
<text x="59" y="191" class="s" font-size="112" fill="rgb(${t.amberRaw})" opacity="${isDark ? 0.42 : 0.5}" textLength="430" lengthAdjust="spacingAndGlyphs">Sahil R.</text>
<text x="56" y="188" class="s" font-size="112" fill="${t.ink}" textLength="430" lengthAdjust="spacingAndGlyphs">Sahil R.</text>
</g>
<g class="fade" style="--l:.7s">
<text x="58" y="236" class="s" font-size="25" fill="${t.ink2}">Practical software for Android,</text>
<text x="58" y="266" class="s" font-size="25" fill="${t.ink2}">Termux and Linux.</text>
</g>
<path d="M56 292H470" stroke="${t.rule}" stroke-width="1" opacity=".8"/>
${tracks}

<!-- player bar -->
<g class="fade" style="--l:1.8s">
<path d="M56 413l11 6.5l-11 6.5Z" fill="${t.amber}"/>
<text x="76" y="424" font-size="11" letter-spacing="2.4" fill="${t.ink3}">SIDE A</text>
<rect x="150" y="418.5" width="320" height="2" rx="1" fill="${t.rule}"/>
<rect class="prog" x="150" y="418.5" width="320" height="2" rx="1" fill="${t.amber}"/>
<circle class="thumb" cx="150" cy="419.5" r="4.5" fill="${t.amber}"/>
</g>

<rect width="${W}" height="${H}" fill="url(#vig)"/>
${grainOverlay(W, H, t, isDark ? 0.2 : 0.16)}
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="17.5" fill="none" stroke="${t.panelStroke}"/>
</g>`;

  return doc({
    w: W, h: H, t, card: 'page', defs, body,
    title: 'Sahil R. (ThatOn3Gu7) — Android apps, terminal tools and developer utilities',
    desc: 'Animated header: a flat-lay of a walnut turntable with a spinning vinyl record, a cup of coffee with rising steam and slow window-blind light. Beside it, a now-playing tracklist: Kotlin for Android apps, Go for terminal tools, Bash for developer utilities.',
  });
}
