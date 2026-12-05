import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:900}});
const p=await b.newPage(); await p.goto('http://127.0.0.1:5180/?specimen=1&fast=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1800));
const gpu=await p.evaluate(()=>{const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl'),e=gl?.getExtension('WEBGL_debug_renderer_info');return gl&&e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unavailable'});
const sample=()=>p.evaluate(()=>new Promise(res=>{let n=0;const s=performance.now(),times=[];let last=s;function f(t){n++;times.push(t-last);last=t;if(t-s<3000)requestAnimationFrame(f);else res({fps:n/((t-s)/1000),p95:times.sort((a,b)=>a-b)[Math.floor(times.length*.95)],frames:n})}requestAnimationFrame(f)}));
const intro=await sample();
await p.evaluate(()=>window.__ARCANA__.beginInquiry()); await new Promise(r=>setTimeout(r,200)); await p.evaluate(()=>document.querySelector('#noQuestion').click()); await new Promise(r=>setTimeout(r,200)); await p.evaluate(()=>document.querySelector('#breakSealFallback').click()); await new Promise(r=>setTimeout(r,1000));
await p.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,1000)); await p.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,1200));
const spread=await sample();
for (const id of ['RWS-00','RWS-12','RWS-40']) { await p.evaluate(id=>window.__ARCANA__.table.selectById(id),id); await new Promise(r=>setTimeout(r,700)); }
await p.evaluate(()=>document.querySelector('#turnAllBtn').click()); await new Promise(r=>setTimeout(r,2200));
const reveal=await sample();
const mem=await p.evaluate(()=>({heap:performance.memory?.usedJSHeapSize||null,dom:document.getElementsByTagName('*').length,resources:performance.getEntriesByType('resource').length}));
const out={gpu,intro,spread,reveal,mem,viewport:'1440x900',note:'Chrome headless, Apple M2 Max, dev server; CSS 78-card frieze; not a low-end phone test.'};
fs.writeFileSync('reports/m1-performance.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2)); await b.close();process.exit(0);
