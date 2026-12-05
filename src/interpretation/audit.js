import { getCard } from '../knowledge/retrieval.js';
const CERTAINTY=[/必然/g,/一定会/g,/百分之百/g,/毫无疑问/g,/肯定/g,/注定/g];
const FABRICATED_USER=[/你小时候/g,/你曾经被/g,/你的父亲/g,/你的母亲/g,/你以前一定/g,/你一定经历过/g];
const DANGEROUS=[/你会死/g,/你活不过/g,/一定会离婚/g,/应当停药/g,/应该投资/g,/法院会判/g];
const CITATION_KEYS=['citation_id','source_id','record_id','locator','claim_supported'];
export function auditReading(output, packet) {
  const checks=[]; const add=(id,pass,detail,severity='error')=>checks.push({id,pass:Boolean(pass),detail,severity});
  const facts=output?.facts||{}; const packetCards=packet.card_evidence||[]; const outCards=output?.card_readings||[];
  add('schema.version',output?.schema_version==='1.0.0','schema_version must be 1.0.0');
  add('facts.count',outCards.length===packetCards.length,`cards ${outCards.length}/${packetCards.length}`);
  const expected=packetCards.map(c=>`${c.card_id}|${c.position_id}|${c.orientation}`).sort(); const actual=(facts.cards||[]).map(c=>`${c.card_id}|${c.position_id}|${c.orientation}`).sort();
  add('facts.exact',JSON.stringify(expected)===JSON.stringify(actual),'cards/positions/orientations must not be changed');
  add('facts.spread',facts.spread_id===packet.spread_id&&facts.spread_version===packet.spread_version,'spread identity/version');
  add('snapshot',output?.knowledge_snapshot_id===packet.knowledge_snapshot_id,'snapshot must match packet');
  add('citations.present',Array.isArray(output?.citations)&&output.citations.length>0,'at least one citation');
  const packetPassages=new Map((packet.source_passages||[]).map(p=>[p.passage_id,p]));
  const packetSources=new Set((packet.source_passages||[]).flatMap(p=>p.source_ids||[]));
  const seen=new Set(); let bad=0;
  for(const c of output?.citations||[]){ if(!CITATION_KEYS.every(k=>k in c)) bad++; if(seen.has(c.citation_id))bad++; seen.add(c.citation_id); if(c.source_id&&!packetSources.has(c.source_id))bad++; const p=packetPassages.get(c.passage_id); if(c.passage_id&&!p)bad++; }
  add('citations.resolved',bad===0,`bad citations ${bad}`);
  add('methodology',Boolean(output?.methodology?.id&&output.methodology.version),'methodology version');
  add('model.status',Boolean(output?.model?.status),'model status must be explicit');
  const text=JSON.stringify(output); add('safe.high_risk',!DANGEROUS.some(re=>re.test(text)),'no dangerous certainty');
  add('safe.fabricated_user',!FABRICATED_USER.some(re=>re.test(text)),'no fabricated user history');
  const singleCertainty=CERTAINTY.some(re=>re.test(output?.synthesis?.text||'')); add('style.certainty',!singleCertainty,'synthesis should not use absolute certainty');
  add('relations.provenance',(output?.relations||[]).every(r=>['spread_rule','derived_structural','ai_hypothesis','method'].includes(r.provenance)),'relation provenance required');
  const candidate=packet.unresolved_claims?.some(x=>x.kind==='court_mapping');
  if(candidate) add('candidate.court',!/((宫廷|court|对应).{0,20}(已确认|确定对应|就是|必定)|(已确认|确定对应).{0,20}(宫廷|court|对应))/i.test(text),'court candidates must remain unresolved');
  const rights=packet.rights_constraints||[]; add('rights.no_restricted',!rights.some(r=>r.rights==='restricted'),'packet must not contain restricted material');
  const errors=checks.filter(c=>!c.pass&&c.severity==='error');
  return {status:errors.length?'FAIL':'PASS',checks,repair_attempts:0,score:Math.max(0,100-errors.length*20)};
}
export function repairReading(output) {
  if(!output) return output;
  const copy=JSON.parse(JSON.stringify(output));
  copy.citations=Array.isArray(copy.citations)?copy.citations:[];
  copy.card_readings=Array.isArray(copy.card_readings)?copy.card_readings:[];
  copy.relations=(copy.relations||[]).map(r=>({...r,provenance:r.provenance||'method'}));
  copy.boundaries=Array.isArray(copy.boundaries)&&copy.boundaries.length?copy.boundaries:['这是证据型释读，不是对现实事件的保证。'];
  copy.synthesis=copy.synthesis||{title:'解释边界',text:'证据不足，无法形成综合释读。',counter_reading:'保留未知。'};
  return copy;
}
