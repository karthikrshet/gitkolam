import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import process from 'node:process';
import { buildCalendar } from './calendar.js';
import { fetchContributions } from './github.js';
import { draw, parseSpec } from './output.js';

/** @param {NodeJS.ProcessEnv} env @param {{ fetch?: typeof fetch, log?: (text: string) => void }} [io] */
export async function runAction(env, { fetch, log = console.log } = {}) {
  const root = resolve(env.GITHUB_WORKSPACE || '.');
  const specs = (env.INPUT_OUTPUTS ?? '').split('\n').filter((line) => line.trim()).map(parseSpec);
  if (!specs.length) throw new Error('outputs is empty');
  for (const spec of specs) {
    const inside = relative(root, resolve(root, spec.path));
    if (inside.startsWith('..') || isAbsolute(inside)) throw new Error(`output is outside the workspace: "${spec.path}"`);
  }
  const name = (env.INPUT_USERNAME ?? '').trim();
  const { days, to } = await fetchContributions(name, env.INPUT_TOKEN ?? '', { fetch });
  const calendar = buildCalendar(days, { to });
  for (const spec of specs) {
    const file = resolve(root, spec.path);
    const svg = draw(calendar, name, spec);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, svg);
    log(`wrote ${spec.path} (${spec.design}, ${spec.theme})`);
  }
}

if (process.env.GITHUB_ACTIONS && process.env.INPUT_OUTPUTS !== undefined && !process.env.NODE_TEST_CONTEXT) {
  runAction(process.env).catch((error) => {
    // Workflow commands are line based; encode so that no message can start a new one.
    const text = String(error instanceof Error ? error.message : error).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
    console.log(`::error::${text}`);
    process.exitCode = 1;
  });
}
