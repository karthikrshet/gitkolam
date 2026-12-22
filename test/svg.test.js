import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildCalendar } from '../src/calendar.js';
import { year } from '../src/designs.js';
import { THEMES, escapeXml, loopPath, render } from '../src/svg.js';

const design = year(buildCalendar([{ date: '2026-12-01', count: 2 }], { to: '2026-12-23' }), 'x');

test('hostile names stay text', () => {
  const svg = render(design, { title: '"><script>alert(1)</script>', caption: "</text><image href='x' onload=1>&\u0000\ud800" });
  assert.ok(!/<script|<image|\u0000/.test(svg));
  assert.match(svg, /&lt;script&gt;/);
  assert.equal(escapeXml('ok 🎉 &'), 'ok 🎉 &amp;');
});

test('the picture is self-contained', () => {
  for (const theme of Object.keys(THEMES)) {
    const svg = render(design, { theme, caption: 'c' });
    assert.ok(!/href|url\(|<script|<foreignObject|\son\w+=/i.test(svg));
    assert.ok(!/NaN|undefined|Infinity/.test(svg));
    assert.equal(svg.match(/http[^"]*/g).join(), 'http://www.w3.org/2000/svg');
  }
});

test('one line means one path, small enough for a README', () => {
  const svg = render(design);
  assert.equal(svg.match(/class="k"/g).length, 1);
  assert.ok(svg.length < 60_000, `${svg.length} bytes`);
});

test('animation respects reduced motion and can be turned off', () => {
  assert.match(render(design), /prefers-reduced-motion:reduce/);
  assert.ok(!render(design, { animate: false }).includes('animation'));
});

test('a single dot is a round closed path', () => {
  const d = loopPath([{ x: 1, y: 0 }, { x: 2, y: 1 }, { x: 1, y: 2 }, { x: 0, y: 1 }], 10, 0, 0);
  assert.equal(d, 'M15 5Q20 10 15 15Q10 20 5 15Q0 10 5 5Q10 0 15 5Z');
});

test('sizes are bounded', () => {
  for (const options of [{ unit: 0 }, { unit: NaN }, { unit: 1e9 }, { seconds: 0 }, { seconds: Infinity }]) {
    assert.throws(() => render(design, options), RangeError);
  }
});
