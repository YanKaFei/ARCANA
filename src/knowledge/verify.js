import recordsData from '../../data/knowledge/indexes/current/records.json' with { type: 'json' };
import relationsData from '../../data/knowledge/indexes/current/relations.json' with { type: 'json' };
import { normalizeQuery, getCard } from './retrieval.js';
import { searchKnowledge } from './search.js';
const records = recordsData.records;
const relations = relationsData.relations;
const byTitle = (t) => records.filter(r => normalizeQuery(`${r.title_zh||''} ${r.title_en||''} ${(r.aliases||[]).join(' ')}`).includes(normalizeQuery(t)));
const authored = (workId, personName) => relations.some(r => r.subject_id === workId && ['authored_by','attributed_to'].includes(r.predicate) && normalizeQuery(r.object_id).includes(normalizeQuery(personName)));
/**
 * A deliberately small, non-LLM verification layer for negative/historical
 * claims. It only answers "supported / unsupported / unknown"; it never
 * composes a reading or an explanation.
 */
export function assessQuery(query) {
  const q = String(query || '').trim(); const n = normalizeQuery(q);
  const claim = q.match(/^(.{2,80}?)\s+(?:wrote|authored|is the author of|撰写了|作者是)\s+(.{2,100})$/i);
  if (claim) {
    const person = claim[1].trim(), work = claim[2].trim();
    const works = [...byTitle(work), ...records.filter(r => ['Work','SourceDocument','Research'].includes(r.type) && normalizeQuery(`${r.title_en||''} ${r.title_zh||''}`).includes(normalizeQuery(work)))];
    const persons = records.filter(r => r.type === 'Person' && normalizeQuery(`${r.title_zh||''} ${r.title_en||''} ${(r.aliases||[]).join(' ')}`).includes(normalizeQuery(person)));
    const supported = works.some(w => authored(w.id, person)) || (persons.length > 0 && works.some(w => (w.author||'').toLowerCase().includes(normalizeQuery(person))));
    if (!works.length || !persons.length || !supported) return { query: q, status: 'unsupported', unknown: true, reason: 'no explicit authorship evidence found', person, work, checked_works: works.map(w=>w.id), checked_persons: persons.map(p=>p.id) };
    return { query: q, status: 'supported', unknown: false, person, work, works: works.map(w=>w.id), persons: persons.map(p=>p.id) };
  }
  const heb = q.match(/^(RWS-\d{2}).{0,40}(?:希伯来|Hebrew|letter|字母).{0,40}(Aleph|Tav|Shin|Mem|Lamed|Yod|Heh|Vau|Zain|Cheth|Teth|Kaph|Nun|Samekh|Ayin|Tzaddi|Qoph|Resh|Peh)\b/i);
  if (heb) {
    const card = getCard(heb[1]); const letter = heb[2];
    if (!card) return { query: q, status: 'unknown', unknown: true, reason: 'unknown card' };
    const text = `${card.book_t?.text||''} ${card.waite_part_ii?.quote||''}`;
    const supported = text.toLowerCase().includes(letter.toLowerCase());
    return { query: q, status: supported ? 'supported' : 'unsupported', unknown: !supported, reason: supported ? 'letter appears in card dossier' : 'letter not supported by this card dossier', card_id: card.card_id, letter };
  }
  const result = searchKnowledge(q, { limit: 5 });
  if (result.unknown) return { ...result, status: 'unknown', unknown: true };
  return { ...result, status: 'evidence', unknown: false };
}
