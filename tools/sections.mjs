import { doc, f, esc } from './lib.mjs';

// ---- 72×72 line-art icons, drawn around (0,0), each with its own little motion ----
const icons = {
  cup: (t) => `
<ellipse cx="0" cy="25" rx="30" ry="6" fill="${t.cream}" stroke="${t.creamDeep}"/>
<path d="M20 -2h6a8 8 0 0 1 0 17h-8" fill="none" stroke="${t.creamDeep}" stroke-width="4" stroke-linecap="round"/>
<path d="M-22 -6H20V9C20 20 11 26 -1 26S-22 20 -22 9Z" fill="${t.cream}" stroke="${t.creamDeep}"/>
<ellipse cx="-1" cy="-6" rx="21" ry="4.5" fill="#4a2b17"/>
<path d="M-12 12C-8 17 4 17 8 12" fill="none" stroke="#b8ab88" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>
<g stroke="${t.amber}" fill="none" stroke-width="2.6" stroke-linecap="round">
<path class="steam" style="--l:0s" d="M-9 -14c-5 -7 5 -11 0 -19"/><path class="steam" style="--l:-1.8s" d="M3 -14c-5 -7 5 -11 0 -19"/><path class="steam" style="--l:-3.6s" d="M14 -14c-5 -7 5 -11 0 -19"/></g>`,
  cassette: (t) => `
<rect x="-34" y="-22" width="68" height="44" rx="6" fill="#1a1d24" stroke="${t.ink3}" stroke-width="1.4"/>
<rect x="-27" y="-17" width="54" height="20" rx="3" fill="${t.cream}"/><rect x="-27" y="-17" width="54" height="6" rx="3" fill="${t.amber}"/>
<path d="M-22 -2h14" stroke="#b8ab88"/>
<rect x="-14" y="2" width="28" height="15" rx="7.5" fill="#0a0b0f"/>
${[-7, 7].map((x) => `<g class="spin" style="transform-origin:${x}px 9.5px;--d:4s"><circle cx="${x}" cy="9.5" r="5" fill="#e8e2d2"/>${[0, 120, 240].map((a) => `<rect x="${x - 0.8}" y="4.6" width="1.6" height="3" fill="#232730" transform="rotate(${a} ${x} 9.5)"/>`).join('')}</g>`).join('')}`,
  vinyl: (t) => `
<g class="spin" style="transform-origin:-4px 4px;--d:6s"><circle cx="-4" cy="4" r="27" fill="${t.vinyl}" stroke="${t.ink3}" stroke-width="1"/><circle cx="-4" cy="4" r="19" fill="none" stroke="rgba(255,255,255,.14)"/><circle cx="-4" cy="4" r="13" fill="none" stroke="rgba(255,255,255,.1)"/><circle cx="-4" cy="4" r="9" fill="${t.cream}"/><circle cx="-4" cy="4" r="1.8" fill="#12141a"/><path d="M-4 -23A27 27 0 0 1 14 -14" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/></g>
<g class="sway" style="transform-origin:28px -26px;--d:5s"><path d="M28 -26L10 -2" stroke="${t.chrome}" stroke-width="3" stroke-linecap="round"/><circle cx="28" cy="-26" r="5" fill="${t.chrome}"/><rect x="5" y="-5" width="9" height="6" rx="1.5" fill="${t.amber}" transform="rotate(-50 9 -2)"/></g>`,
  headphones: (t) => `
<path d="M-27 8V-2a27 27 0 0 1 54 0V8" fill="none" stroke="${t.ink2}" stroke-width="4.5" stroke-linecap="round"/>
<rect x="-35" y="2" width="13" height="26" rx="6" fill="${t.amber}"/><rect x="22" y="2" width="13" height="26" rx="6" fill="${t.amber}"/>
<rect x="-35" y="2" width="6" height="26" rx="3" fill="#000" opacity=".14"/>
<g fill="none" stroke="${t.kicker}" stroke-width="2.2" stroke-linecap="round"><path class="blink" style="--d:2.4s" d="M-8 6q8 -8 16 0"/><path class="blink" style="--d:2.4s;animation-delay:.5s" d="M-14 -3q14 -14 28 0"/></g>`,
  reel: (t) => `
<g class="spin" style="transform-origin:0px 0px;--d:7s"><circle r="29" fill="${t.cream}" stroke="${t.creamDeep}" stroke-width="1.6"/>
${[0, 120, 240].map((a) => `<circle cx="0" cy="-16" r="8.5" fill="${t.page}" stroke="${t.creamDeep}" transform="rotate(${a})"/>`).join('')}
<circle r="6" fill="#232730"/><circle r="2" fill="${t.cream}"/></g>
<path d="M-29 8Q-34 28 -12 30" fill="none" stroke="#5a3a22" stroke-width="2.4" stroke-linecap="round"/>`,
  bell: (t) => `
<path d="M-26 16a26 26 0 0 1 52 0Z" fill="${t.chrome}" stroke="${t.ink3}"/>
<path d="M-18 6a18 18 0 0 1 12 -12" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>
<rect x="-32" y="16" width="64" height="7" rx="3.5" fill="${t.wood1}"/>
<rect x="-2" y="-14" width="4" height="8" fill="${t.ink3}"/><circle cx="0" cy="-16" r="4.4" fill="${t.amber}"/>
<g stroke="${t.amber}" stroke-width="2.4" stroke-linecap="round"><path class="blink" style="--d:1.8s" d="M-34 -8l-6 -4M-36 0h-7M34 -8l6 -4M36 0h7"/></g>`,
};

function header({ file, icon, no, kicker, title, side, desc }) {
  return {
    [file]: (t) => {
      const W = 1000, H = 120;
      // scrolling waveform (period 48) with tapered ends
      let d = '';
      for (let x = 600 - 48; x <= 984 + 48; x += 2) {
        const a = 9 * Math.sin(((x - 600) / 48) * Math.PI * 2) * (0.55 + 0.45 * Math.sin(((x - 600) / 90) * Math.PI * 2 + 1));
        d += `${d ? 'L' : 'M'}${x} ${f(a)}`;
      }
      const defs = `
<linearGradient id="wf" x1="600" y1="0" x2="984" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".25" stop-color="#fff"/><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="wfm"><rect x="560" y="0" width="440" height="${H}" fill="url(#wf)"/></mask>
<linearGradient id="glint" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t.amber}" stop-opacity="0"/><stop offset=".5" stop-color="${t.amber}"/><stop offset="1" stop-color="${t.amber}" stop-opacity="0"/></linearGradient>
<style>@keyframes scroll{to{transform:translateX(-48px)}}@keyframes glint{from{transform:translateX(-160px)}to{transform:translateX(700px)}}.scroll{animation:scroll 2.4s linear infinite}.glint{animation:glint 7s ease-in-out infinite}</style>`;
      const body = `
<g class="fade" style="--l:.05s"><g transform="translate(54 58)"><circle r="44" fill="rgb(${t.amberRaw})" opacity="${t.name === 'dark' ? 0.09 : 0.14}"/>${icons[icon](t)}</g></g>
<g class="fade" style="--l:.15s">
<text x="124" y="42" font-size="13" letter-spacing="3" fill="${t.kicker}">${esc(kicker)}</text>
<text x="122" y="90" class="s" font-size="44" fill="${t.ink}">${esc(title)}</text>
</g>
<text x="984" y="38" font-size="11.5" letter-spacing="2.4" fill="${t.ink3}" text-anchor="end">${esc(side)}</text>
<g mask="url(#wfm)" transform="translate(0 66)"><g class="scroll"><path d="${d}" fill="none" stroke="${t.ink3}" stroke-width="1.4" stroke-linejoin="round" opacity=".75"/></g></g>
<path d="M124 108H984" stroke="${t.rule}" stroke-width="1"/>
<path d="M124 108H984" stroke="${t.rule}" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round" opacity=".55" transform="translate(0 6)"/>
<rect class="glint" x="124" y="106.5" width="160" height="3" rx="1.5" fill="url(#glint)"/>`;
      return doc({ w: W, h: H, t, card: 'none', defs, body, title: `${kicker} — ${title}`, desc });
    },
  };
}

export default function sections() {
  return {
    ...header({ file: 'sec-about', icon: 'cup', no: '01', kicker: '01 · ABOUT', title: 'Liner notes', side: 'TRACK 01 / 06', desc: 'Section heading with an animated coffee cup: About — Liner notes.' }),
    ...header({ file: 'sec-stack', icon: 'cassette', no: '02', kicker: '02 · TECH STACK', title: 'The mixtape', side: 'TRACK 02 / 06', desc: 'Section heading with a cassette whose reels turn: Tech stack — The mixtape.' }),
    ...header({ file: 'sec-projects', icon: 'vinyl', no: '03', kicker: '03 · PROJECTS', title: 'Selected tracks', side: 'TRACK 03 / 06', desc: 'Section heading with a spinning record and tonearm: Projects — Selected tracks.' }),
    ...header({ file: 'sec-stats', icon: 'headphones', no: '04', kicker: '04 · GITHUB STATS', title: 'The record', side: 'TRACK 04 / 06', desc: 'Section heading with pulsing headphones: GitHub stats — The record.' }),
    ...header({ file: 'sec-activity', icon: 'reel', no: '05', kicker: '05 · CONTRIBUTION ACTIVITY', title: 'Tape counter', side: 'TRACK 05 / 06', desc: 'Section heading with a turning tape reel: Contribution activity — Tape counter.' }),
    ...header({ file: 'sec-connect', icon: 'bell', no: '06', kicker: '06 · LINKS', title: 'At the counter', side: 'TRACK 06 / 06', desc: 'Section heading with a ringing service bell: Links — At the counter.' }),
  };
}
