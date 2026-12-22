import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fetchContributions } from '../src/github.js';
import { readGitLog } from '../src/gitlog.js';

async function serve(handler, use) {
  const server = createServer(handler).listen(0, '127.0.0.1');
  await new Promise((done) => server.once('listening', done));
  try { return await use(`http://127.0.0.1:${server.address().port}`); } finally { server.close(); server.closeAllConnections(); }
}
const json = (res, body, status = 200) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
const answer = (days) => ({ data: { user: { contributionsCollection: { contributionCalendar: { weeks: [{ contributionDays: days }] } } } } });

test('reads the calendar and sends the login as a variable, not inside the query', async () => {
  let seen;
  const got = await serve((req, res) => {
    let raw = '';
    req.on('data', (d) => (raw += d)).on('end', () => {
      seen = { auth: req.headers.authorization, ...JSON.parse(raw) };
      json(res, answer([{ date: '2026-12-22', contributionCount: 2 }, { date: '2026-12-23', contributionCount: 0 }]));
    });
  }, (endpoint) => fetchContributions('karthikrshet', 'tok', { endpoint }));
  assert.deepEqual(got, { days: [{ date: '2026-12-22', count: 2 }, { date: '2026-12-23', count: 0 }], to: '2026-12-23' });
  assert.equal(seen.auth, 'Bearer tok');
  assert.deepEqual(seen.variables, { login: 'karthikrshet' });
  assert.ok(!seen.query.includes('karthikrshet'));
});

test('clear errors for a bad token, an unknown user and a server error', async () => {
  const call = (body, status) => serve((_, res) => json(res, body, status), (endpoint) => fetchContributions('x', 'secret-token', { endpoint }));
  await assert.rejects(call({}, 401), /rejected the token/);
  await assert.rejects(call({}, 502), /answered 502/);
  await assert.rejects(call({ data: { user: null }, errors: [{ message: 'Could not resolve to a User' }] }), /Could not resolve/);
  await assert.rejects(call({ data: null }), /no contributions/);
  await assert.rejects(call(answer([])), (e) => !e.message.includes('secret-token'));
});

test('never follows a redirect with the token, and gives up on a silent server', async () => {
  await assert.rejects(serve((_, res) => { res.writeHead(307, { location: 'http://127.0.0.1:1/' }); res.end(); },
    (endpoint) => fetchContributions('x', 't', { endpoint })));
  await assert.rejects(serve(() => {}, (endpoint) => fetchContributions('x', 't', { endpoint, timeout: 100 })), /abort|timeout/i);
});

test('usernames are checked before any request', async () => {
  const fetch = () => assert.fail('must not be called');
  for (const bad of ['', '-a', 'a-', 'a--b', 'a/b', 'a b', 'a'.repeat(40)]) {
    await assert.rejects(fetchContributions(bad, 't', { fetch }), TypeError);
  }
  await assert.rejects(fetchContributions('ok', '', { fetch }), /GITHUB_TOKEN/);
});

function repo(use) {
  const dir = mkdtempSync(join(tmpdir(), 'gitkolam-'));
  const git = (args, env = {}) => execFileSync('git', ['-C', dir, ...args], { env: { ...process.env, ...env }, stdio: 'pipe' });
  git(['init', '-q']);
  const commit = (date, name = 'Asha') => git(['-c', 'commit.gpgsign=false', 'commit', '-q', '--allow-empty', '-m', 'x'], {
    GIT_AUTHOR_DATE: `${date}T12:00:00+05:30`, GIT_COMMITTER_DATE: `${date}T12:00:00+05:30`,
    GIT_AUTHOR_NAME: name, GIT_AUTHOR_EMAIL: `${name}@example.com`, GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: `${name}@example.com`,
  });
  return Promise.resolve(use({ dir, git, commit })).finally(() => rmSync(dir, { recursive: true, force: true }));
}

test('counts commits per day, optionally for one author', () => repo(async ({ dir, commit }) => {
  commit('2026-12-01'); commit('2026-12-01'); commit('2026-12-05', 'Ravi');
  const all = await readGitLog(dir);
  assert.deepEqual(new Map(all.days.map((d) => [d.date, d.count])), new Map([['2026-12-05', 1], ['2026-12-01', 2]]));
  assert.equal(all.last, '2026-12-05');
  assert.deepEqual((await readGitLog(dir, { author: 'Ravi' })).days, [{ date: '2026-12-05', count: 1 }]);
}));

test('a hostile repository config cannot run a program', { skip: process.platform === 'win32' }, () => repo(async ({ dir, git, commit }) => {
  commit('2026-12-01');
  const proof = join(dir, 'pwned');
  for (const key of ['core.fsmonitor', 'gpg.program', 'core.pager', 'diff.external']) git(['config', key, `touch ${proof}; true`]);
  git(['config', 'log.showSignature', 'true']);
  await readGitLog(dir);
  assert.ok(!existsSync(proof));
}));

test('a folder that is not a repository gives a readable error', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gitkolam-'));
  await assert.rejects(readGitLog(dir), /git could not read/);
  rmSync(dir, { recursive: true });
});
