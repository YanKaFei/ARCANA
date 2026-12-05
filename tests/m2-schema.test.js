import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';

const read = p => JSON.parse(fs.readFileSync(p,'utf8'));
const ajv = new Ajv({strict:false, allErrors:true}); addFormats(ajv);
for (const f of ['card.schema.json','deck.schema.json','spread.schema.json','spreads.schema.json','session.schema.json','reading-input.schema.json']) ajv.addSchema(read(`data/m2/schemas/${f}`), f);
test('deck validates', () => { const ok=ajv.getSchema('deck.schema.json')(read('data/deck.rws.json')); assert.equal(ok,true,JSON.stringify(ajv.errors)); });
test('spreads validate', () => { const ok=ajv.getSchema('spreads.schema.json')(read('data/m2/spreads.json')); assert.equal(ok,true,JSON.stringify(ajv.errors)); });
test('session example validates', () => { const ok=ajv.getSchema('session.schema.json')(read('data/m2/examples/session.example.json')); assert.equal(ok,true,JSON.stringify(ajv.errors)); });
test('reading input example validates', () => { const ok=ajv.getSchema('reading-input.schema.json')(read('data/m2/examples/reading-input.example.json')); assert.equal(ok,true,JSON.stringify(ajv.errors)); });
