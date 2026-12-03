// GitHub GraphQL client for the stats artwork. Zero dependencies (node:https),
// Node 12 compatible. Produces a normalised "snapshot" that stats-model.mjs
// turns into displayed numbers.
//
// Every response is shape-checked before use: a GraphQL `errors` array, a
// missing field, a wrong type, a truncated page or a short calendar all throw.
// Nothing partial is ever returned.
import https from 'node:https';

const API = { host: 'api.github.com', path: '/graphql' };
const UA = 'Thaton3gu7-profile-stats-updater';

function post(token, body, timeoutMs) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = https.request({
      host: API.host, path: API.path, method: 'POST',
      headers: {
        Authorization: `bearer ${token}`, 'User-Agent': UA,
        'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data),
      },
    }, (res) => {
      let buf = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { buf += c; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: buf }));
    });
    req.setTimeout(timeoutMs, () => req.destroy(new Error(`request timed out after ${timeoutMs} ms`)));
    req.on('error', reject);
    req.end(data);
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** POST a GraphQL query; retries network errors, 5xx and secondary rate limits. */
export async function graphql(token, query, variables, { retries = 3, timeoutMs = 30000, log = () => {}, transport = post, backoffMs = 2000 } = {}) {
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await transport(token, { query, variables }, timeoutMs);
      if (res.status === 401) throw Object.assign(new Error('GitHub API: 401 Unauthorized — token missing or invalid'), { fatal: true });
      const retryable = res.status >= 500 || res.status === 429 ||
        (res.status === 403 && /rate limit|abuse/i.test(res.body));
      if (retryable) throw new Error(`GitHub API: HTTP ${res.status} ${res.body.slice(0, 200)}`);
      if (res.status !== 200) throw Object.assign(new Error(`GitHub API: HTTP ${res.status} ${res.body.slice(0, 300)}`), { fatal: true });
      let json;
      try { json = JSON.parse(res.body); } catch (e) { throw new Error('GitHub API: response is not JSON'); }
      if (json.errors && json.errors.length) {
        const msg = json.errors.map((e) => `${e.type ? e.type + ': ' : ''}${e.message}`).join('; ');
        const rl = json.errors.some((e) => e.type === 'RATE_LIMITED');
        throw Object.assign(new Error(`GitHub GraphQL error: ${msg}`), { fatal: !rl });
      }
      if (!json.data) throw new Error('GitHub API: response has no data');
      const remaining = res.headers['x-ratelimit-remaining'];
      if (remaining != null) log(`  api ok (rate limit remaining: ${remaining})`);
      return json.data;
    } catch (e) {
      lastErr = e;
      if (e.fatal || attempt === retries) break;
      const wait = backoffMs * Math.pow(2, attempt - 1);
      log(`  attempt ${attempt} failed (${e.message}); retrying in ${wait / 1000}s`);
      await sleep(wait);
    }
  }
  throw lastErr;
}

// ----------------------------------------------------------------- queries

const Q_USER = `query($login:String!,$from:DateTime!,$to:DateTime!){
  user(login:$login){
    id login name
    followers{totalCount}
    repositories(ownerAffiliations:OWNER, privacy:PUBLIC){totalCount}
    contributionsCollection(from:$from,to:$to){
      contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } }
    }
  }
}`;

const Q_REPOS = `query($login:String!,$uid:ID!,$cursor:String){
  user(login:$login){
    repositories(ownerAffiliations:OWNER, privacy:PUBLIC, first:50, after:$cursor, orderBy:{field:NAME,direction:ASC}){
      totalCount
      pageInfo{ hasNextPage endCursor }
      nodes{
        name isArchived isFork stargazerCount
        primaryLanguage{ name color }
        languages(first:100){ totalCount edges{ size node{ name color } } }
        defaultBranchRef{ target{ ... on Commit { history(author:{id:$uid}){ totalCount } } } }
      }
    }
  }
}`;

// -------------------------------------------------------------- validation

function check(cond, msg) { if (!cond) throw new Error(`invalid API response: ${msg}`); }
const isInt = (n) => Number.isInteger(n) && n >= 0;
const isStr = (s) => typeof s === 'string' && s.length > 0;

function parseUser(u, login) {
  check(u && typeof u === 'object', `user "${login}" not found`);
  check(isStr(u.id) && isStr(u.login), 'user id/login missing');
  check(u.login.toLowerCase() === login.toLowerCase(), `got user ${u.login}, asked for ${login}`);
  check(u.followers && isInt(u.followers.totalCount), 'followers.totalCount missing');
  check(u.repositories && isInt(u.repositories.totalCount), 'repositories.totalCount missing');
  const cal = u.contributionsCollection && u.contributionsCollection.contributionCalendar;
  check(cal && isInt(cal.totalContributions), 'contributionCalendar.totalContributions missing');
  check(Array.isArray(cal.weeks) && cal.weeks.length > 0, 'contributionCalendar.weeks missing/empty');
  const days = [];
  for (const w of cal.weeks) {
    check(w && Array.isArray(w.contributionDays), 'week without contributionDays');
    for (const d of w.contributionDays) {
      check(d && /^\d{4}-\d{2}-\d{2}$/.test(d.date), `bad day date ${d && d.date}`);
      check(isInt(d.contributionCount), `bad contributionCount on ${d.date}`);
      days.push({ date: d.date, count: d.contributionCount });
    }
  }
  return {
    id: u.id, login: u.login, name: u.name || null,
    followers: u.followers.totalCount,
    publicRepoCount: u.repositories.totalCount,
    calendar: { totalContributions: cal.totalContributions, days },
  };
}

function parseRepo(n) {
  check(n && isStr(n.name), 'repository without name');
  check(typeof n.isArchived === 'boolean' && typeof n.isFork === 'boolean', `${n.name}: flags missing`);
  check(isInt(n.stargazerCount), `${n.name}: stargazerCount missing`);
  check(n.languages && Array.isArray(n.languages.edges) && isInt(n.languages.totalCount), `${n.name}: languages missing`);
  check(n.languages.edges.length === n.languages.totalCount, `${n.name}: language list truncated`);
  const languages = n.languages.edges.map((e) => {
    check(e && isInt(e.size) && e.node && isStr(e.node.name), `${n.name}: bad language edge`);
    return { name: e.node.name, color: e.node.color || null, size: e.size };
  });
  let authoredCommits = 0;
  if (n.defaultBranchRef) { // null for empty repositories
    const h = n.defaultBranchRef.target && n.defaultBranchRef.target.history;
    check(h && isInt(h.totalCount), `${n.name}: default branch history missing`);
    authoredCommits = h.totalCount;
  }
  return {
    name: n.name, isArchived: n.isArchived, isFork: n.isFork, stars: n.stargazerCount,
    primaryLanguage: n.primaryLanguage && isStr(n.primaryLanguage.name)
      ? { name: n.primaryLanguage.name, color: n.primaryLanguage.color || null } : null,
    languages, authoredCommits,
  };
}

/**
 * Fetch everything the artwork needs for `login` over the window [from, to].
 * Returns a snapshot (plain JSON) or throws.
 */
export async function fetchSnapshot({ token, login, window: win, log = () => {}, transport, backoffMs }) {
  check(isStr(token), 'no token');
  const opts = { log, transport, backoffMs };
  if (!transport) delete opts.transport;
  if (backoffMs == null) delete opts.backoffMs;
  log(`querying user + contribution calendar ${win.from} → ${win.to}`);
  const u = parseUser((await graphql(token, Q_USER, { login, from: win.from, to: win.to }, opts)).user, login);

  const repos = [];
  let cursor = null, total = null, pages = 0;
  do {
    const data = await graphql(token, Q_REPOS, { login, uid: u.id, cursor }, opts);
    const conn = data.user && data.user.repositories;
    check(conn && Array.isArray(conn.nodes) && conn.pageInfo, 'repositories page missing');
    total = conn.totalCount;
    for (const n of conn.nodes) repos.push(parseRepo(n));
    cursor = conn.pageInfo.hasNextPage ? conn.pageInfo.endCursor : null;
    check(!conn.pageInfo.hasNextPage || isStr(cursor), 'pagination cursor missing');
    check(++pages <= 40, 'too many repository pages');
  } while (cursor);
  check(repos.length === total, `fetched ${repos.length} of ${total} repositories`);
  check(total === u.publicRepoCount, `repository count changed during fetch (${u.publicRepoCount} → ${total})`);
  log(`  ${u.calendar.days.length} calendar days, ${repos.length} public repositories`);

  return {
    login: u.login, name: u.name,
    window: { from: win.from, to: win.to },
    followers: u.followers,
    publicRepoCount: u.publicRepoCount,
    calendar: u.calendar,
    repos,
  };
}
