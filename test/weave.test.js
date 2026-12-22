import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CROSS, HORZ, VERT, Weave } from '../src/weave.js';
import { rng } from '../src/rng.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

test('an open grid of c by r dots has gcd(c, r) lines, the classic mirror-curve result', () => {
  for (let c = 1; c <= 9; c++) {
    for (let r = 1; r <= 9; r++) assert.equal(new Weave(c, r).trace().loops.length, gcd(c, r), `${c}x${r}`);
  }
});

test('separating every pair of dots gives one ring per dot', () => {
  const w = new Weave(5, 4);
  for (const n of w.nodes()) w.set(n.x, n.y, w.separator(n));
  const { loops } = w.trace();
  assert.equal(loops.length, 20);
  assert.ok(loops.every((l) => l.length === 4));
});

test('random weaves: every strand is used exactly once and every loop closes', () => {
  const random = rng('weave');
  for (let i = 0; i < 200; i++) {
    const w = new Weave(1 + Math.floor(random() * 12), 1 + Math.floor(random() * 12));
    for (const n of w.nodes()) w.set(n.x, n.y, [CROSS, VERT, HORZ][Math.floor(random() * 3)]);
    const { loops, owner } = w.trace();
    assert.ok(owner.every((o) => o >= 0));
    assert.equal(loops.reduce((sum, l) => sum + l.length, 0), w.width * w.height);
    for (const loop of loops) {
      loop.forEach((p, k) => {
        const q = loop[(k + 1) % loop.length];
        assert.equal(Math.abs(p.x - q.x), 1);
        assert.equal(Math.abs(p.y - q.y), 1);
      });
    }
  }
});

test('only inner nodes can be set, and empty grids are refused', () => {
  const w = new Weave(3, 3);
  assert.throws(() => w.set(0, 1, CROSS), RangeError);
  assert.throws(() => w.set(1, 1, CROSS), RangeError);
  assert.throws(() => new Weave(0, 3), RangeError);
  assert.equal(w.nodes().length, 12);
});
