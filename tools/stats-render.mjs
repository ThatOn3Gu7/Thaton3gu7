// Renders fresh numbers into assets/github-stats-{dark,light}.svg WITHOUT
// regenerating the artwork.
//
// The committed SVG is its own template. Its lines are classified into
//   * static lines  — platter, grooves, sheen, label, defs, filters, gradients,
//                     CSS animations, headings, icons … copied byte-for-byte
//   * dynamic slots — only the parts that display GitHub data
// and only the slots are rewritten. validateSvg() re-classifies the output and
// proves every static line is still byte-identical to the template.
//
// Geometry and typography constants below were measured from the hand-made
// artwork (see tools/test-stats.mjs: rendering the artwork's own data
// reproduces it exactly, except the per-day groove micro-texture).
import { rng } from './lib.mjs';
import { fmtDate, fmtInt, plural } from './stats-model.mjs';

const f = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const len = (s) => Array.from(String(s)).length;

// Per-theme ink used by the regenerated slots (identical to the artwork's).
export const PALETTES = {
  dark: {
    page: '#0d1117', ink: '#e6edf3', ink2: '#9198a1', ink3: '#6e7681', rule: '#3d444d',
    kicker: '#56e39f', leader: '#6e7681', marker: '#ffffff',
  },
  light: {
    page: '#ffffff', ink: '#1f2328', ink2: '#59636e', ink3: '#848d97', rule: '#c7ced6',
    kicker: '#1a7f4b', leader: '#6e7781', marker: '#ffffff',
  },
};

export function detectTheme(svg) {
  const m = svg.match(/<rect x="0" y="0" width="1000" height="640" rx="18" fill="(#[0-9a-f]+)"\/>/i);
  if (!m) throw new Error('template: background rect not found');
  for (const k of Object.keys(PALETTES)) if (PALETTES[k].page === m[1].toLowerCase()) return k;
  throw new Error(`template: unknown background ${m[1]}`);
}

// ------------------------------------------------------------------ geometry

const CX = 276, CY = 296, R0 = 226, R1 = 94;     // spiral: outer edge → needle
const SUB = 6;                                   // segments per day
const PIVOT = [532, 66], HEAD_LEN = 34, HEAD_OFFSET = 24.1; // tonearm
const RING_R = 75, RING_GAP = 1;                 // language ring on the label

const daysInMonth = (iso) => { const [y, m] = iso.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };

/** One turn per calendar month; each month starts at 12 o'clock. */
export function spiral(days) {
  const info = days.map((d) => ({ n: daysInMonth(d.date), dom: +d.date.slice(8, 10) }));
  const cum = [0];
  for (let i = 0; i < info.length; i++) cum.push(cum[i] + 1 / info[i].n);
  const turns = cum[info.length];
  const pitch = Math.abs(turns - 12) < 1e-9 ? (R0 - R1) / 12 : (R0 - R1) / turns;
  const at = (i, frac, off) => {
    const { n, dom } = info[i];
    const a = -Math.PI / 2 + ((dom - 1) + frac) / n * 2 * Math.PI;
    const r = R0 - pitch * (cum[i] + frac / n) + (off || 0);
    return [CX + Math.cos(a) * r, CY + Math.sin(a) * r];
  };
  return { at };
}

/**
 * Groove wobble for an active day: radial, alternating in/out, amplitude grows
 * with log(count). The micro-texture is seeded by the date, so a given day keeps
 * its exact shape as the window slides (stable output, no noise in diffs).
 */
export function wobble(date, count) {
  const r = rng(+date.replace(/-/g, ''));
  const phi = Math.PI / 4 + Math.floor(r() * 4) * Math.PI / 2;
  const sigma = r() < 0.5 ? -1 : 1;
  const mean = Math.min(4.2, 0.243 + 0.73 * Math.log(1 + count));
  const out = [0];
  for (let j = 1; j < SUB; j++) {
    const m = mean * (1 + 0.3 * Math.cos(j * Math.PI / 2 - phi) + 0.1 * sigma * (j % 2 ? -1 : 1));
    out.push((j % 2 ? 1 : -1) * m);
  }
  out.push(0);
  return out;
}

const pt = (p) => `${f(p[0])} ${f(p[1])}`;

export function groovePaths(days) {
  const S = spiral(days);
  const paths = ['', '', '', '', ''];
  days.forEach((d, i) => {
    const w = d.level ? wobble(d.date, d.count) : null;
    let s = '';
    for (let j = 0; j <= SUB; j++) s += (j ? 'L' : 'M') + pt(S.at(i, j / SUB, w ? w[j] : 0));
    paths[d.level] += s;
  });
  return paths;
}

export function needle(days) {
  const S = spiral(days);
  const tip = S.at(days.length - 1, 0.5);
  const th = Math.atan2(PIVOT[1] - tip[1], PIVOT[0] - tip[0]) + HEAD_OFFSET * Math.PI / 180;
  const elbow = [tip[0] + HEAD_LEN * Math.cos(th), tip[1] + HEAD_LEN * Math.sin(th)];
  return { tip: [f(tip[0]), f(tip[1])], elbow: [f(elbow[0]), f(elbow[1])] };
}

function ringArcs(langs) {
  const out = [];
  let acc = 0;
  for (const l of langs) {
    const a0 = -90 + acc * 360 + RING_GAP, a1 = -90 + (acc + l.share) * 360 - RING_GAP;
    acc += l.share;
    if (a1 - a0 <= 0.05) continue; // too small to draw
    const p = (a) => [CX + Math.cos(a * Math.PI / 180) * RING_R, CY + Math.sin(a * Math.PI / 180) * RING_R];
    out.push(`<path d="M${pt(p(a0))}A${RING_R} ${RING_R} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(p(a1))}" stroke="${l.color}"/>`);
  }
  return out;
}

// ------------------------------------------------------------- slot content

const MONO_ATTR = "ui-monospace, &apos;SF Mono&apos;, &apos;JetBrains Mono&apos;, Menlo, Consolas, &apos;DejaVu Sans Mono&apos;, monospace";
const DOTS = 'stroke-width="1.6" stroke-dasharray="0.1 5.4" stroke-linecap="round"';

function statRows(m, P) {
  const rows = [
    ['current streak', m.currentStreak, plural(m.currentStreak, 'day', 'days')],
    ['longest streak', m.longestStreak, plural(m.longestStreak, 'day', 'days')],
    ['days with activity', m.activeDays, `of ${m.nDays}`],
    ['commits authored', m.commitsAuthored, null],
    ['stars earned', m.stars, null],
    ['followers', m.followers, null],
  ];
  const out = [];
  rows.forEach(([label, value, unit], k) => {
    const y = 226 + 26 * k, v = fmtInt(value);
    const x1 = 590 + 8.6 * len(label) + 10;
    const x2 = 975 - (11.6 * len(v) + (unit ? 8 + 7.6 * len(unit) : 0) + 10);
    out.push(`<text x="590" y="${y}" font-size="14" fill="${P.ink2}">${esc(label)}</text>`);
    out.push(`<line x1="${f(x1)}" y1="${y - 4}" x2="${f(x2)}" y2="${y - 4}" stroke="${P.rule}" ${DOTS}/>`);
    out.push(`<text class="s" x="975" y="${y + 1}" font-size="23" font-style="italic" fill="${P.ink}" text-anchor="end">${v}` +
      (unit ? `<tspan font-family="${MONO_ATTR}" font-style="normal" font-size="12" fill="${P.ink2}" dx="7">${esc(unit)}</tspan>` : '') + '</text>');
  });
  return out;
}

const TRACK_LIMIT_Y = 620;
export function trackLayout(tracks) {
  const a = tracks.active.slice(), b = tracks.archived.slice();
  const lastY = () => {
    let y = 446 + 21 * (a.length - 1);
    if (b.length) y = (a.length ? y + 22 : 427 + 19) + 19 + 21 * (b.length - 1);
    return y;
  };
  while ((a.length || b.length) && lastY() > TRACK_LIMIT_Y) (b.length >= a.length ? b : a).pop();
  return { active: a, archived: b, hidden: tracks.active.length + tracks.archived.length - a.length - b.length };
}

function trackRows(m, P) {
  const L = trackLayout(m.tracks), out = [];
  const row = (t, code, y, archived) => {
    const name = t.isReadme ? `${t.name} (this README)` : t.name;
    const color = t.isReadme || !t.color ? P.rule : t.color;
    const commits = fmtInt(t.commits);
    const x1 = 642 + 8.5 * len(name) + 8;
    const x2 = len(commits) <= 3 ? 909 : 935 - 8.5 * len(commits) - 6;
    const dim = archived ? P.ink2 : P.ink;
    out.push(`<text x="590" y="${y}" font-size="12" fill="${P.ink2}">${code}</text>`);
    out.push(`<circle cx="628" cy="${y - 4.5}" r="4.5" fill="${color}"${archived ? ' opacity=".7"' : ''}/>`);
    out.push(`<text x="642" y="${y}" font-size="14" fill="${dim}">${esc(name)}</text>`);
    if (x2 - x1 > 6) out.push(`<line x1="${f(x1)}" y1="${y - 4}" x2="${f(x2)}" y2="${y - 4}" stroke="${P.rule}" ${DOTS}/>`);
    out.push(`<text x="935" y="${y}" font-size="14" fill="${dim}" text-anchor="end">${commits}</text>`);
    out.push(`<text x="975" y="${y}" font-size="14" fill="${!archived && t.stars > 0 ? P.ink : P.ink2}" text-anchor="end">${fmtInt(t.stars)}</text>`);
  };
  let y = 446;
  L.active.forEach((t, k) => { y = 446 + 21 * k; row(t, `A${k + 1}`, y, false); });
  if (L.archived.length) {
    const hy = L.active.length ? y + 22 : 446;
    out.push(`<text x="590" y="${hy}" font-size="11" letter-spacing="2" fill="${P.ink2}">SIDE B · ARCHIVED</text>`);
    L.archived.forEach((t, k) => row(t, `B${k + 1}`, hy + 19 + 21 * k, true));
  }
  return out;
}

function legend(m, P) {
  const out = [];
  let cx = 26.5;
  for (const l of m.languages) {
    const label = `${l.label} ${Math.round(l.share * 100)}%`;
    out.push(`<circle cx="${f(cx)}" cy="606" r="4.5" fill="${l.color}"/>`);
    out.push(`<text x="${f(cx + 9.5)}" y="610" font-size="12.5" fill="${P.ink}">${esc(label)}</text>`);
    cx = cx + 9.5 + 7.6 * len(label) + 14 + 4.5;
  }
  return out;
}

// Boxes the start-date label must not overlap (left labels, stats column, tonearm pivot, footer).
function startLabel(p, text, avoid) {
  const w = 7.2 * len(text);
  const cands = [];
  const prefH = p[0] >= CX ? [1, -1] : [-1, 1], prefV = p[1] <= CY ? [-1, 1] : [1, -1];
  for (const v of prefV) for (const h of prefH) cands.push([h, v]);
  const box = (h, v) => {
    const tx = p[0] + 18 * h, ty = v < 0 ? p[1] - 28 : p[1] + 38;
    return { h, v, tx, ty, x0: h > 0 ? tx : tx - w, x1: h > 0 ? tx + w : tx, y0: ty - 10, y1: ty + 2 };
  };
  const hit = (b) => b.x0 < 6 || b.x1 > 994 || b.y0 < 4 || avoid.some((a) => b.x0 < a[2] && b.x1 > a[0] && b.y0 < a[3] && b.y1 > a[1]);
  for (const [h, v] of cands) { const b = box(h, v); if (!hit(b)) return b; }
  return box(1, -1);
}

function annotations(m, S, P) {
  const out = [], avoid = [[580, 40, 1000, 640], [512, 46, 552, 86], [0, 552, 1000, 640]];
  const leaderX = (title) => 22 + 6.8 * len(title) + 23.6;
  const marker = (p) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="3.2" fill="none" stroke="${P.marker}" stroke-width="1.2"/>`;
  const label = (y, title, sub, p) => {
    const lx = leaderX(title);
    avoid.push([16, y - 16, Math.max(lx, 22 + 7.2 * len(sub)), y + 22]);
    return `<text class="s" x="22" y="${y}" font-size="17" font-style="italic" fill="${P.ink}">${esc(title)}</text>` +
      `<text x="22" y="${y + 18}" font-size="12" fill="${P.ink2}">${esc(sub)}</text>` +
      `<path d="M${f(lx)} ${y - 5}L${pt(p)}" stroke="${P.leader}" stroke-width="1" fill="none" stroke-dasharray="2 3"/>` + marker(p);
  };
  if (m.silence) {
    const s = m.silence, mid = s.startIndex + Math.floor(s.length / 2);
    const range = s.start === s.end ? fmtDate(s.start) : `${fmtDate(s.start)} → ${fmtDate(s.end)}`;
    out.push(label(66, `${s.length} ${plural(s.length, 'day', 'days')} of silence`, range, S.at(mid, 0.5)));
  }
  if (m.peak) {
    out.push(label(510, `peak · ${fmtDate(m.peak.date)}`, `${fmtInt(m.peak.count)} ${plural(m.peak.count, 'contribution', 'contributions')}`, S.at(m.peak.index, 0.5)));
  }
  const p0 = S.at(0, 0).map(f), text = `▸ ${fmtDate(m.start, true)}`;
  const b = startLabel(p0, text, avoid);
  out.push(marker(p0) +
    `<path d="M${f(p0[0])} ${f(p0[1] + 4 * b.v)}L${f(p0[0] + 14 * b.h)} ${f(p0[1] + 26 * b.v)}" stroke="${P.leader}" stroke-width="1" stroke-dasharray="2 3" fill="none"/>` +
    `<text x="${f(b.tx)}" y="${f(b.ty)}" font-size="12" fill="${P.ink2}" text-anchor="${b.h > 0 ? 'start' : 'end'}">${esc(text)}</text>`);
  return out;
}

// ---------------------------------------------------------- classification

// Single-line slots: [name, test(line)].
const LINE_SLOTS = [
  ['desc', (l) => l.startsWith('<desc id="d">')],
  ['pingOrigin', (l) => l.startsWith('.ping{transform-origin:')],
  ['edgeLegend', (l) => l.startsWith('<text x="22" y="566" ')],
  ['pressed', (l) => l.startsWith('<text x="22" y="632" ')],
  ['total', (l) => / font-size="88" /.test(l)],
  ['trackHeader', (l) => l.startsWith('<text x="590" y="408" ')],
];
// Block slots: lines strictly between an opening anchor and a closing anchor.
const BLOCKS = [
  ['groove', (l) => l === '<g fill="none" stroke-linecap="round" stroke-linejoin="round">', (l) => l === '</g>'],
  ['ring', (l) => l === '<g fill="none" stroke-width="13">', (l) => l === '</g>'],
  ['annotations', (l) => /^<circle cx="276" cy="296" r="4\.6" /.test(l), (l) => l === '<g>'],
  ['needle', (l) => l === '<g>', (l) => l === '</g>'],
  ['legend', (l) => l.startsWith('<text x="22" y="584" '), (l) => l.startsWith('<text x="22" y="632" ')],
  ['statRows', (l) => l.includes('>contributions on the record</text>'), (l) => l.startsWith('<text x="590" y="408" ')],
  ['trackRows', (l) => l.startsWith('<polygon points="970 417.5 '), (l) => l === '</svg>'],
];

/**
 * Split an SVG into { lines, kinds } where kinds[i] is 'static' or a slot name.
 * Throws unless every slot is found exactly once.
 */
export function classify(svg) {
  const lines = svg.split('\n'), kinds = lines.map(() => 'static');
  const seen = {};
  lines.forEach((l, i) => {
    for (const [name, test] of LINE_SLOTS) if (test(l)) { kinds[i] = name; seen[name] = (seen[name] || 0) + 1; }
  });
  for (const [name, open, close] of BLOCKS) {
    let found = 0;
    for (let i = 0; i < lines.length; i++) {
      if (kinds[i] !== 'static' || !open(lines[i])) continue;
      let j = i + 1;
      while (j < lines.length && !close(lines[j])) j++;
      if (j >= lines.length) throw new Error(`template: block "${name}" is not closed`);
      for (let k = i + 1; k < j; k++) {
        if (kinds[k] !== 'static') throw new Error(`template: block "${name}" overlaps slot "${kinds[k]}"`);
        kinds[k] = name;
      }
      found++;
      i = j;
    }
    seen[name] = found;
  }
  for (const [name] of LINE_SLOTS.concat(BLOCKS)) {
    if (seen[name] !== 1) throw new Error(`template: slot "${name}" found ${seen[name] || 0} times, expected exactly 1`);
  }
  return { lines, kinds };
}

/** The template's static skeleton: static lines plus a placeholder per slot run. */
export function skeleton(svg) {
  const { lines, kinds } = classify(svg);
  const out = [];
  lines.forEach((l, i) => {
    if (kinds[i] === 'static') out.push(l);
    else if (i === 0 || kinds[i - 1] !== kinds[i]) out.push(`@@${kinds[i]}@@`);
  });
  return out;
}

// ------------------------------------------------------------------ render

/** Render `model` into `template` (one theme). Returns the new SVG string. */
export function render(template, model) {
  const theme = detectTheme(template), P = PALETTES[theme];
  const { lines, kinds } = classify(template);
  const S = spiral(model.days);
  const nd = needle(model.days);
  const grooves = groovePaths(model.days);

  const slot = {
    desc: (l) => {
      const mm = l.match(/^(<desc id="d">.*? has ).*?\.( The spiral groove.*)$/);
      if (!mm) throw new Error('template: unexpected <desc> wording');
      return [mm[1] +
        `${fmtInt(model.total)} ${plural(model.total, 'contribution', 'contributions')} in the last ${model.nDays} days, ` +
        `a current streak of ${model.currentStreak} ${plural(model.currentStreak, 'day', 'days')} and a longest streak of ` +
        `${model.longestStreak} ${plural(model.longestStreak, 'day', 'days')}, ${fmtInt(model.stars)} ${plural(model.stars, 'star', 'stars')}, ` +
        `${fmtInt(model.followers)} ${plural(model.followers, 'follower', 'followers')} and ${fmtInt(model.publicRepos)} ` +
        `public ${plural(model.publicRepos, 'repository', 'repositories')}.` + mm[2]];
    },
    pingOrigin: (l) => [l.replace(/transform-origin:[^;]*;/, `transform-origin:${nd.tip[0]}px ${nd.tip[1]}px;`)],
    edgeLegend: (l) => [l.replace(/outer edge .*? →/, `outer edge ${fmtDate(model.start, true)} →`)],
    pressed: (l) => [l.replace(/>pressed .*? · /, `>pressed ${fmtDate(model.today, true)} · `)],
    total: (l) => [l.replace(/>[^<]*<\/text>$/, `>${fmtInt(model.total)}</text>`)],
    trackHeader: (l) => [l.replace(/>TRACKLIST · .*?<\/text>$/,
      `>TRACKLIST · ${fmtInt(model.publicRepos)} PUBLIC ${plural(model.publicRepos, 'REPO', 'REPOS')}</text>`)],
    groove: (ls) => {
      if (ls.length !== 5) throw new Error(`template: groove block has ${ls.length} paths, expected 5`);
      return ls.map((l, k) => {
        if (!/^<path d="[^"]*" stroke="#[0-9a-f]{6}" stroke-width="[\d.]+"\/>$/i.test(l)) throw new Error('template: unexpected groove path');
        return l.replace(/ d="[^"]*"/, ` d="${grooves[k]}"`);
      });
    },
    ring: () => ringArcs(model.languages),
    annotations: () => annotations(model, S, P),
    needle: (ls) => ls.map((l) => l
      .replace(/d="M532 66L[\d.]+ [\d.]+"/, `d="M532 66L${nd.elbow[0]} ${nd.elbow[1]}"`)
      .replace(/d="M(?!532 66)[\d.]+ [\d.]+L[\d.]+ [\d.]+"/, `d="M${nd.elbow[0]} ${nd.elbow[1]}L${nd.tip[0]} ${nd.tip[1]}"`)
      .replace(/cx="(?!532")[\d.]+" cy="[\d.]+"/g, `cx="${nd.tip[0]}" cy="${nd.tip[1]}"`)),
    legend: () => legend(model, P),
    statRows: () => statRows(model, P),
    trackRows: () => trackRows(model, P),
  };

  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const k = kinds[i];
    if (k === 'static') { out.push(lines[i]); continue; }
    if (LINE_SLOTS.some((s) => s[0] === k)) { out.push.apply(out, slot[k](lines[i])); continue; }
    let j = i;
    while (j + 1 < lines.length && kinds[j + 1] === k) j++;
    out.push.apply(out, slot[k](lines.slice(i, j + 1)));
    i = j;
  }
  return out.join('\n');
}

// -------------------------------------------------------------- validation

/** Minimal XML well-formedness check (tags, nesting, attributes, entities). */
export function checkXml(svg) {
  const stack = [];
  const entity = /&(?:amp|lt|gt|apos|quot|#\d+|#x[0-9a-f]+);/gi;
  const textOk = (t) => !/[<]/.test(t) && !/&/.test(t.replace(entity, ''));
  let i = 0;
  while (i < svg.length) {
    const lt = svg.indexOf('<', i);
    const text = lt < 0 ? svg.slice(i) : svg.slice(i, lt);
    if (!textOk(text)) throw new Error(`XML: bad character data near offset ${i}`);
    if (lt < 0) break;
    if (svg.startsWith('<!--', lt)) { const e = svg.indexOf('-->', lt); if (e < 0) throw new Error('XML: open comment'); i = e + 3; continue; }
    if (svg.startsWith('<?', lt)) { const e = svg.indexOf('?>', lt); if (e < 0) throw new Error('XML: open PI'); i = e + 2; continue; }
    const gt = svg.indexOf('>', lt);
    if (gt < 0) throw new Error('XML: unterminated tag');
    const tag = svg.slice(lt + 1, gt);
    if (tag[0] === '/') {
      const name = tag.slice(1).trim();
      if (stack.pop() !== name) throw new Error(`XML: unexpected </${name}> at offset ${lt}`);
    } else {
      const self = tag.endsWith('/');
      const m = (self ? tag.slice(0, -1) : tag).match(/^([A-Za-z][\w:.-]*)((?:\s+[A-Za-z_:][\w:.-]*="[^"<]*")*)\s*$/);
      if (!m) throw new Error(`XML: malformed tag <${tag.slice(0, 60)}> at offset ${lt}`);
      const names = (m[2].match(/[A-Za-z_:][\w:.-]*(?==")/g) || []);
      if (new Set(names).size !== names.length) throw new Error(`XML: duplicate attribute in <${m[1]}>`);
      if (!textOk(m[2].replace(/="([^"]*)"/g, (s, v) => v))) throw new Error(`XML: bad attribute value in <${m[1]}>`);
      if (!self) stack.push(m[1]);
    }
    i = gt + 1;
  }
  if (stack.length) throw new Error(`XML: unclosed <${stack.join('>, <')}>`);
  if (!/^<svg[\s>]/.test(svg)) throw new Error('XML: root is not <svg>');
}

/** Color-agnostic content of every dynamic slot (dark and light must match). */
export function dynamicContent(svg) {
  const { lines, kinds } = classify(svg);
  return lines.filter((l, i) => kinds[i] !== 'static')
    .map((l) => l.replace(/ (fill|stroke)="[^"]*"/g, ' $1="*"'));
}

/** Pull the displayed numbers back out of an SVG (for guards, logs and tests). */
export function readFacts(svg) {
  const num = (re) => { const m = svg.match(re); return m ? +m[1].replace(/,/g, '') : null; };
  return {
    total: num(/font-size="88"[^>]*>([\d,]+)<\/text>/),
    publicRepos: num(/>TRACKLIST · ([\d,]+) PUBLIC/),
    commitsAuthored: num(/>commits authored<\/text>\n<line [^\n]*\n<text class="s" [^>]*>([\d,]+)</),
    pressed: (svg.match(/>pressed (\w+ \d+, \d+) · /) || [])[1] || null,
  };
}

/**
 * Validate a rendered SVG against its template and the model. Throws with a list
 * of every problem found.
 */
export function validateSvg(svg, template, model) {
  const errs = [];
  try { checkXml(svg); } catch (e) { errs.push(e.message); }
  if (/NaN|undefined|Infinity|\[object /.test(svg)) errs.push('output contains NaN/undefined/Infinity');
  if (svg.split('\n')[0] !== template.split('\n')[0]) errs.push('root <svg> element changed (dimensions/viewBox)');
  let sk;
  try { sk = skeleton(svg); } catch (e) { errs.push(e.message); }
  if (sk) {
    const tk = skeleton(template);
    if (sk.length !== tk.length) errs.push(`static skeleton length changed (${tk.length} → ${sk.length})`);
    else sk.forEach((l, i) => { if (l !== tk[i] && errs.length < 20) errs.push(`static line changed: ${tk[i].slice(0, 80)}`); });
  }
  // Groove: 365 day-segments of exactly 7 points, all inside the record.
  const g = svg.match(/<g fill="none" stroke-linecap="round" stroke-linejoin="round">\n([\s\S]*?)\n<\/g>/);
  if (!g) errs.push('groove block missing');
  else {
    const ds = g[1].split('\n').map((l) => (l.match(/ d="([^"]*)"/) || [])[1]);
    const segs = ds.map((d) => (d ? d.split('M').filter(Boolean) : []));
    const total = segs.reduce((a, s) => a + s.length, 0);
    if (total !== model.nDays) errs.push(`groove has ${total} day segments, expected ${model.nDays}`);
    if (segs.slice(1).reduce((a, s) => a + s.length, 0) !== model.activeDays) errs.push('groove active segments ≠ active days');
    for (const s of [].concat.apply([], segs)) {
      const p = s.split('L');
      if (p.length !== SUB + 1) { errs.push('groove segment without 7 points'); break; }
      if (p.some((q) => { const [x, y] = q.split(' ').map(Number); return !(Math.hypot(x - CX, y - CY) < 238); })) { errs.push('groove point outside the record'); break; }
    }
  }
  const facts = readFacts(svg);
  if (facts.total !== model.total) errs.push(`displayed total ${facts.total} ≠ model ${model.total}`);
  if (facts.publicRepos !== model.publicRepos) errs.push(`displayed repo count ${facts.publicRepos} ≠ model ${model.publicRepos}`);
  if (facts.pressed !== fmtDate(model.today, true)) errs.push(`pressed date ${facts.pressed} ≠ ${fmtDate(model.today, true)}`);
  for (const [label, v] of [['current streak', model.currentStreak], ['longest streak', model.longestStreak],
    ['days with activity', model.activeDays], ['commits authored', model.commitsAuthored],
    ['stars earned', model.stars], ['followers', model.followers]]) {
    const re = new RegExp(`>${label}</text>\\n<line [^\\n]*\\n<text class="s" [^>]*>([\\d,]+)<`);
    const m = svg.match(re);
    if (!m || +m[1].replace(/,/g, '') !== v) errs.push(`row "${label}" shows ${m ? m[1] : 'nothing'}, expected ${v}`);
  }
  if (errs.length) throw new Error('generated SVG rejected:\n  - ' + errs.join('\n  - '));
}
