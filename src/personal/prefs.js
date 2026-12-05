import { openPersonalDB, STORES } from './db.js';
const KEY='preferences';
export const DEFAULT_PREFS={version:1,ritual:{mode:'auto',spread:'three',sound:true,volume:0.6,reduceMotion:'system'},reading:{fontSize:17,lineHeight:1.9,width:68,scriptureOpen:true},collection:{view:'showcase'},constellation:{mode:'all'},timeline:{view:'wheel'},privacy:{questionSaveByDefault:false}};
const channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('arcana-prefs'):null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||a));
function normalize(raw){
 if(!raw||typeof raw!=='object')return structuredClone(DEFAULT_PREFS);
 const d=structuredClone(DEFAULT_PREFS);const r=raw.ritual||{};const rd=raw.reading||{};const c=raw.collection||{};const g=raw.constellation||{};const t=raw.timeline||{};const p=raw.privacy||{};
 d.version=1;
 d.ritual.mode=['auto','manual'].includes(r.mode)?r.mode:d.ritual.mode;
 d.ritual.spread=typeof r.spread==='string'&&r.spread.length<40?r.spread:d.ritual.spread;
 d.ritual.sound=typeof r.sound==='boolean'?r.sound:d.ritual.sound;
 d.ritual.volume=clamp(r.volume??d.ritual.volume,0,1);
 d.ritual.reduceMotion=['system','reduce','full'].includes(r.reduceMotion)?r.reduceMotion:d.ritual.reduceMotion;
 d.reading.fontSize=clamp(rd.fontSize??d.reading.fontSize,14,24);
 d.reading.lineHeight=clamp(rd.lineHeight??d.reading.lineHeight,1.4,2.4);
 d.reading.width=clamp(rd.width??d.reading.width,50,86);
 d.reading.scriptureOpen=typeof rd.scriptureOpen==='boolean'?rd.scriptureOpen:d.reading.scriptureOpen;
 d.collection.view=c.view==='catalog'?'catalog':'showcase';
 d.constellation.mode=['all','focus','topic'].includes(g.mode)?g.mode:'all';
 d.timeline.view=['wheel','calendar','timeline'].includes(t.view)?t.view:'wheel';
 d.privacy.questionSaveByDefault=Boolean(p.questionSaveByDefault);
 return d;
}
export async function getPrefs(){try{const db=await openPersonalDB();const x=await db.get(STORES.prefs,KEY);return normalize(x?.value)}catch{return structuredClone(DEFAULT_PREFS)}}
export async function savePrefs(next){const db=await openPersonalDB();const merged=normalize({...await getPrefs(),...next,ritual:{...((await getPrefs()).ritual),...(next.ritual||{})},reading:{...((await getPrefs()).reading),...(next.reading||{})},collection:{...((await getPrefs()).collection),...(next.collection||{})},constellation:{...((await getPrefs()).constellation),...(next.constellation||{})},timeline:{...((await getPrefs()).timeline),...(next.timeline||{})},privacy:{...((await getPrefs()).privacy),...(next.privacy||{})}});await db.put(STORES.prefs,{key:KEY,value:merged,updated_at:new Date().toISOString()});applyDisplayPrefs(merged);try{channel?.postMessage(merged)}catch{};return merged}
export async function resetPrefs(){const db=await openPersonalDB();const d=structuredClone(DEFAULT_PREFS);await db.put(STORES.prefs,{key:KEY,value:d,updated_at:new Date().toISOString()});applyDisplayPrefs(d);try{channel?.postMessage(d)}catch{};return d}
export function applyDisplayPrefs(p){if(typeof document==='undefined')return;const r=document.documentElement;r.style.setProperty('--reading-font-size',p.reading.fontSize+'px');r.style.setProperty('--reading-line-height',String(p.reading.lineHeight));r.style.setProperty('--reading-measure',p.reading.width+'ch');r.dataset.reduceMotion=p.ritual.reduceMotion;r.classList.toggle('user-reduce-motion',p.ritual.reduceMotion==='reduce');}
export function watchPrefs(cb){if(channel)channel.onmessage=e=>cb(normalize(e.data));if(typeof window!=='undefined')window.addEventListener('storage',e=>{if(e.key==='arcana-prefs')cb(normalize(JSON.parse(e.newValue||'{}')))});}
export async function initPrefs(){const p=await getPrefs();applyDisplayPrefs(p);return p}
