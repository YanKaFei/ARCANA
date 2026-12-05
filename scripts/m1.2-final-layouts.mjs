import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const OUT='docs/assets/m1.2'; const R={};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
for(const [w,h,spread,tag] of [[1440,900,'five','five-final'],[1280,700,'five','five-short-final'],[390,844,'five','13b-mobile-five'],[390,844,'three','13-mobile-auto']]){
 const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:w,height:h,isMobile:w<500,hasTouch:w<500}});
 const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto('http://127.0.0.1:5180/?hold=1',{waitUntil:'networkidle2'}); await sleep(800); await p.evaluate(()=>window.__ARCANA__.beginInquiry()); await sleep(180);
 await p.evaluate(s=>{document.querySelector(`input[name=spread][value="${s}"]`).checked=true;window.__ARCANA__.sealQuestion('')},spread);
 await p.waitForFunction(()=>window.__ARCANA__.table && window.__ARCANA__.table.phase!=='shuffle' || window.__ARCANA__.table?.phase==='shuffle',{timeout:12000}).catch(()=>{});
 await p.waitForFunction(()=>window.__ARCANA__.table?.runAuto!==undefined,{timeout:12000}).catch(()=>{});
 await sleep(4500); await p.evaluate(()=>window.__ARCANA__.table?.skipAuto?.());
 await p.waitForFunction(()=>window.__ARCANA__.state().table==='reveal' && window.__ARCANA__.state().revealed===true,{timeout:8000}).catch(()=>{});
 await sleep(1200);
 const d=await p.evaluate(()=>({state:window.__ARCANA__.state(),cards:document.querySelectorAll('.spread-card').length,flipped:document.querySelectorAll('.spread-card.flipped').length,ids:[...document.querySelectorAll('.spread-card')].map(e=>e.dataset.id),sw:document.documentElement.scrollWidth,iw:innerWidth,autoPhase:document.querySelector('#autoPhase')?.innerText}));
 R[tag]={...d,errors:errs}; await p.screenshot({path:`${OUT}/${tag}.png`}); await b.close();
}
fs.writeFileSync('reports/m1.2-layout.json',JSON.stringify(R,null,2)); console.log(JSON.stringify(R,null,2)); process.exit(0);
