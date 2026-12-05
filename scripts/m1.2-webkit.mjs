import { webkit } from 'playwright'; import fs from 'node:fs';
const OUT='reports/m1.2-webkit.json'; const R={};
async function open(opts={}) {
  const b=await webkit.launch({headless:true});
  const ctx=await b.newContext({viewport:{width:1280,height:800},hasTouch:true,...opts});
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  return {b,p,errs};
}
async function seal(p, mode='random') {
  await p.evaluate(m=>{document.querySelector(`input[name=mode][value="${m}"]`).checked=true;window.__ARCANA__.beginInquiry();},mode);
  await p.waitForTimeout(180);
  await p.evaluate(()=>window.__ARCANA__.sealQuestion(''));
}
// 1 random auto
{
 const {b,p,errs}=await open(); await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle'}); await p.waitForTimeout(800);
 await seal(p,'random'); let navigated=false; try{await p.waitForURL('**/oracle.html*',{timeout:16000});navigated=true;}catch{}
 await p.waitForTimeout(700); const st=await p.evaluate(()=>({title:document.title,url:location.pathname,lang:document.documentElement.lang,font:document.fonts.check('16px "Noto Serif SC"'),cards:[...document.querySelectorAll('.draw-card .cap b')].map(e=>e.innerText),sw:document.documentElement.scrollWidth,iw:innerWidth}));
 await p.screenshot({path:'docs/assets/m1.2/webkit-random.png'}); R.random={navigated,...st,errors:errs}; await b.close();
}
// 2 manual mode / 78 frieze / reduced viewport
{
 const {b,p,errs}=await open(); await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle'}); await p.waitForTimeout(700); await seal(p,'manual'); await p.waitForTimeout(700);
 await p.evaluate(()=>document.querySelector('#breakSealFallback').click()); await p.waitForTimeout(900);
 await p.evaluate(()=>document.querySelector('#skipBtn').click()); await p.waitForTimeout(900); await p.evaluate(()=>document.querySelector('#skipBtn').click()); await p.waitForTimeout(1000);
 const st=await p.evaluate(()=>({state:window.__ARCANA__.state(),mode:window.__ARCANA__.table?.mode,frieze:document.querySelectorAll('.frieze-card').length,auto:document.querySelector('#skipAutoBtn')?.hidden,sw:document.documentElement.scrollWidth,iw:innerWidth}));
 await p.screenshot({path:'docs/assets/m1.2/webkit-manual.png'}); R.manual={...st,errors:errs}; await b.close();
}
// 3 reduced motion
{
 const {b,p,errs}=await open({reducedMotion:'reduce'}); await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle'}); await p.waitForTimeout(700); await seal(p,'random'); let nav=false; try{await p.waitForURL('**/oracle.html*',{timeout:8000});nav=true;}catch{} R.reduced={navigated:nav,url:await p.evaluate(()=>location.pathname),errors:errs}; await b.close();
}
// 4 200% reflow / narrow CSS viewport
{
 const {b,p,errs}=await open({viewport:{width:640,height:450},isMobile:false,hasTouch:false}); await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle'}); await p.waitForTimeout(700); const st=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,title:document.title,fonts:document.fonts.status})); await p.screenshot({path:'docs/assets/m1.2/webkit-reflow.png'}); R.reflow={...st,errors:errs}; await b.close();
}
fs.writeFileSync(OUT,JSON.stringify(R,null,2)); console.log(JSON.stringify(R,null,2)); process.exit(0);
