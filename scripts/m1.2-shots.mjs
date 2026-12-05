import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const OUT='docs/assets/m1.2'; fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const launch=(w=1440,h=900)=>puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:w,height:h,isMobile:w<500,hasTouch:w<500}});
async function start(p,spread='three'){await p.goto('http://127.0.0.1:5180/?hold=1',{waitUntil:'networkidle2'});await new Promise(r=>setTimeout(r,900));await p.evaluate(()=>window.__ARCANA__.beginInquiry());await new Promise(r=>setTimeout(r,250));await p.evaluate(s=>{document.querySelector(`input[name=spread][value="${s}"]`).checked=true;window.__ARCANA__.sealQuestion('')},spread);}
// desktop random phases
{
 const b=await launch(); const p=await b.newPage(); const t=Date.now(); await start(p,'three');
 await new Promise(r=>setTimeout(r,1000)); await p.screenshot({path:`${OUT}/01-home.png`});
 await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle2'}); await sleep(800); await p.click('#sealAction'); await sleep(500); await p.screenshot({path:`${OUT}/02-inquiry-modes.png`}); await p.evaluate(()=>document.querySelector('#submitQuestion').click());
 for(const [ms,tag] of [[1200,'03-auto-opening'],[3000,'04-auto-deconstruct'],[4800,'05-auto-aggregate'],[7000,'06-auto-manifest'],[10500,'07-auto-gaze']]){await new Promise(r=>setTimeout(r,Math.max(0,ms-(Date.now()-t))));await p.screenshot({path:`${OUT}/${tag}.png`});}
 await new Promise(r=>setTimeout(r,1200)); await p.screenshot({path:`${OUT}/08-random-final.png`}); await p.evaluate(()=>document.querySelector('#enterReadingBtn').click()); await new Promise(r=>setTimeout(r,1400)); await p.screenshot({path:`${OUT}/09-reading.png`}); await b.close();
}
// desktop manual
{
 const b=await launch(); const p=await b.newPage(); await p.goto('http://127.0.0.1:5180/?specimen=1',{waitUntil:'networkidle2'}); await sleep(700); await p.evaluate(()=>window.__ARCANA__.beginInquiry()); await sleep(200); await p.evaluate(()=>window.__ARCANA__.sealQuestion('')); await sleep(700); await p.evaluate(()=>document.querySelector('#breakSealFallback').click()); await sleep(1400); await p.evaluate(()=>document.querySelector('#skipBtn').click()); await sleep(1400); await p.evaluate(()=>document.querySelector('#skipBtn').click()); await sleep(1400); await p.screenshot({path:`${OUT}/10-manual-table.png`}); await p.evaluate(()=>{for(const id of ['RWS-00','RWS-12','RWS-40'])window.__ARCANA__.table.selectById(id)}); await sleep(2200); await p.evaluate(()=>document.querySelector('#turnAllBtn').click()); await sleep(2600); await p.screenshot({path:`${OUT}/11-manual-revealed.png`}); await b.close();
}
// mobile random & manual table
{
 const b=await launch(390,844); const p=await b.newPage(); await p.goto('http://127.0.0.1:5180/?hold=1',{waitUntil:'networkidle2'}); await sleep(800); await p.click('#sealAction'); await sleep(500); await p.screenshot({path:`${OUT}/12-mobile-inquiry.png`}); await p.evaluate(()=>document.querySelector('#submitQuestion').click()); await sleep(11500); await p.screenshot({path:`${OUT}/13-mobile-auto.png`});
 await p.goto('http://127.0.0.1:5180/?specimen=1',{waitUntil:'networkidle2'}); await sleep(700); await p.evaluate(()=>window.__ARCANA__.beginInquiry()); await sleep(200); await p.evaluate(()=>window.__ARCANA__.sealQuestion('')); await sleep(700); await p.evaluate(()=>document.querySelector('#breakSealFallback').click()); await sleep(1200); await p.evaluate(()=>document.querySelector('#skipBtn').click()); await sleep(1200); await p.evaluate(()=>document.querySelector('#skipBtn').click()); await sleep(1200); await p.screenshot({path:`${OUT}/14-mobile-manual-table.png`}); await b.close();
}
console.log('done'); process.exit(0);
