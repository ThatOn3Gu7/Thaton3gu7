import { doc, f, esc, grainOverlay } from './lib.mjs';

const GH = 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12';

function ticket({ no, label, sub, icon }) {
  return (t) => {
    const W = 320, H = 130, dark = t.name === 'dark';
    const paper = dark ? '#efe8d4' : '#fffdf6';
    const ink = '#2a2418', ink2 = '#6b5f43';
    const sx = 92; // perforation x
    const shape = `M14 0H${sx - 9}a9 9 0 0 0 18 0H${W - 14}a14 14 0 0 1 14 14V${H / 2 - 9}a9 9 0 0 0 0 18V${H - 14}a14 14 0 0 1 -14 14H${sx + 9}a9 9 0 0 0 -18 0H14a14 14 0 0 1 -14 -14V${H / 2 + 9}a9 9 0 0 0 0 -18V14A14 14 0 0 1 14 0Z`;
    const icons = {
      gh: `<g transform="translate(${sx / 2 - 20} 32) scale(1.67)"><path d="${GH}" fill="${ink}"/></g>`,
      crate: `<g transform="translate(${sx / 2} 62)">${[-18, -9, 0, 9, 18].map((x, i) => `<rect x="${x - 3}" y="${-26 + (i % 2) * 3}" width="6" height="${44 - (i % 2) * 3}" rx="1.5" fill="${['#A97BFF', '#27d3e6', '#89E051', '#f2b25c', '#A97BFF'][i]}" class="float" style="--d:${3 + i * 0.4}s;--l:${-i * 0.5}s"/>`).join('')}<path d="M-26 20H26" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/></g>`,
      q: `<text x="${sx / 2}" y="86" text-anchor="middle" class="s" font-size="70" fill="${ink}">?</text>`,
    };
    const body = `
<defs><linearGradient id="th" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".05"/><stop offset=".3" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity=".05"/></linearGradient><style>@keyframes nudge{from{transform:translateX(0)}to{transform:translateX(7px)}}.nudge{animation:nudge 1.4s ease-in-out infinite alternate}</style></defs>
<path d="${shape}" fill="${t.shadow}" filter="url(#drop)" transform="translate(3 8)" opacity=".7"/>
<path d="${shape}" fill="${paper}" stroke="${dark ? '#b8ab88' : '#dccfae'}"/><path d="${shape}" fill="url(#th)"/>
<path d="M${sx} 14V${H - 14}" stroke="${ink2}" stroke-width="1.4" stroke-dasharray="2 5" stroke-linecap="round" opacity=".6"/>
${icons[icon]}
<text x="${sx + 22}" y="40" font-size="10.5" letter-spacing="3" fill="${ink2}">ADMIT ONE · No. ${no}</text>
<text x="${sx + 22}" y="78" class="s" font-size="31" fill="${ink}">${esc(label)}</text>
<text x="${sx + 22}" y="102" font-size="12.5" fill="${ink2}">${esc(sub)}</text>
<g class="nudge"><path d="M${W - 50} 68h20m-7 -7l7 7l-7 7" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>
${grainOverlay(W, H, t, 0.10)}`;
    return doc({ w: W, h: H, t, card: 'none', body, title: `${label} — ${sub}`, desc: `A paper ticket stub link: ${label}, ${sub}.` });
  };
}

export default function connect() {
  return {
    'link-follow': ticket({ no: '01', label: 'Follow', sub: '@ThatOn3Gu7 on GitHub', icon: 'gh' }),
    'link-repos': ticket({ no: '02', label: 'Browse', sub: 'every public repository', icon: 'crate' }),
    'link-nazo': ticket({ no: '03', label: 'Try Nazo', sub: 'anime quiz for Android', icon: 'q' }),
  };
}
