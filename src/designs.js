/**
 * The two designs. Both turn activity into node states; neither ever reads the clock or Math.random.
 */

import { CROSS, HORZ, VERT, Weave } from './weave.js';
import { rng, shuffle } from './rng.js';

/** @typedef {import('./calendar.js').Calendar} Calendar */
/** @typedef {{ weave: Weave, dots: { x: number, y: number, level: number, title: string }[], joined: number }} Design */

/**
 * The year: one dot per day. Where two neighbouring days were both active the line crosses between
 * them; around a quiet day it curls away. Then loops are joined until a single line remains.
 *
 * @param {Calendar} calendar @param {string} seed @returns {Design}
 */
export function year(calendar, seed) {
  const weave = new Weave(calendar.weeks, 7);
  const busy = (/** @type {number} */ x, /** @type {number} */ y) => (calendar.cells[(x - 1) / 2][(y - 1) / 2]?.count ?? 0) > 0;
  for (const node of weave.nodes()) {
    const { x, y } = node;
    const woven = x % 2 === 0 ? busy(x - 1, y) && busy(x + 1, y) : busy(x, y - 1) && busy(x, y + 1);
    weave.set(x, y, woven ? CROSS : weave.separator(node));
  }
  const joined = joinAll(weave, rng(`year:${seed}`));
  const dots = calendar.cells.flatMap((week, w) =>
    week.map((day, d) => ({
      x: 2 * w + 1,
      y: 2 * d + 1,
      level: day?.level ?? 0,
      title: day ? `${day.date}: ${day.count}` : '',
    })));
  return { weave, dots, joined };
}

/**
 * Change nodes until one closed line remains, and return how many were changed.
 *
 * At a node where two different loops meet, a mirror becomes a crossing and a crossing becomes a
 * mirror. Either change splices those two loops into one, so every step removes exactly one loop.
 * The grid is connected, so while two loops exist they must meet somewhere.
 *
 * @param {Weave} weave @param {() => number} random
 */
export function joinAll(weave, random) {
  const { loops, owner } = weave.trace();
  const parent = loops.map((_, i) => i);
  const find = (/** @type {number} */ i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  let left = loops.length;
  let joined = 0;
  // Mirrors first: opening one adds a crossing and leaves the woven, active parts untouched.
  const order = shuffle(weave.nodes(), random);
  for (const wantCross of [false, true]) {
    for (const node of order) {
      if (left === 1) return joined;
      const state = weave.get(node.x, node.y);
      if ((state === CROSS) !== wantCross) continue;
      const ids = weave.strandsAt(node, owner).map(find);
      const other = ids.find((id) => id !== ids[0]);
      if (other === undefined) continue;
      weave.set(node.x, node.y, state === CROSS ? weave.separator(node) : CROSS);
      parent[find(other)] = ids[0];
      left--;
      joined++;
    }
  }
  return joined;
}

/**
 * The medallion: a square kolam with four-fold turning symmetry. The newest 55 weeks sit in rings,
 * oldest at the centre. A busy week crosses, a middling one opens, a quiet one closes.
 *
 * An 11 by 11 grid has 220 inner nodes, which is 55 groups of four under quarter turns.
 *
 * @param {Calendar} calendar @param {string} seed @returns {Design}
 */
export function medallion(calendar, seed) {
  const size = 11;
  const weave = new Weave(size, size);
  const orbits = quarterTurns(weave);
  const weeks = calendar.cells.map((week) => week.reduce((sum, day) => sum + (day?.count ?? 0), 0));
  const active = weeks.filter((n) => n > 0).sort((a, b) => a - b);
  const middle = active[Math.floor(active.length / 2)] ?? 0;
  const random = rng(`medallion:${seed}`);
  const recent = weeks.slice(-orbits.length);

  orbits.forEach((orbit, i) => {
    const count = recent[i];
    const kind = count === undefined ? 'cross' : count === 0 ? 'close' : count >= middle ? 'cross' : 'open';
    setOrbit(weave, orbit, kind);
  });

  // A hand-drawn kolam likes few, long lines. Turn single orbits while that joins loops.
  let lines = weave.trace().loops.length;
  let joined = 0;
  for (const orbit of shuffle(orbits, random)) {
    if (lines === 1) break;
    const before = orbit.map((n) => weave.get(n.x, n.y));
    if (before[0] === CROSS) continue;
    setOrbit(weave, orbit, 'cross');
    const now = weave.trace().loops.length;
    if (now < lines) {
      lines = now;
      joined++;
    } else {
      orbit.forEach((n, k) => weave.set(n.x, n.y, before[k]));
    }
  }

  const dots = [];
  const centre = size;
  for (let y = 1; y < 2 * size; y += 2) {
    for (let x = 1; x < 2 * size; x += 2) {
      const ring = Math.max(Math.abs(x - centre), Math.abs(y - centre)) / 2;
      dots.push({ x, y, level: 4 - Math.min(4, Math.floor(ring)), title: '' });
    }
  }
  return { weave, dots, joined };
}

/** Groups of nodes that a quarter turn maps onto each other, from the centre outwards. @param {Weave} weave */
export function quarterTurns(weave) {
  const c = weave.cols;
  const seen = new Set();
  /** @type {import('./weave.js').Point[][]} */
  const orbits = [];
  const distance = (/** @type {{x:number,y:number}} */ n) => (n.x - c) ** 2 + (n.y - c) ** 2;
  for (const start of weave.nodes().sort((a, b) => distance(a) - distance(b) || a.y - b.y || a.x - b.x)) {
    if (seen.has(weave.index(start.x, start.y))) continue;
    const orbit = [];
    let node = start;
    do {
      orbit.push(node);
      seen.add(weave.index(node.x, node.y));
      node = { x: 2 * c - node.y, y: node.x };
    } while (node.x !== start.x || node.y !== start.y);
    orbits.push(orbit);
  }
  return orbits;
}

/** @param {Weave} weave @param {import('./weave.js').Point[]} orbit @param {'cross'|'open'|'close'} kind */
function setOrbit(weave, orbit, kind) {
  for (const node of orbit) {
    const wall = weave.separator(node);
    // "open" is the mirror at right angles to the wall: the line runs around both dots together.
    weave.set(node.x, node.y, kind === 'cross' ? CROSS : kind === 'close' ? wall : wall === VERT ? HORZ : VERT);
  }
}
