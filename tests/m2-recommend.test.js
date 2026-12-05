import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, recommendSpread } from '../src/ritual/recommend.js';
test('all categories are explicit and deterministic', () => {
  assert.equal(CATEGORIES.length,9);
  for (const c of CATEGORIES) {
    const a=recommendSpread(c.id), b=recommendSpread(c.id);
    assert.equal(a.spread,b.spread);
    assert.ok(a.reason);
  }
  assert.equal(recommendSpread('relationship').spread,'relationship');
  assert.equal(recommendSpread('missing').spread,'three');
});
