import data from '../../data/m2/recommendations.json' with { type: 'json' };

export const CATEGORIES = Object.freeze(data.categories.map(c => ({ ...c })));
const byId = new Map(CATEGORIES.map(c => [c.id, c]));

/** Deterministic category → spread recommendation. No language model, no keyword scoring. */
export function recommendSpread(categoryId = 'self') {
  const rule = byId.get(categoryId) || byId.get('self');
  return { ...rule };
}
