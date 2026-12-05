import test from 'node:test';
import assert from 'node:assert/strict';
import { createDeckSession, remainingDrawIds, pickCards } from '../src/ritual/session.js';
import deck from '../data/deck.rws.json' with { type: 'json' };

const cards = deck.cards;
test('random session is a unique 78-card permutation', () => {
  const s = createDeckSession(cards, 'three', { seed: 12345, specimen: false });
  assert.equal(s.order.length, 78);
  assert.equal(new Set(s.order.map(c => c.id)).size, 78);
  assert.equal(s.spread.count, 3);
});
test('sequential draw is without replacement and respects remaining positions', () => {
  const s = createDeckSession(cards, 'five', { seed: 9876, specimen: false });
  const first = remainingDrawIds(s, []);
  assert.equal(first.length, 5);
  assert.equal(new Set(first).size, 5);
  const two = remainingDrawIds(s, first.slice(0, 2));
  assert.equal(two.length, 3);
  assert.equal(two.some(id => first.slice(0, 2).includes(id)), false);
  const all = remainingDrawIds(s, first);
  assert.equal(all.length, 0);
});
test('auto fill keeps earlier picks and never repeats a card', () => {
  const s = createDeckSession(cards, 'three', { seed: 4242, specimen: false });
  const first2 = [s.order[10].id, s.order[42].id];
  const next = remainingDrawIds(s, first2);
  assert.equal(next.length, 1);
  assert.ok(!first2.includes(next[0]));
  const done = pickCards(s, [...first2, next[0]]);
  assert.equal(new Set(done.picked.map(c => c.id)).size, 3);
  assert.deepEqual(done.picked.slice(0, 2).map(c => c.id), first2);
  assert.equal(new Set(done.picked.map(c => c.id)).size, 3);
});
test('specimen rows are explicitly distinct from formal rows', () => {
  const formal = createDeckSession(cards, 'three', { seed: 1, specimen: false });
  const demo = createDeckSession(cards, 'three', { seed: 1, specimen: true });
  assert.equal(formal.specimen, false);
  assert.equal(demo.specimen, true);
});
