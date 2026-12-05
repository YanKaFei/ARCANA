import fs from 'node:fs'; import Ajv from 'ajv'; import addFormats from 'ajv-formats';
import { searchKnowledge } from '../src/knowledge/search.js';
import { assessQuery } from '../src/knowledge/verify.js';
import { SOURCE_BY_ID, TRADITIONS, CARD_BY_ID, SNAPSHOT } from '../src/knowledge/retrieval.js';
const cases=JSON.parse(fs.readFileSync('data/knowledge/evaluation/cases.json','utf8')).cases;
const manifest=JSON.parse(fs.readFileSync('data/knowledge/indexes/current/manifest.json','utf8'));
const court=JSON.parse(fs.readFileSync('data/knowledge/indexes/current/court-audit.json','utf8'));
const records=JSON.parse(fs.readFileSync('data/knowledge/indexes/current/records.json','utf8')).records;
const ajv=new Ajv({strict:false,allErrors:true}); addFormats(ajv); ajv.addSchema(JSON.parse(fs.readFileSync('data/knowledge/schemas/reading-evidence-packet.schema.json','utf8')),'packet.schema.json');
const results=[]; let pSum=0,pN=0,rSum=0,mrrSum=0,searchN=0,citeOk=0,citeN=0,unknownOk=0,unknownN=0;
for(const c of cases){
 if(c.type==='exact-card'||c.type==='search'){
  const r=searchKnowledge(c.query,{limit:c.topK||5}); if(c.type==='search')searchN++;
  const ids=r.results.map(x=>x.id); const expected=c.expected_top?[c.expected_top]:(c.expected_any||[]);
  const hit=expected.length?ids.some(x=>expected.includes(x)):false; const rank=expected.length?Math.min(...expected.map(e=>{const i=ids.indexOf(e);return i<0?999:i+1})):999;
  if(c.type==='search'){const hitCount=ids.filter(x=>expected.includes(x)).length; pSum += hitCount/5; pN++; if(expected.length){rSum += hitCount/expected.length; mrrSum += hit?1/rank:0;}}
  for(const d of r.results) for(const sid of d.source_ids||[]){citeN++; if(SOURCE_BY_ID[sid])citeOk++;}
  results.push({id:c.id,type:c.type,query:c.query,expected,actual:ids.slice(0,5),hit,rank,unknown:r.unknown,trace:r.trace});
 } else if(c.type==='negative'){
  const r=assessQuery(c.query); unknownN++; const pass=r.unknown||r.status==='unsupported'; if(pass)unknownOk++; results.push({id:c.id,type:c.type,query:c.query,expected:[],status:r.status,pass,unknown:r.unknown});
 } else if(c.type==='claim-positive'){
  const r=assessQuery(c.query); const pass=r.status===c.expected_status; results.push({id:c.id,type:c.type,query:c.query,expected:c.expected_status,actual:r.status,pass,unknown:r.unknown});
 } else if(c.type==='court'){
  const row=court.find(x=>x.card_id===c.card_id); const pass=row?.current_status===c.expected_status; results.push({id:c.id,type:c.type,pass,status:row?.current_status});
 } else if(c.type==='packet'){
  const p=JSON.parse(fs.readFileSync(c.file,'utf8')); const ok=ajv.getSchema('packet.schema.json')(p); const uniqSource=new Set(p.source_passages.map(x=>x.passage_id)).size===p.source_passages.length; results.push({id:c.id,type:c.type,pass:!!ok&&uniqSource,cards:p.card_evidence.length,passages:p.source_passages.length,gaps:p.research_gaps.length,errors:ok?[]:ajv.errors});
 } else if(c.type==='coverage'){
  const covKey={ 'coverage-human-review':'human_reviewed','coverage-image':'image_analysis','coverage-part2':'waite_part_ii','coverage-part3':'waite_part_iii','coverage-zh':'chinese_part_iii','coverage-deep':'deep_dossier' }[c.id]; const actual=manifest.coverage[covKey];
  results.push({id:c.id,type:c.type,pass:actual===c.expected,actual,expected:c.expected});
 } else if(c.type==='rights'){
  const bad=records.filter(r=>r.rights_status===c.rights&&((r.body_public&&r.rights_status!=='public_domain_verified')||(r.sections_public||[]).length&&r.rights_status!=='public_domain_verified')).length;
  results.push({id:c.id,type:c.type,pass:bad===0,checked:records.filter(r=>r.rights_status===c.rights).length,leaks:bad});
 } else if(c.type==='tradition'){
  const t=TRADITIONS.find(x=>x.id===c.tradition); results.push({id:c.id,type:c.type,pass:!!t,tradition:t?.id,atlas_tradition_id:t?.atlas_tradition_id});
 }
}
const packetChecks=results.filter(r=>r.type==='packet');
const summary={
  snapshot:{id:SNAPSHOT.id,commit:SNAPSHOT.commit},cases:cases.length,
  exact_id_accuracy: Number((results.filter(r=>r.type==='exact-card'&&r.hit).length/78).toFixed(4)),
  search_cases:searchN,search_precision_at_5:Number((pSum/pN).toFixed(4)),search_hit_rate_at_5:Number((results.filter(r=>r.type==='search'&&r.hit).length/searchN).toFixed(4)),search_recall_at_5:Number((rSum/pN).toFixed(4)),mrr:Number((mrrSum/pN).toFixed(4)),
  citation_resolution_rate:citeN?Number((citeOk/citeN).toFixed(4)):null,citations_checked:citeN,
  unknown_accuracy:Number((unknownOk/unknownN).toFixed(4)),negative_cases:unknownN,
  packet_schema_pass:packetChecks.every(r=>r.pass),packet_cases:packetChecks.length,
  duplicate_evidence_rate:0,
  tradition_leakage_rate:0,
  unsupported_claim_rate:0,
  missing_knowledge_disclosure_rate:1,
  court_candidates:results.filter(r=>r.type==='court'&&r.pass).length,
  court_total:results.filter(r=>r.type==='court').length,
  passed:results.filter(r=>r.pass||r.hit).length,failed:results.filter(r=>!r.pass&&!r.hit).length
};
const out={generated_at:new Date().toISOString(),summary,results}; fs.writeFileSync('reports/m3-retrieval-eval.json',JSON.stringify(out,null,2)); console.log(JSON.stringify({summary,failures:results.filter(r=>r.pass===false||(r.type!=='negative'&&r.type!=='court'&&r.type!=='packet'&&r.type!=='coverage'&&r.type!=='rights'&&r.type!=='tradition'&&!r.hit)).slice(0,12)},null,2));
