import { webkit } from 'playwright'; import fs from 'node:fs';
const R={}; const b=await webkit.launch({headless:true});
async function page(viewport={width:1280,height:800}){const ctx=await b.newContext({viewport,hasTouch:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});return {ctx,p,errs};}
// random celtic
{
 const {ctx,p,errs}=await page(); await p.goto('http://127.0.0.1:5180/?hold=1',{waitUntil:'networkidle'}); await p.waitForTimeout(800); await p.evaluate(()=>window.__ARCANA__.beginInquiry()); await p.waitForTimeout(200); await p.selectOption('#spreadSelect','celtic'); await p.evaluate(()=>window.__ARCANA__.sealQuestion('')); await p.waitForTimeout(6000); await p.evaluate(()=>window.__ARCANA__.table?.skipAuto?.()); await p.waitForTimeout(3500); const st=await p.evaluate(()=>({state:window.__ARCANA__.state(),cards:document.querySelectorAll('.spread-card').length,flipped:document.querySelectorAll('.spread-card.flipped').length,sw:document.documentElement.scrollWidth,iw:innerWidth,font:document.fonts.check('16px "Noto Serif SC"')})); await p.screenshot({path:'docs/assets/m2/webkit-celtic.png'}); R.randomCeltic={...st,errors:errs}; await ctx.close();
}
// mobile year
{
 const {ctx,p,errs}=await page({width:390,height:844}); await p.goto('http://127.0.0.1:5180/?hold=1',{waitUntil:'networkidle'}); await p.waitForTimeout(700); await p.evaluate(()=>window.__ARCANA__.beginInquiry()); await p.waitForTimeout(180); await p.selectOption('#spreadSelect','year'); await p.evaluate(()=>window.__ARCANA__.sealQuestion('')); await p.waitForTimeout(6000); await p.evaluate(()=>window.__ARCANA__.table?.skipAuto?.()); await p.waitForTimeout(3500); const st=await p.evaluate(()=>({state:window.__ARCANA__.state(),cards:document.querySelectorAll('.spread-card').length,flipped:document.querySelectorAll('.spread-card.flipped').length,sw:document.documentElement.scrollWidth,iw:innerWidth})); await p.screenshot({path:'docs/assets/m2/webkit-year-mobile.png'}); R.mobileYear={...st,errors:errs}; await ctx.close();
}
// lab
{
 const {ctx,p,errs}=await page(); await p.goto('http://127.0.0.1:5180/lab/spreads/',{waitUntil:'networkidle'}); await p.waitForTimeout(600); R.lab={cards:await p.locator('.spread-card-lab').count(),title:await p.title(),errors:errs}; await ctx.close();
}
await b.close(); fs.writeFileSync('reports/m2-webkit.json',JSON.stringify(R,null,2)); console.log(JSON.stringify(R,null,2));
