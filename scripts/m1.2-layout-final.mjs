import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const OUT='docs/assets/m1.2'; const R={}; const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars']});
for(const [w,h,vp] of [[1440,900,'1440'],[1280,700,'1280short'],[390,844,'390']]){
 for(const spread of ['single','three','five']){
  const p=await b.newPage(); await p.setViewport({width:w,height:h,isMobile:w<500,hasTouch:w<500}); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('http://127.0.0.1:5180/?hold=1',{waitUntil:'networkidle2'}); await sleep(700);
  await p.evaluate(()=>window.__ARCANA__.beginInquiry()); await sleep(180);
  await p.evaluate(s=>{document.querySelector(`input[name=spread][value="${s}"]`).checked=true;window.__ARCANA__.sealQuestion('')},spread);
  await sleep(6000); await p.evaluate(()=>window.__ARCANA__.table?.skipAuto?.()); await sleep(1800);
  const d=await p.evaluate(()=>{const br=document.querySelector('#spreadBoard').getBoundingClientRect();const labels=[...document.querySelectorAll('.slot-label')].map(e=>e.getBoundingClientRect());return {state:window.__ARCANA__.state(),cards:document.querySelectorAll('.spread-card').length,flipped:document.querySelectorAll('.spread-card.flipped').length,ids:[...document.querySelectorAll('.spread-card')].map(e=>e.dataset.id),sw:document.documentElement.scrollWidth,iw:innerWidth,board:{top:br.top,bottom:br.bottom},labels:labels.map(x=>[Math.round(x.top),Math.round(x.bottom)]),maxLabel:labels.length?Math.max(...labels.map(x=>x.bottom)):null};});
  R[`${vp}-${spread}`]={...d,errors:errs}; await p.screenshot({path:`${OUT}/layout-${vp}-${spread}.png`}); await p.close();
 }
}
await b.close(); fs.writeFileSync('reports/m1.2-layout.json',JSON.stringify(R,null,2)); console.log(JSON.stringify(R,null,2)); process.exit(0);
