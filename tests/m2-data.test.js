import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SPREADS } from '../src/ritual/deck.js';

const deck = JSON.parse(fs.readFileSync('data/deck.rws.json','utf8'));
const cat = JSON.parse(fs.readFileSync('data/m2/spreads.json','utf8'));

test('RWS deck is complete and unique', () => {
  assert.equal(deck.cards.length, 78);
  assert.equal(new Set(deck.cards.map(c=>c.card_id)).size, 78);
  assert.equal(deck.cards.filter(c=>c.arcana_type==='major').length, 22);
  for (const suit of ['Wands','Cups','Swords','Pentacles']) assert.equal(deck.cards.filter(c=>c.suit===suit).length, 14);
  for (const c of deck.cards) {
    assert.ok(c.image && c.thumb && c.card_id && c.card_back_id);
    assert.ok(['upright','reversed'].includes(c.orientation) === false); // orientation belongs to draw results, not cards
  }
});
test('court cards are 16 and keep court rank separately', () => {
  const court = deck.cards.filter(c=>c.court_rank);
  assert.equal(court.length, 16);
  for (const c of court) assert.ok(['Page','Knight','Queen','King'].includes(c.court_rank));
});
test('spread catalogue has 12 official + 2 legacy', () => {
  assert.equal(cat.spreads.length, 14);
  assert.equal(cat.spreads.filter(s=>s.source_type!=='legacy').length, 12);
  for (const s of cat.spreads) {
    assert.equal(s.positions.length, s.count, s.spread_id);
    assert.equal(s.layout.desktop.length, s.count, s.spread_id);
    assert.equal(s.layout.mobile.length, s.count, s.spread_id);
    assert.equal(new Set(s.positions.map(p=>p.position_id)).size, s.count);
    assert.ok(s.positions.every(p=>p.function_zh && p.order));
  }
  assert.equal(SPREADS.celtic.count, 10);
  assert.equal(SPREADS.year.count, 12);
});
test('Celtic Cross is a named Waite adaptation, not a generic claim', () => {
  const c = cat.spreads.find(s=>s.spread_id==='celtic');
  assert.equal(c.source_type, 'historical_adaptation');
  assert.ok(c.source_refs.includes('SRC-0108'));
  assert.match(c.notes, /Waite/);
  assert.match(c.notes, /Significator/);
  assert.equal(c.positions.find(p=>p.position_id==='crosses').order, 2);
});
