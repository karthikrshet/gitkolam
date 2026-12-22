import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildCalendar, toDate, toTime } from '../src/calendar.js';
import { busyLevel, joinAll, medallion, symmetryGroups, year } from '../src/designs.js';
import { rng } from '../src/rng.js';
import { CROSS, HORZ, VERT, Weave } from '../src/weave.js';

const TO = '2026-12-23';
export function fakeDays(seed, chance, to = TO) {
  const random = rng(seed);
  const end = toTime(to);
  return Array.from({ length: 371 }, (_, i) => ({
    date: toDate(end - i * 86_400_000),
    count: random() < chance ? 1 + Math.floor(random() * 12) : 0,
  }));
}
const cal = (seed, chance, weeks) => buildCalendar(fakeDays(seed, chance), { to: TO, weeks });

test('a year is always one unbroken line, from an empty year to a perfect one', () => {
  for (const chance of [0, 0.02, 0.2, 0.5, 0.8, 0.98, 1]) {
    for (let i = 0; i < 40; i++) {
      const { weave } = year(cal(`s${i}`, chance), `user${i}`);
      const { loops } = weave.trace();
      assert.equal(loops.length, 1, `chance ${chance}, seed ${i}`);
      assert.equal(loops[0].length, 4 * 53 * 7, 'the line passes every day');
    }
  }
});

test('joining works on any starting weave and removes one loop per change', () => {
  const random = rng('join');
  for (let i = 0; i < 300; i++) {
    const w = new Weave(1 + Math.floor(random() * 10), 1 + Math.floor(random() * 10));
    for (const n of w.nodes()) w.set(n.x, n.y, [CROSS, VERT, HORZ][Math.floor(random() * 3)]);
    const before = w.trace().loops.length;
    assert.equal(joinAll(w, random), before - 1);
    assert.equal(w.trace().loops.length, 1);
  }
});

test('the same person and year draw the same kolam; changing one day changes it', () => {
  const states = (days, name) => year(buildCalendar(days, { to: TO }), name).weave.state;
  const days = fakeDays('k', 0.5);
  assert.deepEqual(states(days, 'karthik'), states(days, 'karthik'));
  const changed = days.map((d, i) => (i === 100 ? { ...d, count: d.count ? 0 : 5 } : d));
  assert.notDeepEqual(states(days, 'karthik'), states(changed, 'karthik'));
});

const crossings = (calendar) => {
  const { weave } = year(calendar, 'x');
  return weave.nodes().filter((n) => weave.get(n.x, n.y) === CROSS).length / weave.nodes().length;
};

test('neighbouring busy days are woven together', () => {
  const half = fakeDays('w', 0).map((d, i) => ({ ...d, count: i < 180 ? 3 : 0 }));
  const { weave } = year(buildCalendar(half, { to: TO }), 'x');
  for (let y = 1; y < 14; y++) assert.equal(weave.get(90 + ((y + 1) % 2), y), CROSS);
  assert.equal(busyLevel(cal('some', 0.4)), 1);
});

test('someone active every day still gets a shape, not a plain grid', () => {
  const calendar = cal('daily', 1);
  assert.ok(busyLevel(calendar) > 1);
  assert.ok(crossings(calendar) < 0.8, `${crossings(calendar)} of the nodes cross`);
});

test('one commit every single day is all busy', () => {
  const same = fakeDays('s', 1).map((d) => ({ ...d, count: 1 }));
  assert.equal(busyLevel(buildCalendar(same, { to: TO })), 1);
});

test('the medallion looks the same after every turn and mirror', () => {
  for (let i = 0; i < 40; i++) {
    const { weave } = medallion(cal(`m${i}`, (i % 11) / 10), `u${i}`);
    const c = weave.cols;
    for (const n of weave.nodes()) {
      const here = weave.get(n.x, n.y);
      const turned = here === CROSS ? CROSS : here === VERT ? HORZ : VERT;
      assert.equal(weave.get(2 * c - n.y, n.x), turned, 'quarter turn');
      assert.equal(weave.get(2 * c - n.x, n.y), here, 'left-right mirror');
      assert.equal(weave.get(n.y, n.x), turned, 'diagonal mirror');
    }
  }
});

test('a 15 by 15 medallion has 56 groups, enough for a year of weeks', () => {
  const groups = symmetryGroups(new Weave(15, 15));
  assert.equal(groups.length, 56);
  assert.equal(groups.flat().length, 420);
  assert.ok(groups.every((g) => g.length === 4 || g.length === 8));
});

test('tiny calendars still work', () => {
  assert.equal(year(cal('t', 0.5, 1), 'x').weave.trace().loops.length, 1);
  assert.ok(medallion(cal('t', 0.5, 1), 'x').weave.trace().loops.length >= 1);
});
