import { openPersonalDB, STORES } from './db.js';
import { removeRelationsFor } from './relations.js';
const clean=v=>String(v??'').trim().slice(0,20000);
const cid=()=>`COL-${crypto.randomUUID().slice(0,10).toUpperCase()}`;
const tid=()=>`TOP-${crypto.randomUUID().slice(0,8).toUpperCase()}`;
export const TYPES={card:'卡牌',deck:'牌组',symbol:'象征',concept:'概念',source:'原典',work:'著作',research:'研究记录',image:'图像资产',reading:'手记',annotation:'个人注记'};
export const RIGHTS=['public_domain_verified','open_license_verified','metadata_only','restricted','personal','arcana_original'];
const keyOf=(type,entity,snapshot)=>`${type}:${entity}:${snapshot||'7c4fc15'}`;
export function normalizeType(type){if(type==='work')return 'work';if(type==='image_asset')return 'image';if(type==='source_document')return 'source';if(type==='research_record')return 'research';return type;}
export async function listCollections({q='',type='all',tag='all',topic='all',sort='new'}={}){
 const db=await openPersonalDB();let rows=await db.getAll(STORES.collections);
 if(type!=='all')rows=rows.filter(x=>x.entity_type===type);
 if(tag!=='all')rows=rows.filter(x=>(x.tags||[]).includes(tag));
 if(topic!=='all'){const t=await db.get(STORES.topics,topic);const ids=new Set(t?.collection_ids||[]);rows=rows.filter(x=>ids.has(x.collection_id));}
 const needle=q.trim().toLowerCase();if(needle)rows=rows.filter(x=>[x.entity_title,x.personal_title,x.entity_id,x.source_info,...(x.tags||[]),x.note].filter(Boolean).join(' ').toLowerCase().includes(needle));
 rows.sort((a,b)=>sort==='old'?a.created_at.localeCompare(b.created_at):sort==='place'?(a.entity_type+'').localeCompare(b.entity_type+''):b.created_at.localeCompare(a.created_at));
 return rows;
}
export async function collectionCount(){const db=await openPersonalDB();return db.count(STORES.collections)}
export async function isCollected(type,entityId,snapshot='7c4fc15'){const db=await openPersonalDB();return db.getFromIndex(STORES.collections,'entity_key',keyOf(normalizeType(type),entityId,snapshot))}
export async function addCollection({entity_type,entity_id,entity_title='',snapshot='7c4fc15',rights='metadata_only',source_info='',version='1.0.0',personal_title='',tags=[],note='',metadata={}}={}){
 if(!entity_type||!entity_id)throw new Error('缺少实体类型或 ID');
 const db=await openPersonalDB();const type=normalizeType(entity_type);const key=keyOf(type,entity_id,snapshot);const existing=await db.getFromIndex(STORES.collections,'entity_key',key);if(existing)return {existing:true,item:existing};
 const now=new Date().toISOString();const item={collection_id:cid(),entity_type:type,entity_id:String(entity_id),entity_key:key,entity_title:clean(entity_title),personal_title:clean(personal_title),snapshot_id:snapshot,rights_status:RIGHTS.includes(rights)?rights:'metadata_only',source_info:clean(source_info),version:clean(version),created_at:now,updated_at:now,tags:Array.isArray(tags)?tags.map(clean).filter(Boolean).slice(0,20):[],note:clean(note),metadata:metadata&&typeof metadata==='object'?metadata:{},availability:'available'};
 try{await db.add(STORES.collections,item);return {existing:false,item};}catch(e){if(e?.name==='ConstraintError'){const again=await db.getFromIndex(STORES.collections,'entity_key',key);if(again)return {existing:true,item:again};}throw e;}
}
export async function toggleCollection(args){const old=await isCollected(args.entity_type,args.entity_id,args.snapshot||'7c4fc15');if(old){await removeCollection(old.collection_id);return {removed:true,item:old};}return {removed:false,...await addCollection(args)};}
export async function updateCollection(id,patch){const db=await openPersonalDB();const x=await db.get(STORES.collections,id);if(!x)throw new Error('收藏不存在');if(patch.expectedUpdatedAt&&x.updated_at!==patch.expectedUpdatedAt)throw new Error('收藏已在其他标签页修改；请刷新后再保存。');const next={...x,updated_at:new Date().toISOString()};if(typeof patch.personal_title==='string')next.personal_title=clean(patch.personal_title).slice(0,120);if(Array.isArray(patch.tags))next.tags=patch.tags.map(clean).filter(Boolean).slice(0,20);if(typeof patch.note==='string')next.note=clean(patch.note);await db.put(STORES.collections,next);return next;}
export async function removeCollection(id){const db=await openPersonalDB();const tx=db.transaction([STORES.collections,STORES.topics],'readwrite');await tx.objectStore(STORES.collections).delete(id);const topics=await tx.objectStore(STORES.topics).getAll();for(const t of topics){if(t.collection_ids?.includes(id)){t.collection_ids=t.collection_ids.filter(x=>x!==id);t.updated_at=new Date().toISOString();tx.objectStore(STORES.topics).put(t);}}await tx.done;await removeRelationsFor('collection',id);}
export async function listTopics(){const db=await openPersonalDB();return (await db.getAll(STORES.topics)).sort((a,b)=>a.created_at.localeCompare(b.created_at));}
export async function getTopic(id){const db=await openPersonalDB();return db.get(STORES.topics,id)}
export async function createTopic({name,description='',tags=[],note=''}={}){const n=clean(name);if(!n)throw new Error('专题名不能为空');const db=await openPersonalDB();const now=new Date().toISOString();const t={topic_id:tid(),name:n.slice(0,80),description:clean(description),tags:tags.map(clean).filter(Boolean).slice(0,20),note:clean(note),collection_ids:[],created_at:now,updated_at:now};await db.add(STORES.topics,t);return t;}
export async function updateTopic(id,patch){const db=await openPersonalDB();const t=await db.get(STORES.topics,id);if(!t)throw new Error('专题不存在');if(patch.expectedUpdatedAt&&t.updated_at!==patch.expectedUpdatedAt)throw new Error('专题已在其他标签页修改；请刷新后再保存。');if(typeof patch.name==='string'&&patch.name.trim())t.name=clean(patch.name).slice(0,80);if(typeof patch.description==='string')t.description=clean(patch.description);if(Array.isArray(patch.tags))t.tags=patch.tags.map(clean).filter(Boolean).slice(0,20);if(typeof patch.note==='string')t.note=clean(patch.note);t.updated_at=new Date().toISOString();await db.put(STORES.topics,t);return t;}
export async function setTopicCollection(topicId,collectionId,on){const db=await openPersonalDB();const t=await db.get(STORES.topics,topicId);if(!t)throw new Error('专题不存在');const ids=new Set(t.collection_ids||[]);on?ids.add(collectionId):ids.delete(collectionId);t.collection_ids=[...ids];t.updated_at=new Date().toISOString();await db.put(STORES.topics,t);return t;}
export async function deleteTopic(id){const db=await openPersonalDB();await db.delete(STORES.topics,id);await removeRelationsFor('topic',id);}
export async function collectionTags(){const db=await openPersonalDB();return [...new Set((await db.getAll(STORES.collections)).flatMap(x=>x.tags||[]))]}
