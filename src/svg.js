/**
 * Draw a design as a standalone SVG: no scripts, no fonts to fetch, no links, nothing external.
 */

/** @typedef {import('./designs.js').Design} Design */
/** @typedef {{ floor: string, line: string, dots: [string, string, string, string, string], text: string }} Theme */

/** @type {Record<string, Theme>} */
export const THEMES = {
  // White rice flour on a washed red-earth courtyard: how most kolams are really drawn.
  courtyard: { floor: '#8c3b2a', line: '#fff6e6', dots: ['#b0604d', '#f3c98b', '#f7b267', '#ffd166', '#ffffff'], text: '#fbe3cf' },
  light: { floor: '#ffffff', line: '#b3261e', dots: ['#d9d3cc', '#f2b880', '#e88c4a', '#cf5c2e', '#7a1f12'], text: '#57534e' },
  dark: { floor: '#0d1117', line: '#ffd9a0', dots: ['#30363d', '#8a5a2b', '#c07a33', '#f0a04b', '#fff1d6'], text: '#9aa4af' },
  indigo: { floor: '#1d1f4b', line: '#f4f1ff', dots: ['#3b3e7a', '#7fd1c7', '#a5e3b5', '#ffe08a', '#ffffff'], text: '#c9c7ee' },
  leaf: { floor: '#1f3d2b', line: '#f7fbe9', dots: ['#3c5f49', '#9ccb7a', '#c8df7b', '#ffe27a', '#ffffff'], text: '#cfe3cf' },
};

/** Text from the outside world must never become markup. @param {string} text */
export function escapeXml(text) {
  return text
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/**
 * One loop as a smooth closed path. The line passes through the middle of every strand and uses each
 * node as a control point: straight through a crossing, a round turn at a mirror.
 *
 * @param {import('./weave.js').Point[]} loop @param {number} unit @param {number} left @param {number} top
 */
export function loopPath(loop, unit, left, top) {
  const n = loop.length;
  const px = (/** @type {number} */ v) => num(left + v * unit);
  const py = (/** @type {number} */ v) => num(top + v * unit);
  const mid = (/** @type {number} */ i) => {
    const a = loop[i % n];
    const b = loop[(i + 1) % n];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  const first = mid(0);
  let d = `M${px(first.x)} ${py(first.y)}`;
  for (let i = 1; i <= n; i++) {
    const node = loop[i % n];
    const from = loop[(i - 1) % n];
    const to = loop[(i + 1) % n];
    const end = mid(i);
    const straight = node.x - from.x === to.x - node.x && node.y - from.y === to.y - node.y;
    d += straight ? `L${px(end.x)} ${py(end.y)}` : `Q${px(node.x)} ${py(node.y)} ${px(end.x)} ${py(end.y)}`;
  }
  return `${d}Z`;
}

/** @param {number} n */
function num(n) {
  return String(Math.round(n * 100) / 100);
}

/**
 * @param {Design} design
 * @param {{ theme?: string, unit?: number, title?: string, caption?: string, animate?: boolean, seconds?: number }} [options]
 */
export function render(design, options = {}) {
  const { theme: name = 'courtyard', unit = 8, title = 'Kolam', caption = '', animate = true, seconds = 12 } = options;
  if (!Object.hasOwn(THEMES, name)) throw new RangeError(`unknown theme "${name}", try one of: ${Object.keys(THEMES).join(', ')}`);
  if (!(unit >= 2 && unit <= 64)) throw new RangeError('unit must be between 2 and 64');
  if (!(seconds > 0 && seconds <= 120)) throw new RangeError('seconds must be between 0 and 120');
  const theme = THEMES[name];
  const { weave, dots } = design;
  const pad = unit * 2;
  const foot = caption ? 22 : 0;
  const width = weave.width * unit + pad * 2;
  const height = weave.height * unit + pad * 2 + foot;
  const { loops } = weave.trace();

  const motion = animate
    ? `.k{stroke-dasharray:1;animation:k ${num(seconds)}s ease-in-out both}@keyframes k{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}`
      + '@media(prefers-reduced-motion:reduce){.k{animation:none}}'
    : '';
  const radius = [0.13, 0.17, 0.21, 0.25, 0.29].map((r) => num(r * unit));
  const groups = [0, 1, 2, 3, 4].map((level) => {
    const marks = dots.filter((dot) => dot.level === level)
      .map((dot) => `M${num(pad + dot.x * unit)} ${num(pad + dot.y * unit)}h0`).join('');
    return marks && `<path d="${marks}" stroke="${theme.dots[level]}" stroke-width="${num(Number(radius[level]) * 2)}"/>`;
  }).join('');
  const lines = loops.map((loop) => `<path class="k" pathLength="1" d="${loopPath(loop, unit, pad, pad)}"/>`).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${num(width)} ${num(height)}" width="${num(width)}" height="${num(height)}" role="img" aria-labelledby="t">`
    + `<title id="t">${escapeXml(title)}</title>`
    + `<style>${motion}</style>`
    + `<rect width="100%" height="100%" rx="${num(unit)}" fill="${theme.floor}"/>`
    + `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${groups}`
    + `<g stroke="${theme.line}" stroke-width="${num(unit * 0.2)}">${lines}</g></g>`
    + (caption ? `<text x="${num(pad)}" y="${num(height - 12)}" fill="${theme.text}" font-family="ui-sans-serif,system-ui,sans-serif" font-size="12">${escapeXml(caption)}</text>` : '')
    + '</svg>\n';
}
