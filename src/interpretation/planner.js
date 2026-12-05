export function buildInterpretationPlan(packet, questionAnalysis, relationAnalysis, methodology) {
  const cards = packet.card_evidence || [];
  const passages = packet.source_passages || [];
  const themes = [];
  if (relationAnalysis.arcana?.major > relationAnalysis.arcana?.minor) themes.push({ theme:'大牌占多数的结构', kind:'derived_structural', evidence_ids:cards.map(c=>c.card_id) });
  for (const o of relationAnalysis.observations || []) if (['repeated_suit','repeated_rank','reversal_count','center_periphery'].includes(o.kind)) themes.push({ theme:o.statement, kind:o.provenance, evidence_ids:o.evidence_ids });
  if (!themes.length) themes.push({ theme:'逐张证据与牌阵位置构成主要结构', kind:'method', evidence_ids:cards.map(c=>c.card_id) });
  return {
    plan_version:'1.0.0', methodology:methodology.id, methodology_version:methodology.version,
    steps:[
      { layer:'facts', instruction:'Lock the exact cards, positions and orientations; never change them.', facts:{ spread_id:packet.spread_id, spread_version:packet.spread_version, cards:cards.map(c=>({card_id:c.card_id,position_id:c.position_id,orientation:c.orientation})) } },
      { layer:'tradition', instruction:'Use only Waite/Book T passages in this packet; retain translation status.', citations:passages.map(p=>p.passage_id) },
      { layer:'image_symbol', instruction:'Only OBSERVED image analysis may be stated as observation; otherwise disclose UNVERIFIED.', image_states:cards.map(c=>({card_id:c.card_id,status:c.image?.status})) },
      { layer:'position', instruction:'Relate each card to its position function; do not present spread labels as historical tarot.', positions:cards.map(c=>({card_id:c.card_id,position_id:c.position_id,function:c.position_function_zh})) },
      { layer:'relations', instruction:'Use spread_rule and derived_structural observations; label any new association as AI hypothesis.', relations:relationAnalysis.observations },
      { layer:'question', instruction:'Address the actual question cautiously; do not invent personal history.', question:packet.question, safe_mode:questionAnalysis.safe_mode, high_risk:questionAnalysis.high_risk },
      { layer:'synthesis', instruction:'Compose a restrained reading that preserves tension, alternatives and evidence limits.', themes }
    ],
    core_themes:themes.slice(0,6), citation_candidates:passages.map(p=>({passage_id:p.passage_id,source_ids:p.source_ids||[],record_id:p.record_id,locator:p.locator})),
    required_boundaries:[...new Set(['machine_draft 不是人工审校','候选关系不是已证实事实','牌义不是现实事件的保证',...(questionAnalysis.high_risk||[]).map(x=>`high-risk:${x}`)])],
    gaps:packet.research_gaps||[], unresolved:packet.unresolved_claims||[]
  };
}
