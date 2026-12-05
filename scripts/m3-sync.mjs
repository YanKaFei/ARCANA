#!/usr/bin/env node
/** Read-only Atlas snapshot sync. Never writes inside Arcanum Atlas. */
import fs from 'node:fs'; import path from 'node:path'; import {spawnSync} from 'node:child_process';
const ROOT=process.cwd(); const ATLAS=process.env.ATLAS_ROOT||'/Users/coffee/Desktop/Arcanum Atlas';
const args=process.argv.slice(2); const get=(k,d)=>args.includes(k)?args[args.indexOf(k)+1]:d;
const ref=get('--ref',null); const publish=args.includes('--publish');
const git=(args,opts={})=>spawnSync('git',['-C',ATLAS,...args],{encoding:'utf8',...opts});
const head=git(['rev-parse','HEAD']).stdout.trim(); const commit=ref||head;
const id=commit.slice(0,7);
if(!/^[0-9a-f]{7,40}$/.test(commit)){console.error('Invalid Atlas ref');process.exit(2);}
const status=git(['status','--short']).stdout.trim();
console.log(JSON.stringify({atlas:ATLAS,head,commit,id,worktree_dirty:status?status.split('\n').length:0,status:status.slice(0,1000)},null,2));
const snapDir=path.join(ROOT,'data/knowledge/snapshots',id); const tar=path.join(snapDir,`atlas-${id}.tar`); const raw=path.join(snapDir,'raw');
fs.mkdirSync(snapDir,{recursive:true});
if(!fs.existsSync(tar)){
 const a=spawnSync('git',['-C',ATLAS,'archive','--format=tar','--output='+tar,commit,'vault/records','vault/relationships'],{encoding:'utf8'});
 if(a.status!==0){console.error('git archive failed (read-only):',a.stderr);process.exit(3);}
}
if(!fs.existsSync(path.join(raw,'vault/records'))){fs.mkdirSync(raw,{recursive:true}); const x=spawnSync('tar',['-xf',tar,'-C',raw],{encoding:'utf8'}); if(x.status!==0){console.error(x.stderr);process.exit(3);}}
const env={...process.env,M3_SNAPSHOT_ID:id,M3_ATLAS_COMMIT:commit,M3_PUBLISH:'0'};
const c=spawnSync(process.execPath,['scripts/m3-compile.mjs'],{cwd:ROOT,env,encoding:'utf8',stdio:'inherit'});
if(c.status!==0){console.error('compile failed; current publication untouched');process.exit(4);}
const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'data/knowledge/indexes',id,'manifest.json'),'utf8'));
const cards=JSON.parse(fs.readFileSync(path.join(ROOT,'data/knowledge/indexes',id,'cards.json'),'utf8'));
if(cards.cards.length!==78||!manifest.tar_sha256||manifest.broken_edges!==0){console.error('validation gate failed; current publication untouched');process.exit(5);}
if(publish){
 const link=path.join(ROOT,'data/knowledge/indexes','current'); const tmp=path.join(ROOT,'data/knowledge/indexes','.current.next'); try{fs.rmSync(tmp,{force:true});}catch{} fs.symlinkSync(id,tmp); fs.renameSync(tmp,link);
 fs.writeFileSync(path.join(ROOT,'data/knowledge/current.json'),JSON.stringify({snapshot_id:id,atlas_commit:commit,compiler_version:'m3.0.0',schema_version:'1.0.0',index_path:'data/knowledge/indexes/'+id,updated_at:new Date().toISOString()},null,2));
 console.log('PUBLISHED',id,'— rebuild the web app to update static imports.');
} else console.log('CANDIDATE',id,'— validated but not published. Use --publish to switch current.');
