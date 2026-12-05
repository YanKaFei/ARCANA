import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1280,height:800}});
const p=await b.newPage(); await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://127.0.0.1:5180/?specimen=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1700));
await p.evaluate(()=>window.__ARCANA__.beginInquiry()); await new Promise(r=>setTimeout(r,300)); await p.evaluate(()=>document.querySelector('#noQuestion').click()); await new Promise(r=>setTimeout(r,250)); await p.evaluate(()=>document.querySelector('#breakSealFallback').click()); await new Promise(r=>setTimeout(r,1000));
await p.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,900)); await p.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,1100));
for (const id of ['RWS-00','RWS-12','RWS-40']) { await p.evaluate(id=>window.__ARCANA__.table.selectById(id),id); await new Promise(r=>setTimeout(r,500)); }
await p.evaluate(()=>document.querySelector('#turnAllBtn').click()); await new Promise(r=>setTimeout(r,900));
const st=await p.evaluate(()=>({state:window.__ARCANA__.state(),fast:document.body.classList.contains('fast'),flipped:document.querySelectorAll('.spread-card.flipped').length}));
const out={...st,errors:errs,pass:st.state.ritual==='SPREAD'&&st.fast&&st.flipped===3}; fs.writeFileSync('reports/m1-reduced.json',JSON.stringify(out,null,2)); console.log(JSON.stringify(out,null,2)); await b.close();process.exit(out.pass?0:1);
