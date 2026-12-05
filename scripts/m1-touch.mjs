import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true}});
const p=await b.newPage(); const client=await p.target().createCDPSession(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://127.0.0.1:5180/?specimen=1&fast=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1800));
await p.tap('#sealAction'); await new Promise(r=>setTimeout(r,600)); await p.evaluate(()=>document.querySelector('#noQuestion').click()); await new Promise(r=>setTimeout(r,300)); await p.evaluate(()=>document.querySelector('#breakSealFallback').click()); await new Promise(r=>setTimeout(r,1000));
const pt=async sel=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}},sel);
const a=await pt('#packetB');
await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x,y:a.y,id:1}]});
for(let i=1;i<=24;i++){await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x-i*16,y:a.y,id:1}]});await new Promise(r=>setTimeout(r,18));}
await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await new Promise(r=>setTimeout(r,1300));
const s1=await p.evaluate(()=>window.__ARCANA__.state());
const c=await pt('#cutStack');
await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:c.x+c.x*0,y:c.y,id:2}]});
for(let i=1;i<=18;i++){await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:c.x+i*20,y:c.y,id:2}]});await new Promise(r=>setTimeout(r,18));}
await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await new Promise(r=>setTimeout(r,1500));
const s2=await p.evaluate(()=>window.__ARCANA__.state());
const out={afterShuffle:s1,afterCut:s2,errors:errs,pass:s1.ritual==='CUTTING'&&s2.ritual==='SELECTING'};
fs.writeFileSync('reports/m1-touch.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2)); await b.close();process.exit(out.pass?0:1);
