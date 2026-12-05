import fs from 'node:fs';
const req=JSON.parse(fs.readFileSync('docs/m6/local-pilot/M6-A-02-request.json','utf8'));
const t=Date.now();
const res=await fetch('http://127.0.0.1:5196/api/interpret',{method:'POST',headers:{Origin:'http://127.0.0.1:5195','content-type':'application/json'},body:JSON.stringify({packet:req.packet,provider:req.provider,methodology_id:req.methodology_id,question:req.packet.question,consent:true})});
const raw=await res.text();const ms=Date.now()-t;fs.writeFileSync('docs/m6/local-pilot/raw-response.txt',raw);let parsed=null;try{parsed=JSON.parse(raw)}catch{}
const out={status:res.status,ms,provider:req.provider,model:req.model,case_id:'M6-A-02',raw_file:'raw-response.txt',parsed,usage:parsed?.usage||null,real_calls:1,retries:0};
fs.writeFileSync('docs/m6/local-pilot/call-record.json',JSON.stringify(out,null,2));
console.log(JSON.stringify({status:res.status,ms,parsed:!!parsed,usage:parsed?.usage||null,body:raw.slice(0,300)},null,2));
