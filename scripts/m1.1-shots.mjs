import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const OUT='docs/assets/m1.1'; fs.mkdirSync(OUT,{recursive:true});
const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:900}});
const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:5180/?specimen=1&fast=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,2400)); await p.screenshot({path:`${OUT}/01-home.png`});
await p.click('#sealAction'); await new Promise(r=>setTimeout(r,450)); await p.click('#questionInput'); await p.type('#questionInput','我应当把注意力放在正在要求被完成的工作里的哪里？',{delay:3}); await new Promise(r=>setTimeout(r,250)); await p.screenshot({path:`${OUT}/02-inquiry.png`});
await p.click('.seal-question'); await new Promise(r=>setTimeout(r,700)); await p.screenshot({path:`${OUT}/03-sealed.png`});
await p.evaluate(()=>document.querySelector('#breakSealFallback').click()); await new Promise(r=>setTimeout(r,800)); await p.screenshot({path:`${OUT}/04-shuffle.png`});
await p.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,1000)); await p.screenshot({path:`${OUT}/05-cut.png`});
await p.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,1200)); await p.screenshot({path:`${OUT}/06-spread.png`});
for(const id of ['RWS-00','RWS-12','RWS-40']){await p.evaluate(id=>window.__ARCANA__.table.selectById(id),id); await new Promise(r=>setTimeout(r,900));}
await p.screenshot({path:`${OUT}/07-chosen.png`}); await p.evaluate(()=>document.querySelector('#turnAllBtn').click()); await new Promise(r=>setTimeout(r,2400)); await p.screenshot({path:`${OUT}/08-revealed.png`});
await p.evaluate(()=>document.querySelector('#enterReadingBtn').click()); await new Promise(r=>setTimeout(r,1600)); await p.screenshot({path:`${OUT}/09-reading.png`});
console.log('ritual',errs); await b.close();

const a=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:1000}});
let ap=await a.newPage(); await ap.goto('http://127.0.0.1:5180/atlas.html',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,700)); await ap.screenshot({path:`${OUT}/10-atlas.png`});
await ap.goto('http://127.0.0.1:5180/lab/card-materials/',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,700)); await ap.screenshot({path:`${OUT}/11-lab.png`});
await ap.goto('http://127.0.0.1:5180/lab/typography/',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,800)); await ap.screenshot({path:`${OUT}/12-typo-a.png`,fullPage:true});
for(const s of ['b','c']){await ap.click(`[data-scheme="${s}"]`); await new Promise(r=>setTimeout(r,600)); await ap.screenshot({path:`${OUT}/13-typo-${s}.png`,fullPage:true});} await a.close();

const m=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true}});
let mp=await m.newPage(); await mp.goto('http://127.0.0.1:5180/?specimen=1&fast=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,2200)); await mp.screenshot({path:`${OUT}/14-mobile-home.png`});
await mp.tap('#sealAction'); await new Promise(r=>setTimeout(r,700)); await mp.screenshot({path:`${OUT}/15-mobile-inquiry.png`});
await mp.evaluate(()=>document.querySelector('#noQuestion').click()); await new Promise(r=>setTimeout(r,300)); await mp.evaluate(()=>document.querySelector('#breakSealFallback').click()); await new Promise(r=>setTimeout(r,900)); await mp.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,1000)); await mp.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,1200));
for(const id of ['RWS-00','RWS-12','RWS-40']){await mp.evaluate(id=>window.__ARCANA__.table.selectById(id),id); await new Promise(r=>setTimeout(r,800));} await mp.evaluate(()=>document.querySelector('#turnAllBtn').click()); await new Promise(r=>setTimeout(r,2400)); await mp.screenshot({path:`${OUT}/16-mobile-revealed.png`});
await mp.goto('http://127.0.0.1:5180/atlas.html',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,600)); await mp.screenshot({path:`${OUT}/17-mobile-atlas.png`});
await mp.goto('http://127.0.0.1:5180/oracle.html?demo=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,600)); await mp.screenshot({path:`${OUT}/18-mobile-reading.png`}); await m.close();
console.log('done'); process.exit(0);
