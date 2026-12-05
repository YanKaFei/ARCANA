import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const OUT='docs/assets/m2'; fs.mkdirSync(OUT,{recursive:true}); const R=[]; const ids=['single','time','situation','relationship','choice','star','shadow','creative','celtic','seven','lunar','year'];
const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:900}});
for(const id of ids){
 const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto('http://127.0.0.1:5180/?hold=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,700)); await p.evaluate(()=>window.__ARCANA__.beginInquiry()); await new Promise(r=>setTimeout(r,180));
 await p.select('#spreadSelect',id); await p.evaluate(()=>window.__ARCANA__.sealQuestion(''));
 await p.waitForFunction(()=>window.__ARCANA__.table?.runAuto!==undefined,{timeout:12000}).catch(()=>{}); await new Promise(r=>setTimeout(r,5000));
 await p.evaluate(()=>window.__ARCANA__.table?.skipAuto?.()); await new Promise(r=>setTimeout(r,1600));
 const d=await p.evaluate(()=>({state:window.__ARCANA__.state(),cards:document.querySelectorAll('.spread-card').length,flipped:document.querySelectorAll('.spread-card.flipped').length,ids:[...document.querySelectorAll('.spread-card')].map(e=>e.dataset.id),sw:document.documentElement.scrollWidth,iw:innerWidth,forms:document.querySelectorAll('.slot-label').length}));
 R.push({id,...d,errors:errs}); await p.screenshot({path:`${OUT}/spread-${id}.png`}); await p.close();
}
await b.close(); fs.writeFileSync('reports/m2-spreads-ui.json',JSON.stringify(R,null,2)); console.log(JSON.stringify(R,null,2));
