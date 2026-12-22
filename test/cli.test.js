import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runAction } from '../src/action.js';
import { main } from '../src/cli.js';
import { parseSpec } from '../src/output.js';

const dir = mkdtempSync(join(tmpdir(), 'gitkolam-cli-'));
after(() => rmSync(dir, { recursive: true, force: true }));
const CLI = fileURLToPath(new URL('../src/cli.js', import.meta.url));
const fetch = async () => Response.json({ data: { user: { contributionsCollection: { contributionCalendar: { weeks: [
  { contributionDays: [{ date: '2026-12-22', contributionCount: 1200 }, { date: '2026-12-23', contributionCount: 34 }] }] } } } } });

test('draws a user to a file, creating the folder', async () => {
  const file = join(dir, 'a/b/me.svg');
  await main(['octocat', '-o', file, '-t', 'dark'], { env: { GITHUB_TOKEN: 't' }, fetch, log() {} });
  const svg = readFileSync(file, 'utf8');
  assert.match(svg, /octocat · 1,234 contributions · one unbroken line/);
  assert.match(svg, /#0d1117/);
});

test('stdout mode prints only the picture', async () => {
  let out = '';
  await main(['octocat', '-o', '-', '--no-animate', '--no-caption', '-d', 'medallion'], { env: { GH_TOKEN: 't' }, fetch, out: (t) => (out += t) });
  assert.ok(out.startsWith('<svg') && out.endsWith('</svg>\n'));
  assert.ok(!out.includes('<text') && !out.includes('@keyframes'));
});

test('the real program runs on a real repository', () => {
  execFileSync('git', ['init', '-q', dir]);
  execFileSync('git', ['-C', dir, '-c', 'user.name=a', '-c', 'user.email=a@b.c', '-c', 'commit.gpgsign=false', 'commit', '-q', '--allow-empty', '-m', 'x']);
  const ok = spawnSync(process.execPath, [CLI, '--repo', dir, '-o', '-'], { encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /1 contribution · one unbroken line/);
  const bad = spawnSync(process.execPath, [CLI], { encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /^gitkolam: give one GitHub username/);
});

test('mistakes are named', async () => {
  const run = (...args) => main(args, { env: { GITHUB_TOKEN: 't' }, fetch, log() {}, out() {} });
  await assert.rejects(run('a', '-t', 'neon', '-o', '-'), /unknown theme "neon"/);
  await assert.rejects(run('a', '-t', 'constructor', '-o', '-'), /unknown theme/);
  await assert.rejects(run('a', '-d', 'spiral'), /unknown design/);
  await assert.rejects(run('a', '-o', 'x.png'), /\.svg/);
  await assert.rejects(run('a', '--repo', '.'), /one GitHub username/);
  assert.throws(() => parseSpec('a.svg?colour=red'), /unknown option "colour"/);
  assert.throws(() => parseSpec('a.svg?animate=maybe'), /true or false/);
});

test('the action writes every output and refuses to leave the workspace', async () => {
  const work = mkdtempSync(join(dir, 'work-'));
  const env = { GITHUB_WORKSPACE: work, INPUT_USERNAME: 'octocat', INPUT_TOKEN: 't', INPUT_OUTPUTS: '\n dist/a.svg?theme=light\n dist/b.svg?theme=dark&design=medallion\n' };
  await runAction(env, { fetch, log() {} });
  assert.deepEqual(readdirSync(join(work, 'dist')).sort(), ['a.svg', 'b.svg']);
  for (const path of ['../x.svg', '/etc/x.svg', 'a/../../x.svg']) {
    await assert.rejects(runAction({ ...env, INPUT_OUTPUTS: path }, { fetch: () => assert.fail('checked too late'), log() {} }), /outside the workspace/);
  }
  await assert.rejects(runAction({ ...env, INPUT_OUTPUTS: ' ' }, { fetch, log() {} }), /empty/);
});
