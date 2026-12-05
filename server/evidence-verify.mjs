import fs from 'node:fs';
import { classifyCardEvidence } from '../src/knowledge/evidence-levels.js';
const RANK={UNVERIFIED:0,SOURCE_VERIFIED:1,LOCATOR_VERIFIED:2,PARTIAL:2.5,QUOTE_VERIFIED:3,SEMANTIC_SUPPORTED:4,HUMAN_REVIEWED:5,RESTRICTED:-1,CONFLICTED:-1};
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url)));
const CARDS=read('data/knowledge/indexes/7c4fc15/cards.json').cards;
const SOURCES=read('data/knowledge/indexes/7c4fc15/sources.json').sources;
const CLAIMS=read('data/m6/claims.json').claims;
const cardById=new Map(CARDS.map(c=>[c.card_id,c]));const sourceIds=new Set(SOURCES.map(s=>s.id));const claimsByCard=new Map();for(const c of CLAIMS){if(!claimsByCard.has(c.card_id))claimsByCard.set(c.card_id,[]);claimsByCard.get(c.card_id).push(c)}
const norm=s=>String(s??'').normalize('NFKC').replace(/\s+/g,' ').trim();
const prefixMatch=(client,truth)=>{const a=norm(client),b=norm(truth);return Boolean(a)&&(b.startsWith(a)||a.startsWith(b)||b.includes(a)||a.includes(b))};
function bad(code,detail){return {ok:false,code,detail}}
export function verifyPacketEvidence(packet,{snapshot='7c4fc15'}={}){
 if(!packet||typeof packet!=='object')return bad('PACKET_INVALID','not an object');
 if(packet.knowledge_snapshot_id!==snapshot)return bad('SNAPSHOT_BLOCKED',packet.knowledge_snapshot_id);
 const ev=packet.card_evidence;if(!Array.isArray(ev)||ev.length<1||ev.length>12)return bad('EVIDENCE_EMPTY','card_evidence 1..12 required');
 const seen=new Set();
 for(const x of ev){
  const card=cardById.get(x.card_id);if(!card)return bad('UNKNOWN_CARD',x.card_id);if(seen.has(x.card_id))return bad('DUPLICATE_CARD',x.card_id);seen.add(x.card_id);
  const serverLevel=classifyCardEvidence(card);const clientLevel=x.evidence_status||'UNVERIFIED';
  const si=RANK[serverLevel],ci=RANK[clientLevel];
  if(ci===undefined||si===undefined||ci>si)return bad('EVIDENCE_ESCALATION',{card_id:x.card_id,server:serverLevel,client:clientLevel});
  if(x.record_id&&x.record_id!==card.record_id)return bad('RECORD_MISMATCH',x.card_id);
  if(x.rights_status&&x.rights_status!==card.rights_status)return bad('RIGHTS_MISMATCH',x.card_id);
  for(const id of x.source_ids||[])if(!sourceIds.has(id)||!(card.source_ids||[]).includes(id))return bad('SOURCE_MISMATCH',{card_id:x.card_id,source_id:id});
  for(const p of ['waite_part_ii','waite_part_iii']){const cq=x[p]?.quote;if(cq){const tq=card[p]?.quote||'';if(!prefixMatch(cq,tq))return bad('QUOTE_MISMATCH',{card_id:x.card_id,part:p});}}
 }
 for(const sp of packet.source_passages||[]){
  if(!sp||sp.passage_id==null)return bad('PASSAGE_INVALID','missing passage_id');
  for(const id of sp.source_ids||[])if(!sourceIds.has(id))return bad('SOURCE_MISMATCH',{passage:sp.passage_id,source_id:id});
  if(!sp.quote)continue;
  const own=(claimsByCard.get(sp.card_id)||[]).filter(c=>norm(c.source_quote||'').length);
  if(!own.some(c=>prefixMatch(sp.quote,c.source_quote)))return bad('QUOTE_MISMATCH',{passage:sp.passage_id,card_id:sp.card_id});
 }
 return {ok:true,cards:ev.length};
}

// M6-A2 claim-level authorization. The client may select claims, but not assert
// a different status or bypass the server registry.
import { claimAllowed } from '../src/knowledge/ai-policy.js';
import defectsData from '../data/m6/knowledge-defects.json' with { type: 'json' };
const defectCards=new Set((defectsData.defects||[]).map(d=>d.card_id+'|'+d.part));
const claimById=new Map(CLAIMS.map(c=>[c.claim_id,c]));
export function verifyClaimEvidence(packet, mode='traditional-tarot') {
  const refs=packet?.claim_evidence;
  if(!Array.isArray(refs)||refs.length===0)return {ok:false,code:'CLAIM_EVIDENCE_EMPTY',allowed:[]};
  const allowed=[];const blocked=[];
  for(const ref of refs){
    const claim=claimById.get(ref.claim_id);
    if(!claim)return {ok:false,code:'UNKNOWN_CLAIM',claim_id:ref.claim_id};
    if(claim.defect_id||(claim.claim_type==='C_TRADITIONAL_DIVINATION'&&defectCards.has(claim.card_id+'|waite_part_iii')))return {ok:false,code:'DEFECT_QUARANTINED',claim_id:claim.claim_id};
    if(claim.snapshot_id!=='7c4fc15')return {ok:false,code:'CLAIM_SNAPSHOT_MISMATCH',claim_id:ref.claim_id};
    const p=claimAllowed(claim,mode);
    (p.ok?allowed:blocked).push({claim_id:claim.claim_id,...p,tradition:claim.tradition,claim_type:claim.claim_type});
  }
  if(!allowed.length)return {ok:false,code:'CLAIM_POLICY_BLOCKED',blocked};
  return {ok:true,code:'OK',allowed,blocked,mode};
}
