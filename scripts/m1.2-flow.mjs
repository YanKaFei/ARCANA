import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const OUT='reports/m1.2-flow.json'; const R={};
async function launch(opts={}) { return puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:900},...opts}); }
async function start(p,{mode='random',spread='three',wait=700}={}) {
  await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1000));
  await p.evaluate(m=>{document.querySelector(`input[name="mode"][value="${m}"]`).checked=true;window.__ARCANA__.beginInquiry();},mode); await new Promise(r=>setTimeout(r,250));
  await p.evaluate(({spread})=>{document.querySelector(`input[name="spread"][value="${spread}"]`).checked=true;window.__ARCANA__.sealQuestion('');},{spread}); await new Promise(r=>setTimeout(r,wait));
}
// 1 default random full flow
{
 const b=await launch(); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 const t0=Date.now(); await start(p);
 const mid=await p.evaluate(()=>({body:[...document.body.classList],state:window.__ARCANA__.state(),mode:window.__ARCANA__.table?.mode,phase:document.querySelector('#autoPhase')?.innerText,autoSkip:document.querySelector('#skipAutoBtn')?.hidden,abort:document.querySelector('#abortBtn')?.hidden,frieze:!!document.querySelector('.frieze-card')}));
 let navigated=false; try{await p.waitForNavigation({timeout:18000,waitUntil:'networkidle2'}); navigated=true;}catch{}
 const end=await p.evaluate(()=>({url:location.pathname,title:document.title,cards:[...document.querySelectorAll('.draw-card .cap b')].map(e=>e.innerText)})).catch(()=>({url:location.href}));
 R.random={durationMs:Date.now()-t0,mid,navigated,end,errors:errs}; await b.close();
}
// 2 skip auto
{
 const b=await launch(); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); await start(p,{wait:2200}); await p.screenshot({path:'research/_evidence/m1.2-auto-before-skip.png'}); await p.evaluate(()=>document.querySelector('#skipAutoBtn').click()); try{await p.waitForNavigation({timeout:6000,waitUntil:'networkidle2'});}catch{} R.skip={url:await p.evaluate(()=>location.pathname),title:await p.title(),errors:errs}; await b.close();
}
// 3 reduced motion
{
 const b=await launch(); const p=await b.newPage(); await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); const t0=Date.now(); await start(p,{wait:400}); try{await p.waitForNavigation({timeout:8000,waitUntil:'networkidle2'});}catch{} R.reduced={durationMs:Date.now()-t0,url:await p.evaluate(()=>location.pathname),title:await p.title(),errors:errs}; await b.close();
}
// 4 manual mode still works
{
 const b=await launch(); const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); await start(p,{mode:'manual',wait:600});
 const mid=await p.evaluate(()=>({body:[...document.body.classList],state:window.__ARCANA__.state(),frieze:document.querySelectorAll('.frieze-card').length,autoMode:window.__ARCANA__.table?.mode,autoHidden:document.querySelector('#skipAutoBtn')?.hidden}));
 await p.evaluate(()=>document.querySelector('#breakSealFallback').click()); await new Promise(r=>setTimeout(r,1200)); await p.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,1200)); await p.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,1200));
 const after=await p.evaluate(()=>({state:window.__ARCANA__.state(),frieze:document.querySelectorAll('.frieze-card').length,autoDraw:document.querySelector('#autoDrawBtn')?.hidden,manualMode:window.__ARCANA__.table?.mode}));
 R.manual={before:mid,after,errors:errs}; await b.close();
}
// 5 abort
{
 const b=await launch(); const p=await b.newPage(); await start(p,{wait:2200}); await p.evaluate(()=>document.querySelector('#abortBtn').click()); await new Promise(r=>setTimeout(r,800)); R.abort={url:await p.evaluate(()=>location.pathname),title:await p.title()}; await b.close();
}
// 6 refresh during auto
{
 const b=await launch(); const p=await b.newPage(); await start(p,{wait:2600}); const before=await p.evaluate(()=>({state:window.__ARCANA__.state(),url:location.href})); await p.reload({waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,700)); const after=await p.evaluate(()=>({state:window.__ARCANA__?.state?.(),url:location.pathname,body:[...document.body.classList],reading:sessionStorage.getItem('arcana.reading')})); R.refresh={before,after}; await b.close();
}
fs.writeFileSync(OUT,JSON.stringify(R,null,2)); console.log(JSON.stringify(R,null,2)); process.exit(0);
