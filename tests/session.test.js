import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createDeckSession, pickCards } from '../src/ritual/session.js';
const deck = JSON.parse(fs.readFileSync('data/deck.rws.json', 'utf8')).cards;

test('a session is a permutation of all 78 physical cards', () => {
  const s = createDeckSession(deck, 'three', { seed: 1225906 });
  assert.equal(s.order.length, 78);
  assert.equal(new Set(s.order.map(c => c.id)).size, 78);
  assert.deepEqual(s.order.map(c => c.id).sort(), deck.map(c => c.id).sort());
});

test('orientation and order are fixed at shuffle time', () => {
  const s = createDeckSession(deck, 'three', { seed: 99 });
  assert.ok(s.order.every(c => c.orientation === 'upright' || c.orientation === 'reversed'));
  const snapshot = s.order.map(c => [c.id, c.orientation]);
  pickCards(s, s.order.slice(0,3).map(c => c.id));
  assert.deepEqual(s.order.map(c => [c.id, c.orientation]), snapshot);
});

test('same seed produces identical order, orientation and selection', () => {
  const a = createDeckSession(deck, 'five', { seed: 'same' });
  const b = createDeckSession(deck, 'five', { seed: 'same' });
  assert.deepEqual(a.order.map(c => [c.id, c.orientation]), b.order.map(c => [c.id, c.orientation]));
  const ids = a.order.slice(2,7).map(c => c.id);
  assert.deepEqual(pickCards(a, ids).picked.map(c => c.id), pickCards(b, ids).picked.map(c => c.id));
});

test('user selection maps to the actual shuffled card and position', () => {
  const s = createDeckSession(deck, 'three', { seed: 5 });
  const ids = [s.order[10].id, s.order[40].id, s.order[70].id];
  const r = pickCards(s, ids);
  assert.deepEqual(r.picked.map(c => c.id), ids);
  assert.deepEqual(r.picked.map(c => c.position.id), ['arriving','asked','withheld']);
  assert.equal(r.picked[1].orientation, s.order[40].orientation);
});

test('duplicate physical cards are rejected', () => {
  const s = createDeckSession(deck, 'three', { seed: 7 });
  assert.throws(() => pickCards(s, [s.order[0].id, s.order[1].id, s.order[0].id]), /cannot repeat/);
});

test('reversal frequency is about 50% over many sessions', () => {
  let n = 0, rev = 0;
  for (let seed=0; seed<300; seed++) {
    const s = createDeckSession(deck, 'three', { seed });
    for (const c of s.order) { n++; if (c.orientation === 'reversed') rev++; }
  }
  assert.ok(Math.abs(rev/n - .5) < .01, `${rev}/${n}`);
});

test('spread counts are 1, 3 and 5 for the M1 UI', () => {
  for (const [id, count] of [['single',1],['three',3],['five',5]]) {
    const s = createDeckSession(deck, id, { seed: 1 });
    const r = pickCards(s, s.order.slice(0,count).map(c => c.id));
    assert.equal(r.picked.length, count);
  }
});

test('riffle, group and free-flow reshuffles all produce valid permutations', async () => {
  const { reshuffle } = await import('../src/ritual/session.js');
  for (const method of ['riffle','group','free-flow']) {
    const s = createDeckSession(deck, 'three', { seed: 42 });
    const before = s.order.map(c => c.id).join(',');
    reshuffle(s, method, 123456);
    assert.equal(s.order.length, 78);
    assert.equal(new Set(s.order.map(c => c.id)).size, 78);
    assert.notEqual(s.order.map(c => c.id).join(','), before, method);
    assert.equal(s.shuffleMethod, method);
  }
});
