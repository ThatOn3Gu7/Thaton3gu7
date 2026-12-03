#!/usr/bin/env node
// Refreshes the GitHub numbers in assets/github-stats-{dark,light}.svg.
//
//   node tools/update-stats.mjs                 fetch live data, update both SVGs
//   node tools/update-stats.mjs --dry-run       fetch + render + validate, write nothing
//   node tools/update-stats.mjs --snapshot f    render from a saved snapshot (offline)
//   options: --login NAME  --today YYYY-MM-DD  --save-snapshot FILE  --out-dir DIR  --force
//
// Token: STATS_TOKEN, else GITHUB_TOKEN, else GH_TOKEN (read from the environment only).
//
// Safety: the API answer is shape-checked (stats-api), the model is sanity-checked
// (stats-model), both SVGs are rendered and validated (stats-render) and checked
// against each other BEFORE anything is written. Only the two allow-listed files
// can ever be written, atomically, and only when their bytes actually change.
// Any failure exits non-zero and leaves the artwork untouched.
import { existsSync, readFileSync, renameSync, writeFileSync, appendFileSync } from 'node:fs';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchSnapshot } from './stats-api.mjs';
import { buildModel, todayUTC, windowFor, summary, fmtInt } from './stats-model.mjs';
import { render, validateSvg, dynamicContent, readFacts } from './stats-render.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// The ONLY files this tool may write.
export const ALLOWED = ['github-stats-dark.svg', 'github-stats-light.svg'];

function parseArgs(argv) {
  const o = { dryRun: false, force: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], next = () => { if (i + 1 >= argv.length) throw new Error(`${a} needs a value`); return argv[++i]; };
    if (a === '--dry-run') o.dryRun = true;
    else if (a === '--force') o.force = true;
    else if (a === '--snapshot') o.snapshot = next();
    else if (a === '--save-snapshot') o.saveSnapshot = next();
    else if (a === '--login') o.login = next();
    else if (a === '--today') o.today = next();
    else if (a === '--out-dir') o.outDir = next();
    else throw new Error(`unknown option ${a}`);
  }
  return o;
}

const log = (...a) => console.log(...a);
const group = (t) => { if (process.env.GITHUB_ACTIONS) log(`::group::${t}`); else log(`\n== ${t}`); };
const endGroup = () => { if (process.env.GITHUB_ACTIONS) log('::endgroup::'); };

/** Refuse implausible drops versus what is currently published (likely a partial API answer). */
function guardAgainstDrops(prev, m) {
  const issues = [];
  const drop = (label, before, after) => {
    if (before > 20 && after < before * 0.5) issues.push(`${label} fell from ${fmtInt(before)} to ${fmtInt(after)}`);
  };
  if (prev.total != null) drop('contributions (365 days)', prev.total, m.total);
  if (prev.commitsAuthored != null) drop('commits authored', prev.commitsAuthored, m.commitsAuthored);
  if (prev.publicRepos != null && prev.publicRepos > 0 && m.publicRepos === 0) issues.push(`public repositories fell from ${prev.publicRepos} to 0`);
  return issues;
}

export async function main(argv, env) {
  const o = parseArgs(argv);
  const outDir = resolve(o.outDir || join(ROOT, 'assets'));
  const login = o.login || env.STATS_LOGIN || env.GITHUB_REPOSITORY_OWNER || 'ThatOn3Gu7';

  // 1. data -------------------------------------------------------------
  let snapshot, today;
  if (o.snapshot) {
    group(`load snapshot ${o.snapshot}`);
    snapshot = JSON.parse(readFileSync(o.snapshot, 'utf8'));
    today = o.today || (snapshot.window && snapshot.window.to ? snapshot.window.to.slice(0, 10) : null);
    if (!today) throw new Error('snapshot has no window; pass --today');
  } else {
    today = o.today || todayUTC(new Date());
    const token = env.STATS_TOKEN || env.GITHUB_TOKEN || env.GH_TOKEN;
    if (!token) throw new Error('no token: set STATS_TOKEN or GITHUB_TOKEN');
    group(`fetch GitHub data for ${login} (window ending ${today} UTC)`);
    snapshot = await fetchSnapshot({ token, login, window: windowFor(today), log });
    if (o.saveSnapshot) { writeFileSync(o.saveSnapshot, JSON.stringify(snapshot, null, 1) + '\n'); log(`  snapshot saved to ${o.saveSnapshot}`); }
  }
  endGroup();

  // 2. model ------------------------------------------------------------
  group('build model');
  const model = buildModel(snapshot, today);
  log(`  window ${model.start} → ${model.today} (UTC), quartiles ${model.thresholds.join('/')}`);
  log(`  ${summary(model)}`);
  log(`  languages: ${model.languages.map((l) => `${l.label} ${(l.share * 100).toFixed(1)}%`).join(', ') || '—'}`);
  endGroup();

  // 3. render + validate both variants before touching anything ----------
  group('render + validate');
  const results = [];
  for (const file of ALLOWED) {
    const path = join(outDir, file);
    if (!existsSync(path)) throw new Error(`${path} not found (the template is the existing artwork)`);
    const template = readFileSync(path, 'utf8');
    const svg = render(template, model);
    validateSvg(svg, template, model);
    results.push({ file, path, template, svg, changed: svg !== template });
    log(`  ${file}: valid, ${(svg.length / 1024).toFixed(1)} KB, ${svg !== template ? 'changed' : 'unchanged'}`);
  }
  const [dark, light] = results.map((r) => dynamicContent(r.svg));
  if (JSON.stringify(dark) !== JSON.stringify(light)) throw new Error('dark and light variants would show different data');
  log('  dark and light carry identical data');
  const issues = guardAgainstDrops(readFacts(results[0].template), model);
  if (issues.length) {
    const msg = 'implausible drop versus the published artwork: ' + issues.join('; ');
    if (!o.force) throw new Error(msg + ' — refusing to update (re-run with --force / force=true if this is real)');
    log(`  WARNING (forced): ${msg}`);
  }
  endGroup();

  // 4. write (allow-listed files only, atomic, only when changed) ---------
  const changed = results.filter((r) => r.changed);
  if (!changed.length) log('\nNo changes — artwork already up to date.');
  else if (o.dryRun) log(`\nDry run — would update: ${changed.map((r) => r.file).join(', ')}`);
  else {
    for (const r of changed) {
      if (ALLOWED.indexOf(basename(r.path)) < 0 || resolve(dirname(r.path)) !== outDir) throw new Error(`refusing to write ${r.path}`);
      const tmp = r.path + '.tmp';
      writeFileSync(tmp, r.svg);
      renameSync(tmp, r.path);
      log(`wrote ${r.file}`);
    }
  }

  if (env.GITHUB_OUTPUT) {
    appendFileSync(env.GITHUB_OUTPUT, `changed=${changed.length && !o.dryRun ? 'true' : 'false'}\nsummary=${summary(model)}\ntoday=${today}\n`);
  }
  if (env.GITHUB_STEP_SUMMARY) {
    const rows = [['Window (UTC)', `${model.start} → ${model.today}`], ['Contributions', fmtInt(model.total)],
      ['Current / longest streak', `${model.currentStreak} / ${model.longestStreak} days`],
      ['Days with activity', `${model.activeDays} of ${model.nDays}`], ['Commits authored', fmtInt(model.commitsAuthored)],
      ['Stars', model.stars], ['Followers', model.followers], ['Public repos', model.publicRepos],
      ['Artwork', changed.length ? (o.dryRun ? 'would change (dry run)' : 'updated') : 'unchanged']];
    appendFileSync(env.GITHUB_STEP_SUMMARY, `### GitHub stats artwork\n\n| | |\n|---|---|\n${rows.map((r) => `| ${r[0]} | ${r[1]} |`).join('\n')}\n`);
  }
  return { model, changed: changed.map((r) => r.file) };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main(process.argv.slice(2), process.env).catch((e) => {
    console.error(`\n${process.env.GITHUB_ACTIONS ? '::error title=Stats update failed::' : 'ERROR: '}${String(e.message).replace(/\n/g, process.env.GITHUB_ACTIONS ? '%0A' : '\n')}`);
    console.error('The artwork was NOT modified.');
    process.exit(1);
  });
}
