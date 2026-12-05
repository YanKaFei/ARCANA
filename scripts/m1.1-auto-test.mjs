import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const sizes=[[1974,870,'1974x870'],[1440,900,'1440x900'],[1280,700,'1280x700']]; const out={};
for(const [w,h,label] of sizes){
 const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:w,height:h}});
 const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto('http://127.0.0.1:5180/?specimen=1&fast=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1200));
 await p.evaluate(()=>window.__ARCANA__.beginInquiry()); await new Promise(r=>setTimeout(r,150));
 await p.evaluate(()=>{document.querySelector('input[value="five"]').checked=true;document.querySelector('#noQuestion').click()}); await new Promise(r=>setTimeout(r,180));
 await p.evaluate(()=>document.querySelector('#breakSealFallback').click()); await new Promise(r=>setTimeout(r,650));
 await p.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,750));
 await p.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,850));
 const before=await p.evaluate(()=>({autoVisible:!document.querySelector('#autoDrawBtn').hidden,label:document.querySelector('#autoDrawBtn').textContent.trim()}));
 await p.click('#autoDrawBtn'); await new Promise(r=>setTimeout(r,5000));
 const after=await p.evaluate(()=>{const br=document.querySelector('#spreadBoard').getBoundingClientRect(),fr=document.querySelector('.frieze-wrap').getBoundingClientRect();return {phase:window.__ARCANA__.state(),autoHidden:document.querySelector('#autoDrawBtn').hidden,cards:document.querySelectorAll('.spread-card').length,flipped:document.querySelectorAll('.spread-card.flipped').length,captions:[...document.querySelectorAll('.card-face-caption')].map(e=>e.innerText),englishCaption:[...document.querySelectorAll('.card-face-caption')].some(e=>/[A-Za-z]/.test(e.innerText)),boardBottom:Math.round(br.bottom*10)/10,friezeTop:Math.round(fr.top*10)/10,noOverlap:br.bottom<=fr.top+1,errors:[]};});
 out[label]={before,after,errs}; await p.screenshot({path:`docs/assets/m1.1/auto-${label}.png`}); await b.close();
}
fs.writeFileSync('reports/m1.1-auto.json',JSON.stringify(out,null,2)); console.log(JSON.stringify(out,null,2)); process.exit(0);
