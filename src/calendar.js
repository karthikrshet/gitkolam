/**
 * A year of activity as a grid: one column per week (Sunday first), one row per weekday.
 *
 * @typedef {{ date: string, count: number }} Day
 * @typedef {{ date: string, count: number, level: 0|1|2|3|4 } | null} Cell
 * @typedef {{ weeks: number, cells: Cell[][], total: number, active: number, from: string, to: string }} Calendar
 */

const DAY = 86_400_000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** @param {string} date */
export function toTime(date) {
  const time = ISO.test(date) ? Date.parse(`${date}T00:00:00Z`) : NaN;
  if (Number.isNaN(time) || toDate(time) !== date) throw new TypeError(`not a calendar date: ${JSON.stringify(date)}`);
  return time;
}

/** @param {number} time */
export function toDate(time) {
  return new Date(time).toISOString().slice(0, 10);
}

/**
 * Build the grid of whole weeks that ends in the week of `to`. Days outside the data are quiet days;
 * cells after `to` are null, because they have not happened yet.
 *
 * @param {Iterable<Day>} days @param {{ to: string, weeks?: number }} options @returns {Calendar}
 */
export function buildCalendar(days, { to, weeks = 53 }) {
  if (!Number.isInteger(weeks) || weeks < 1 || weeks > 106) throw new RangeError('weeks must be between 1 and 106');
  const end = toTime(to);
  const start = end - new Date(end).getUTCDay() * DAY - (weeks - 1) * 7 * DAY;

  /** @type {Map<string, number>} */
  const counts = new Map();
  for (const { date, count } of days) {
    if (!Number.isSafeInteger(count) || count < 0) throw new TypeError(`bad count for ${date}: ${count}`);
    const time = toTime(date);
    if (time >= start && time <= end) counts.set(date, (counts.get(date) ?? 0) + count);
  }

  const level = levels([...counts.values()]);
  /** @type {Cell[][]} */
  const cells = [];
  let total = 0;
  let active = 0;
  for (let w = 0; w < weeks; w++) {
    /** @type {Cell[]} */
    const column = [];
    for (let d = 0; d < 7; d++) {
      const time = start + (w * 7 + d) * DAY;
      if (time > end) {
        column.push(null);
        continue;
      }
      const date = toDate(time);
      const count = counts.get(date) ?? 0;
      total += count;
      if (count) active++;
      column.push({ date, count, level: level(count) });
    }
    cells.push(column);
  }
  return { weeks, cells, total, active, from: toDate(start), to };
}

/**
 * Four levels by quartile of the active days, so one huge day does not flatten the rest of the year.
 * @param {number[]} counts @returns {(count: number) => 0|1|2|3|4}
 */
export function levels(counts) {
  const active = counts.filter((n) => n > 0).sort((a, b) => a - b);
  const at = (/** @type {number} */ q) => active[Math.min(active.length - 1, Math.floor(q * active.length))] ?? 0;
  const [a, b, c] = [at(0.25), at(0.5), at(0.75)];
  return (n) => (n <= 0 ? 0 : n > c ? 4 : n > b ? 3 : n > a ? 2 : 1);
}
