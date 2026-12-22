/** Shared by the CLI and the Action: one line of text describes one picture. */

import { medallion, year } from './designs.js';
import { render } from './svg.js';

const DESIGNS = { year, medallion };
/** @typedef {{ path: string, design: 'year'|'medallion', theme: string, animate: boolean, caption: boolean }} Spec */

/**
 * "dist/kolam.svg?theme=dark&design=medallion&animate=false&caption=false"
 * @param {string} line @returns {Spec}
 */
export function parseSpec(line) {
  const [path, query = ''] = line.trim().split(/\?(.*)/s);
  if (!path.endsWith('.svg')) throw new Error(`output must be an .svg file: "${path}"`);
  const params = new URLSearchParams(query);
  for (const key of params.keys()) {
    if (!['theme', 'design', 'animate', 'caption'].includes(key)) throw new Error(`unknown option "${key}" in "${line.trim()}"`);
  }
  const design = params.get('design') ?? 'year';
  if (!Object.hasOwn(DESIGNS, design)) throw new Error(`unknown design "${design}", try year or medallion`);
  return {
    path,
    design: /** @type {Spec['design']} */ (design),
    theme: params.get('theme') ?? 'courtyard',
    animate: flag(params, 'animate'),
    caption: flag(params, 'caption'),
  };
}

/** @param {URLSearchParams} params @param {string} key */
function flag(params, key) {
  const value = params.get(key) ?? 'true';
  if (value !== 'true' && value !== 'false') throw new Error(`${key} must be true or false`);
  return value === 'true';
}

/** @param {import('./calendar.js').Calendar} calendar @param {string} name @param {Omit<Spec, 'path'>} spec */
export function draw(calendar, name, spec) {
  const design = DESIGNS[spec.design](calendar, name);
  const lines = design.weave.trace().loops.length;
  const count = `${calendar.total.toLocaleString('en-US')} contribution${calendar.total === 1 ? '' : 's'}`;
  const drawn = lines === 1 ? 'one unbroken line' : `${lines} lines`;
  return render(design, {
    theme: spec.theme,
    animate: spec.animate,
    unit: spec.design === 'year' ? 8 : 14,
    title: `${name}: ${count} from ${calendar.from} to ${calendar.to}, drawn as a kolam with ${drawn}`,
    caption: spec.caption ? `${name} · ${count} · ${drawn}` : '',
  });
}
