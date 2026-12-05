import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { drawSpread, SPREADS } from '../src/ritual/deck.js';

const deck = JSON.parse(fs.readFileSync('data/deck.rws.json', 'utf8')).cards;

test('deck has 78 unique cards: 22 majors, 56 minors, 14 per suit', () => {
  assert.equal(deck.length, 78);
  assert.equal(new Set(deck.map(c => c.id)).size, 78);
  assert.equal(deck.filter(c => c.arcana === 'Major').length, 22);
  for (const suit of ['Wands','Cups','Swords','Pentacles']) assert.equal(deck.filter(c => c.suit === suit).length, 14);
});

test('every card points at an existing optimized image', () => {
  for (const c of deck) for (const p of [c.image, c.thumb]) assert.ok(fs.existsSync('public' + p), p);
});

test('deterministic draw: same seed and deck produce identical cards and orientations', () => {
  const a = drawSpread(deck, 'three', { seed: 'abc' });
  const b = drawSpread(deck, 'three', { seed: 'abc' });
  assert.deepEqual(a.cards.map(c => [c.id, c.orientation]), b.cards.map(c => [c.id, c.orientation]));
});

test('no duplicate physical card in one spread, for 1000 seeds', () => {
  for (let i = 0; i < 1000; i++) {
    const d = drawSpread(deck, 'three', { seed: i });
    assert.equal(new Set(d.cards.map(c => c.id)).size, 3);
  }
});

test('spread sizes and positions match the declared rules', () => {
  for (const [id, spread] of Object.entries(SPREADS)) {
    const d = drawSpread(deck, id, { seed: 7 });
    assert.equal(d.cards.length, spread.count, id);
    assert.equal(d.cards[0].position.id, spread.positions[0].id);
  }
});

test('reversal rate is approximately 50% over 10,000 draws', () => {
  let rev = 0, total = 0;
  for (let i = 0; i < 10000; i++) {
    const d = drawSpread(deck, 'three', { seed: i });
    for (const c of d.cards) { total++; if (c.orientation === 'reversed') rev++; }
  }
  assert.ok(Math.abs(rev / total - .5) < .015, `got ${rev}/${total}`);
});

test('reversals can be disabled without changing card selection', () => {
  const a = drawSpread(deck, 'three', { seed: 99, reversals: true });
  const b = drawSpread(deck, 'three', { seed: 99, reversals: false });
  assert.deepEqual(a.cards.map(c => c.id), b.cards.map(c => c.id));
  assert.ok(b.cards.every(c => c.orientation === 'upright'));
});

test('the transparent specimen seed draws the published three cards in order', () => {
  const d = drawSpread(deck, 'three', { seed: 1225906 });
  assert.deepEqual(d.cards.map(c => c.id), ['RWS-00','RWS-12','RWS-40']);
});
