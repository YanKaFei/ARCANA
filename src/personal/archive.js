import { openPersonalDB, STORES, SCHEMA_VERSION } from './db.js';
import { removeRelationsFor } from './relations.js';

const clean = v => String(v ?? '').trim().slice(0, 20000);
const id = () => `ARC-${new Date().toISOString().slice(0,10).replaceAll('-','')}-${crypto.randomUUID().slice(0,8).toUpperCase()}`;
const rid = () => `RFL-${crypto.randomUUID().slice(0,8).toUpperCase()}`;
const stable = v => JSON.stringify(v, Object.keys(v||{}).sort());
export async function factsHash(facts){const data=new TextEncoder().encode(stable(facts));const buf=await crypto.subtle.digest('SHA-256',data);return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');}
function cardFacts(payload){
  const s=payload?.session||{};
  const cards=(payload?.cards||[]).map((c,i)=>({card_id:c.card_id||c.id,name_zh:c.name_zh||c.name||'',name:c.name||'',position_index:c.position?.index??i,position_name:c.position?.name_zh||c.position?.name||String(c.position||''),orientation:c.orientation==='reversed'?'reversed':'upright',image_asset_id:c.image||null,knowledge_refs:c.record_id?[c.record_id]:[]}));
  return {session_id:s.session_id||payload?.session_id||`SES-${crypto.randomUUID().slice(0,8)}`,deck_id:s.deck_id||'rws-1909',tradition_id:s.tradition_id||'rider-waite-smith',spread_id:s.spread_id||payload?.spreadId||payload?.spread?.spread_id||'three',spread_version:s.spread_version||payload?.spread?.version||'1.0.0',spread_name:payload?.spreadName||payload?.spread?.name_zh||'',seed:Number(payload?.seed||s.seed||0),cards,knowledge_snapshot_id:s.knowledge_snapshot_id||payload?.knowledge_snapshot_id||'7c4fc15',methodology_version:s.methodology_version||payload?.methodology_version||'M4.1'};
}
function baseArtifact(payload, facts, packet){
  const evidence=(packet?.card_evidence||[]).map(e=>{const rights=e.rights_status||null;const canText=['public_domain_verified','open_license_verified','arcana_original'].includes(rights);return {card_id:e.card_id,record_id:e.record_id||null,quote:canText?(e.waite_part_iii?.quote||e.quote_en||null):null,translation:canText?(e.waite_part_iii?.translation||null):null,rights,position:e.position?.name_zh||e.position?.name||null,orientation:e.orientation||null};});
  const refs=[...new Set((packet?.card_evidence||[]).map(e=>e.record_id).filter(Boolean))];
  return {kind:'base',created_at:new Date().toISOString(),methodology_version:facts.methodology_version,knowledge_snapshot_id:facts.knowledge_snapshot_id,evidence,source_refs:refs,note:'结构化基础释读；问题与临时会话字段不进入本层。'};
}
export async function saveReading(payload,{packet=null,title='',questionSaved=false,includeInterpretation=true,tags=[],note='',ruleReport=null}={}){
  const db=await openPersonalDB();
  const facts=cardFacts(payload);
  const existing=await db.getFromIndex(STORES.archives,'session_id',facts.session_id);
  if(existing)return {existing:true,archive:existing,db};
  const archive_id=id(); const now=new Date().toISOString();
  const factsForHash={session_id:facts.session_id,deck_id:facts.deck_id,tradition_id:facts.tradition_id,spread_id:facts.spread_id,spread_version:facts.spread_version,seed:facts.seed,cards:facts.cards,knowledge_snapshot_id:facts.knowledge_snapshot_id,methodology_version:facts.methodology_version};
  const archive={schema_version:SCHEMA_VERSION,archive_id,session_id:facts.session_id,created_at:now,updated_at:now,title:clean(title)||'未命名之夜',question_saved:Boolean(questionSaved),question:questionSaved?clean(payload?.question):null,deck_id:facts.deck_id,tradition_id:facts.tradition_id,spread:facts.spread_id,spread_name:facts.spread_name,spread_version:facts.spread_version,seed:facts.seed,cards:facts.cards,knowledge_snapshot_id:facts.knowledge_snapshot_id,methodology_version:facts.methodology_version,facts_hash:await factsHash(factsForHash),interpretation:includeInterpretation?baseArtifact(payload,facts,packet):null,rule_reading:(ruleReport&&questionSaved)?{generator:ruleReport.generator,generator_version:ruleReport.generator_version,knowledge_snapshot_id:ruleReport.knowledge_snapshot_id,theme:ruleReport.theme,generated_at:ruleReport.generated_at,title:ruleReport.title,sections:ruleReport.sections,citations:ruleReport.citations,boundaries:ruleReport.boundaries}:null,ai:{status:'none',provider:null,output:null,audited:false},tags:Array.isArray(tags)?tags.map(clean).filter(Boolean).slice(0,20):[],favorite:false};
  const tx=db.transaction([STORES.archives,STORES.notes],'readwrite');
  try{await tx.objectStore(STORES.archives).add(archive);}catch(e){try{await tx.done}catch{};if(e?.name==='ConstraintError'){const again=await db.getFromIndex(STORES.archives,'session_id',facts.session_id);if(again)return {existing:true,archive:again,db};}throw e;}
  if(clean(note))await tx.objectStore(STORES.notes).put({archive_id,text:clean(note),updated_at:now});
  await tx.done;
  return {existing:false,archive,db};
}
export async function listArchives(){
  const db=await openPersonalDB(); const rows=await db.getAllFromIndex(STORES.archives,'created_at'); return rows.reverse();
}
export async function getArchive(id){const db=await openPersonalDB();const archive=await db.get(STORES.archives,id);if(!archive)return null;const note=await db.get(STORES.notes,id);const reflections=await db.getAllFromIndex(STORES.reflections,'archive_id',id);return {archive,note:note?.text||'',reflections:reflections.sort((a,b)=>a.created_at.localeCompare(b.created_at)),db};}
export async function updateArchive(id,patch){const db=await openPersonalDB();const a=await db.get(STORES.archives,id);if(!a)throw new Error('档案不存在');if(patch.expectedUpdatedAt&&a.updated_at!==patch.expectedUpdatedAt)throw new Error('档案已在其他标签页修改；请刷新后再保存，当前修改未覆盖。');const allowed={...a,tags:Array.isArray(patch.tags)?patch.tags.map(clean).filter(Boolean).slice(0,20):a.tags,favorite:typeof patch.favorite==='boolean'?patch.favorite:a.favorite,updated_at:new Date().toISOString()};if(typeof patch.title==='string')allowed.title=clean(patch.title).slice(0,120)||a.title;const next={...a,...allowed};await db.put(STORES.archives,next);if(typeof patch.note==='string')await db.put(STORES.notes,{archive_id:id,text:clean(patch.note),updated_at:next.updated_at});return next;}
export async function addReflection(id,text,tags=[]){const db=await openPersonalDB();const now=new Date().toISOString();const row={reflection_id:rid(),archive_id:id,created_at:now,updated_at:now,text:clean(text),tags:Array.isArray(tags)?tags.map(clean).filter(Boolean).slice(0,20):[]};if(!row.text)throw new Error('反思不能为空');await db.put(STORES.reflections,row);const a=await db.get(STORES.archives,id);if(a){a.updated_at=now;await db.put(STORES.archives,a);}return row;}
export async function updateReflection(reflection_id,text,tags=[]){const db=await openPersonalDB();const r=await db.get(STORES.reflections,reflection_id);if(!r)throw new Error('反思不存在');r.text=clean(text);r.tags=tags.map(clean).filter(Boolean).slice(0,20);r.updated_at=new Date().toISOString();await db.put(STORES.reflections,r);return r;}
export async function deleteReflection(reflection_id){const db=await openPersonalDB();await db.delete(STORES.reflections,reflection_id);}
export async function deleteArchive(id){const db=await openPersonalDB();const refs=await db.getAllKeysFromIndex(STORES.reflections,'archive_id',id);const colKeys=await db.getAllKeysFromIndex(STORES.collections,'entity_id',id);const tx=db.transaction([STORES.archives,STORES.notes,STORES.reflections,STORES.collections,STORES.topics,STORES.relations,STORES.comparisons],'readwrite');await tx.objectStore(STORES.archives).delete(id);await tx.objectStore(STORES.notes).delete(id);for(const k of refs)await tx.objectStore(STORES.reflections).delete(k);for(const k of colKeys){const c=await tx.objectStore(STORES.collections).get(k);if(c?.entity_type==='reading')await tx.objectStore(STORES.collections).delete(k);}await tx.done;await removeRelationsFor('reading',id);}
export async function deleteAll(){const db=await openPersonalDB();const tx=db.transaction([STORES.archives,STORES.notes,STORES.reflections,STORES.collections,STORES.topics,STORES.relations,STORES.comparisons],'readwrite');await tx.objectStore(STORES.archives).clear();await tx.objectStore(STORES.notes).clear();await tx.objectStore(STORES.reflections).clear();await tx.objectStore(STORES.collections).clear();await tx.objectStore(STORES.topics).clear();await tx.objectStore(STORES.relations).clear();await tx.objectStore(STORES.comparisons).clear();await tx.done;}
export async function archiveCount(){const db=await openPersonalDB();return db.count(STORES.archives)}
export async function searchArchives(q){const all=await listArchives();const needle=clean(q).toLowerCase();if(!needle)return all;return all.filter(a=>[a.title,a.question,a.spread_name,...(a.tags||[]),...(a.cards||[]).map(c=>c.card_id)].filter(Boolean).join(' ').toLowerCase().includes(needle));}

export async function findArchiveBySession(session_id){const db=await openPersonalDB();return db.getFromIndex(STORES.archives,'session_id',session_id);}
