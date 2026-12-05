import cardsData from '../../data/knowledge/indexes/current/cards.json' with { type: 'json' };
import sourcesData from '../../data/knowledge/indexes/current/sources.json' with { type: 'json' };
import relationsData from '../../data/knowledge/indexes/current/relations.json' with { type: 'json' };
import traditionsData from '../../data/knowledge/indexes/current/traditions.json' with { type: 'json' };
import symbolsData from '../../data/knowledge/indexes/current/symbols.json' with { type: 'json' };
import coverageData from '../../data/knowledge/indexes/current/coverage.json' with { type: 'json' };
import manifest from '../../data/knowledge/indexes/current/manifest.json' with { type: 'json' };
import current from '../../data/knowledge/current.json' with { type: 'json' };
import { applyKnowledgeDefects } from './defects.js';

export const SNAPSHOT = Object.freeze({ id: current.snapshot_id, commit: current.atlas_commit, compiler: current.compiler_version, schema: current.schema_version });
export const MANIFEST = manifest;
export const CARDS = Object.freeze(applyKnowledgeDefects(cardsData.cards));
export const CARD_BY_ID = Object.freeze(Object.fromEntries(CARDS.map(c => [c.card_id, c])));
export const SOURCES = Object.freeze(sourcesData.sources);
export const SOURCE_BY_ID = Object.freeze(Object.fromEntries(SOURCES.map(s => [s.id, s])));
export const RELATIONS = Object.freeze(relationsData.relations);
export const SYMBOLS = Object.freeze(symbolsData.symbols);
export const TRADITIONS = Object.freeze(traditionsData.traditions);
export const COVERAGE = coverageData;
const REL_BY_SUBJECT = new Map();
for (const r of RELATIONS) { if (!REL_BY_SUBJECT.has(r.subject_id)) REL_BY_SUBJECT.set(r.subject_id, []); REL_BY_SUBJECT.get(r.subject_id).push(r); }
const TRAD_BY_ID = new Map(TRADITIONS.map(t => [t.id, t]));

export function getCard(cardId) { return CARD_BY_ID[String(cardId).toUpperCase()] || null; }
export function getSource(id) { return SOURCE_BY_ID[id] || null; }
export function getTradition(id) { return TRAD_BY_ID.get(id) || null; }
export function allCards() { return CARDS; }
export function getSymbolsForCard(cardId) {
  const c = getCard(cardId); if (!c) return [];
  const relIds = new Set(c.related_ids || []);
  return SYMBOLS.filter(s => relIds.has(s.id) || (c.source_ids || []).some(x => (s.source_ids || []).includes(x))).slice(0, 20);
}
export function getRelations(entityId, { depth = 1, predicates = null, statuses = ['accepted', 'derived'] } = {}) {
  const seen = new Set([entityId]); let frontier = [entityId]; const out = [];
  for (let d = 0; d < Math.max(1, Math.min(4, Number(depth) || 1)); d++) {
    const next = [];
    for (const id of frontier) {
      for (const r of REL_BY_SUBJECT.get(id) || []) {
        if (predicates && !predicates.includes(r.predicate)) continue;
        if (statuses && !statuses.includes(r.status)) continue;
        if (!seen.has(r.object_id)) { out.push(r); seen.add(r.object_id); next.push(r.object_id); }
      }
    }
    frontier = next;
  }
  return out;
}
export function citationForCard(cardId) {
  const c = getCard(cardId); if (!c) return null;
  const sources = (c.source_ids || []).map(getSource).filter(Boolean).map(s => ({ id: s.id, title: s.title_zh || s.title_en, rights: s.rights_status, locator: s.url || null }));
  return { card_id: c.card_id, record_id: c.record_id, source_ids: c.source_ids, sources, record_status: c.record_status, rights: c.rights_status, maturity: c.research_maturity };
}
export function coverageForCard(cardId) { const c = getCard(cardId); return c ? { ...c.coverage } : null; }
export function normalizeQuery(q) { return String(q ?? '').normalize('NFKC').toLowerCase().replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim(); }
export function tokenize(text) {
  const s = normalizeQuery(text); const out = []; const stop = new Set('the a an and or of to in on for with by from as is are was were this that these those it its at into not no be been being'.split(' '));
  for (const m of s.matchAll(/[a-z0-9][a-z0-9'’\-_]+/g)) if (!stop.has(m[0]) && m[0].length > 1) out.push(m[0]);
  const cjk = [...s].filter(ch => /[\u3400-\u9fff]/.test(ch));
  for (const ch of cjk) out.push(ch);
  for (let i = 0; i < cjk.length - 1; i++) out.push(cjk[i] + cjk[i + 1]);
  return out;
}
export function exactEntity(query) {
  const q = String(query || '').trim();
  if (/^RWS-\d{2}$/i.test(q)) return { kind: 'card', id: q.toUpperCase(), card: getCard(q) };
  if (/^(RSCH|SRC|TRD|CON|IMG|WRK|PSG|CLM|EVD|PER)-\d{3,4}$/i.test(q)) return { kind: 'record', id: q.toUpperCase() };
  return null;
}
