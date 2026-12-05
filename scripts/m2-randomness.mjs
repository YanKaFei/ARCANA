import fs from 'node:fs';
import deck from '../data/deck.rws.json' with { type: 'json' };
import { createDeckSession, remainingDrawIds, pickCards } from '../src/ritual/session.js';
const spreads=['three','celtic','year'];
const N=100000;
const out={generated_at:new Date().toISOString(),sessions_per_spread:N,spreads:{},note:'Seeded simulation; production uses crypto.getRandomValues. This is a statistical test, not a proof of absolute randomness.'};
function chi(counts, total, bins){const exp=total/bins;return [...counts.values()].reduce((s,n)=>s+(n-exp)**2/exp,0);}
for(const id of spreads){
 const obs=new Map(); const first=new Map(); let rev=0, upright=0, dups=0, missing=0, wrongCount=0;
 for(let i=0;i<N;i++){
  const s=createDeckSession(deck.cards,id,{seed:900000+i,specimen:false,mode:'random'});
  const ids=remainingDrawIds(s,[]);
  if(ids.length!==s.spread.count) wrongCount++;
  if(new Set(ids).size!==ids.length) dups++;
  const p=pickCards(s,ids);
  if(p.picked.length!==s.spread.count) missing++;
  for(const c of p.picked){obs.set(c.card_id,(obs.get(c.card_id)||0)+1); if(c.orientation==='reversed')rev++; else upright++;}
  const f=s.order[0].card_id; first.set(f,(first.get(f)||0)+1);
 }
 const draws=N*createDeckSession(deck.cards,id,{seed:1}).spread.count;
 const chiAll=chi(obs,draws,78), chiFirst=chi(first,N,78);
 out.spreads[id]={sessions:N,draws,uniqueCardsObserved:obs.size,duplicates:dups,missingCount:missing,wrongCount,orientation:{reversed:rev,upright,rate:rev/(rev+upright)},chiSquareAll:Number(chiAll.toFixed(3)),chiSquareFirst:Number(chiFirst.toFixed(3)),df:77,critical001:116.0,pass:dups===0&&missing===0&&wrongCount===0&&chiAll<116&&chiFirst<116};
}
out.pass=Object.values(out.spreads).every(x=>x.pass);
fs.writeFileSync('reports/m2-randomness.json',JSON.stringify(out,null,2));
console.log(JSON.stringify(out,null,2));
