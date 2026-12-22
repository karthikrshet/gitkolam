import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildCalendar, levels } from '../src/calendar.js';

test('columns are Sunday-first weeks ending in the week of "to"', () => {
  const cal = buildCalendar([{ date: '2026-12-23', count: 3 }], { to: '2026-12-23' }); // a Wednesday
  assert.equal(cal.cells.length, 53);
  assert.equal(cal.cells[52][0].date, '2026-12-20');
  assert.equal(cal.cells[52][3].count, 3);
  assert.equal(cal.cells[52][4], null, 'tomorrow has not happened');
  assert.equal(cal.from, '2025-12-21');
  assert.equal(cal.total, 3);
  assert.equal(cal.active, 1);
});

test('leap day exists and repeated dates add up', () => {
  const cal = buildCalendar([{ date: '2028-02-29', count: 1 }, { date: '2028-02-29', count: 4 }], { to: '2028-03-04', weeks: 1 });
  assert.equal(cal.cells[0][2].date, '2028-02-29');
  assert.equal(cal.cells[0][2].count, 5);
});

test('days outside the window are ignored', () => {
  assert.equal(buildCalendar([{ date: '2020-01-01', count: 9 }, { date: '2027-01-01', count: 9 }], { to: '2026-12-23' }).total, 0);
});

test('bad input is refused, not drawn', () => {
  for (const date of ['2026-02-30', '2026-1-1', 'today', '']) {
    assert.throws(() => buildCalendar([{ date, count: 1 }], { to: '2026-12-23' }), TypeError);
  }
  for (const count of [-1, 1.5, NaN, Infinity]) {
    assert.throws(() => buildCalendar([{ date: '2026-12-01', count }], { to: '2026-12-23' }), TypeError);
  }
  assert.throws(() => buildCalendar([], { to: '2026-12-23', weeks: 0 }), RangeError);
});

test('levels rank days and survive one outlier', () => {
  const level = levels([1, 2, 3, 4, 5, 6, 7, 1000]);
  assert.equal(level(0), 0);
  assert.equal(level(1), 1);
  assert.equal(level(4), 2);
  assert.equal(level(1000), 4);
  assert.ok(level(7) >= 3);
  assert.equal(levels([])(0), 0);
});
