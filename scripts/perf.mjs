import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const out={ device:'MacBook (local host), Chrome headless, viewport 1440x900', runs:[] };
for (const cfg of [{name:'desktop',w:1440,h:900,mobile:false},{name:'mobile',w:390,h:844,mobile:true}]) {
  const b=await puppeteer.launch({headless:'new',executablePath:chrome,args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:cfg.w,height:cfg.h,deviceScaleFactor:1,isMobile:cfg.mobile,hasTouch:cfg.mobile}});
  const p=await b.newPage();
  await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,2600));
  const gpu=await p.evaluate(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl2')||c.getContext('webgl');const ext=gl?.getExtension('WEBGL_debug_renderer_info');return gl&&ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable'});
  const perf=await p.evaluate(()=>new Promise(resolve=>{let n=0;const start=performance.now();const times=[];let last=start;function f(t){n++;times.push(t-last);last=t;if(t-start<4000)requestAnimationFrame(f);else resolve({fps:n/((t-start)/1000),p95:times.sort((a,b)=>a-b)[Math.floor(times.length*.95)],max:Math.max(...times),start,end:t,frames:n})}requestAnimationFrame(f)}));
  const mem=await p.evaluate(()=>({heap:performance.memory?performance.memory.usedJSHeapSize:null,dom:document.getElementsByTagName('*').length}));
  await p.click('#sealAction'); await new Promise(r=>setTimeout(r,3400));
  const perfOpen=await p.evaluate(()=>new Promise(resolve=>{let n=0;const start=performance.now();function f(t){n++;if(t-start<3000)requestAnimationFrame(f);else resolve({fps:n/((t-start)/1000),frames:n})}requestAnimationFrame(f)}));
  out.runs.push({name:cfg.name,gpu,perf,perfOpen,mem,state:await p.evaluate(()=>window.__ARCANA__.state())});
  await b.close();
}
fs.writeFileSync('reports/m0-performance.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2));process.exit(0);
