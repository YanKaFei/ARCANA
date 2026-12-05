import Ajv from 'ajv'; import addFormats from 'ajv-formats'; import fs from 'node:fs';
const ajv=new Ajv({strict:false,allErrors:true}); addFormats(ajv); const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
ajv.addSchema(read('data/knowledge/schemas/reading-evidence-packet.schema.json'),'packet.schema.json');
const checks=[];
for(const f of ['single-card','three-card','five-card','celtic-ten','year-twelve']){const p=read(`data/knowledge/examples/evidence-${f}.json`);const ok=ajv.getSchema('packet.schema.json')(p);checks.push({case:f,ok,errors:ok?[]:ajv.errors,cards:p.card_evidence.length,passages:p.source_passages.length,gaps:p.research_gaps.length});}
const m=read('data/knowledge/indexes/current/manifest.json'); checks.push({case:'snapshot',ok:m.record_count>=1200&&!!m.tar_sha256&&m.coverage.human_reviewed===0,errors:[],record_count:m.record_count});
const out={pass:checks.every(c=>c.ok),checks}; fs.writeFileSync('reports/m3-evidence-validation.json',JSON.stringify(out,null,2)); console.log(JSON.stringify({pass:out.pass,checks:checks.map(c=>({case:c.case,ok:c.ok,cards:c.cards,errors:c.errors?.slice(0,2)}))},null,2)); process.exit(out.pass?0:1);
