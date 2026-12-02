import { doc, f, esc, vinyl, equalizer, steam, grainOverlay } from './lib.mjs';

export function footer(t) {
  const W = 1000, H = 330, dark = t.name === 'dark';
  const rec = vinyl({
    id: 'fr', cx: 660, cy: 266, r: 170, t, spin: 44, seed: 31,
    label: ({ cx, cy, lr, id }) => `
<text font-size="7.4" letter-spacing="3" fill="#6b5f43"><textPath href="#${id}LblTop" startOffset="50%" text-anchor="middle">THANK YOU</textPath></text>
<text x="${cx}" y="${cy + 22}" text-anchor="middle" class="s" font-size="16" fill="#2a2418">Side B</text>
<text x="${cx}" y="${cy + 34}" text-anchor="middle" font-size="6.6" fill="#6b5f43">flip me over</text>`,
  });
  const defs = `${rec.defs}
<radialGradient id="warm" cx="660" cy="280" r="460" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="rgb(${t.amberRaw})" stop-opacity="${t.glowA * 1.2}"/><stop offset="1" stop-color="rgb(${t.amberRaw})" stop-opacity="0"/></radialGradient>
<linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e5e9ef"/><stop offset=".5" stop-color="#9aa3b0"/><stop offset="1" stop-color="#d4d9e0"/></linearGradient>
<linearGradient id="board" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.wood1}"/><stop offset="1" stop-color="${t.wood2}"/></linearGradient>
<style>@keyframes swing{from{transform:rotate(-3.2deg)}to{transform:rotate(3.2deg)}}.swing{animation:swing 5.5s ease-in-out infinite alternate}
@keyframes neon{0%,100%{opacity:1}6%{opacity:.5}8%{opacity:1}40%{opacity:1}42%{opacity:.6}44%{opacity:1}}.neon{animation:neon 6s linear infinite}</style>`;

  // flatline "run-out groove" waveform that gently settles
  let wave = 'M56 296';
  for (let x = 56; x <= 440; x += 4) wave += `L${x} ${f(296 + Math.sin(x / 9) * 6 * Math.exp(-((x - 56) / 150)))}`;

  const body = `
<g clip-path="url(#cardClip)">
<rect width="${W}" height="${H}" fill="${t.page}"/><rect width="${W}" height="${H}" fill="url(#warm)" class="breathe" style="--d:8s"/>
${rec.body}

<!-- tonearm resting in the run-out groove -->
<g style="transform-origin:742px 46px;--d:12s" class="sway">
<path d="M742 46L766 20" stroke="#2b2b30" stroke-width="12" stroke-linecap="round"/>
<path d="M742 46L672 160" stroke="${dark ? '#c8cdd6' : '#d6dae1'}" stroke-width="5" stroke-linecap="round"/>
<g transform="translate(672 160) rotate(-58)"><rect x="-6" y="-7" width="30" height="14" rx="3" fill="#15161a" stroke="#6b7380"/><rect x="18" y="-4" width="5" height="8" fill="${t.amber}"/></g>
</g>
<circle cx="742" cy="46" r="21" fill="#121318" stroke="rgba(255,255,255,.14)"/><circle cx="742" cy="46" r="14" fill="url(#metal)"/><circle cx="742" cy="46" r="5" fill="#15161a"/>

<!-- hanging door sign -->
<g style="transform-origin:880px 0px" class="swing"><g>
<path d="M850 0L842 70M910 0L918 70" stroke="${t.ink3}" stroke-width="1.6"/>
<rect x="812" y="68" width="136" height="116" rx="10" fill="url(#board)" stroke="rgba(255,255,255,.14)" stroke-width="1.4"/>
<rect x="819" y="75" width="122" height="102" rx="6" fill="none" stroke="rgba(255,235,200,.22)" stroke-dasharray="3 4"/>
<circle cx="842" cy="70" r="3.4" fill="${t.chrome}"/><circle cx="918" cy="70" r="3.4" fill="${t.chrome}"/>
<g class="neon"><text x="880" y="122" text-anchor="middle" font-size="34" font-weight="700" letter-spacing="5" fill="${t.amber}" opacity=".35" filter="url(#soft2)">OPEN</text>
<text x="880" y="122" text-anchor="middle" font-size="34" font-weight="700" letter-spacing="5" fill="#ffe2ad">OPEN</text></g>
<text x="880" y="150" text-anchor="middle" class="s" font-size="17" fill="#ece3cc">come again</text>
<text x="880" y="168" text-anchor="middle" font-size="8.5" letter-spacing="3" fill="rgba(236,227,204,.6)">♪ SIDE B ♪</text>
</g></g>

<!-- farewell -->
<g class="fade" style="--l:.2s">
${equalizer(56, 66, 5, t.kicker, { bw: 3, gap: 3, h: 15, seed: 17 })}
<text x="88" y="63" font-size="13" letter-spacing="3" fill="${t.kicker}">END OF SIDE A</text>
<text x="56" y="140" class="s" font-size="58" fill="${t.ink}">Thanks for</text>
<text x="56" y="204" class="s" font-size="58" fill="${t.ink}">stopping by.</text>
</g>
<g class="fade" style="--l:.6s">
<text x="58" y="240" class="s" font-size="21" fill="${t.ink2}">Flip the record, stay a while.</text>
<path d="${wave}" fill="none" stroke="${t.amber}" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
<text x="56" y="316" font-size="10.5" letter-spacing="1.8" fill="${t.ink3}">DRAWN BY HAND IN SVG · NO JAVASCRIPT, NO TRACKERS</text>
</g>
${grainOverlay(W, H, t, dark ? 0.18 : 0.14)}
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="17.5" fill="none" stroke="${t.panelStroke}"/>
</g>`;
  return doc({
    w: W, h: H, t, card: 'none', defs, body,
    title: 'Thanks for stopping by',
    desc: 'Closing artwork: end of Side A. A record turns with the tonearm resting in the run-out groove, a wooden door sign swings gently reading OPEN — come again, and the words "Thanks for stopping by. Flip the record, stay a while."',
  });
}
