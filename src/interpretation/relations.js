import { SPREADS } from '../ritual/deck.js';
import { CARD_BY_ID } from '../knowledge/retrieval.js';
const SUITS = { Wands:'权杖', Cups:'圣杯', Swords:'宝剑', Pentacles:'星币' };
const CENTER = new Set(['center','centre','covers','crossroads','threshold','seed','full','new']);
export function analyzeRelations(packet) {
  const cards = packet.card_evidence || []; const spread = SPREADS[packet.spread_id] || null; const observations = [];
  const enriched = cards.map(c => { const meta = CARD_BY_ID[c.card_id] || {}; return { ...c, suit: meta.suit, rank: meta.rank, arcana_type: meta.arcana_type }; });
  const byPos = new Map(enriched.map(c => [c.position_id, c]));
  const suitCounts = {}; const rankCounts = {}; const arcana = { major: 0, minor: 0 }; const reversed = enriched.filter(c => c.orientation === 'reversed').length;
  for (const c of enriched) { if (c.suit) suitCounts[c.suit] = (suitCounts[c.suit] || 0) + 1; if (c.rank) rankCounts[c.rank] = (rankCounts[c.rank] || 0) + 1; if (c.arcana_type) arcana[c.arcana_type]++; }
  const repeatedSuits = Object.entries(suitCounts).filter(([, n]) => n > 1);
  for (const [s, n] of repeatedSuits) observations.push({ kind:'repeated_suit', provenance:'derived_structural', statement:`${SUITS[s]||s} 出现 ${n} 次；这只说明牌阵内的花色重复，不等于历史传统中的固定吉凶。`, evidence_ids: enriched.filter(c=>c.suit===s).map(c=>`${c.card_id}:${c.position_id}`) });
  for (const [r, n] of Object.entries(rankCounts)) if (n > 1) observations.push({ kind:'repeated_rank', provenance:'derived_structural', statement:`数字/等级 ${r} 重复 ${n} 次；可观察其递进或并置，但不把数字关系冒充原典结论。`, evidence_ids: enriched.filter(c=>c.rank===r).map(c=>`${c.card_id}:${c.position_id}`) });
  if (arcana.major + arcana.minor > 0) observations.push({ kind:'arcana_balance', provenance:'derived_structural', statement:`大牌 ${arcana.major} 张、小牌 ${arcana.minor} 张；大牌比例是结构观察，不是价值高低。`, evidence_ids: enriched.map(c=>c.card_id) });
  if (reversed) observations.push({ kind:'reversal_count', provenance:'derived_structural', statement:`逆位 ${reversed} 张；朝向是抽牌事实，不是对整件事的判决。`, evidence_ids: enriched.filter(c=>c.orientation==='reversed').map(c=>c.card_id) });
  for (const rel of spread?.relations || []) {
    const a = byPos.get(rel.from), b = byPos.get(rel.to); if (!a || !b) continue;
    observations.push({ kind:`spread_${rel.kind}`, provenance:'spread_rule', statement:`${a.name_zh}（${a.position_id}）与 ${b.name_zh}（${b.position_id}）：${rel.description_zh}`, evidence_ids:[a.card_id,b.card_id], spread_relation_id:rel.id });
  }
  const centerCards = enriched.filter(c => CENTER.has(c.position_id));
  if (centerCards.length) observations.push({ kind:'center_periphery', provenance:'spread_rule', statement:`中心/门槛位置：${centerCards.map(c=>c.name_zh).join('、')}；外围牌需回看此中心，而不是平均分配权重。`, evidence_ids:centerCards.map(c=>c.card_id) });
  return { observations, suit_counts:suitCounts, rank_counts:rankCounts, arcana, reversed, card_count:enriched.length, spread_id:packet.spread_id, spread_version:packet.spread_version, provenance_policy:'spread_rule / derived_structural / ai_hypothesis are never conflated' };
}
export { SUITS };
