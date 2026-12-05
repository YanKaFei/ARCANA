import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist','--hide-scrollbars'],defaultViewport:{width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true}});
const p=await b.newPage(); const c=await p.target().createCDPSession();
await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,2200));
const before=await p.evaluate(()=>window.__ARCANA__.stage.progress);
const x=195,y=650;
await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
for(let i=1;i<=20;i++){await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+i*9,y}]});await new Promise(r=>setTimeout(r,20));}
const progress=await p.evaluate(()=>window.__ARCANA__.stage.progress);
await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
await new Promise(r=>setTimeout(r,3400));
const state=await p.evaluate(()=>window.__ARCANA__.state());
await p.screenshot({path:'research/_evidence/e2e/11-mobile-touch-open.png'});
const out={before,progress,state,pass:progress>=.55&&state.stage==='open'};
fs.writeFileSync('reports/m0-mobile-touch.json',JSON.stringify(out,null,2));console.log(out);await b.close();process.exit(out.pass?0:1);
