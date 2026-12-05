import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const k = JSON.parse(fs.readFileSync('data/card-knowledge.json','utf8'));
const c = JSON.parse(fs.readFileSync('data/atlas-coverage.json','utf8'));

test('78 cards have a compact source-located knowledge record', () => {
  assert.equal(k.count, 78);
  assert.equal(Object.keys(k.cards).length, 78);
  assert.deepEqual(k.missing, []);
  for (const [id, v] of Object.entries(k.cards)) {
    assert.ok(v.record, id);
    assert.ok(v.quote_en.length > 20, id);
    assert.ok(v.path.startsWith('vault/records/'), id);
  }
});

test('22 majors have the M54 machine draft Chinese entry', () => {
  const zh = Object.values(k.cards).filter(x => x.quote_zh);
  assert.equal(zh.length, 22);
});

test('coverage stays honest: 5 deep, 0 human reviewed, 16 court ambiguous', () => {
  assert.equal(c.summary.deep_dossiers, 5);
  assert.equal(c.summary.base_only, 73);
  assert.equal(c.summary.human_reviewed, 0);
  assert.equal(c.summary.book_t_ambiguous, 16);
  assert.equal(c.summary.waite_part_ii_full_translation, 10);
});
