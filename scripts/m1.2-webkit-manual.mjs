import { webkit } from 'playwright';
const b=await webkit.launch({headless:true}); const ctx=await b.newContext({viewport:{width:1280,height:800},hasTouch:true}); const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle'}); await p.waitForTimeout(700);
await p.keyboard.press('Enter'); await p.waitForTimeout(300); const inquiry=await p.evaluate(()=>document.body.classList.contains('inquiry'));
await p.evaluate(()=>{document.querySelector('input[name=mode][value=manual]').checked=true;window.__ARCANA__.sealQuestion('')}); await p.waitForTimeout(700);
await p.evaluate(()=>document.querySelector('#breakSealFallback').click()); await p.waitForTimeout(900);
for(let i=0;i<5;i++){await p.evaluate(()=>window.__ARCANA__.table?.skipAll()); await p.waitForTimeout(2000);}
const st=await p.evaluate(()=>({state:window.__ARCANA__.state(),mode:window.__ARCANA__.table?.mode,frieze:document.querySelectorAll('.frieze-card').length,skipAuto:document.querySelector('#skipAutoBtn')?.hidden,sw:document.documentElement.scrollWidth,iw:innerWidth,font:document.fonts.check('16px "Noto Serif SC"')}));
await p.screenshot({path:'docs/assets/m1.2/webkit-manual.png'});
await p.evaluate(()=>document.querySelector('#mute')?.click()); await p.waitForTimeout(120);
console.log(JSON.stringify({inquiry,...st,errs},null,2)); await b.close(); process.exit(0);
