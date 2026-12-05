import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import YAML from 'yaml';
const ROOT=process.cwd(); const SNAP_ID=process.env.M3_SNAPSHOT_ID||'7c4fc15'; const COMMIT=process.env.M3_ATLAS_COMMIT||SNAP_ID; const PUBLISH=process.env.M3_PUBLISH!=='0'; const SNAP=path.join(ROOT,'data/knowledge/snapshots',SNAP_ID,'raw'); const REC=path.join(SNAP,'vault/records'); const OUT=path.join(ROOT,'data/knowledge/indexes',SNAP_ID);
fs.mkdirSync(OUT,{recursive:true});
const sha256=s=>crypto.createHash('sha256').update(s).digest('hex');
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[–—]/g,'-').replace(/\s+/g,' ').trim();
const files=[]; const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const p=path.join(d,e.name); if(e.isDirectory())walk(p); else files.push(p)}}; walk(REC);
const records=[]; const warnings=[];
for(const p of files){
 if(!p.endsWith('.md')||path.basename(p)==='README.md') continue;
 const txt=fs.readFileSync(p,'utf8'); const m=txt.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
 if(!m){warnings.push({kind:'missing-frontmatter',path:path.relative(SNAP,p)});continue;}
 let fm; try{fm=YAML.parse(m[1])||{};}catch(e){warnings.push({kind:'bad-yaml',path:path.relative(SNAP,p),error:e.message});continue;}
 if(!fm.id||!fm.type){warnings.push({kind:'missing-id-or-type',path:path.relative(SNAP,p)});continue;}
 const body=txt.slice(m[0].length).trim(); const rel=path.relative(REC,p).replaceAll('\\','/');
 records.push({...fm, _rel:rel, _body:body, _sections:parseSections(body)});
}
function parseSections(body){
 const lines=body.split(/\r?\n/), out=[]; let cur={heading:'',level:0,lines:[],start:0};
 const push=()=>{if(cur.heading||cur.lines.some(x=>x.trim())){const text=cur.lines.join('\n').trim(); if(text||cur.heading)out.push({heading:cur.heading||'(document)',level:cur.level,text,quotes:cur.lines.filter(x=>/^\s*>/.test(x)).map(x=>x.replace(/^\s*>\s?/,'').trim()).filter(Boolean)});}};
 for(let i=0;i<lines.length;i++){const l=lines[i]; const h=l.match(/^(#{1,6})\s+(.+?)\s*$/); if(h){push();cur={heading:h[2],level:h[1].length,lines:[],start:i+1};}else cur.lines.push(l);} push(); return out;
}
const ids=new Map(records.map(r=>[r.id,r])); const aliases=new Map(); const titles=new Map();
for(const r of records){for(const a of [r.title_zh,r.title_en,...(Array.isArray(r.aliases)?r.aliases:[])]){if(a){aliases.set(norm(a),r.id);titles.set(a,r.id);}}}
function resolve(target){target=String(target||'').trim().replace(/^\[\[|\]\]$/g,''); if(ids.has(target))return target; const head=target.split(/[|#]/)[0].trim(); if(ids.has(head))return head; const pre=head.match(/^([A-Z]{2,5}-\d{3,4})/); if(pre&&ids.has(pre[1]))return pre[1]; const n=norm(head); if(aliases.has(n))return aliases.get(n); const pref=[...ids.keys()].find(k=>norm(k)===n||k.startsWith(head+'_')||k===head); return pref||null;}
const links=[]; const broken=[];
for(const r of records){for(const s of r._sections){for(const text of [s.heading,s.text]){for(const m of text.matchAll(/\[\[([^\]]+)\]\]/g)){const t=m[1].trim(); const resolved=resolve(t); links.push({from:r.id,target:t,resolved}); if(!resolved)broken.push({from:r.id,target:t,section:s.heading});}}}}
// edges
const edges=fs.readFileSync(path.join(SNAP,'vault/relationships/edges.jsonl'),'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
const edgeBad=edges.filter(e=>!ids.has(e.subject_id)||!ids.has(e.object_id));
const cardsM2=JSON.parse(fs.readFileSync(path.join(ROOT,'data/deck.rws.json'),'utf8')).cards;
const oldK=JSON.parse(fs.readFileSync(path.join(ROOT,'data/card-knowledge.json'),'utf8')).cards;
// translations: headings -> sections
const translationRecords=records.filter(r=>r.type==='Research'&&r.translation_status==='machine_draft');
const trans={}; // card id -> {part3: {en,zh,record,locator,status}, part2:...}
function cardFromHeading(h){
 const t=h.replace(/^[0-9IVXLC]+[\.\s]+/,'').trim();
 const parts=t.split('/').map(x=>norm(x.trim()));
 const exact=cardsM2.find(c=>parts.some(p=>p===norm(c.name)||p===norm(c.name.replace(/^The /,''))||p===norm(c.name_zh)));
 if(exact)return exact;
 const suitMap={wands:'Wands',cups:'Cups',swords:'Swords',pentacles:'Pentacles'};
 const sm=t.match(/^(Wands|Cups|Swords|Pentacles)\s+(Ace|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Page|Knight|Queen|King)\b/i);
 if(sm){const suit=suitMap[sm[1].toLowerCase()];const rank=sm[2][0].toUpperCase()+sm[2].slice(1).toLowerCase();return cardsM2.find(c=>c.suit===suit&&c.rank===rank)||null;}
 return null;
}
for(const r of translationRecords){
 for(const s of r._sections){
  if(!/^#{2,3}\s/.test('## '+s.heading))continue;
  const card=cardFromHeading(s.heading); if(!card)continue;
  const isPart2=r.id==='RSCH-0111'||/Part II(?!I)|大牌象征/.test(r.title_zh||r.title_en||'');
  const zhMatch=s.text.match(/\*\*译文\*\*[：:]\s*([\s\S]*?)(?=\n\*\*术语注|\n\*\*歧义|\n## |$)/);
  const enMatch=s.text.match(/\*\*英文\*\*[：:]\s*([\s\S]*?)(?=\n\*\*译文|\n\*\*术语注|\n## |$)/);
  const zh=(zhMatch?.[1]||'').replace(/^>\s?/gm,'').trim();
  const en=(enMatch?.[1]||'').replace(/^>\s?/gm,'').trim();
  trans[card.id] ||= {};
  if(isPart2)trans[card.id].part2={record:r.id,locator:s.heading,en,zh,status:r.translation_status};
  else trans[card.id].part3={record:r.id,locator:s.heading,en,zh,status:r.translation_status};
 }
}
function quoteFrom(record,re){const sec=record?._sections.find(s=>re.test(s.heading))||record?._sections.find(s=>re.test(s.text)); return sec?.quotes?.join('\n\n')||'';}
function firstText(record,re){const sec=record?._sections.find(s=>re.test(s.heading)); return sec?.text||'';}
const cardRows=[];
for(const card of cardsM2){
 const recordId=oldK[card.id]?.record; const rec=recordId?ids.get(recordId):null;
 const t=trans[card.id]||{};
 const wa3=oldK[card.id]?.quote_en||quoteFrom(rec,/Part III|占卜|Divinatory/i)||'';
 const wa3zh=oldK[card.id]?.quote_zh||t.part3?.zh||'';
 const p2=quoteFrom(rec,/Part II(?!I)|Secret Tradition|大牌象征/i)||t.part2?.en||'';
 const imageText=(rec?._sections||[]).filter(s=>/图像|image|M48/i.test(s.heading+s.text)).map(s=>s.text).find(t=>t&&/目验|observed|可见事实|图像文件已目验/.test(t))||firstText(rec,/图像|image|M48/i);
 const bookT=(rec?._sections||[]).filter(s=>/Book T/i.test(s.heading)).map(s=>s.text).find(t=>t&&!/BOOK_T_NOT_MAPPED/.test(t)&&t.trim().length>1)||(rec?._sections||[]).filter(s=>/M51/i.test(s.heading)).map(s=>s.text).find(t=>t&&!/BOOK_T_NOT_MAPPED/.test(t)&&t.trim().length>1)||firstText(rec,/Book T|M51/i);
 const court=firstText(rec,/M52|宫廷/i);
 const visual=Boolean(imageText&&/目验|observed|可见事实|图像文件已目验/.test(imageText)&&!/未逐张目验|NOT_RUN|VISUAL_ANALYSIS_NOT_RUN/.test(imageText));
 const hasPart2=card.arcana_type==='major'&&Boolean(t.part2?.zh||p2||/M51 Waite Part II[\s\S]*?>/.test(rec?._body||''));
 const hasPart3=Boolean(wa3);
 const hasZh=Boolean(wa3zh||t.part3?.zh||t.part2?.zh);
 const hasBookT=Boolean(bookT&&!/BOOK_T_NOT_MAPPED/.test(bookT));
 const hasCourt=Boolean(court);
 const hasImageAsset=Boolean(card.image);
 const recStatus=rec?.status||'MISSING';
 const humanReviewed=rec?.status==='verified'||rec?.translation_status==='human_reviewed';
 const row={card_id:card.id,name:card.name,name_zh:card.name_zh,arcana:card.arcana,arcana_type:card.arcana_type,suit:card.suit,rank:card.rank,court_rank:card.court_rank,record_id:recordId||null,record_title:rec?.title_zh||null,record_status:recStatus,record_type:rec?.type||null,source_ids:rec?.source_ids||[],rights_status:rec?.rights_status||null,research_maturity:rec?.research_maturity||null,translation_status:rec?.translation_status||null,image:card.image,image_record:(oldK[card.id]?.image_record||null),image_observed:visual,image_analysis:visual?'OBSERVED':'UNVERIFIED',image_text:imageText.slice(0,900),waite_part_ii:{present:hasPart2,quote:p2.slice(0,5000),translation:t.part2?.zh?.slice(0,5000)||'',record:t.part2?.record||null,locator:t.part2?.locator||null,translation_status:t.part2?.status||null},waite_part_iii:{present:hasPart3,quote:String(wa3).slice(0,5000),translation:wa3zh.slice(0,5000),translation_record:t.part3?.record||null,locator:t.part3?.locator||null,translation_status:t.part3?.status||(oldK[card.id]?.translation_status||null),reversed:Boolean(/Reversed/i.test(wa3))},book_t:{present:hasBookT,text:bookT.slice(0,1200)},court_structure:{present:hasCourt,text:court.slice(0,1200)},related_ids:[...new Set(links.filter(l=>l.from===recordId&&l.resolved).map(l=>l.resolved))],coverage:{identity:true,image_asset:hasImageAsset,waite_part_ii:hasPart2,waite_part_iii:hasPart3,chinese_part_iii:Boolean(wa3zh||t.part3?.zh),chinese_part_ii:card.arcana_type==='major'&&Boolean(t.part2?.zh),image_analysis:visual,book_t:hasBookT,court_structure:hasCourt,human_reviewed:humanReviewed,deep_dossier:['L3_CARD_SECTION_ANALYZED','L4_FULLTEXT_ANALYZED'].includes(rec?.research_maturity)}};
 cardRows.push(row);
}
// public + full record projections
function sectionPublic(r){return r._sections.map(s=>({heading:s.heading,level:s.level,text:s.text.slice(0,5000),quotes:s.quotes}));}
function isPublic(r){return ['public_domain_verified','open_license_verified'].includes(r.rights_status);}
const recordRows=records.map(r=>({id:r.id,type:r.type,title_zh:r.title_zh||null,title_en:r.title_en||null,aliases:r.aliases||[],author:r.author||null,status:r.status||null,translation_status:r.translation_status||null,rights_status:r.rights_status||null,source_ids:r.source_ids||[],work_id:r.work_id||null,tradition_id:r.tradition_id||null,domain:r.domain||[],updated:r.updated||null,tags:r.tags||[],body_public:isPublic(r)&&r.rights_status!=='open_license_verified'?r._body.slice(0,12000):null,excerpt_public:r.rights_status==='open_license_verified'?r._body.slice(0,800):null,sections_public:isPublic(r)?sectionPublic(r):[],full_body_local:r._body,_sections:r._sections}));
// sources
const sources=records.filter(r=>r.type==='SourceDocument').map(r=>({id:r.id,title_zh:r.title_zh,title_en:r.title_en,author:r.author||null,published:r.published||null,url:r.url||null,publisher:r.publisher||null,tier:r.tier||null,source_kind:r.source_kind||null,status:r.status,rights_status:r.rights_status,translation_status:r.translation_status,excerpt:(r.verification?.excerpts||[]).slice(0,1),license:r.license||null}));
// concepts/symbols
const symbols=records.filter(r=>['Concept','ConceptSense','ImageAsset'].includes(r.type)).map(r=>({id:r.id,type:r.type,title_zh:r.title_zh,title_en:r.title_en,summary:r.summary_zh||(r.description||'').slice(0,500),aliases:r.aliases||[],source_ids:r.source_ids||[],tradition_id:r.tradition_id||null,rights_status:r.rights_status,status:r.status,symbols:r.symbols||[],tags:r.tags||[]}));
// traditions
const traditions=records.filter(r=>r.type==='Tradition').map(r=>({id:r.id,title_zh:r.title_zh,title_en:r.title_en,status:r.status,summary:r.summary_zh||'',aliases:r.aliases||[],source_ids:r.source_ids||[],epoch:r.era||null,region:r.region||null}));
const appTraditions=[
 {id:'rws',atlas_tradition_id:null,title_zh:'Rider–Waite–Smith',title_en:'Rider–Waite–Smith',scope:'ARCANA 正式运行牌组',evidence:'SRC-0108 / SRC-0140',note:'Atlas 没有独立 TRD 记录；使用牌组/来源层身份，不冒充 Atlas tradition 记录。'},
 {id:'golden-dawn-book-t',atlas_tradition_id:null,title_zh:'Golden Dawn / Book T 1912',title_en:'Golden Dawn / Book T 1912',scope:'仅限 1912 Equinox Book T 文本见证',evidence:'SRC-0140',note:'不将所有 Golden Dawn 手稿、RWS 或 Thoth 等同。'},
 {id:'marseille',atlas_tradition_id:null,title_zh:'Marseille',title_en:'Tarot de Marseille',scope:'未收录牌组与原始文本',evidence:null,note:'M3 不声称已建立 Marseille 对应。'},
 {id:'thoth',atlas_tradition_id:null,title_zh:'Thoth',title_en:'Thoth Tarot',scope:'未收录牌组与原始文本',evidence:null,note:'M3 不声称已建立 Thoth 对应。'}
];
const relations=edges.map(e=>({edge_id:e.edge_id,subject_id:e.subject_id,predicate:e.predicate,object_id:e.object_id,status:e.status,evidence_ids:e.evidence_ids||[],note:e.note||'',origin:'atlas',direction:'explicit'})).filter(e=>ids.has(e.subject_id)&&ids.has(e.object_id));
// derived card->record relations; clearly marked
for(const c of cardRows){if(c.record_id)relations.push({edge_id:'D-'+c.card_id+'-'+c.record_id,subject_id:c.card_id,predicate:'card_dossier',object_id:c.record_id,status:'derived',evidence_ids:c.source_ids,note:'ARCANA M3 Card ID ↔ Atlas record mapping; derived from verified M2 mapping table.',origin:'arcana',direction:'derived'});}
// court audit
const courtRows=cardRows.filter(c=>c.court_rank).map(c=>({card_id:c.card_id,name:c.name,name_zh:c.name_zh,court_rank:c.court_rank,suit:c.suit,record_id:c.record_id,current_status:'candidate_unresolved',atlas_court_structure:c.court_structure.text,candidate_note:'Book T 的等级/名称/双重元素只能支持 Golden Dawn 1912 见证；RWS 图像/功能等同未证实。M3 不建立一对一完成率。',reference_sources:['SRC-0140'],rights:c.rights_status}));
// search docs from public sections/card records
const docs=[]; const seen=new Set();
for(const c of cardRows){const text=[c.name,c.name_zh,c.record_title,c.waite_part_iii.quote,c.waite_part_iii.translation,c.waite_part_ii.quote,c.image_text,c.book_t.text].filter(Boolean).join('\n'); docs.push({id:'card:'+c.card_id,kind:'card',card_id:c.card_id,record_id:c.record_id,title:c.name_zh+' / '+c.name,text,tradition:'rws',rights:c.rights_status,source_ids:c.source_ids,maturity:c.research_maturity});}
for(const r of recordRows){const pub=isPublic(r); const text=[r.title_zh,r.title_en,r.author||'',(r.aliases||[]).join(' '),pub?r.sections_public.map(s=>s.heading+'\n'+s.text).join('\n').slice(0,20000):''].filter(Boolean).join('\n'); if(text&&!seen.has(r.id)){seen.add(r.id);docs.push({id:'rec:'+r.id,kind:r.type==='Passage'?'passage':r.type.toLowerCase(),record_id:r.id,title:r.title_zh||r.title_en||r.id,text,tradition:r.tradition_id||null,rights:r.rights_status,source_ids:r.source_ids,maturity:r.research_maturity||null,metadata_only:!pub});}}
for(const t of appTraditions){docs.push({id:'tradition:'+t.id,kind:'tradition',record_id:t.id,title:t.title_zh+' / '+t.title_en,text:[t.title_zh,t.title_en,t.note,t.scope].join('\n'),tradition:t.id,rights:'metadata_only',source_ids:[],maturity:null});}
// inverted index
const stop=new Set('the a an and or of to in on for with by from as is are was were this that these those it its at into not no be been being'.split(' '));
function tokens(text){const s=norm(text); const out=[]; for(const m of s.matchAll(/[a-z0-9][a-z0-9'’\-_]+/g)){if(!stop.has(m[0])&&m[0].length>1)out.push(m[0]);} for(const m of s.matchAll(/[\u3400-\u9fff]/g)){out.push(m[0]);} const cjk=[...s].filter(ch=>/[\u3400-\u9fff]/.test(ch)); for(let i=0;i<cjk.length-1;i++)out.push(cjk[i]+cjk[i+1]); return out;}
const inverted=new Map(); const docTokens=[];
docs.forEach((d,i)=>{const tf=new Map(); for(const t of tokens(d.title+' '+d.text))tf.set(t,(tf.get(t)||0)+1); docTokens.push(tf); for(const [t,n] of tf){if(!inverted.has(t))inverted.set(t,[]);inverted.get(t).push([i,n]);}});
const N=docs.length, avgdl=docTokens.reduce((s,m)=>s+[...m.values()].reduce((a,b)=>a+b,0),0)/Math.max(1,N);
const index={version:'1.0.0',N,avgdl,df:Object.fromEntries([...inverted].map(([t,a])=>[t,a.length])),postings:Object.fromEntries([...inverted].map(([t,a])=>[t,a])),docs:docs.map(d=>({id:d.id,kind:d.kind,card_id:d.card_id||null,record_id:d.record_id||null,title:d.title,tradition:d.tradition||null,rights:d.rights||null,source_ids:d.source_ids||[],maturity:d.maturity||null,length:[...docTokens[docs.indexOf(d)].values()].reduce((a,b)=>a+b,0)}))};
// public aggregate / full local
const publicIndex={schema_version:'1.0.0',snapshot_id:'atlas-'+SNAP_ID,atlas_commit:COMMIT,cards:cardRows,records:recordRows.map(({full_body_local,_sections,...r})=>r),sources,symbols,traditions:[...traditions,...appTraditions],relations,search:index,coverage:null,court_audit:courtRows};
const fullIndex={...publicIndex,records:recordRows.map(r=>({...r,sections:r._sections})),snapshot:{id:'atlas-'+SNAP_ID,commit:COMMIT,warning:'Local research index; do not publish. Restricted bodies are included only for local verification.'}};
const coverage={generated_at:new Date().toISOString(),snapshot_id:'atlas-'+SNAP_ID,cards:cardRows.map(c=>({card_id:c.card_id,name_zh:c.name_zh,record_id:c.record_id,coverage:c.coverage,maturity:c.research_maturity,status:c.record_status,rights:c.rights_status})),summary:Object.fromEntries(Object.keys(cardRows[0].coverage).map(k=>[k,cardRows.filter(c=>c.coverage[k]).length]))};
publicIndex.coverage=coverage;
const manifest={snapshot_id:'atlas-'+SNAP_ID,atlas_commit:COMMIT,compiler_version:'m3.0.0',schema_version:'1.0.0',built_at:new Date().toISOString(),record_count:records.length,unique_id_count:ids.size,source_count:sources.length,work_count:recordRows.filter(r=>r.type==='Work').length,image_count:recordRows.filter(r=>r.type==='ImageAsset').length,edge_count:edges.length,accepted_edges:edges.filter(e=>e.status==='accepted').length,proposed_edges:edges.filter(e=>e.status==='proposed').length,broken_edges:edgeBad.length,broken_links:broken.length,tar_sha256:sha256(fs.readFileSync(path.join(ROOT,'data/knowledge/snapshots',SNAP_ID,`atlas-${SNAP_ID}.tar`))),tar_bytes:fs.statSync(path.join(ROOT,'data/knowledge/snapshots',SNAP_ID,`atlas-${SNAP_ID}.tar`)).size,coverage:coverage.summary,rights:publicIndex.records.reduce((a,r)=>(a[r.rights_status]=(a[r.rights_status]||0)+1,a),{}),warnings:[...warnings,...(broken.length?[{kind:'unresolved-wikilinks',count:broken.length,examples:broken.slice(0,8)}]:[])]};
fs.writeFileSync(path.join(OUT,'cards.json'),JSON.stringify({schema_version:'1.0.0',snapshot_id:'atlas-'+SNAP_ID,cards:cardRows}));
fs.writeFileSync(path.join(OUT,'records.json'),JSON.stringify({schema_version:'1.0.0',snapshot_id:'atlas-'+SNAP_ID,records:publicIndex.records}));
fs.writeFileSync(path.join(OUT,'search.json'),JSON.stringify(publicIndex.search));
fs.writeFileSync(path.join(OUT,'sources.json'),JSON.stringify({schema_version:'1.0.0',snapshot_id:'atlas-'+SNAP_ID,sources}));
fs.writeFileSync(path.join(OUT,'symbols.json'),JSON.stringify({schema_version:'1.0.0',snapshot_id:'atlas-'+SNAP_ID,symbols}));
fs.writeFileSync(path.join(OUT,'traditions.json'),JSON.stringify({schema_version:'1.0.0',snapshot_id:'atlas-'+SNAP_ID,traditions:[...traditions,...appTraditions]}));
fs.writeFileSync(path.join(OUT,'relations.json'),JSON.stringify({schema_version:'1.0.0',snapshot_id:'atlas-'+SNAP_ID,relations}));
fs.writeFileSync(path.join(OUT,'coverage.json'),JSON.stringify(coverage,null,2));
fs.writeFileSync(path.join(OUT,'court-audit.json'),JSON.stringify(courtRows,null,2));
fs.writeFileSync(path.join(OUT,'manifest.json'),JSON.stringify(manifest,null,2));
fs.writeFileSync(path.join(OUT,'full.json'),JSON.stringify(fullIndex));
if(PUBLISH) fs.writeFileSync(path.join(ROOT,'data/knowledge/current.json'),JSON.stringify({snapshot_id:SNAP_ID,atlas_commit:COMMIT,compiler_version:'m3.0.0',schema_version:'1.0.0',index_path:'data/knowledge/indexes/'+SNAP_ID,updated_at:new Date().toISOString()},null,2));
console.log(JSON.stringify({manifest,coverage:coverage.summary,full_bytes:fs.statSync(path.join(OUT,'full.json')).size,broken_links:broken.length},null,2));
