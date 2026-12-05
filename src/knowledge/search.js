import searchData from '../../data/knowledge/indexes/current/search.json' with { type: 'json' };
import { tokenize, normalizeQuery, exactEntity, getCard, CARDS } from './retrieval.js';

const DOCS = searchData.docs, POST = searchData.postings, DF = searchData.df, N = searchData.N, AVG = searchData.avgdl;
const K1 = 1.2, B = 0.75;
function scoreDoc(tf, dl) { let s = 0; for (const [t, n] of tf) { const df = DF[t] || 0; if (!df) continue; const idf = Math.log(1 + (N - df + .5) / (df + .5)); s += idf * (n * (K1 + 1)) / (n + K1 * (1 - B + B * dl / Math.max(1, AVG))); } return s; }
function docLength(d) { return d.length || 1; }
/**
 * Deterministic BM25 + exact-card retrieval. No semantic similarity is
 * converted into a historical relation. The trace is deliberately explicit.
 */
export function searchKnowledge(query, { limit = 8, kind = null, tradition = null, rights = null, maturity = null } = {}) {
  const q = String(query || '').trim(); const normalized = normalizeQuery(q); const trace = { query: q, normalized, strategy: [], candidates: 0, exact: null, filters: { kind, tradition, rights, maturity } };
  if (!normalized) return { query: q, results: [], trace: { ...trace, unknown: true }, unknown: true };
  if (/^(RWS|RSCH|SRC|WRK|PER|TRD|CON|IMG|EDI|PSG|EVD|CLM)-\d+/i.test(q) && !exactEntity(q)) return { query: q, results: [], trace: { ...trace, unknown: true, reason: 'invalid-or-unknown-id' }, unknown: true };
  const ex = exactEntity(q);
  if (ex?.kind === 'card' && ex.card) {
    const c = ex.card; const doc = DOCS.find(d => d.id === 'card:' + c.card_id);
    trace.strategy.push('exact-card-id'); trace.exact = c.card_id;
    return { query: q, results: [{ ...doc, card_id: c.card_id, score: 100, exact: true }], trace, unknown: false };
  }
  if (ex?.kind === 'record') {
    const doc = DOCS.find(d => d.record_id === ex.id); trace.strategy.push('exact-record-id'); trace.exact = ex.id;
    if (doc) return { query: q, results: [{ ...doc, score: 100, exact: true }], trace, unknown: false };
    return { query: q, results: [], trace: { ...trace, unknown: true }, unknown: true };
  }
  const qTokens = [...new Set(tokenize(q))];
  // exact title/card name boost
  const titleHits = new Set(); const exactTitleHits = new Set();
  for (const d of DOCS) { const n = normalizeQuery(d.title || ''); if (normalized.length >= 2 && (n === normalized || n.includes(normalized))) titleHits.add(d.id); if (n === normalized) exactTitleHits.add(d.id); }
  const nameHits = new Set(CARDS.filter(c => normalized === normalizeQuery(c.name) || normalized === normalizeQuery(c.name_zh) || normalized === normalizeQuery(c.name.replace(/^The /,''))).map(c => 'card:' + c.card_id));
  const scores = new Map();
  for (const t of qTokens) { for (const [idx, tf] of POST[t] || []) { const d = DOCS[idx]; if (!d) continue; scores.set(idx, (scores.get(idx) || 0) + 1); } }
  const ranked = [];
  for (const [idx] of scores) {
    const d = DOCS[idx];
    if (!d) continue;
    if (kind && d.kind !== kind) continue;
    if (tradition && d.tradition !== tradition) continue;
    if (rights && d.rights !== rights) continue;
    if (maturity && d.maturity !== maturity) continue;
    const tf = qTokens.map(t => [t, (POST[t] || []).find(x => x[0] === idx)?.[1] || 0]).filter(x => x[1] > 0);
    let s = scoreDoc(tf, docLength(d)); if (titleHits.has(d.id)) s += 12; if (exactTitleHits.has(d.id)) s += 55; if (nameHits.has(d.id)) s += 50; if (d.kind === 'card') s += .3; if (d.kind === 'sourcedocument') s += 4; if (d.kind === 'person') s += 3; if (d.kind === 'tradition') s += 3;
    ranked.push({ ...d, score: Number(s.toFixed(5)), exact: false });
  }
  ranked.sort((a, b) => b.score - a.score || String(a.id).localeCompare(String(b.id)));
  const limited = ranked.slice(0, Math.max(1, Math.min(50, Number(limit) || 8)));
  trace.strategy.push('bm25'); trace.candidates = ranked.length; trace.terms = qTokens; trace.titleHits = [...titleHits].slice(0, 10);
  return { query: q, results: limited, trace, unknown: limited.length === 0 };
}
export function explainSearch(query, opts = {}) { const r = searchKnowledge(query, opts); return { ...r, explanation: { exact: r.trace.exact, terms: r.trace.terms || [], why: r.trace.strategy, noMatch: r.unknown } }; }
export { DOCS };
