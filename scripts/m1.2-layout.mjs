import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const OUT='reports/m1.2-layout.json'; const R={};
for(const [w,h,vp] of [[1440,900,'1440'],[1280,700,'1280short'],[390,844,'390']]){
 for(const spread of ['single','three','five']){
  const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:w,height:h,isMobile:w<500,hasTouch:w<500}});
  const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('http://127.0.0.1:5180/?hold=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,900));
  await p.evaluate(()=>window.__ARCANA__.beginInquiry()); await new Promise(r=>setTimeout(r,180));
  await p.evaluate(s=>{document.querySelector(`input[name=spread][value="${s}"]`).checked=true;window.__ARCANA__.sealQuestion('')},spread);
  await new Promise(r=>setTimeout(r,4300)); // table is up; skip goes straight to final
  await p.evaluate(()=>window.__ARCANA__.table?.skipAuto?.()); await new Promise(r=>setTimeout(r,900));
  const key=`${vp}-${spread}`; const data=await p.evaluate(()=>{const br=document.querySelector('#spreadBoard').getBoundingClientRect(); const labels=[...document.querySelectorAll('.slot-label')].map(e=>e.getBoundingClientRect().toJSON()); return {sw:document.documentElement.scrollWidth,iw:innerWidth,state:window.__ARCANA__.state(),cards:document.querySelectorAll('.spread-card').length,flipped:document.querySelectorAll('.spread-card.flipped').length,board:{top:br.top,bottom:br.bottom},labels,minLabel:labels.length?Math.min(...labels.map(x=>x.top)):null,maxLabel:labels.length?Math.max(...labels.map(x=>x.bottom)):null,frieze:!!document.querySelector('.frieze-card'),overflow:document.documentElement.scrollWidth>innerWidth};});
  R[key]={...data,errors:errs}; await p.screenshot({path:`docs/assets/m1.2/layout-${vp}-${spread}.png`}); await b.close();
 }
}
fs.writeFileSync(OUT,JSON.stringify(R,null,2)); console.log(JSON.stringify(R,null,2)); process.exit(0);
