#!/usr/bin/env node
import { mkdir, realpath, writeFile } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';
import { buildCalendar } from './calendar.js';
import { fetchContributions } from './github.js';
import { readGitLog } from './gitlog.js';
import { draw, parseSpec } from './output.js';
import { THEMES } from './svg.js';

const HELP = `gitkolam: your year on GitHub as one unbroken line

Usage
  gitkolam <username>            contributions of a GitHub user (needs GITHUB_TOKEN)
  gitkolam --repo <path>         commits in a local repository (offline, no token)

Options
  -o, --out <file.svg>           where to write (default: kolam.svg, "-" for stdout)
  -t, --theme <name>             ${Object.keys(THEMES).join(', ')}
  -d, --design <name>            year (default) or medallion
      --author <text>            with --repo: only commits by this author
      --no-animate               draw a still picture
      --no-caption               leave out the text line
  -h, --help
`;

/** @param {string[]} argv @param {{ env?: NodeJS.ProcessEnv, fetch?: typeof fetch, out?: (text: string) => void, log?: (text: string) => void }} [io] */
export async function main(argv, io = {}) {
  const { env = process.env, out = (t) => process.stdout.write(t), log = (t) => process.stderr.write(`${t}\n`) } = io;
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      out: { type: 'string', short: 'o', default: 'kolam.svg' },
      theme: { type: 'string', short: 't', default: 'courtyard' },
      design: { type: 'string', short: 'd', default: 'year' },
      repo: { type: 'string' },
      author: { type: 'string' },
      'no-animate': { type: 'boolean', default: false },
      'no-caption': { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  if (values.help) return out(HELP);
  if (positionals.length + (values.repo === undefined ? 0 : 1) !== 1) throw new Error('give one GitHub username, or --repo <path>. See --help');

  const toStdout = values.out === '-';
  const query = new URLSearchParams({
    theme: values.theme, design: values.design, animate: String(!values['no-animate']), caption: String(!values['no-caption']),
  });
  const spec = parseSpec(`${toStdout ? 'stdout.svg' : values.out}?${query}`);

  let name;
  let calendar;
  if (values.repo !== undefined) {
    name = basename(await realpath(values.repo));
    const { days, last } = await readGitLog(values.repo, { author: values.author });
    if (!last) throw new Error('no commits found');
    calendar = buildCalendar(days, { to: last });
  } else {
    name = positionals[0];
    const { days, to } = await fetchContributions(name, env.GITHUB_TOKEN || env.GH_TOKEN || '', { fetch: io.fetch });
    calendar = buildCalendar(days, { to });
  }
  const svg = draw(calendar, name, spec);
  if (toStdout) return out(svg);
  await mkdir(dirname(resolve(spec.path)), { recursive: true });
  await writeFile(spec.path, svg);
  log(`${spec.path}: ${calendar.total} contributions over ${calendar.active} active days`);
}

if (process.argv[1] && import.meta.filename === await realpath(process.argv[1]).catch(() => '')) {
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`gitkolam: ${error instanceof Error ? error.message : error}\n`);
    process.exitCode = 1;
  });
}
