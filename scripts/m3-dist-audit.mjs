import fs from 'node:fs'; import path from 'node:path';
const ROOT=process.cwd(); const DIST=path.join(ROOT,'dist'); const files=[]; const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory())walk(p);else files.push(p)}}; walk(DIST);
const forbidden=['full.json','snapshots/raw','vault/records/','/Users/coffee/Desktop/Arcanum Atlas','data/knowledge/snapshots'];
const hits=[]; let bytes=0;
for(const f of files){bytes+=fs.statSync(f).size; const base=path.relative(DIST,f); if(base.endsWith('.map')) hits.push({file:base,pattern:'sourcemap-file'}); const txt=fs.readFileSync(f,'latin1'); for(const x of forbidden){if(base.includes(x)||txt.includes(x))hits.push({file:base,pattern:x});}}
const records=JSON.parse(fs.readFileSync(path.join(ROOT,'data/knowledge/indexes/current/records.json'),'utf8')).records;
const leaks=records.filter(r=>['metadata_only','restricted'].includes(r.rights_status)&&(r.body_public||r.excerpt_public||(r.sections_public||[]).length));
const out={pass:hits.length===0&&leaks.length===0,dist_files:files.length,dist_bytes:bytes,hits,restricted_body_leaks:leaks.map(r=>r.id),note:'Dist scan checks filenames/content for full local research index, raw snapshots, absolute Atlas paths and source-map files. It also re-checks public record rights.'};
fs.writeFileSync('reports/m3-dist-audit.json',JSON.stringify(out,null,2)); console.log(JSON.stringify(out,null,2)); process.exit(out.pass?0:1);
