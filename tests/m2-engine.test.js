import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createDeckSession, remainingDrawIds, pickCards, reshuffle, RULE_ENGINE_VERSION } from '../src/ritual/session.js';
import { buildSessionRecord, buildReadingInput } from '../src/ritual/protocol.js';
const deck = JSON.parse(fs.readFileSync('data/deck.rws.json','utf8')).cards;
const knowledge = JSON.parse(fs.readFileSync('data/card-knowledge.json','utf8'));
test('every official spread draws exact unique cards', () => {
  for (const id of ['single','time','situation','relationship','choice','star','shadow','creative','celtic','seven','lunar','year']) {
    const s = createDeckSession(deck,id,{seed:2026,specimen:false,mode:'random',questionCategory:'self'});
    const ids = remainingDrawIds(s,[]);
    assert.equal(ids.length,s.spread.count,id);
    assert.equal(new Set(ids).size,ids.length,id);
    const p = pickCards(s,ids);
    assert.equal(p.session_status,'selected');
    assert.equal(p.draw_order.length,s.spread.count);
    assert.equal(Object.keys(p.orientation).length,s.spread.count);
  }
});
test('auto fill preserves earlier choices and does not reshuffle', () => {
  const s = createDeckSession(deck,'five',{seed:33,specimen:false,mode:'manual'});
  const first = [s.order[4].id,s.order[6].id];
  const before = s.order.map(c=>c.id).join(',');
  const next = remainingDrawIds(s,first);
  assert.equal(next.length,3);
  assert.equal(s.order.map(c=>c.id).join(','),before);
  const p = pickCards(s,[...first,...next]);
  assert.deepEqual(p.picked.slice(0,2).map(c=>c.id),first);
  assert.equal(new Set(p.picked.map(c=>c.id)).size,5);
});
test('cut/reshuffle never runs after selection', () => {
  const s = createDeckSession(deck,'three',{seed:7,specimen:false});
  const p = pickCards(s, remainingDrawIds(s,[]));
  assert.throws(() => reshuffle(p,'riffle',1), /Cannot reshuffle/);
});
test('protocol is stable and separates facts from interpretation boundaries', () => {
  const s = createDeckSession(deck,'time',{seed:99,specimen:false,mode:'random',question:'示例问题',questionCategory:'present'});
  const p = pickCards(s,remainingDrawIds(s,[]));
  p.session_status='revealed';
  const record = buildSessionRecord(p,{question:'示例问题'});
  assert.equal(record.rule_engine_version,RULE_ENGINE_VERSION);
  assert.equal(record.draw_order.length,3);
  assert.equal(record.selected_cards.length,3);
  const input = buildReadingInput(p,{knowledgeCards:knowledge.cards});
  assert.equal(input.protocol_version,'1.0.0');
  assert.equal(input.draw_facts.length,3);
  assert.ok(input.boundaries.ai_interpretation.includes('M2'));
  assert.ok(input.gaps.length >= 0);
});

test('manual mode supports a ten-card celtic selection from the 78-card order', () => {
  const s = createDeckSession(deck,'celtic',{seed:4242,specimen:true,mode:'manual'});
  const manual = s.order.slice(0,10).map(c=>c.id);
  const p = pickCards(s,manual);
  assert.equal(p.draw_mode,'manual');
  assert.equal(p.picked.length,10);
  assert.equal(new Set(p.picked.map(c=>c.id)).size,10);
  assert.equal(p.picked[0].position.position_id,'covers');
  assert.equal(p.picked[1].position.position_id,'crosses');
});
