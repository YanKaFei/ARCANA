import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const OUT='reports/m42-screens'; fs.mkdirSync(OUT,{recursive:true});
const browser=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:1000}});
const w=ms=>new Promise(r=>setTimeout(r,ms)); const out={generated_at:new Date().toISOString(),auto:[],dual:{},details:{},errors:[]};
const counts={single:1,three:3,time:3,situation:3,relationship:5,choice:6,star:5,shadow:5,creative:6,celtic:10,seven:7,lunar:8,year:12,five:5};
for(const [id,count] of Object.entries(counts)){
 const p=await browser.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));await p.goto('http://127.0.0.1:5180/?fast=1',{waitUntil:'networkidle2'});await w(550);
 const nav=p.waitForNavigation({waitUntil:'domcontentloaded',timeout:22000}).catch(()=>{}); const t0=Date.now();
 await p.evaluate(id=>{window.__ARCANA__.beginInquiry();const r=document.querySelector(`input[name="spread"][value="${id}"]`);if(r)r.checked=true;document.querySelector('#spreadSelect').value=id;window.__ARCANA__.sealQuestion('');},id);
 await nav;const ms=Date.now()-t0;await w(450);
 const got=await p.evaluate(()=>({board:document.querySelectorAll('.final-slot').length,list:document.querySelectorAll('.reading-list-item').length,strip:document.querySelectorAll('#drawStrip:not([hidden]) .draw-card').length,mode:document.querySelector('#readingMode')?.textContent,table:document.querySelector('#tablePhase')?.getAttribute('aria-hidden'),sw:document.documentElement.scrollWidth,iw:innerWidth}));
 out.auto.push({spread:id,expected:count,got:got.board||got.strip,ms,ok:(got.board||got.strip)===count&&got.sw<=got.iw+1,hasSnapshot:/7c4fc15/i.test(got.mode||'')});out.errors.push(...errs);await p.close();
}
// desktop + mobile dual view
{
 const p=await browser.newPage();await p.setViewport({width:390,height:1000,isMobile:true,hasTouch:true,deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(String(e)));await p.goto('http://127.0.0.1:5180/?fast=1',{waitUntil:'networkidle2'});await w(650);
 const dualNav=p.waitForNavigation({waitUntil:'domcontentloaded',timeout:22000}).catch(()=>{}); await p.evaluate(()=>{window.__ARCANA__.beginInquiry();document.querySelector('input[name="spread"][value="celtic"]').checked=true;document.querySelector('#spreadSelect').value='celtic';window.__ARCANA__.sealQuestion('双视图测试');});await dualNav;await p.waitForFunction(()=>!!document.querySelector('#spreadViewTools:not([hidden])'),{timeout:10000}).catch(()=>{});await w(500);
 const list=await p.evaluate(()=>({list:!document.querySelector('#readingList')?.hidden,items:document.querySelectorAll('.reading-list-item').length,board:!document.querySelector('#boardViewport')?.hidden,sw:document.documentElement.scrollWidth,iw:innerWidth,ids:[...document.querySelectorAll('.reading-list-item')].map(x=>x.dataset.cardId)}));
 await p.screenshot({path:'docs/assets/m4.2/mobile-list.png',fullPage:false});
 await p.evaluate(()=>document.querySelector('[data-view="board"]').click());await w(350);
 const full=await p.evaluate(()=>({board:!document.querySelector('#boardViewport')?.hidden,list:!document.querySelector('#readingList')?.hidden,slots:document.querySelectorAll('.final-slot').length,scrollWidth:document.querySelector('#boardViewport')?.scrollWidth,clientWidth:document.querySelector('#boardViewport')?.clientWidth,scrollLeft:document.querySelector('#boardViewport')?.scrollLeft,doc:document.documentElement.scrollWidth,ids:[...document.querySelectorAll('.final-slot')].map(x=>x.dataset.cardId)}));
 await p.screenshot({path:'docs/assets/m4.2/mobile-full-board.png',fullPage:false});
 await p.evaluate(()=>document.querySelector('[data-view="list"]').click());await w(250);
 const back=await p.evaluate(()=>({list:!document.querySelector('#readingList')?.hidden,items:document.querySelectorAll('.reading-list-item').length,ids:[...document.querySelectorAll('.reading-list-item')].map(x=>x.dataset.cardId)}));
 out.dual={list,full,back,ok:list.items===10&&list.ids.join()===full.ids.join()&&full.slots===10&&full.doc<=390+1&&back.ids.join()===list.ids.join()};
 // refresh and back
 const before=await p.evaluate(()=>[...document.querySelectorAll('.reading-list-item h3')].map(x=>x.textContent));await p.reload({waitUntil:'networkidle2'});await w(800);const after=await p.evaluate(()=>[...document.querySelectorAll('.reading-list-item h3')].map(x=>x.textContent));out.details.refresh={ok:JSON.stringify(before)===JSON.stringify(after),before,after};
 await p.goBack({waitUntil:'networkidle2'}).catch(()=>{});await w(400);out.details.back={url:p.url(),ok:new URL(p.url()).pathname==='/'};
 out.errors.push(...errs);await p.close();
}
// production model gating
{
 const p=await browser.newPage();await p.goto('http://127.0.0.1:5195/oracle.html?demo=1',{waitUntil:'networkidle2'});await w(600);out.details.production=await p.evaluate(()=>({state:document.querySelector('#aiState')?.textContent,mock:[...document.querySelectorAll('#aiProvider option')].some(o=>o.value==='mock'),labs:(()=>{const a=document.createElement('a');return a.href='/lab/acceptance/'})()}));await p.close();
}
// touch target scan
{
 const p=await browser.newPage();await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await p.goto('http://127.0.0.1:5180/oracle.html?demo=1',{waitUntil:'networkidle2'});await w(500);out.details.touch=await p.evaluate(()=>{const small=[...document.querySelectorAll('button,a')].filter(e=>e.offsetParent!==null&&e.getBoundingClientRect().height<36).map(e=>({t:(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,20),h:Math.round(e.getBoundingClientRect().height)}));return {small:small.slice(0,20),count:small.length}});await p.close();
}
await browser.close();out.pass=out.auto.every(x=>x.ok&&x.hasSnapshot)&&out.dual.ok&&out.details.refresh.ok&&out.details.back.ok&&out.details.production.state==='尚未配置'&&!out.details.production.mock&&out.errors.length===0;
fs.writeFileSync('reports/m42-e2e.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2));process.exit(out.pass?0:1);
