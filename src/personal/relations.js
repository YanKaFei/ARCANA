import { openPersonalDB, STORES } from './db.js';
export const RELATION_TYPES={personal_interpretation:'个人解释',personal_resonance:'个人共鸣',personal_contrast:'个人对照',personal_question:'个人问题',personal_study:'研究线索'};
export const RELATION_CLASS={HISTORICAL:'historical',EVIDENCE:'evidence',PERSONAL:'personal',CANDIDATE:'candidate'};
const clean=(v,n=4000)=>String(v??'').trim().slice(0,n);
const rid=()=>`REL-${crypto.randomUUID().slice(0,10).toUpperCase()}`;
const key=(type,id)=>`${type}:${id}`;
function normalize(r){return {relation_id:r.relation_id,source_type:r.source_type,source_id:r.source_id,source_title:r.source_title||'',target_type:r.target_type,target_id:r.target_id,target_title:r.target_title||'',relation_type:r.relation_type,provenance:'personal',snapshot_id:r.snapshot_id||'7c4fc15',citation:r.citation||'',created_at:r.created_at,updated_at:r.updated_at,note:r.note||'',status:r.status||'personal',user_created:true,research_status:r.research_status||'personal',source_key:r.source_key,target_key:r.target_key,relation_key:r.relation_key};}
export async function listRelations(){const db=await openPersonalDB();return (await db.getAll(STORES.relations)).sort((a,b)=>a.created_at.localeCompare(b.created_at)).map(normalize)}
export async function addRelation({source_type,source_id,source_title='',target_type,target_id,target_title='',relation_type='personal_interpretation',note='',citation='',snapshot_id='7c4fc15',research_status='personal'}={}){
  if(!source_type||!source_id||!target_type||!target_id)throw new Error('关系需要真实的两端实体');
  if(source_type===target_type&&source_id===target_id)throw new Error('不能连接同一个实体');
  if(!RELATION_TYPES[relation_type])throw new Error('未知的个人关系类型');
  const db=await openPersonalDB();const now=new Date().toISOString();const relation_key=`${key(source_type,source_id)}>${key(target_type,target_id)}:${relation_type}`;
  const existing=await db.getFromIndex(STORES.relations,'relation_key',relation_key);if(existing)return {existing:true,relation:normalize(existing)};
  const r=normalize({relation_id:rid(),source_type,source_id,source_title:clean(source_title,120),target_type,target_id,target_title:clean(target_title,120),relation_type,created_at:now,updated_at:now,note:clean(note),citation:clean(citation,1200),snapshot_id,research_status:research_status==='candidate'?'candidate':'personal',source_key:key(source_type,source_id),target_key:key(target_type,target_id),relation_key,status:research_status==='candidate'?'candidate':'personal'});
  await db.add(STORES.relations,r);return {existing:false,relation:r};
}
export async function updateRelation(id,patch){const db=await openPersonalDB();const r=await db.get(STORES.relations,id);if(!r)throw new Error('个人关系不存在');if(patch.expectedUpdatedAt&&r.updated_at!==patch.expectedUpdatedAt)throw new Error('个人关系已在其他标签页修改；请刷新后再保存。');if(typeof patch.note==='string')r.note=clean(patch.note);if(typeof patch.citation==='string')r.citation=clean(patch.citation,1200);if(RELATION_TYPES[patch.relation_type])r.relation_type=patch.relation_type;if(patch.research_status==='candidate'||patch.research_status==='personal'){r.research_status=patch.research_status;r.status=patch.research_status;}r.updated_at=new Date().toISOString();await db.put(STORES.relations,r);return normalize(r)}
export async function deleteRelation(id){const db=await openPersonalDB();await db.delete(STORES.relations,id)}
export async function removeRelationsFor(type,id){const db=await openPersonalDB();const a=await db.getAllFromIndex(STORES.relations,'source_key',key(type,id));const b=await db.getAllFromIndex(STORES.relations,'target_key',key(type,id));const tx=db.transaction(STORES.relations,'readwrite');for(const r of [...a,...b])await tx.store.delete(r.relation_id);await tx.done;}
export async function relationCount(){const db=await openPersonalDB();return db.count(STORES.relations)}
