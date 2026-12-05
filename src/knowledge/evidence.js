import { classifyCardEvidence } from './evidence-levels.js';
import { isReviewOnly } from './defects.js';
import { CARDS, CARD_BY_ID, SOURCE_BY_ID, RELATIONS, getSymbolsForCard, getRelations, SNAPSHOT, MANIFEST } from './retrieval.js';

const BOUNDARIES = [
  { id: 'draw_facts', text: '抽牌事实：牌、位置、朝向、顺序；由 M2 规则引擎确定。' },
  { id: 'historical_source', text: '原典层：只呈现 Waite 文本、Book T 文本及其明确 locator；不等于对现实事件的判断。' },
  { id: 'traditional_interpretation', text: '传统释义层：Waite 的 divinatory meanings 是 1910/1922 文本中的占卜条目，不是现代心理学结论。' },
  { id: 'image_observation', text: '图像观察层：仅当 Atlas 记录标记已目验时呈现；未目验不自动生成描述。' },
  { id: 'candidate', text: '候选层：宫廷牌/跨传统对应仍可能未解决；不把候选写成确定事实。' },
  { id: 'no_ai', text: 'M3 不生成综合占卜结论；本证据包是未来 M4 的输入，不是 AI 释读。' }
];
function token(s) { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.codePointAt(0)) >>> 0; return h.toString(16).padStart(8, '0'); }
function packetId(session, ids) { return `REP-${token(`${session?.session_id || session?.id || 'session'}|${SNAPSHOT.id}|${ids.join(',')}`)}`; }
function pickList(session) {
  if (Array.isArray(session?.picked)) return session.picked.map((c, i) => ({ card: c, position: c.position || session.spread?.positions?.[i], orientation: c.orientation || 'upright', order: i + 1 }));
  if (Array.isArray(session?.cards)) return session.cards.map((c, i) => ({ card: CARD_BY_ID[c.card_id || c.id] || c, position: c.position || session.spread?.positions?.[i], orientation: c.orientation || 'upright', order: i + 1 }));
  return [];
}
function limited(text, n) { return text ? String(text).slice(0, n) : ''; }
/**
 * Builds a source-traceable evidence packet. It deliberately does not merge
 * card meanings into a single reading conclusion.
 */
export function buildEvidencePacket(session, { budget = 'standard', maxRelations = 12, maxSymbols = 12 } = {}) {
  const picks = pickList(session);
  const compact = budget === 'compact', research = budget === 'research';
  const cardLimit = compact ? 900 : research ? 5000 : 2200;
  const spread = session?.spread || null;
  const cardEvidence = [];
  const sourcePassages = []; const symbolEvidence = []; const relationEvidence = [];
  const unresolvedClaims = []; const researchGaps = []; const rightsConstraints = [];
  const seenSources = new Set(); const seenPassages = new Set(); const seenSymbols = new Set(); const seenRel = new Set();
  for (const p of picks) {
    const c = p.card; const id = c.card_id || c.id; const rec = CARD_BY_ID[id]; if (!rec) continue;
    const position = p.position || {};
    const sources = (rec.source_ids || []).map(id=>SOURCE_BY_ID[id]).filter(Boolean);
    for (const s of sources) if (!seenSources.has(s.id)) { seenSources.add(s.id); rightsConstraints.push({ source_id: s.id, title: s.title_zh || s.title_en, rights: s.rights_status, policy: s.rights_status === 'public_domain_verified' ? 'public quote allowed' : s.rights_status === 'open_license_verified' ? 'metadata + attributed excerpt only' : 'metadata only' }); }
    const ce = {
      card_id: id, name_zh: rec.name_zh, name_original: rec.name,
      position_id: position.position_id || position.id || null,
      position_name_zh: position.name_zh || null,
      position_function_zh: position.function_zh || position.meaning || null,
      orientation: p.orientation,
      record_id: rec.record_id,
      record_status: rec.record_status,
      research_maturity: rec.research_maturity,
      rights_status: rec.rights_status,
      source_ids: rec.source_ids,
      coverage: rec.coverage,
      waite_part_iii: { locator: rec.waite_part_iii?.locator || 'Waite Part III card entry', quote: limited(rec.waite_part_iii?.quote, cardLimit), translation: limited(rec.waite_part_iii?.translation, cardLimit), translation_status: rec.waite_part_iii?.translation_status || null, reversed_present: Boolean(rec.waite_part_iii?.reversed) },
      waite_part_ii: rec.arcana_type === 'major' ? { locator: rec.waite_part_ii?.locator || 'Waite Part II major entry', quote: limited(rec.waite_part_ii?.quote, cardLimit), translation: limited(rec.waite_part_ii?.translation, cardLimit), translation_status: rec.waite_part_ii?.translation_status || null } : null,
      image: { status: rec.image_analysis, text: limited(rec.image_text, compact ? 240 : 900) },
      book_t: { present: Boolean(rec.book_t?.present), text: limited(rec.book_t?.text, compact ? 300 : 1200) },
      evidence_status: classifyCardEvidence(rec),
      boundary: 'Waite text ≠ modern psychological interpretation ≠ prediction'
    };
    if (rec.record_id) cardEvidence.push(ce);
    const q = rec.waite_part_iii?.quote, zh = rec.waite_part_iii?.translation;
    if (q && !isReviewOnly(rec, 'waete_part_iii')) { const pid = `${rec.record_id}:part3`; if (!seenPassages.has(pid)) { seenPassages.add(pid); sourcePassages.push({ passage_id: pid, record_id: rec.record_id, card_id: id, locator: rec.waite_part_iii?.locator || 'Part III', kind: 'waite_part_iii', quote: limited(q, cardLimit), translation: limited(zh, cardLimit), translation_status: rec.waite_part_iii?.translation_status, rights_status: rec.rights_status, source_ids: rec.source_ids }); } }
    if (rec.arcana_type === 'major' && rec.waite_part_ii?.quote) { const pid = `${rec.record_id}:part2`; if (!seenPassages.has(pid)) { seenPassages.add(pid); sourcePassages.push({ passage_id: pid, record_id: rec.record_id, card_id: id, locator: rec.waite_part_ii?.locator || 'Part II', kind: 'waite_part_ii', quote: limited(rec.waite_part_ii.quote, cardLimit), translation: limited(rec.waite_part_ii.translation, cardLimit), translation_status: rec.waite_part_ii?.translation_status, rights_status: rec.rights_status, source_ids: rec.source_ids }); } }
    if (rec.waite_part_iii?.review_notice) researchGaps.push({ card_id: id, kind: 'quote_review_required', impact: 'Part III quote is paraphrase/abridged; not verbatim' });
    if (!rec.waite_part_iii?.present) researchGaps.push({ card_id: id, kind: 'waite_part_iii_missing', impact: 'no direct divinatory source' });
    if (!rec.coverage?.image_analysis) researchGaps.push({ card_id: id, kind: 'image_analysis_unverified', impact: 'no verified image observation' });
    if (!rec.coverage?.human_reviewed) researchGaps.push({ card_id: id, kind: 'human_review_missing', impact: 'machine draft or pending review' });
    if (rec.court_rank) unresolvedClaims.push({ subject_id: `card:${id}`, kind: 'court_mapping', status: 'candidate_unresolved', statement: `${rec.name_zh} 的 RWS / Golden Dawn 宫廷映射尚未证实。`, evidence: rec.court_structure?.text || null, policy: 'do not convert Book T name correspondence into one-to-one RWS identity' });
    if (rec.image_analysis !== 'OBSERVED') unresolvedClaims.push({ subject_id: `card:${id}`, kind: 'image_analysis', status: 'unverified', statement: '图像层未由人工逐牌目验；不生成图像学描述。' });
    for (const sym of getSymbolsForCard(id).slice(0, maxSymbols)) { if (!seenSymbols.has(sym.id)) { seenSymbols.add(sym.id); symbolEvidence.push({ id: sym.id, title_zh: sym.title_zh, title_en: sym.title_en, summary: limited(sym.summary, compact ? 160 : 500), source_ids: sym.source_ids, related_card_ids: [id], relation_status: 'source_overlap_requires_review', rights_status: sym.rights_status }); } }
  }
  const linkIds = new Set(cardEvidence.flatMap(c => [c.card_id, c.record_id]).filter(Boolean)); for (const rid of linkIds) for (const r of getRelations(rid, { depth: 1, statuses: ['accepted', 'derived'] }).slice(0, maxRelations)) { if (seenRel.has(r.edge_id)) continue; seenRel.add(r.edge_id); relationEvidence.push({ edge_id: r.edge_id, subject_id: r.subject_id, predicate: r.predicate, object_id: r.object_id, status: r.status, origin: r.origin, evidence_ids: r.evidence_ids, note: r.note }); }
  const ids = cardEvidence.map(c => c.card_id);
  return {
    packet_id: packetId(session, ids), session_id: session?.session_id || session?.id || null,
    knowledge_snapshot_id: SNAPSHOT.id, snapshot_commit: SNAPSHOT.commit,
    retrieval_engine_version: 'm3.0.0', schema_version: '1.0.0',
    deck_id: session?.deck_id || 'rws-1909', tradition_id: session?.tradition_id || 'rider-waite-smith',
    spread_id: session?.spread_id || session?.spreadId || spread?.spread_id || null,
    spread_version: session?.spread_version || spread?.version || null,
    question: session?.user_question || session?.question || null,
    draw_mode: session?.draw_mode || session?.mode || null,
    reversal_enabled: Boolean(session?.reversal_enabled ?? session?.reversals),
    card_evidence: cardEvidence, symbol_evidence: symbolEvidence, relation_evidence: relationEvidence, source_passages: sourcePassages,
    interpretation_boundaries: BOUNDARIES,
    unresolved_claims: unresolvedClaims, research_gaps: dedupeGaps(researchGaps),
    rights_constraints: rightsConstraints,
    retrieval_trace: { strategy: ['exact-card-id', 'card-record-map', 'source-lookup', 'relation-graph-depth-1'], snapshot: SNAPSHOT, card_count: ids.length, source_passage_count: sourcePassages.length, relation_count: relationEvidence.length, budget, unknown: false }
  };
}
function dedupeGaps(gaps) { const seen = new Set(); return gaps.filter(g => { const k = g.card_id + '|' + g.kind; if (seen.has(k)) return false; seen.add(k); return true; }); }
export function packetSummary(p) { return { packet_id: p.packet_id, session_id: p.session_id, snapshot: p.knowledge_snapshot_id, cards: p.card_evidence.map(c => ({ card_id: c.card_id, position: c.position_id, orientation: c.orientation, record: c.record_id })), source_passages: p.source_passages.length, symbols: p.symbol_evidence.length, relations: p.relation_evidence.length, gaps: p.research_gaps.length, unresolved: p.unresolved_claims.length, boundaries: p.interpretation_boundaries.length }; }
