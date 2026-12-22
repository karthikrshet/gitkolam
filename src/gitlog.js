/** Read activity from a local git repository. Works offline and needs no token. */

import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);

/**
 * @param {string} path @param {{ author?: string }} [options]
 * @returns {Promise<{ days: import('./calendar.js').Day[], last: string | undefined }>}
 */
export async function readGitLog(path, { author } = {}) {
  // A repository's own config can name programs for git to run. Switch off the ones "git log" uses.
  const args = ['-C', path, '-c', 'core.fsmonitor=false', '-c', 'log.showSignature=false', '-c', 'core.pager=cat',
    'log', '--no-show-signature', '--no-ext-diff', '--no-textconv', '--date=short', '--pretty=tformat:%ad'];
  if (author) args.push(`--author=${author}`);
  args.push('--');
  let stdout;
  try {
    ({ stdout } = await run('git', args, { maxBuffer: 256 * 1024 * 1024, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' } }));
  } catch (error) {
    const said = /** @type {{ stderr?: string, message: string }} */ (error);
    throw new Error(`git could not read ${path}: ${(said.stderr || said.message).trim().split('\n')[0]}`);
  }
  /** @type {Map<string, number>} */
  const counts = new Map();
  for (const date of stdout.split('\n')) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) counts.set(date, (counts.get(date) ?? 0) + 1);
  }
  return { days: [...counts].map(([date, count]) => ({ date, count })), last: [...counts.keys()].sort().at(-1) };
}
