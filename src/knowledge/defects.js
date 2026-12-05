import defectsData from '../../data/m6/knowledge-defects.json' with { type: 'json' };
export const KNOWLEDGE_DEFECTS = Object.freeze(defectsData.defects || []);
export function defectsForCard(cardId) { return KNOWLEDGE_DEFECTS.filter(d => d.card_id === cardId); }
export function applyKnowledgeDefects(cards) {
  return cards.map(card => {
    const ds = defectsForCard(card.card_id);
    if (!ds.length) return card;
    const next = { ...card };
    for (const d of ds) {
      const branch = next[d.part] || {};
      next[d.part] = { ...branch, review_status: d.status, review_notice: d.reason, defect_id: d.defect_id, quote_verbatim: false };
    }
    return next;
  });
}
export function isReviewOnly(card, part) {
  return defectsForCard(card?.card_id).some(d => d.part === part && d.status === 'PARAPHRASE_REVIEW');
}
