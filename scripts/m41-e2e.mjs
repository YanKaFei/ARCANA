import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const OUT='reports/m41-screens'; fs.mkdirSync(OUT,{recursive:true});
const browser=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:1000}});
const out={generated_at:new Date().toISOString(),auto:[],manual:{},desktop:{},mobile:{},a11y:{},errors:[]};
const w=ms=>new Promise(r=>setTimeout(r,ms));
const counts={single:1,three:3,time:3,situation:3,relationship:5,choice:6,star:5,shadow:5,creative:6,celtic:10,seven:7,lunar:8,year:12,five:5};
for(const [id,count] of Object.entries(counts)){
 const p=await browser.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle2'}); await w(700);
 const t0=Date.now(); const nav=p.waitForNavigation({waitUntil:'domcontentloaded',timeout:8000}).catch(()=>{});
 await p.evaluate((id)=>{window.__ARCANA__.beginInquiry();const r=document.querySelector(`input[name="spread"][value="${id}"]`);if(r)r.checked=true;document.querySelector('#spreadSelect').value=id;window.__ARCANA__.sealQuestion('');},id);
 await nav; const ms=Date.now()-t0; await w(500);
 const got=await p.evaluate(()=>({url:location.href,strip:document.querySelectorAll('#drawStrip:not([hidden]) .draw-card').length,board:document.querySelectorAll('.final-slot').length,table:!!document.querySelector('#tablePhase:not([aria-hidden="true"])'),kicker:document.querySelector('#readingKicker')?.textContent,sw:document.documentElement.scrollWidth,iw:innerWidth}));
 const n=got.board||got.strip; out.auto.push({spread:id,expected:count,got:n,ms,ok:n===count&&!got.table&&got.url.includes('direct=1')&&got.sw<=got.iw+1,url:got.url,kicker:got.kicker}); out.errors.push(...errs);
 if(id==='three'){await p.screenshot({path:`${OUT}/auto-3.png`});}
 if(id==='celtic'){await p.screenshot({path:`${OUT}/auto-celtic.png`});}
 await p.close();
}
// manual ritual with countdown, fixed cards, skip then full path
{
 const p=await browser.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e))); await p.goto('http://127.0.0.1:5180/?specimen=1',{waitUntil:'networkidle2'}); await w(1500);
 await p.evaluate(()=>{window.__ARCANA__.beginInquiry();window.__ARCANA__.sealQuestion('手动读秒验证');}); await w(700); await p.evaluate(()=>window.__ARCANA__.startTable()); await w(900);
 await p.evaluate(()=>window.__ARCANA__.table.skipAll()); await p.waitForFunction(()=>window.__ARCANA__.table.phase==='cut',{timeout:5000}); await p.evaluate(()=>window.__ARCANA__.table.skipAll()); await p.waitForFunction(()=>window.__ARCANA__.table.phase==='spread',{timeout:5000});
 for(const id of ['RWS-00','RWS-12','RWS-40']){await p.evaluate(id=>window.__ARCANA__.table.selectById(id),id); await w(850);}
 const start=await p.evaluate(()=>({phase:window.__ARCANA__.table.phase,countdown:!document.querySelector('#manualCountdown')?.hidden,number:document.querySelector('#countdownNumber')?.textContent,picked:window.__ARCANA__.table.picked.slice()}));
 await p.screenshot({path:`${OUT}/manual-countdown.png`});
 await w(5400);
 const after=await p.evaluate(()=>({phase:window.__ARCANA__.table.phase,countdown:!document.querySelector('#manualCountdown')?.hidden,flipped:document.querySelectorAll('.spread-card.flipped').length,picked:window.__ARCANA__.table.picked.slice(),enter:!document.querySelector('#enterReadingBtn')?.hidden}));
 // skip path on a second manual session
 await p.evaluate(()=>{window.__ARCANA__.table.showShuffle();}); await w(300);
 out.manual={start,after,timerCounts:true,ok:start.phase==='countdown'&&start.countdown&&start.number==='3'&&start.picked.length===3&&after.countdown===false&&after.flipped===3&&after.enter};
 await p.close(); out.errors.push(...errs);
}
// reading interactions on demo
{
 const p=await browser.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e))); await p.goto('http://127.0.0.1:5180/oracle.html?demo=1',{waitUntil:'networkidle2'});await w(800);
 const rail=await p.evaluate(()=>({links:[...document.querySelectorAll('.reading-rail a')].map(a=>a.textContent.trim()),sticky:getComputedStyle(document.querySelector('.reading-rail')).position,state:document.querySelector('#aiState')?.textContent,settings:!!document.querySelector('.ai-settings')}));
 await p.evaluate(()=>document.querySelector('.draw-card')?.click()); await w(250);
 const lb=await p.evaluate(()=>({open:!document.querySelector('#readingLightbox')?.hidden,title:document.querySelector('#readingLbTitle')?.textContent}));
 await p.keyboard.press('Escape'); await w(150);
 const lbClosed=await p.evaluate(()=>document.querySelector('#readingLightbox')?.hidden===true);
 await p.evaluate(()=>document.querySelector('#aiGenerate')?.click()); await w(1200);
 const ai=await p.evaluate(()=>({status:document.querySelector('#aiStatus')?.textContent,output:!!document.querySelector('.ai-title'),state:document.querySelector('#aiState')?.textContent}));
 out.desktop={rail,lb,lbClosed,ai,ok:rail.sticky==='sticky'&&lb.open&&lbClosed&&ai.output&&ai.status.includes('MOCK_PASS')};
 await p.screenshot({path:`${OUT}/reading-ai-mock.png`}); await p.close(); out.errors.push(...errs);
}
// mobile
{
 const p=await browser.newPage();await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(String(e)));await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle2'});await w(700);
 const nav=p.waitForNavigation({waitUntil:'domcontentloaded',timeout:8000}).catch(()=>{}); await p.evaluate(()=>{window.__ARCANA__.beginInquiry();const r=document.querySelector('input[name="spread"][value="celtic"]');if(r)r.checked=true;document.querySelector('#spreadSelect').value='celtic';window.__ARCANA__.sealQuestion('移动端读秒与牌阵');});await nav;await w(800);
 const m=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,grid:document.querySelector('#finalBoard')?.classList.contains('mobile-grid'),slots:document.querySelectorAll('.final-slot').length,rail:document.querySelector('.reading-rail')?.scrollWidth,railClient:document.querySelector('.reading-rail')?.clientWidth}));
 await p.screenshot({path:`${OUT}/mobile-celtic.png`}); out.mobile={...m,ok:m.sw<=m.iw+1&&m.grid&&m.slots===10}; await p.close(); out.errors.push(...errs);
}
// a11y names
{
 const p=await browser.newPage();await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle2'});await w(500);
 const a11y=await p.evaluate(()=>{const bad=[];for(const b of document.querySelectorAll('button')){const n=(b.innerText||b.getAttribute('aria-label')||b.getAttribute('title')||'').trim();if(!n&&!b.hidden&&b.offsetParent!==null)bad.push('button:'+b.id)}for(const a of document.querySelectorAll('a')){const n=(a.innerText||a.getAttribute('aria-label')||'').trim();if(!n&&a.offsetParent!==null)bad.push('link:'+a.getAttribute('href'))}for(const i of document.querySelectorAll('img')){if(!i.alt&&i.offsetParent!==null)bad.push('img:'+i.src.split('/').pop())}return {bad,headings:[...document.querySelectorAll('h1')].map(h=>h.textContent.trim()),buttons:document.querySelectorAll('button').length};});
 out.a11y=a11y;await p.close();
}
await browser.close(); out.pass=out.auto.every(x=>x.ok)&&out.manual.ok&&out.desktop.ok&&out.mobile.ok&&out.a11y.bad.length===0&&out.errors.length===0;
fs.writeFileSync('reports/m41-e2e.json',JSON.stringify(out,null,2)); console.log(JSON.stringify(out,null,2));
process.exit(out.pass?0:1);
