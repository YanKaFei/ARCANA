import { analyzeQuestion } from './question.js';
import { analyzeRelations } from './relations.js';
import { buildInterpretationPlan } from './planner.js';
import { mockReading } from './mock-model.js';
import { auditReading, repairReading } from './audit.js';
export const ENGINE_VERSION='m4.0.0';
export const METHODOLOGIES=Object.freeze([
 {id:'traditional-tarot',name_zh:'传统塔罗释读',version:'1.0.0',status:'active'},
 {id:'source-study',name_zh:'原典研究模式',version:'1.0.0',status:'active'},
 {id:'esoteric',name_zh:'神秘学释读（研究设计）',version:'0.1.0-design',status:'design_only'},
 {id:'jungian',name_zh:'荣格象征释读（研究设计）',version:'0.1.0-design',status:'design_only'},
 {id:'psychoanalytic',name_zh:'精神分析释读（研究设计）',version:'0.1.0-design',status:'design_only'}
]);
export function selectMethodology(id='traditional-tarot'){const m=METHODOLOGIES.find(x=>x.id===id);if(!m) throw new Error('Unknown methodology'); if(m.status!=='active') throw new Error('Methodology is design_only; not open'); return m;}
export function buildContext(packet, question=packet.question||'') {
  const qa=analyzeQuestion(question); const relations=analyzeRelations(packet); const methodology=selectMethodology(packet.methodology_id||'traditional-tarot'); const plan=buildInterpretationPlan(packet,qa,relations,methodology);
  return {qa,relations,methodology,plan};
}
async function gatewayCall(req, endpoint='/api/interpret') {
  const res=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(req),signal:AbortSignal.timeout(45000)});
  const data=await res.json().catch(()=>({})); if(!res.ok) {const e=new Error(data.message||`gateway ${res.status}`);e.code=data.status||'GATEWAY_ERROR';e.data=data;throw e;} return data;
}
export async function runInterpretation(packet,{provider='mock',methodology_id='traditional-tarot',question=packet.question||'',consent=true,gateway='/api/interpret',onTrace=null}={}) {
  const workingPacket={...packet,question};
  const qa=analyzeQuestion(question);
  const methodology=selectMethodology(methodology_id);
  const relations=analyzeRelations(workingPacket);
  const plan=buildInterpretationPlan(workingPacket,qa,relations,methodology);
  const base={engine_version:ENGINE_VERSION,methodology,plan,question_analysis:qa,relations,provider,consent};
  onTrace?.({stage:'context',...base});
  if(provider==='mock') {
    let output=mockReading({...workingPacket,methodology_id:methodology.id},plan,qa,'mock');
    let audit=auditReading(output,packet); let attempts=0;
    while(audit.status==='FAIL'&&attempts<2){output=repairReading(output);attempts++;audit=auditReading(output,packet);}
    output.audit={...audit,repair_attempts:attempts};
    return {...base,status:audit.status==='PASS'?'MOCK_PASS':'AUDIT_FAIL',output,audit,usage:{prompt_tokens:0,completion_tokens:0,total_tokens:0,cost_usd:0},trace:{...base.plan.trace,provider:'mock'}};
  }
  // Real providers are only called through the local server gateway; the browser never sees a key.
  try {
    const data=await gatewayCall({packet:workingPacket,methodology_id,question,consent,provider,question_analysis:qa},gateway);
    let output=data.output; let audit=auditReading(output,packet); let attempts=0;
    while(audit.status==='FAIL'&&attempts<2){output=repairReading(output);attempts++;audit=auditReading(output,packet);}
    output.audit={...audit,repair_attempts:attempts};
    return {...base,status:audit.status==='PASS'?'AI_PASS':'AUDIT_FAIL',output,audit,usage:data.usage||{},trace:data.trace||null};
  } catch (e) {
    return {...base,status:e.code==='MODEL_BLOCKED'?'BLOCKED':'GATEWAY_ERROR',output:null,audit:{status:'NOT_RUN',checks:[],repair_attempts:0},error:{code:e.code||'GATEWAY_ERROR',message:e.message}};
  }
}
