import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import YAML from 'yaml';
const ROOT=process.cwd(); const SNAP=path.join(ROOT,'data/knowledge/snapshots/7c4fc15/raw'); const REC=path.join(SNAP,'vault/records');
const COMMIT='7c4fc15'; const tar=path.join(ROOT,'data/knowledge/snapshots/7c4fc15/atlas-7c4fc15.tar');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const files=[]; const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name); if(e.isDirectory())walk(p); else files.push(p)}}; walk(REC);
const records=[]; const warnings=[]; let noFm=0;
for(const p of files.sort()){
 if(!p.endsWith('.md')) continue;
 const txt=fs.readFileSync(p,'utf8');
 if(path.basename(p)==='README.md'){warnings.push({kind:'readme-skipped',path:path.relative(SNAP,p)}); continue;}
 const m=txt.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
 if(!m){noFm++;warnings.push({kind:'missing-frontmatter',path:path.relative(SNAP,p)});continue;}
 let fm; try{fm=YAML.parse(m[1])||{};}catch(e){warnings.push({kind:'bad-yaml',path:path.relative(SNAP,p),error:String(e.message)});continue;}
 if(!fm.id||!fm.type){warnings.push({kind:'missing-id-or-type',path:path.relative(SNAP,p),id:fm.id,type:fm.type});continue;}
 records.push({...fm, _path:path.relative(path.join(SNAP,'vault/records'),p), _body:txt.slice(m[0].length)});
}
const byType=Object.fromEntries([...new Set(records.map(r=>r.type))].sort().map(t=>[t,records.filter(r=>r.type===t).length]));
const count=(field)=>Object.fromEntries([...new Set(records.map(r=>r[field]??'null'))].sort().map(v=>[v,records.filter(r=>(r[field]??'null')===v).length]));
const ids=new Map(); for(const r of records){if(!ids.has(r.id))ids.set(r.id,[]);ids.get(r.id).push(r._path);} const dup=[...ids].filter(([,v])=>v.length>1).map(([id,v])=>({id,paths:v}));
// wikilinks
const aliasMap=new Map(); for(const r of records){for(const a of [r.title_zh,r.title_en,...(Array.isArray(r.aliases)?r.aliases:[])]) if(a) aliasMap.set(String(a).normalize('NFKC').toLowerCase().trim(),r.id);}
const resolveTarget=t=>{const head=String(t||'').split(/[|#]/)[0].trim(); if(ids.has(head))return true; const pre=head.match(/^([A-Z]{2,5}-\d{3,4})/); if(pre&&ids.has(pre[1]))return true; if(aliasMap.has(head.normalize('NFKC').toLowerCase().trim()))return true; return [...ids.keys()].some(k=>k===head||k.startsWith(head+'_'));};
const links=[]; for(const r of records){for(const m of r._body.matchAll(/\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]/g)){const target=m[1].trim();links.push({from:r.id,target,resolved:resolveTarget(target)});}}
const brokenLinks=links.filter(l=>!l.resolved);
// edges
const edgeFile=path.join(SNAP,'vault/relationships/edges.jsonl'); const edges=fs.readFileSync(edgeFile,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l));
const edgeBroken=edges.filter(e=>!ids.has(e.subject_id)||!ids.has(e.object_id));
const edgePredicates=Object.fromEntries([...new Set(edges.map(e=>e.predicate))].sort().map(p=>[p,edges.filter(e=>e.predicate===p).length]));
const edgeStatus=Object.fromEntries([...new Set(edges.map(e=>e.status))].sort().map(p=>[p,edges.filter(e=>e.status===p).length]));
// tarot mapping from M2's verified card map
const ck=JSON.parse(fs.readFileSync(path.join(ROOT,'data/card-knowledge.json'),'utf8'));
const cardRows=[]; for(const [cardId,c] of Object.entries(ck.cards)){const r=records.find(x=>x.id===c.record); cardRows.push({card_id:cardId,record_id:c.record,found:!!r,title:r?.title_zh||null,type:r?.type||null,status:r?.status||null,translation:r?.translation_status||null,rights:r?.rights_status||null,maturity:r?.research_maturity||null,source_ids:r?.source_ids||[],image_status:(r?._body.match(/VISUAL_ANALYSIS_NOT_RUN|未逐张目验|图像观察已目验|image_observed/)||['UNVERIFIED'])[0],part_ii:Boolean(r?._body.match(/Part II|第二部分/)),part_iii:Boolean(r?._body.match(/Part III|第三部分|占卜/)),book_t:Boolean(r?._body.match(/Book T|BOOK_T_NOT_MAPPED|36 decans/)),zh:Boolean(r?._body.match(/中文|译文|翻译/))});}
const missingCards=cardRows.filter(r=>!r.found).map(r=>r.card_id);
// term presence
const terms=['Golden Dawn','Book T','Mathers','Crowley','Papus','Éliphas Lévi','Eliphas Levi','Waite','Rider-Waite','RWS']; const termHits=Object.fromEntries(terms.map(t=>[t,records.filter(r=>JSON.stringify(r).toLowerCase().includes(t.toLowerCase())).length]));
const manifest={snapshot_id:'atlas-7c4fc15',atlas_commit:COMMIT,compiler_version:'m3.0.0',schema_version:'1.0.0',built_at:new Date().toISOString(),record_count:records.length,unique_id_count:ids.size,duplicate_ids:dup,type_counts:byType,status:count('status'),translation_status:count('translation_status'),rights_status:count('rights_status'),research_maturity:count('research_maturity'),source_count:byType.SourceDocument||0,work_count:byType.Work||0,image_count:byType.ImageAsset||0,edge_count:edges.length,edge_status:edgeStatus,edge_broken:edgeBroken.length,broken_links:brokenLinks.length,missing_frontmatter:noFm,warnings: warnings.slice(0,100),raw_tar_sha256:sha(tar),raw_tar_bytes:fs.statSync(tar).size,card_mapping:{total:Object.keys(ck.cards).length,found:cardRows.filter(x=>x.found).length,missing:missingCards},term_hits:termHits};
fs.writeFileSync(path.join(ROOT,'data/knowledge/manifests/atlas-7c4fc15.audit.json'),JSON.stringify({manifest,edges_summary:{predicates:edgePredicates,status:edgeStatus},cards:cardRows,broken_links:brokenLinks.slice(0,200),edge_broken:edgeBroken.slice(0,50)},null,2));
fs.writeFileSync(path.join(ROOT,'reports/m3-atlas-audit.json'),JSON.stringify({manifest,edges_summary:{predicates:edgePredicates,status:edgeStatus},card_rows:cardRows,broken_links_count:brokenLinks.length,broken_links:brokenLinks.slice(0,100),edge_broken:edgeBroken.slice(0,50),term_hits:termHits,dup:dup.slice(0,20)},null,2));
console.log(JSON.stringify({record_count:records.length,unique_ids:ids.size,byType,status:manifest.status,translation:manifest.translation_status,rights:manifest.rights_status,maturity:manifest.research_maturity,edges:edges.length,edge_status:edgeStatus,brokenLinks:brokenLinks.length,edgeBroken:edgeBroken.length,missingCards,termHits},null,2));
