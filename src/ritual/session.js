import { rngFrom } from './random.js';
import { SPREADS } from './deck.js';

/**
 * One deck session = one unbiased shuffle of all 78 physical cards.
 * The visual frieze is a permutation of this exact order. Nothing is drawn
 * until the user selects; orientation is fixed at shuffle time.
 */
export const RULE_ENGINE_VERSION = 'm2.0.0';
export const SESSION_SCHEMA_VERSION = '1.0.0';
export const KNOWLEDGE_SNAPSHOT_ID = '7c4fc15';

export function createDeckSession(cards, spreadId = 'three', { seed = Date.now(), reversals = true, reversalRate = .5, specimen = false, mode = 'manual', question = '', questionCategory = null } = {}) {
  const spread = SPREADS[spreadId];
  if (!spread) throw new Error(`Unknown spread: ${spreadId}`);
  if (!Array.isArray(cards) || cards.length < spread.count) throw new Error('Not enough cards');
  const rng = rngFrom(seed);
  const order = cards.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const oriented = order.map(card => ({
    ...card,
    orientation: reversals && rng() < reversalRate ? 'reversed' : 'upright'
  }));
  const id = `reading-${String(seed)}`;
  return {
    id: `reading-${String(seed)}`,
    session_id: id,
    schema_version: SESSION_SCHEMA_VERSION,
    deck_id: cards[0]?.deck_id || 'rws-1909',
    tradition_id: cards[0]?.tradition_id || 'rider-waite-smith',
    spreadId,
    spread_id: spreadId,
    spread_version: spread.version || '1.0.0',
    spread,
    seed: String(seed),
    baseSeed: String(seed),
    specimen,
    is_specimen: Boolean(specimen),
    shuffleMethod: 'initial',
    draw_mode: mode === 'random' ? 'random' : 'manual',
    reversal_enabled: Boolean(reversals),
    reversalRate,
    user_question: question ? String(question).slice(0, 280) : null,
    question_category: questionCategory || null,
    session_status: 'created',
    draw_order: [],
    selected_cards: [],
    position_mapping: [],
    orientation: {},
    knowledge_snapshot_id: KNOWLEDGE_SNAPSHOT_ID,
    rule_engine_version: RULE_ENGINE_VERSION,
    createdAt: new Date().toISOString(),
    created_at: new Date().toISOString(),
    completed_at: null,
    order: oriented,
    picked: null
  };
}

function rifflePass(input, rng) {
  const mid = Math.ceil(input.length / 2);
  const a = input.slice(0, mid), b = input.slice(mid), out = [];
  while (a.length && b.length) {
    const p = .5 + (a.length - b.length) / (input.length * 2);
    out.push(rng() < p ? a.shift() : b.shift());
  }
  return out.concat(a, b);
}

function groupMix(input, rng) {
  const groups = [];
  for (let i = 0; i < input.length; i += 6) groups.push(input.slice(i, i + 6));
  for (let i = groups.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [groups[i], groups[j]] = [groups[j], groups[i]]; }
  return groups.flatMap(g => { const h = g.slice(); for (let i = h.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [h[i], h[j]] = [h[j], h[i]]; } return h; });
}

function freeFlow(input, rng) {
  const out = input.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/**
 * A real re-shuffle. The table calls this when the visitor completes the
 * riffle gesture, so the displayed frieze is a permutation of the gesture
 * seed, not a pre-baked animation. Specimen readings deliberately keep the
 * fixed order for reproducible review.
 */
export function reshuffle(session, method = 'riffle', entropy = Date.now()) {
  if (session.picked) throw new Error('Cannot reshuffle after selection');
  const base = `${session.baseSeed ?? session.seed}|${method}|${entropy}`;
  const rng = rngFrom(base);
  let order = session.order.slice();
  if (method === 'riffle') { order = rifflePass(order, rng); order = rifflePass(order, rng); }
  else if (method === 'group') order = groupMix(order, rng);
  else order = freeFlow(order, rng);
  const oriented = order.map(card => ({
    ...card,
    orientation: rng() < session.reversalRate ? 'reversed' : 'upright'
  }));
  Object.assign(session, {
    order: oriented,
    seed: `${session.baseSeed ?? session.seed}/${method}/${String(entropy).slice(-6)}`,
    shuffleMethod: method,
    shuffledAt: new Date().toISOString()
  });
  return session;
}

/** Sequential, without replacement: take the next unused cards from the one
 * already-shuffled 78-card order. Used by random mode and by the manual
 * "auto fill remaining" action. It never re-shuffles or changes earlier picks. */
export function remainingDrawIds(session, pickedIds = []) {
  const used = new Set(pickedIds);
  return session.order.filter(card => !used.has(card.id)).slice(0, Math.max(0, session.spread.count - pickedIds.length)).map(card => card.id);
}

export function pickCards(session, ids) {
  const wanted = ids.slice(0, session.spread.count);
  if (wanted.length !== session.spread.count) throw new Error(`Expected ${session.spread.count} cards`);
  if (new Set(wanted).size !== wanted.length) throw new Error('A physical card cannot repeat');
  const byId = new Map(session.order.map(card => [card.id, card]));
  const picked = wanted.map((id, index) => {
    const card = byId.get(id);
    if (!card) throw new Error(`Card not in session: ${id}`);
    return { ...card, position: session.spread.positions[index] };
  });
  const position_mapping = picked.map((card, i) => ({ position_id: card.position.position_id || card.position.id, name_zh: card.position.name_zh, card_id: card.id, draw_order: i + 1 }));
  const orientation = Object.fromEntries(picked.map(card => [card.id, card.orientation]));
  return { ...session, picked, draw_order: picked.map(card => card.id), selected_cards: picked.map(card => card.id), position_mapping, orientation, session_status: 'selected' };
}

export function confirmReading(session, question = '', meta = {}) {
  if (!session.picked) throw new Error('No picked cards');
  return {
    ...session,
    question,
    confirmedAt: new Date().toISOString(),
    ...meta
  };
}

export function drawSpread(cards, spreadId = 'three', opts = {}) {
  const session = createDeckSession(cards, spreadId, opts);
  return pickCards(session, session.order.slice(0, session.spread.count).map(card => card.id));
}
