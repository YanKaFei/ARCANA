import catalogue from '../../data/m2/spreads.json' with { type: 'json' };
import { rngFrom } from './random.js';

const entries = Object.fromEntries(catalogue.spreads.map(s => [s.spread_id, Object.freeze({
  ...s,
  id: s.spread_id,
  name: s.name_original || s.name_zh,
  name_zh: s.name_zh,
  source: s.source_type,
  positions: s.positions.map(p => ({
    ...p,
    id: p.position_id,
    name: p.name_original || p.name_zh,
    name_zh: p.name_zh,
    meaning: p.function_zh
  }))
})]));

export const SPREADS = Object.freeze(entries);
export const POSITIONS = Object.freeze(Object.fromEntries(Object.entries(entries).map(([id, s]) => [id, s.positions])));

/** Pure random spread draw, used by tests and scripts; UI uses session.js. */
export function drawSpread(cards, spreadId = 'three', { seed = Date.now(), reversals = true, reversalRate = 0.5 } = {}) {
  const spread = SPREADS[spreadId];
  if (!spread) throw new Error(`Unknown spread: ${spreadId}`);
  if (!Array.isArray(cards) || cards.length < spread.count) throw new Error('Not enough cards');
  const rng = rngFrom(seed);
  const pool = cards.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return {
    spreadId,
    seed: String(seed),
    reversalRate,
    drawnAt: new Date().toISOString(),
    cards: pool.slice(0, spread.count).map((card, index) => ({
      ...card,
      position: spread.positions[index],
      orientation: reversals && rng() < reversalRate ? 'reversed' : 'upright'
    }))
  };
}
