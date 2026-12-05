// Tests for the stats updater. Run: node tools/test-stats.mjs
// No network, no dependencies. Exits non-zero on the first failing test.
import assert from 'node:assert';
import { mkdtempSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  addDays, windowFor, todayUTC, fmtDate, fmtInt, levelThresholds, currentStreak, longestStreak,
  longestSilence, buildModel,
} from './stats-model.mjs';
import { fetchSnapshot, graphql } from './stats-api.mjs';
import { render, validateSvg, classify, skeleton, dynamicContent, wobble, checkXml, trackLayout } from './stats-render.mjs';
import { main, ALLOWED } from './update-stats.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FIX = join(ROOT, 'tools', 'fixtures');
const read = (p) => readFileSync(p, 'utf8');
const SNAP = JSON.parse(read(join(FIX, 'stats-snapshot-2026-12-02.json')));
const ORIG = { dark: read(join(FIX, 'github-stats-dark.original.svg')), light: read(join(FIX, 'github-stats-light.original.svg')) };
const clone = (o) => JSON.parse(JSON.stringify(o));
const quiet = { log() {} };

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

/** Calendar of `n` days ending `today` from a count function. */
function calendar(today, counts) {
  const n = counts.length, days = [];
  for (let i = 0; i < n; i++) days.push({ date: addDays(today, i - n + 1), count: counts[i] });
  return days;
}
function snapshotWith(counts, today, extra) {
  const s = clone(SNAP);
  s.calendar.days = calendar(today, counts);
  s.calendar.totalContributions = counts.reduce((a, b) => a + b, 0);
  s.window = windowFor(today);
  return Object.assign(s, extra || {});
}
const zeros = (n) => Array.from({ length: n }, () => 0);

// ------------------------------------------------------------ dates & streaks

test('window is the last 365 UTC days, inclusive of today', () => {
  assert.deepStrictEqual(windowFor('2026-12-02'), { start: '2025-12-03', end: '2026-12-02', from: '2025-12-03T00:00:00Z', to: '2026-12-02T23:59:59Z' });
  assert.strictEqual(windowFor('2028-03-01').start, '2027-03-03'); // spans Feb 29, 2028
  assert.strictEqual(addDays('2028-02-28', 1), '2028-02-29');
  assert.strictEqual(addDays('2026-12-31', 1), '2027-01-01');
});

test('"today" is the UTC date regardless of local timezone (calendar is UTC)', () => {
  assert.strictEqual(todayUTC(new Date('2026-12-02T23:59:59Z')), '2026-12-02');
  assert.strictEqual(todayUTC(new Date('2026-12-03T00:00:00Z')), '2026-12-03');
  // 05:00 in Nepal (UTC+05:45) on Dec 3 is still Dec 2 in UTC.
  assert.strictEqual(todayUTC(new Date('2026-12-03T05:00:00+05:45')), '2026-12-02');
});

test('current streak: an empty today does not break it, an active today extends it', () => {
  const d = (counts) => calendar('2026-12-02', counts);
  assert.strictEqual(currentStreak(d([0, 1, 2, 3, 0])), 3);   // today empty → count from yesterday
  assert.strictEqual(currentStreak(d([0, 1, 2, 3, 4])), 4);   // today active → included
  assert.strictEqual(currentStreak(d([1, 1, 0, 0])), 0);      // yesterday empty → broken
  assert.strictEqual(currentStreak(d([0, 0, 0])), 0);
  assert.strictEqual(currentStreak(d([5, 5, 5])), 3);         // whole window
});

test('longest streak and longest silence', () => {
  const days = calendar('2026-12-02', [1, 1, 0, 1, 1, 1, 0, 0, 0, 2, 0]);
  assert.deepStrictEqual(longestStreak(days), { length: 3, start: '2026-11-25', end: '2026-11-27' });
  const s = longestSilence(days);
  assert.strictEqual(s.length, 3);
  assert.strictEqual(s.start, '2026-11-28');
  // today (in progress) never counts as silence
  assert.strictEqual(longestSilence(calendar('2026-12-02', [1, 0, 0, 0, 0])).length, 3);
  assert.strictEqual(longestSilence(calendar('2026-12-02', [1, 1, 0])), null);
});

test('activity levels are quartiles of non-zero days (the artwork\'s interpretation)', () => {
  assert.deepStrictEqual(levelThresholds([0, 0, 1, 2, 3, 4, 5, 6, 7, 8]), [2, 4, 6]);
  assert.deepStrictEqual(levelThresholds([0, 0]), [0, 0, 0]);
  const m = buildModel(SNAP, '2026-12-02');
  assert.deepStrictEqual(m.thresholds, [2, 5, 11]);
  assert.deepStrictEqual([1, 2, 3, 4].map((l) => m.days.filter((d) => d.level === l).length), [48, 44, 47, 39]);
});

test('formatting', () => {
  assert.strictEqual(fmtInt(1464), '1,464');
  assert.strictEqual(fmtInt(1234567), '1,234,567');
  assert.strictEqual(fmtInt(0), '0');
  assert.strictEqual(fmtDate('2025-12-03', true), 'Dec 3, 2025');
  assert.strictEqual(fmtDate('2026-04-09'), 'Apr 9');
});

// ---------------------------------------------------------------- model

test('model reproduces every number on the original artwork', () => {
  const m = buildModel(SNAP, '2026-12-02');
  assert.strictEqual(m.total, 1464);
  assert.strictEqual(m.currentStreak, 7);
  assert.strictEqual(m.longestStreak, 17);
  assert.strictEqual(m.activeDays, 178);
  assert.strictEqual(m.commitsAuthored, 1355);
  assert.strictEqual(m.stars, 3);
  assert.strictEqual(m.followers, 0);
  assert.strictEqual(m.publicRepos, 8);
  assert.deepStrictEqual([m.peak.date, m.peak.count], ['2026-08-31', 52]);
  assert.deepStrictEqual([m.silence.length, m.silence.start, m.silence.end], [74, '2026-01-26', '2026-04-09']);
});

test('incomplete or inconsistent snapshots are rejected', () => {
  const bad = [
    ['short calendar', (s) => { s.calendar.days.shift(); }],
    ['stale calendar (ends yesterday)', (s) => { s.calendar.days.pop(); s.calendar.days.unshift({ date: '2025-12-02', count: 0 }); }],
    ['gap in calendar', (s) => { s.calendar.days[100].date = s.calendar.days[99].date; }],
    ['sum mismatch', (s) => { s.calendar.totalContributions += 1; }],
    ['negative count', (s) => { s.calendar.days[5].count = -1; s.calendar.totalContributions -= 1; }],
    ['missing followers', (s) => { delete s.followers; }],
    ['missing commit count', (s) => { s.repos[0].authoredCommits = null; }],
    ['repo count below listed repos', (s) => { s.publicRepoCount = 3; }],
    ['no calendar', (s) => { s.calendar = { totalContributions: 0, days: [] }; }],
  ];
  for (const [name, mutate] of bad) {
    const s = clone(SNAP); mutate(s);
    assert.throws(() => buildModel(s, '2026-12-02'), /rejected/, name);
  }
  assert.throws(() => buildModel(SNAP, '2026-12-03'), /expected 2026-12-03/); // wrong day
});

// ------------------------------------------------------------------ API

/** Fake GitHub GraphQL endpoint backed by the fixture. */
function fakeApi(opts) {
  opts = opts || {};
  const calls = [];
  const weeks = []; let wk = [];
  SNAP.calendar.days.forEach((d, i) => { wk.push({ date: d.date, contributionCount: d.count }); if (wk.length === 7 || i === SNAP.calendar.days.length - 1) { weeks.push({ contributionDays: wk }); wk = []; } });
  const node = (r) => ({
    name: r.name, isArchived: r.isArchived, isFork: r.isFork, stargazerCount: r.stars,
    primaryLanguage: r.primaryLanguage,
    languages: { totalCount: r.languages.length, edges: r.languages.map((l) => ({ size: l.size, node: { name: l.name, color: l.color } })) },
    defaultBranchRef: { target: { history: { totalCount: r.authoredCommits } } },
  });
  const transport = async (token, body) => {
    calls.push(body.variables);
    const ok = (data) => ({ status: 200, headers: {}, body: JSON.stringify({ data }) });
    if (opts.respond) { const r = opts.respond(body, calls.length); if (r) return r; }
    if (/contributionsCollection/.test(body.query)) {
      return ok({ user: { id: 'U_1', login: SNAP.login, name: null, followers: { totalCount: SNAP.followers },
        repositories: { totalCount: SNAP.publicRepoCount },
        contributionsCollection: { contributionCalendar: { totalContributions: SNAP.calendar.totalContributions, weeks } } } });
    }
    const page = body.variables.cursor ? +body.variables.cursor.slice(1) : 0, per = opts.perPage || 50;
    const nodes = SNAP.repos.slice(page * per, page * per + per).map(node);
    const more = (page + 1) * per < SNAP.repos.length;
    return ok({ user: { repositories: { totalCount: opts.repoTotal != null ? opts.repoTotal : SNAP.repos.length,
      pageInfo: { hasNextPage: more, endCursor: more ? `c${page + 1}` : null }, nodes: opts.mutateNodes ? opts.mutateNodes(nodes) : nodes } } });
  };
  return { transport, calls };
}
const fetchWith = (api) => fetchSnapshot({ token: 't', login: SNAP.login, window: windowFor('2026-12-02'), transport: api.transport, backoffMs: 1 });

test('API: a complete response produces the same snapshot (incl. pagination)', async () => {
  const s = await fetchWith(fakeApi({ perPage: 3 }));
  assert.deepStrictEqual(s.calendar, SNAP.calendar);
  assert.deepStrictEqual(s.repos, SNAP.repos);
  assert.strictEqual(buildModel(s, '2026-12-02').total, 1464);
});

test('API: GraphQL errors, missing fields and truncation all throw', async () => {
  const cases = [
    ['graphql errors', { respond: () => ({ status: 200, headers: {}, body: JSON.stringify({ data: null, errors: [{ message: 'boom' }] }) }) }, /GraphQL error: boom/],
    ['partial data + errors', { respond: () => ({ status: 200, headers: {}, body: JSON.stringify({ data: { user: null }, errors: [{ type: 'NOT_FOUND', message: 'x' }] }) }) }, /GraphQL error/],
    ['user missing', { respond: (b) => /contributionsCollection/.test(b.query) && { status: 200, headers: {}, body: '{"data":{"user":null}}' } }, /not found/],
    ['calendar missing', { respond: (b) => /contributionsCollection/.test(b.query) && { status: 200, headers: {}, body: JSON.stringify({ data: { user: { id: 'U', login: SNAP.login, followers: { totalCount: 0 }, repositories: { totalCount: 8 }, contributionsCollection: null } } }) } }, /totalContributions missing/],
    ['not JSON', { respond: () => ({ status: 200, headers: {}, body: '<html>' }) }, /not JSON/],
    ['401', { respond: () => ({ status: 401, headers: {}, body: 'Bad credentials' }) }, /401/],
    ['truncated repo list', { repoTotal: 9 }, /fetched 8 of 9/],
    ['truncated languages', { mutateNodes: (n) => { n[1].languages.totalCount += 1; return n; } }, /language list truncated/],
    ['missing history', { mutateNodes: (n) => { n[0].defaultBranchRef.target = {}; return n; } }, /history missing/],
    ['bad star count', { mutateNodes: (n) => { n[0].stargazerCount = '3'; return n; } }, /stargazerCount/],
  ];
  for (const [name, o, re] of cases) {
    let err = null;
    try { await fetchWith(fakeApi(o)); } catch (e) { err = e; }
    assert.ok(err, `${name}: expected an error`);
    assert.ok(re.test(err.message), `${name}: unexpected error "${err.message}"`);
  }
});

test('API: transient 5xx is retried, fatal errors are not', async () => {
  let n = 0;
  const flaky = fakeApi({ respond: () => (++n === 1 ? { status: 502, headers: {}, body: 'bad gateway' } : null) });
  await fetchWith(flaky);
  assert.ok(n > 1);
  let calls = 0;
  await assert.rejects(graphql('t', '{x}', {}, { transport: async () => { calls++; return { status: 401, headers: {}, body: '' }; }, backoffMs: 1 }));
  assert.strictEqual(calls, 1);
  calls = 0;
  await assert.rejects(graphql('t', '{x}', {}, { transport: async () => { calls++; return { status: 503, headers: {}, body: '' }; }, backoffMs: 1 }));
  assert.strictEqual(calls, 3);
});

// --------------------------------------------------------------- render

test('rendering the artwork\'s own data reproduces it (both themes, all but groove texture)', () => {
  const m = buildModel(SNAP, '2026-12-02');
  for (const t of ['dark', 'light']) {
    const out = render(ORIG[t], m);
    validateSvg(out, ORIG[t], m);
    const a = ORIG[t].split('\n'), b = out.split('\n'), { kinds } = classify(ORIG[t]);
    assert.strictEqual(a.length, b.length);
    const diff = a.map((l, i) => (l !== b[i] ? i : -1)).filter((i) => i >= 0);
    // only the 4 active-day groove paths may differ (their seeded micro-texture)
    assert.ok(diff.length <= 4, `${t}: ${diff.length} lines differ`);
    const grooveLines = a.map((l, i) => i).filter((i) => kinds[i] === 'groove');
    diff.forEach((i) => assert.ok(grooveLines.indexOf(i) > 0, `${t}: non-groove line ${i + 1} differs`));
    assert.strictEqual(b[grooveLines[0]], a[grooveLines[0]], `${t}: quiet-day groove must be byte-identical`);
  }
});

// The live assets are the updater's templates, and their design is allowed to
// evolve (hand-polished CSS, moved labels, new animations...). What must hold is
// that the updater can still refresh them: well-formed XML, every data slot found
// exactly once, a render that validates and keeps every design line untouched,
// and identical data in both themes. (The frozen originals in tools/fixtures/
// keep testing the renderer's numbers; they are not a design lock.)
test('the live assets are valid templates: the updater refreshes them and keeps their design', () => {
  const m = buildModel(SNAP, '2026-12-02'), out = {};
  for (const t of ['dark', 'light']) {
    const file = `assets/github-stats-${t}.svg`, live = read(join(ROOT, file));
    const why = (e) => `${file} is no longer a valid template for tools/update-stats.mjs: ${e.message}\n` +
      '     Design edits are fine, but the data areas (see LINE_SLOTS/BLOCKS in tools/stats-render.mjs) must stay recognisable.';
    try { checkXml(live); classify(live); } catch (e) { assert.fail(why(e)); }
    try { out[t] = render(live, m); validateSvg(out[t], live, m); } catch (e) { assert.fail(why(e)); }
    assert.deepStrictEqual(skeleton(out[t]), skeleton(live), `${file}: refreshing the data changed the design`);
    assert.strictEqual(render(out[t], m), out[t], `${file}: render is not idempotent`);
  }
  assert.deepStrictEqual(dynamicContent(out.dark), dynamicContent(out.light), 'dark and light received different data');
});

test('render is idempotent and dark/light receive identical data', () => {
  const m = buildModel(SNAP, '2026-12-02');
  const d1 = render(ORIG.dark, m), l1 = render(ORIG.light, m);
  assert.strictEqual(render(d1, m), d1);
  assert.strictEqual(render(l1, m), l1);
  assert.deepStrictEqual(dynamicContent(d1), dynamicContent(l1));
});

test('validation rejects tampered or broken output', () => {
  const m = buildModel(SNAP, '2026-12-02'), good = render(ORIG.dark, m);
  const bad = [
    ['static line changed', good.replace('THE YEAR IN GROOVES', 'THE YEAR')],
    ['animation removed', good.replace('animation:spin 46s linear infinite', '')],
    ['NaN', good.replace('font-size="88" font-style="italic"', 'font-size="NaN" font-style="italic"')],
    ['broken XML', good.replace('</defs>', '')],
    ['wrong total', good.replace('>1,464</text>', '>1,465</text>')],
    ['wrong streak', good.replace('>17<tspan', '>18<tspan')],
    ['groove day missing', good.replace(/(<g fill="none" stroke-linecap="round" stroke-linejoin="round">\n<path d=")M[^M]*/, '$1')],
  ];
  for (const [name, svg] of bad) assert.throws(() => validateSvg(svg, ORIG.dark, m), /rejected|template/, name);
});

test('a later day renders with moved needle, new dates and valid structure', () => {
  const s = snapshotWith(SNAP.calendar.days.slice(1).map((d) => d.count).concat([4]), '2026-12-03');
  const m = buildModel(s, '2026-12-03');
  const out = render(ORIG.dark, m);
  validateSvg(out, ORIG.dark, m);
  assert.ok(out.includes('outer edge Dec 4, 2025 → needle: today'));
  assert.ok(out.includes('>pressed Dec 3, 2026 · '));
  assert.ok(!out.includes('transform-origin:304.2px 206.1px'));
  assert.deepStrictEqual(skeleton(out), skeleton(ORIG.dark));
});

test('edge cases: empty year, always-active year, many repos, odd languages', () => {
  const variants = [
    snapshotWith(zeros(365), '2026-12-02'),
    snapshotWith(Array.from({ length: 365 }, (x, i) => 1 + (i % 40)), '2026-12-02'),
    snapshotWith(SNAP.calendar.days.map((d) => d.count), '2026-12-02', {
      publicRepoCount: 20,
      repos: Array.from({ length: 20 }, (x, i) => ({ name: `a-really-long-repository-name-${i}`, isArchived: i % 3 === 0, isFork: false, stars: i, authoredCommits: 1000 * i,
        primaryLanguage: i % 2 ? null : { name: 'C++', color: null }, languages: [{ name: i % 2 ? 'F#' : 'C++', color: null, size: 10 + i }] })),
    }),
  ];
  for (const s of variants) {
    const m = buildModel(s, '2026-12-02');
    for (const t of ['dark', 'light']) { const out = render(ORIG[t], m); validateSvg(out, ORIG[t], m); }
  }
  const L = trackLayout(buildModel(variants[2], '2026-12-02').tracks);
  assert.ok(L.hidden > 0 && L.active.length + L.archived.length <= 9);
});

test('wobble is deterministic per date and grows with activity', () => {
  assert.deepStrictEqual(wobble('2026-08-31', 52), wobble('2026-08-31', 52));
  const amp = (c) => wobble('2026-05-05', c).reduce((a, v) => a + Math.abs(v), 0);
  assert.ok(amp(1) < amp(5) && amp(5) < amp(30));
});

// -------------------------------------------------------------- CLI end-to-end

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(), 'stats-'));
  for (const t of ['dark', 'light']) copyFileSync(join(FIX, `github-stats-${t}.original.svg`), join(dir, `github-stats-${t}.svg`));
  return dir;
}
const snapFile = (dir, s) => { const p = join(dir, 'snap.json'); writeFileSync(p, JSON.stringify(s)); return p; };
async function silently(fn) {
  const l = console.log; console.log = () => {};
  try { return await fn(); } finally { console.log = l; }
}

test('CLI: only allow-listed files; second run with unchanged data changes nothing', async () => {
  assert.deepStrictEqual(ALLOWED, ['github-stats-dark.svg', 'github-stats-light.svg']);
  const dir = sandbox(), p = snapFile(dir, SNAP);
  const r1 = await silently(() => main(['--snapshot', p, '--out-dir', dir], {}));
  assert.deepStrictEqual(r1.changed.sort(), ALLOWED.slice().sort()); // groove texture differs from hand-made
  const after = ALLOWED.map((f) => read(join(dir, f)));
  const r2 = await silently(() => main(['--snapshot', p, '--out-dir', dir], {}));
  assert.deepStrictEqual(r2.changed, []);
  assert.deepStrictEqual(ALLOWED.map((f) => read(join(dir, f))), after);
});

test('CLI: failed or incomplete data never touches the artwork', async () => {
  const bads = [
    (s) => { s.calendar.days = s.calendar.days.slice(0, 200); },              // truncated calendar
    (s) => { s.calendar.totalContributions = 0; },                           // inconsistent total
    (s) => { s.repos = []; s.publicRepoCount = 0; },                          // repos vanished → drop guard
    (s) => { s.calendar.days.forEach((d) => { d.count = 0; }); s.calendar.totalContributions = 0; }, // all zero → drop guard
  ];
  for (const mutate of bads) {
    const dir = sandbox(), before = ALLOWED.map((f) => read(join(dir, f)));
    const s = clone(SNAP); mutate(s);
    await assert.rejects(silently(() => main(['--snapshot', snapFile(dir, s), '--out-dir', dir], {})));
    assert.deepStrictEqual(ALLOWED.map((f) => read(join(dir, f))), before);
  }
});

test('CLI: --dry-run writes nothing; --force overrides the drop guard', async () => {
  const dir = sandbox(), before = ALLOWED.map((f) => read(join(dir, f)));
  await silently(() => main(['--snapshot', snapFile(dir, SNAP), '--out-dir', dir, '--dry-run'], {}));
  assert.deepStrictEqual(ALLOWED.map((f) => read(join(dir, f))), before);
  const s = snapshotWith(zeros(365), '2026-12-02');
  const r = await silently(() => main(['--snapshot', snapFile(dir, s), '--out-dir', dir, '--force'], {}));
  assert.strictEqual(r.changed.length, 2);
});

// ----------------------------------------------------------------- runner

(async () => {
  let failed = 0;
  for (const [name, fn] of tests) {
    try { await fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FAIL ${name}\n     ${String(e && e.stack || e).split('\n').slice(0, 6).join('\n     ')}`); }
  }
  console.log(`\n${tests.length - failed}/${tests.length} passed`);
  process.exit(failed ? 1 : 0);
})();
