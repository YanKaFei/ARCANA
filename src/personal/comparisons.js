import { openPersonalDB, STORES } from './db.js';
const cid=()=>`CMP-${crypto.randomUUID().slice(0,8).toUpperCase()}`;
const clean=v=>String(v??'').trim().slice(0,8000);
export async function listComparisons(){const db=await openPersonalDB();return (await db.getAll(STORES.comparisons)).sort((a,b)=>b.created_at.localeCompare(a.created_at))}
export async function saveComparison({card_ids=[],note=''}={}){if(card_ids.length<2||card_ids.length>4)throw new Error('对照需要 2–4 张卡牌');if(new Set(card_ids).size!==card_ids.length)throw new Error('卡牌不能重复');const db=await openPersonalDB();const now=new Date().toISOString();const x={comparison_id:cid(),card_ids:[...card_ids],note:clean(note),created_at:now,updated_at:now};await db.add(STORES.comparisons,x);return x}
export async function deleteComparison(id){const db=await openPersonalDB();await db.delete(STORES.comparisons,id)}
