import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import Ajv from 'ajv'; import addFormats from 'ajv-formats';
import { CARDS, SOURCES, MANIFEST, SNAPSHOT, getCard, getRelations, TRADITIONS } from '../src/knowledge/retrieval.js';
import { searchKnowledge } from '../src/knowledge/search.js';
import { assessQuery } from '../src/knowledge/verify.js';
import { buildEvidencePacket } from '../src/knowledge/evidence.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
test('M3 snapshot and 78-card mapping are complete and unique',()=>{
 assert.equal(SNAPSHOT.id,'7c4fc15'); assert.equal(MANIFEST.atlas_commit,'7c4fc15'); assert.equal(CARDS.length,78); assert.equal(new Set(CARDS.map(c=>c.card_id)).size,78); assert.ok(CARDS.every(c=>c.record_id&&c.coverage.identity));
});
test('coverage is honest: 78 Part III, 22 Part II, 3 image, 0 human',()=>{
 assert.equal(MANIFEST.coverage.waite_part_iii,78); assert.equal(MANIFEST.coverage.waite_part_ii,22); assert.equal(MANIFEST.coverage.image_analysis,3); assert.equal(MANIFEST.coverage.human_reviewed,0); assert.equal(MANIFEST.coverage.deep_dossier,5);
});
test('exact IDs and names retrieve the correct card',()=>{
 assert.equal(searchKnowledge('RWS-00').results[0].id,'card:RWS-00'); assert.equal(searchKnowledge('愚者',{limit:5}).results[0].id,'card:RWS-00'); assert.equal(getCard('RWS-77').record_id,'RSCH-0096');
});
test('negative and false attribution queries are not forced into evidence',()=>{
 for(const q of ['RWS-99','zzzz qqqq 987654','Crowley authored The Pictorial Key to the Tarot','RWS-00 希伯来字母对应 Tav']) assert.equal(assessQuery(q).unknown,true,q);
 assert.equal(assessQuery('Waite wrote The Pictorial Key to the Tarot').status,'supported');
});
test('relations and traditions are explicit, not semantic guesses',()=>{
 const r=getRelations('RWS-00',{depth:1,statuses:['derived']}); assert.ok(r.some(x=>x.predicate==='card_dossier')); assert.ok(!r.some(x=>x.status==='accepted'&&x.origin==='arcana'));
 assert.ok(TRADITIONS.some(t=>t.id==='rws')); assert.ok(TRADITIONS.some(t=>t.id==='golden-dawn-book-t'));
});
test('evidence packets for all five sizes are schema-valid and bounded',()=>{
 const ajv=new Ajv({strict:false,allErrors:true}); addFormats(ajv); ajv.addSchema(read('data/knowledge/schemas/reading-evidence-packet.schema.json'),'p'); for(const f of ['single-card','three-card','five-card','celtic-ten','year-twelve']){const p=read(`data/knowledge/examples/evidence-${f}.json`); assert.ok(ajv.getSchema('p')(p),f); assert.ok(p.card_evidence.length>=1); assert.ok(p.interpretation_boundaries.length); assert.equal(new Set(p.source_passages.map(x=>x.passage_id)).size,p.source_passages.length); assert.ok(JSON.stringify(p).length<80000);}
});
test('public sources never expose metadata_only/restricted bodies',()=>{
 const records=read('data/knowledge/indexes/current/records.json').records; for(const r of records) if(['metadata_only','restricted'].includes(r.rights_status)) { assert.equal(r.body_public,null); assert.equal(r.excerpt_public,null); assert.deepEqual(r.sections_public,[]); }
});
