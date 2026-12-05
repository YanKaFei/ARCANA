import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import { EVIDENCE_LEVELS, classifyCardEvidence, canUseForAI, gatePacketForAI } from '../src/knowledge/evidence-levels.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url)));
test('M6-A evidence levels are distinct and ordered',()=>{
 assert.equal(new Set(Object.values(EVIDENCE_LEVELS)).size,Object.values(EVIDENCE_LEVELS).length);
 assert.equal(canUseForAI('PARTIAL'),false);assert.equal(canUseForAI('QUOTE_VERIFIED'),true);assert.equal(canUseForAI('HUMAN_REVIEWED'),true);
});
test('M6-A conservative card classification',()=>{
 assert.equal(classifyCardEvidence(null),'UNVERIFIED');
 assert.equal(classifyCardEvidence({source_ids:['SRC-0108'],waite_part_iii:{locator:'x',quote:'q'}}),'PARTIAL');
 assert.equal(classifyCardEvidence({coverage:{human_reviewed:true}}),'HUMAN_REVIEWED');
 assert.equal(classifyCardEvidence({rights_status:'restricted'}),'RESTRICTED');
});
test('M6-A packet gate blocks PARTIAL evidence',()=>{
 const g=gatePacketForAI({card_evidence:[{card_id:'RWS-00',evidence_status:'PARTIAL'}]});
 assert.equal(g.ok,false);assert.equal(g.code,'EVIDENCE_GATE');
});
test('M6-A 15 test cases exist and no real calls',()=>{
 const x=read('data/m6/ai-eval-cases.json');assert.equal(x.cases.length,15);assert.equal(x.real_model_calls,0);assert.equal(x.status,'PREPARED_NOT_RUN');
});
test('M6-A C1-C4 counts are not inflated',()=>{
 const x=read('docs/m6/c1c4-fulltext.json');assert.equal(x.counts.total,102);assert.equal(x.counts.C1,102);assert.equal(x.counts.C2,102);assert.equal(x.counts.C3_exact,92);assert.equal(x.counts.C3_partial,10);assert.equal(x.counts.C4,0);assert.equal(x.counts.human,0);
});
test('M6-A production snapshot remains 7c4fc15',()=>{const x=read('data/knowledge/current.json');assert.equal(x.snapshot_id,'7c4fc15');});
test('M6-A Book T is present and not zero',()=>{const x=read('docs/m6/bookt-investigation.json');assert.equal(x.present,78);assert.equal(x.empty,0);});
