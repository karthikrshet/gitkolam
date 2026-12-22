import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hash, rng, shuffle } from '../src/rng.js';

test('hash matches the published FNV-1a vectors', () => {
  assert.equal(hash(''), 0x811c9dc5);
  assert.equal(hash('a'), 0xe40c292c);
  assert.equal(hash('foobar'), 0xbf9cf968);
});

test('the same seed gives the same sequence, a different seed does not', () => {
  const take = (seed) => { const r = rng(seed); return Array.from({ length: 5 }, r); };
  assert.deepEqual(take('kolam'), take('kolam'));
  assert.notDeepEqual(take('kolam'), take('kolan'));
  assert.ok(take('x').every((n) => n >= 0 && n < 1));
});

test('shuffle keeps every item and leaves the input alone', () => {
  const input = [1, 2, 3, 4, 5, 6];
  const out = shuffle(input, rng('s'));
  assert.deepEqual([...out].sort(), input);
  assert.deepEqual(input, [1, 2, 3, 4, 5, 6]);
});
