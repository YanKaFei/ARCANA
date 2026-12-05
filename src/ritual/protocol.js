import { RULE_ENGINE_VERSION, SESSION_SCHEMA_VERSION, KNOWLEDGE_SNAPSHOT_ID } from './session.js';

export const READING_INPUT_VERSION = '1.0.0';

export function buildSessionRecord(session, { status = session.session_status || 'created', question = session.user_question || null } = {}) {
  const picked = session.picked || [];
  return {
    session_id: session.session_id || session.id,
    created_at: session.created_at || session.createdAt || new Date().toISOString(),
    schema_version: SESSION_SCHEMA_VERSION,
    deck_id: session.deck_id || 'rws-1909',
    tradition_id: session.tradition_id || 'rider-waite-smith',
    spread_id: session.spread_id || session.spreadId,
    spread_version: session.spread_version || session.spread?.version || '1.0.0',
    user_question: question ? String(question).slice(0, 280) : null,
    question_category: session.question_category || null,
    draw_mode: session.draw_mode || 'manual',
    reversal_enabled: Boolean(session.reversal_enabled),
    session_status: status,
    draw_order: picked.length ? picked.map(c => c.id) : (session.draw_order || []),
    selected_cards: picked.length ? picked.map(c => c.id) : (session.selected_cards || []),
    position_mapping: picked.length ? picked.map((c, i) => ({ position_id: c.position.position_id || c.position.id, name_zh: c.position.name_zh, card_id: c.id, draw_order: i + 1 })) : (session.position_mapping || []),
    orientation: picked.length ? Object.fromEntries(picked.map(c => [c.id, c.orientation])) : (session.orientation || {}),
    knowledge_snapshot_id: KNOWLEDGE_SNAPSHOT_ID,
    rule_engine_version: RULE_ENGINE_VERSION,
    is_specimen: Boolean(session.is_specimen ?? session.specimen),
    completed_at: session.completed_at || null
  };
}

/**
 * Stable, serialisable input for the future M4 reading system.
 * It contains facts and structure only; it does not contain a generated
 * interpretation and does not claim that every card has deep knowledge.
 */
export function buildReadingInput(session, { knowledgeCards = {}, question = session.user_question || null } = {}) {
  const picked = session.picked || [];
  const spread = session.spread;
  const record = buildSessionRecord(session, { status: session.session_status || 'revealed', question });
  const drawFacts = picked.map((card, i) => {
    const k = knowledgeCards[card.id] || {};
    return {
      order: i + 1,
      position_id: card.position.position_id || card.position.id,
      position_name_zh: card.position.name_zh,
      position_function_zh: card.position.function_zh || card.position.meaning,
      card_id: card.card_id || card.id,
      name_zh: card.name_zh,
      name_original: card.name_original || card.name,
      orientation: card.orientation,
      arcana_type: card.arcana_type || (card.arcana === 'Major' ? 'major' : 'minor'),
      knowledge_refs: card.knowledge_refs || (card.research_record ? [card.research_record] : []),
      knowledge_status: k.maturity || card.research_status || null
    };
  });
  const knowledge = {};
  for (const f of drawFacts) {
    knowledge[f.card_id] = {
      snapshot_id: KNOWLEDGE_SNAPSHOT_ID,
      refs: f.knowledge_refs,
      maturity: f.knowledge_status,
      has_zh: Boolean(knowledgeCards[f.card_id]?.interpretation_zh || knowledgeCards[f.card_id]?.quote_zh)
    };
  }
  const gaps = drawFacts.filter(f => !knowledge[f.card_id].has_zh || knowledge[f.card_id].maturity !== 'deep')
    .map(f => `${f.card_id}: ${knowledge[f.card_id].has_zh ? '非深度档案 / 待审校' : '缺少完整中文译文'}`);
  return {
    protocol_version: READING_INPUT_VERSION,
    session: record,
    deck: { deck_id: record.deck_id, tradition_id: record.tradition_id, card_count: 78 },
    spread: {
      spread_id: spread.spread_id,
      name_zh: spread.name_zh,
      count: spread.count,
      use_case: spread.use_case,
      source_type: spread.source_type,
      positions: spread.positions.map(p => ({ position_id: p.position_id, name_zh: p.name_zh, function_zh: p.function_zh, order: p.order })),
      relations: spread.relations || []
    },
    draw_facts: drawFacts,
    knowledge,
    gaps,
    boundaries: {
      draw_facts: '确定的抽牌事实：牌、位置、朝向、顺序。',
      spread_structure: '牌阵结构：位置功能与关系，由牌阵数据决定。',
      historical_knowledge: '历史知识：只能引用 Atlas 记录与来源；不得补写。',
      ai_interpretation: 'M2 不生成；M4 的 AI 综合阐释必须与上述事实分层。',
      human_review: '人工审校状态随卡片保留；不得把 machine_draft 说成人工审校。'
    }
  };
}
