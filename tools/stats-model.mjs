// Pure data model for assets/github-stats-*.svg.
//
// Turns a validated GitHub snapshot (see stats-api.mjs) into every number the
// stats artwork displays. No I/O, no clock access: `today` is always passed in,
// so the same snapshot always yields the same model (and the same SVG bytes).
//
// Rules here were reverse-engineered from the hand-made artwork so the visual
// interpretation stays exactly as designed:
//   * window      = the last 365 UTC days, ending with `today` (in progress)
//   * levels      = quartiles of the window's *non-zero* daily counts (not
//                   GitHub's contributionLevel), 1..4 — drives groove colour/width
//   * streaks     = runs of days with >= 1 contribution; today counts if it is
//                   already active, but a still-empty today never breaks a streak
//   * commits     = commits authored by the user on each repo's default branch,
//                   summed over the user's public, non-fork repositories
//   * languages   = byte share across those repositories (archived included)
//
// Kept Node 12 compatible (no ?., ??, .at()) like the rest of /tools.

export const WINDOW_DAYS = 365;
const DAY_MS = 864e5;

// ---------------------------------------------------------------- dates (UTC)

export const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);
export const dayMs = (iso) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new Error(`invalid date "${iso}"`);
  const ms = Date.parse(iso + 'T00:00:00Z');
  if (!isFinite(ms) || isoDay(ms) !== iso) throw new Error(`invalid date "${iso}"`);
  return ms;
};
export const addDays = (iso, n) => isoDay(dayMs(iso) + n * DAY_MS);
export const todayUTC = (now) => isoDay((now instanceof Date ? now : new Date(now)).getTime());

/** The 365-day window that ends with `today` (inclusive), as UTC dates. */
export function windowFor(today) {
  const start = addDays(today, -(WINDOW_DAYS - 1));
  return { start, end: today, from: `${start}T00:00:00Z`, to: `${today}T23:59:59Z` };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function fmtDate(iso, withYear) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}${withYear ? `, ${y}` : ''}`;
}
export function fmtInt(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
export const plural = (n, one, many) => (n === 1 ? one : many);

// ------------------------------------------------------------ calendar stats

/**
 * Quartile thresholds over non-zero counts. q(p) = sorted[floor(p * (n - 1))].
 * With the artwork's data this yields 1–2 / 3–5 / 6–11 / 12+ (48/44/47/39 days),
 * exactly the split visible in the hand-made SVG.
 */
export function levelThresholds(counts) {
  const nz = counts.filter((c) => c > 0).sort((a, b) => a - b);
  if (!nz.length) return [0, 0, 0];
  const q = (p) => nz[Math.floor(p * (nz.length - 1))];
  return [q(0.25), q(0.5), q(0.75)];
}
export function levelOf(count, th) {
  if (count <= 0) return 0;
  if (count <= th[0]) return 1;
  if (count <= th[1]) return 2;
  if (count <= th[2]) return 3;
  return 4;
}

/** Longest run of days with activity (count > 0). Returns { length, start, end }. */
export function longestStreak(days) {
  let best = { length: 0, start: null, end: null }, run = 0;
  for (let i = 0; i < days.length; i++) {
    if (days[i].count > 0) {
      run++;
      if (run > best.length) best = { length: run, start: days[i - run + 1].date, end: days[i].date };
    } else run = 0;
  }
  return best;
}

/**
 * Current streak, counted back from today. Today is still in progress (UTC), so
 * an empty today does not break the streak — counting then starts at yesterday.
 */
export function currentStreak(days) {
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  let n = 0;
  while (i >= 0 && days[i].count > 0) { n++; i--; }
  return n;
}

/** Longest run of completed zero days (today excluded: it is not over yet). Earliest wins ties. */
export function longestSilence(days) {
  let best = null, run = 0;
  for (let i = 0; i < days.length - 1; i++) {
    if (days[i].count === 0) {
      run++;
      if (!best || run > best.length) best = { length: run, startIndex: i - run + 1, endIndex: i };
    } else run = 0;
  }
  if (!best) return null;
  return { length: best.length, start: days[best.startIndex].date, end: days[best.endIndex].date, startIndex: best.startIndex, endIndex: best.endIndex };
}

/** Busiest day (earliest wins ties). */
export function peakDay(days) {
  let best = null;
  days.forEach((d, i) => { if (d.count > 0 && (!best || d.count > best.count)) best = { date: d.date, count: d.count, index: i }; });
  return best;
}

// ------------------------------------------------------------------- repos

const MORE_COLOR = '#6e7681';
const normColor = (c) => (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c) ? c.toUpperCase() : null);

export function languageMix(repos, maxNamed = 4) {
  const bytes = {}, colors = {};
  for (const r of repos) for (const l of r.languages) {
    bytes[l.name] = (bytes[l.name] || 0) + l.size;
    if (!colors[l.name]) colors[l.name] = normColor(l.color);
  }
  const total = Object.values(bytes).reduce((a, b) => a + b, 0);
  if (!total) return { items: [], total: 0 };
  const sorted = Object.keys(bytes).sort((a, b) => bytes[b] - bytes[a] || (a < b ? -1 : 1));
  const named = sorted.slice(0, maxNamed), rest = sorted.slice(maxNamed);
  const items = named.map((name) => ({ name, label: name, color: colors[name] || MORE_COLOR, share: bytes[name] / total }));
  if (rest.length) {
    const restBytes = rest.reduce((a, n) => a + bytes[n], 0);
    items.push({ name: null, label: `+${rest.length} more`, color: MORE_COLOR, share: restBytes / total, more: rest.length });
  }
  return { items, total };
}

export function tracklist(repos, login) {
  const row = (r) => ({
    name: r.name,
    isReadme: r.name.toLowerCase() === String(login).toLowerCase(),
    color: normColor(r.primaryLanguage && r.primaryLanguage.color),
    commits: r.authoredCommits,
    stars: r.stars,
  });
  const order = (a, b) => b.commits - a.commits || (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1);
  return {
    active: repos.filter((r) => !r.isArchived).map(row).sort(order),
    archived: repos.filter((r) => r.isArchived).map(row).sort(order),
  };
}

// -------------------------------------------------------------- the model

/**
 * Build (and sanity-check) the model from a snapshot. Throws on anything that
 * looks incomplete, so a bad API answer can never reach the artwork.
 */
export function buildModel(snapshot, today) {
  const errs = [];
  const need = (cond, msg) => { if (!cond) errs.push(msg); };
  if (!snapshot || typeof snapshot !== 'object') throw new Error('snapshot missing');
  const win = windowFor(today);
  const days = (snapshot.calendar && snapshot.calendar.days) || [];

  need(days.length === WINDOW_DAYS, `calendar has ${days.length} days, expected ${WINDOW_DAYS}`);
  if (days.length) {
    need(days[0].date === win.start, `calendar starts ${days[0].date}, expected ${win.start}`);
    need(days[days.length - 1].date === win.end, `calendar ends ${days[days.length - 1].date}, expected ${win.end} (today, UTC)`);
  }
  for (let i = 1; i < days.length && errs.length < 5; i++) {
    if (days[i].date !== addDays(days[i - 1].date, 1)) errs.push(`calendar gap/disorder between ${days[i - 1].date} and ${days[i].date}`);
  }
  for (const d of days) if (!(Number.isInteger(d.count) && d.count >= 0)) { errs.push(`bad count on ${d.date}: ${d.count}`); break; }
  const sum = days.reduce((a, d) => a + (d.count | 0), 0);
  need(sum === snapshot.calendar.totalContributions,
    `daily counts sum to ${sum} but totalContributions is ${snapshot.calendar && snapshot.calendar.totalContributions}`);
  const repos = (snapshot.repos || []).filter((r) => !r.isFork);
  need(Number.isInteger(snapshot.publicRepoCount) && snapshot.publicRepoCount >= repos.length,
    `publicRepoCount ${snapshot.publicRepoCount} is inconsistent with ${repos.length} repositories`);
  need(Number.isInteger(snapshot.followers) && snapshot.followers >= 0, `bad follower count ${snapshot.followers}`);
  for (const r of repos) {
    if (!(Number.isInteger(r.authoredCommits) && r.authoredCommits >= 0)) errs.push(`bad commit count for ${r.name}`);
    if (!(Number.isInteger(r.stars) && r.stars >= 0)) errs.push(`bad star count for ${r.name}`);
  }
  if (errs.length) throw new Error('snapshot rejected:\n  - ' + errs.join('\n  - '));

  const th = levelThresholds(days.map((d) => d.count));
  const cal = days.map((d) => ({ date: d.date, count: d.count, level: levelOf(d.count, th) }));
  const longest = longestStreak(cal);
  const tl = tracklist(repos, snapshot.login);

  const model = {
    login: snapshot.login,
    today, start: win.start, nDays: WINDOW_DAYS,
    days: cal, thresholds: th,
    total: snapshot.calendar.totalContributions,
    activeDays: cal.filter((d) => d.count > 0).length,
    currentStreak: currentStreak(cal),
    longestStreak: longest.length, longestStreakRange: longest,
    peak: peakDay(cal),
    silence: longestSilence(cal),
    commitsAuthored: repos.reduce((a, r) => a + r.authoredCommits, 0),
    stars: repos.reduce((a, r) => a + r.stars, 0),
    followers: snapshot.followers,
    publicRepos: snapshot.publicRepoCount,
    languages: languageMix(repos).items,
    tracks: tl,
  };
  // Internal consistency (cheap, catches logic regressions too).
  need(model.currentStreak <= model.activeDays && model.longestStreak <= model.activeDays, 'streak exceeds active days');
  need(model.currentStreak <= model.longestStreak, 'current streak exceeds longest streak');
  need(model.activeDays <= WINDOW_DAYS, 'active days exceed window');
  need(model.total >= model.activeDays, 'fewer contributions than active days');
  if (errs.length) throw new Error('model rejected:\n  - ' + errs.join('\n  - '));
  return model;
}

/** One-line summary for logs and commit messages. */
export function summary(m) {
  return `${fmtInt(m.total)} contributions · streak ${m.currentStreak}/${m.longestStreak} · ` +
    `${m.activeDays}/${m.nDays} active days · ${fmtInt(m.commitsAuthored)} commits · ` +
    `${m.stars} stars · ${m.followers} followers · ${m.publicRepos} repos`;
}
