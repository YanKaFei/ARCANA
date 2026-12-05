import fs from 'node:fs'; import path from 'node:path';
import deck from '../data/deck.rws.json' with { type: 'json' };
import { createDeckSession, remainingDrawIds, pickCards } from '../src/ritual/session.js';
import { buildEvidencePacket, packetSummary } from '../src/knowledge/evidence.js';
const OUT='data/knowledge/examples'; fs.mkdirSync(OUT,{recursive:true});
const cases=[['single','single-card'],['three','three-card'],['five','five-card'],['celtic','celtic-ten'],['year','year-twelve']];
for(const [spread,file] of cases){const s=createDeckSession(deck.cards,spread,{seed:20261129,specimen:false,mode:'random',question:null,questionCategory:'self'}); const p=pickCards(s,remainingDrawIds(s,[])); p.session_status='revealed'; const packet=buildEvidencePacket(p); fs.writeFileSync(path.join(OUT,`evidence-${file}.json`),JSON.stringify(packet,null,2)+'\n'); console.log(file,packetSummary(packet).cards.length,JSON.stringify(packet).length);}
