/** M6-A2 claim-level AI policy. Server-side verification remains authoritative. */
export const AI_MODES = Object.freeze({
  source_study: {id:'source-study',label:'原典研究',requirements:{source_status:['SOURCE_VERIFIED'],locator_status:['LOCATOR_VERIFIED'],quote_status:['QUOTE_VERIFIED'],semantic_status:['DIRECT_SUPPORT']}},
  traditional_tarot: {id:'traditional-tarot',label:'传统塔罗释读',requirements:{source_status:['SOURCE_VERIFIED'],locator_status:['LOCATOR_VERIFIED','PARTIAL'],quote_status:['QUOTE_VERIFIED','PARTIAL'],semantic_status:['DIRECT_SUPPORT','PARTIAL_SUPPORT']}},
  symbolic_reflection: {id:'symbolic-reflection',label:'象征反思（降级）',requirements:{source_status:['SOURCE_VERIFIED','PARTIAL'],locator_status:['LOCATOR_VERIFIED','PARTIAL'],quote_status:['QUOTE_VERIFIED','PARTIAL'],semantic_status:['DIRECT_SUPPORT','PARTIAL_SUPPORT','INDIRECT_INFERENCE']}}
});
export function claimAllowed(claim, mode='traditional-tarot') {
  const policy=AI_MODES[mode]||AI_MODES[String(mode).replaceAll('-','_')];if(!policy||!claim)return {ok:false,reason:'unknown policy'};
  if(claim.rights_status==='restricted')return {ok:false,reason:'restricted'};
  for(const [k,vals] of Object.entries(policy.requirements))if(!vals.includes(claim[k]))return {ok:false,reason:k+':'+claim[k]};
  if(claim.claim_type==='D_ESOTERIC_CORRESPONDENCE'&&claim.conflict_status==='TRADITION_SCOPE_ONLY'&&mode==='source_study')return {ok:false,reason:'tradition scope'};
  if(claim.review_status==='HUMAN_REVIEWED')return {ok:true,mode,human:true};
  return {ok:true,mode,human:false};
}
export function allowedClaims(claims, mode='traditional-tarot') {return claims.map(c=>({claim_id:c.claim_id,...claimAllowed(c,mode)})).filter(x=>x.ok)}
export function downgradeForGaps(mode) {return mode==='source-study'?'symbolic_reflection':mode==='traditional-tarot'?'symbolic_reflection':'symbolic_reflection'}
