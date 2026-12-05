import {chromium} from 'playwright';import fs from 'node:fs';const b=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});const c=await b.newContext({viewport:{width:1200,height:900}});const p=await c.newPage();await p.goto('http://127.0.0.1:5195/settings.html',{waitUntil:'networkidle'});const result=await p.evaluate(async()=>{
 const name='arcana-close-fault-test';await new Promise((res,rej)=>{const r=indexedDB.deleteDatabase(name);r.onsuccess=res;r.onerror=()=>rej(r.error);r.onblocked=()=>res()});
 const open=(v,up)=>new Promise((res,rej)=>{const r=indexedDB.open(name,v);r.onupgradeneeded=()=>up?.(r.result);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>{}});
 const v1=await open(1,db=>{db.createObjectStore('items',{keyPath:'id'})});const tx=v1.transaction('items','readwrite');tx.objectStore('items').put({id:'old',v:1});await new Promise((r,j)=>{tx.oncomplete=r;tx.onerror=()=>j(tx.error)});
 let blocked=false,upgraded=false;const v2Promise=new Promise((res,rej)=>{const r=indexedDB.open(name,2);r.onupgradeneeded=()=>{upgraded=true;};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>{blocked=true;};});await new Promise(r=>setTimeout(r,150));v1.close();const v2=await v2Promise;
 const afterUpgrade=await new Promise((res,rej)=>{const t=v2.transaction('items');const q=t.objectStore('items').getAll();q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
 // abort write
 const tAbort=v2.transaction('items','readwrite');tAbort.objectStore('items').put({id:'aborted',v:2});tAbort.abort();let abortErr=false;try{await new Promise((r,j)=>{tAbort.oncomplete=r;tAbort.onerror=()=>j(tAbort.error);tAbort.onabort=()=>j(new Error('aborted'))})}catch{abortErr=true}
 const afterAbort=await new Promise((res,rej)=>{const t=v2.transaction('items');const q=t.objectStore('items').getAll();q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
 // simulate QuotaExceededError on add
 const proto=IDBObjectStore.prototype;const orig=proto.add;let quota=false;proto.add=function(...args){quota=true;throw new DOMException('quota simulated','QuotaExceededError')};let quotaErr=false;try{const t=v2.transaction('items','readwrite');t.objectStore('items').add({id:'quota',v:3});await new Promise((r,j)=>{t.oncomplete=r;t.onerror=()=>j(t.error)})}catch{quotaErr=true}proto.add=orig;
 // retry
 const tRetry=v2.transaction('items','readwrite');tRetry.objectStore('items').put({id:'retry',v:4});await new Promise((r,j)=>{tRetry.oncomplete=r;tRetry.onerror=()=>j(tRetry.error)});
 const final=await new Promise((res,rej)=>{const t=v2.transaction('items');const q=t.objectStore('items').getAll();q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
 return {blocked,upgraded,afterUpgrade,abortErr,afterAbort,quotaSimulated:quota,quotaErr,final};
});fs.writeFileSync('docs/m5/final-audit-close/reports/db-faults.json',JSON.stringify(result,null,2));console.log(result);await b.close();process.exit(0);
