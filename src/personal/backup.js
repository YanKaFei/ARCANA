import { openPersonalDB, STORES, SCHEMA_VERSION } from './db.js';
import cardsData from '../../data/knowledge/indexes/current/cards.json' with { type:'json' };import sourcesData from '../../data/knowledge/indexes/current/sources.json' with { type:'json' };
const CARD_IDS=new Set(cardsData.cards.map(c=>c.card_id));const SOURCE_IDS=new Set(sourcesData.sources.map(s=>s.id));
export const BACKUP_VERSION='1.2.0'; const ACCEPTED=['1.0.0','1.1.0','1.2.0'];
const BAD = /<script|javascript:|on\w+\s*=/i;
const clean = v => String(v ?? '').slice(0,20000);
function assertSafe(obj,path='root'){if(typeof obj==='string'){if(BAD.test(obj))throw new Error(`导入内容包含不安全标记：${path}`);return;}if(Array.isArray(obj)){obj.forEach((v,i)=>assertSafe(v,`${path}[${i}]`));return;}if(obj&&typeof obj==='object'){for(const [k,v] of Object.entries(obj)){if(BAD.test(k))throw new Error(`导入字段名不安全：${path}`);assertSafe(v,`${path}.${k}`)}}}
export function validateEnvelope(envelope){
  if(!envelope||typeof envelope!=='object')throw new Error('不是 JSON 档案');
  if(!ACCEPTED.includes(envelope.schema_version))throw new Error(`不支持的档案版本：${envelope.schema_version||'未知'}`);
  if(!Array.isArray(envelope.records)||!Array.isArray(envelope.notes)||!Array.isArray(envelope.reflections))throw new Error('档案结构不完整');
  if(envelope.collections!==undefined&&!Array.isArray(envelope.collections))throw new Error('收藏结构错误');
  if(envelope.topics!==undefined&&!Array.isArray(envelope.topics))throw new Error('专题结构错误');
  if(envelope.relations!==undefined&&!Array.isArray(envelope.relations))throw new Error('关系结构错误');
  if(envelope.comparisons!==undefined&&!Array.isArray(envelope.comparisons))throw new Error('对照结构错误');
  if(envelope.preferences!==undefined&&(typeof envelope.preferences!=='object'||Array.isArray(envelope.preferences)))throw new Error('偏好结构错误');
  assertSafe(envelope);
  const ids=new Set();
  for(const a of envelope.records){if(!a.archive_id||!a.session_id||!a.cards?.length)throw new Error('记录缺少 archive_id/session_id/cards');if(ids.has(a.session_id))throw new Error('导入文件包含重复 session_id');ids.add(a.session_id);if(a.question_saved&&a.question&&typeof a.question!=='string')throw new Error('问题字段类型错误');if(a.ai?.status==='mock')throw new Error('导入文件包含 Mock AI 报告，拒绝进入正式档案');}
  return {records:envelope.records.length,notes:envelope.notes.length,reflections:envelope.reflections.length,collections:(envelope.collections||[]).length,topics:(envelope.topics||[]).length,relations:(envelope.relations||[]).length,comparisons:(envelope.comparisons||[]).length};
}
export async function exportEnvelope(){
  const db=await openPersonalDB();const records=await db.getAll(STORES.archives);const notes=await db.getAll(STORES.notes);const reflections=await db.getAll(STORES.reflections);
  const collections=await db.getAll(STORES.collections);const topics=await db.getAll(STORES.topics);const relations=await db.getAll(STORES.relations);const comparisons=await db.getAll(STORES.comparisons);const pref=await db.get(STORES.prefs,'preferences');return {schema_version:BACKUP_VERSION,archive_schema_version:SCHEMA_VERSION,exported_at:new Date().toISOString(),records,notes,reflections,collections,topics,relations,comparisons,preferences:pref?.value||null};
}
export async function importEnvelope(envelope,{onConflict='skip'}={}){
  const summary=validateEnvelope(envelope);const db=await openPersonalDB();
  const existingRows=await db.getAll(STORES.archives);
  const existingIds=new Set(existingRows.map(a=>a.archive_id));
  const existingSessions=new Set(existingRows.map(a=>a.session_id));
  const conflicts=envelope.records.filter(a=>existingIds.has(a.archive_id)||existingSessions.has(a.session_id)).map(a=>a.archive_id);
  const accepted=envelope.records.filter(a=>!existingIds.has(a.archive_id)&&!existingSessions.has(a.session_id));
  if(onConflict==='skip'||onConflict==='preview'){if(onConflict==='preview')return {summary,conflicts,accepted:0,preview:true};}
  const existingCollectionRows=await db.getAll(STORES.collections);const existingCols=new Set(existingCollectionRows.map(c=>c.entity_key));const existingCollectionIds=new Set(existingCollectionRows.map(c=>c.collection_id));
  const existingTopics=new Set((await db.getAll(STORES.topics)).map(t=>t.topic_id));const existingReflectionIds=new Set((await db.getAll(STORES.reflections)).map(r=>r.reflection_id));
  const existingRelations=new Set((await db.getAll(STORES.relations)).map(r=>r.relation_key));
  const existingComparisons=new Set((await db.getAll(STORES.comparisons)).map(c=>c.comparison_id));
  const readingIds=new Set([...existingRows.map(a=>a.archive_id),...accepted.map(a=>a.archive_id)]);
  const reflectionIds=new Set([...(envelope.reflections||[]).map(r=>r.reflection_id),...existingReflectionIds]);
  const collectionIds=new Set([...(envelope.collections||[]).map(c=>c.collection_id),...existingCollectionIds]);
  const topicIds=new Set([...(envelope.topics||[]).map(t=>t.topic_id),...existingTopics]);
  const spreadIds=new Set([...existingRows.map(a=>a.spread_id||a.spread),...accepted.map(a=>a.spread_id||a.spread)].filter(Boolean));
  const validEndpoint=(type,id)=>{if(!type||!id)return false;if(type==='card')return CARD_IDS.has(id);if(type==='source')return SOURCE_IDS.has(id);if(type==='reading')return readingIds.has(id);if(type==='reflection')return reflectionIds.has(id);if(type==='collection')return collectionIds.has(id);if(type==='topic')return topicIds.has(id);if(type==='deck')return id==='rws-1909';if(type==='spread')return spreadIds.has(id);return false;};
  const safeRelations=(envelope.relations||[]).filter(r=>r&&validEndpoint(r.source_type,r.source_id)&&validEndpoint(r.target_type,r.target_id)&&['historical','evidence','personal','candidate'].includes(r.class||'personal')&&r.user_created===true);
  const safeComparisons=(envelope.comparisons||[]).filter(c=>Array.isArray(c.card_ids)&&c.card_ids.length>=2&&c.card_ids.length<=4&&c.card_ids.every(id=>CARD_IDS.has(id)));
  const tx=db.transaction([STORES.archives,STORES.notes,STORES.reflections,STORES.collections,STORES.topics,STORES.relations,STORES.comparisons],'readwrite');
  for(const a of accepted)tx.objectStore(STORES.archives).put(a);
  for(const n of envelope.notes){if(accepted.some(a=>a.archive_id===n.archive_id))tx.objectStore(STORES.notes).put(n);}
  for(const r of envelope.reflections){if(accepted.some(a=>a.archive_id===r.archive_id))tx.objectStore(STORES.reflections).put(r);}
  for(const c of envelope.collections||[]){if(!existingCols.has(c.entity_key))tx.objectStore(STORES.collections).put(c);}
  for(const t of envelope.topics||[]){if(!existingTopics.has(t.topic_id))tx.objectStore(STORES.topics).put(t);}
  for(const r of safeRelations){if(!existingRelations.has(r.relation_key))tx.objectStore(STORES.relations).put(r);}
  for(const c of safeComparisons){if(!existingComparisons.has(c.comparison_id))tx.objectStore(STORES.comparisons).put(c);}
  await tx.done;return {summary,conflicts,accepted:accepted.length};
}
const mdUser=v=>String(v??'').replace(/</g,'&lt;').replace(/>/g,'&gt;');
export function markdownFor(archive,note='',reflections=[]){
  const q=archive.question_saved&&archive.question?archive.question:'问题未保存。';
  const lines=[`---`,`arcana_archive_id: ${archive.archive_id}`,`session_id: ${archive.session_id}`,`created_at: ${archive.created_at}`,`spread: ${archive.spread}`,`spread_version: ${archive.spread_version}`,`knowledge_snapshot: ${archive.knowledge_snapshot_id}`,`methodology: ${archive.methodology_version}`,`tags: [${(archive.tags||[]).join(', ')}]`,`favorite: ${Boolean(archive.favorite)}`,`---`,``,`# ${mdUser(archive.title)}`,``,`> ${mdUser(q)}`,``,`## 原始事实`,``,`- 牌组：${archive.deck_id}`,`- 传统：${archive.tradition_id}`,`- 牌阵：${archive.spread_name||archive.spread} / ${archive.spread_version}`,`- 种子：${archive.seed}`,``,`## 牌面`,``,...(archive.cards||[]).map(c=>`- ${c.name_zh||c.card_id} · ${c.position_name} · ${c.orientation==='reversed'?'逆位':'正位'}`),``,`## 个人手记`,``,mdUser(note||'（无）'),``,`## 后续反思`,``,...reflections.map(r=>`### ${r.created_at}\n\n${mdUser(r.text)}`),``,...(archive.rule_reading?[`## 完整释读`,``,`生成器：${archive.rule_reading.generator} / ${archive.rule_reading.generator_version}`,``,`主题：${archive.rule_reading.theme?.label||'—'}`,``,...Object.values(archive.rule_reading.sections||{}).map(mdUser),``]:[]),`## 文献与版本`,``,`- 知识快照：${archive.knowledge_snapshot_id}`,`- 方法论：${archive.methodology_version}`,`- facts_hash：${archive.facts_hash}`,`- 释读版本：${archive.rule_reading?.generator_version||'—'}`,``];
  return lines.join('\n');
}
export function jsonDownload(blobUrl,name='arcana-archive-v1.json'){const a=document.createElement('a');a.href=blobUrl;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(blobUrl),1000);}
