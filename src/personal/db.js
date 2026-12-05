import { openDB } from 'idb';

export const DB_NAME = 'arcana-personal';
export const DB_VERSION = 3;
export const SCHEMA_VERSION = '1.0.0';
export const STORES = { archives:'archives', notes:'notes', reflections:'reflections', meta:'meta', prefs:'prefs', collections:'collections', topics:'topics', relations:'relations', comparisons:'comparisons' };

export async function openPersonalDB(){
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion, _newVersion, tx){
      if(oldVersion < 1){
        const a=db.createObjectStore(STORES.archives,{keyPath:'archive_id'});
        a.createIndex('created_at','created_at'); a.createIndex('updated_at','updated_at'); a.createIndex('session_id','session_id',{unique:true}); a.createIndex('favorite','favorite'); a.createIndex('tags','tags',{multiEntry:true});
        const n=db.createObjectStore(STORES.notes,{keyPath:'archive_id'}); n.createIndex('archive_id','archive_id');
        const r=db.createObjectStore(STORES.reflections,{keyPath:'reflection_id'}); r.createIndex('archive_id','archive_id'); r.createIndex('created_at','created_at');
        const m=db.createObjectStore(STORES.meta,{keyPath:'key'});
        m.put({key:'schema_version',value:SCHEMA_VERSION,updated_at:new Date().toISOString()});
        db.createObjectStore(STORES.prefs,{keyPath:'key'});
      }
      if(oldVersion < 2){
        if(!db.objectStoreNames.contains(STORES.collections)){
          const c=db.createObjectStore(STORES.collections,{keyPath:'collection_id'});
          c.createIndex('entity_key','entity_key',{unique:true}); c.createIndex('entity_type','entity_type'); c.createIndex('entity_id','entity_id'); c.createIndex('created_at','created_at'); c.createIndex('updated_at','updated_at');
        }
        if(!db.objectStoreNames.contains(STORES.topics)){
          const t=db.createObjectStore(STORES.topics,{keyPath:'topic_id'});
          t.createIndex('created_at','created_at'); t.createIndex('updated_at','updated_at');
        }
        const a=tx.objectStore(STORES.archives);
        for(const [name,key,opt] of [['created_at','created_at',{}],['updated_at','updated_at',{}],['favorite','favorite',{}],['tags','tags',{multiEntry:true}],['session_id','session_id',{unique:true}]]) if(!a.indexNames.contains(name)) a.createIndex(name,key,opt);
        const n=tx.objectStore(STORES.notes);
        if(!n.indexNames.contains('archive_id')) n.createIndex('archive_id','archive_id');
        const r=tx.objectStore(STORES.reflections);
        if(!r.indexNames.contains('archive_id')) r.createIndex('archive_id','archive_id');
        if(!r.indexNames.contains('created_at')) r.createIndex('created_at','created_at');
      }
      if(oldVersion < 3){
        if(!db.objectStoreNames.contains(STORES.relations)){
          const rel=db.createObjectStore(STORES.relations,{keyPath:'relation_id'});
          rel.createIndex('source_key','source_key'); rel.createIndex('target_key','target_key'); rel.createIndex('relation_type','relation_type'); rel.createIndex('created_at','created_at'); rel.createIndex('relation_key','relation_key',{unique:true});
        }
        if(!db.objectStoreNames.contains(STORES.comparisons)){
          const cmp=db.createObjectStore(STORES.comparisons,{keyPath:'comparison_id'});
          cmp.createIndex('created_at','created_at'); cmp.createIndex('updated_at','updated_at');
        }
        tx.objectStore(STORES.meta).put({key:'db_schema_version',value:'3',updated_at:new Date().toISOString()});
      }
    },
    blocked(){ console.warn('Personal DB upgrade blocked by another tab'); },
    blocking(){ console.warn('Personal DB upgrade blocking; close other ARCANA tabs if this persists'); }
  });
}

export async function storageEstimate(){ try{return await navigator.storage?.estimate?.()||null}catch{return null} }
export async function readMeta(db,key){return db.get(STORES.meta,key)}
export async function writeMeta(db,key,value){return db.put(STORES.meta,{key,value,updated_at:new Date().toISOString()})}
