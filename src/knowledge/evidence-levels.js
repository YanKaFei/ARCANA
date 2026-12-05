/**
 * M6-A evidence levels. These are deliberately conservative: a quote that
 * exists is not automatically semantically supported or human reviewed.
 */
export const EVIDENCE_LEVELS = Object.freeze({
  SOURCE_VERIFIED: 'SOURCE_VERIFIED',
  LOCATOR_VERIFIED: 'LOCATOR_VERIFIED',
  QUOTE_VERIFIED: 'QUOTE_VERIFIED',
  SEMANTIC_SUPPORTED: 'SEMANTIC_SUPPORTED',
  HUMAN_REVIEWED: 'HUMAN_REVIEWED',
  PARTIAL: 'PARTIAL',
  UNVERIFIED: 'UNVERIFIED',
  CONFLICTED: 'CONFLICTED',
  RESTRICTED: 'RESTRICTED'
});
export const EVIDENCE_ORDER = ['UNVERIFIED','SOURCE_VERIFIED','LOCATOR_VERIFIED','QUOTE_VERIFIED','SEMANTIC_SUPPORTED','HUMAN_REVIEWED'];
export const AI_MINIMUM = 'QUOTE_VERIFIED';
export function classifyCardEvidence(rec) {
  if (!rec) return EVIDENCE_LEVELS.UNVERIFIED;
  if (rec.coverage?.human_reviewed) return EVIDENCE_LEVELS.HUMAN_REVIEWED;
  if (rec.rights_status === 'restricted') return EVIDENCE_LEVELS.RESTRICTED;
  const hasSource = Array.isArray(rec.source_ids) && rec.source_ids.length > 0;
  const hasLocator = Boolean(rec.waite_part_iii?.locator || rec.waite_part_ii?.locator);
  const hasQuote = Boolean(rec.waite_part_iii?.quote || rec.waite_part_ii?.quote);
  if (hasSource && hasLocator && hasQuote) return EVIDENCE_LEVELS.PARTIAL;
  if (hasSource) return EVIDENCE_LEVELS.SOURCE_VERIFIED;
  return EVIDENCE_LEVELS.UNVERIFIED;
}
export function canUseForAI(status, minimum = AI_MINIMUM) {
  const i = EVIDENCE_ORDER.indexOf(status), m = EVIDENCE_ORDER.indexOf(minimum);
  return i >= 0 && m >= 0 && i >= m;
}
export function gatePacketForAI(packet, {minimum = AI_MINIMUM} = {}) {
  const evidence = packet?.card_evidence || [];
  if (!evidence.length) return {ok:false, code:'EVIDENCE_EMPTY', blocked:[]};
  const blocked = evidence.filter(c => !canUseForAI(c.evidence_status || EVIDENCE_LEVELS.UNVERIFIED, minimum)).map(c => ({card_id:c.card_id,status:c.evidence_status||EVIDENCE_LEVELS.UNVERIFIED}));
  return {ok:blocked.length===0, code:blocked.length?'EVIDENCE_GATE':'OK', blocked};
}
