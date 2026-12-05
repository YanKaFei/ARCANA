#!/usr/bin/env node
/** Switch the local current knowledge index symlink. Never touches Atlas. */
import fs from 'node:fs'; import path from 'node:path';
const ROOT=process.cwd(); const args=process.argv.slice(2); const to=args[0]||args[args.indexOf('--to')+1];
const dir=path.join(ROOT,'data/knowledge/indexes'); const current=fs.readlinkSync(path.join(dir,'current'));
if(!to){const ids=fs.readdirSync(dir).filter(x=>fs.statSync(path.join(dir,x)).isDirectory()&&/^[0-9a-f]{7,40}$/.test(x)); console.log(JSON.stringify({current,available:ids},null,2)); process.exit(0);}
if(!fs.existsSync(path.join(dir,to,'cards.json'))){console.error('Snapshot has no validated cards.json:',to);process.exit(2);}
const tmp=path.join(dir,'.current.next'); try{fs.rmSync(tmp,{force:true});}catch{} fs.symlinkSync(to,tmp); fs.renameSync(tmp,path.join(dir,'current'));
const manifest=JSON.parse(fs.readFileSync(path.join(dir,to,'manifest.json'),'utf8'));
fs.writeFileSync(path.join(ROOT,'data/knowledge/current.json'),JSON.stringify({snapshot_id:to,atlas_commit:manifest.atlas_commit,compiler_version:'m3.0.0',schema_version:'1.0.0',index_path:'data/knowledge/indexes/'+to,updated_at:new Date().toISOString()},null,2));
console.log('ROLLED BACK/— CURRENT',to);
