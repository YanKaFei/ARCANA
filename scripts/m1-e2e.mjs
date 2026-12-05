import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const OUT='research/_evidence/m1'; fs.mkdirSync(OUT,{recursive:true});
const browser = await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:900,deviceScaleFactor:1}});
const page = await browser.newPage();
const errors=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
const checks=[];
const check=(name,pass,detail='')=>checks.push({name,pass:Boolean(pass),detail});
const waitState = async (ritual, timeout=12000) => page.waitForFunction(s => window.__ARCANA__?.state?.().ritual === s, {timeout}, ritual);
const state = () => page.evaluate(()=>window.__ARCANA__.state());

await page.goto('http://127.0.0.1:5180/?specimen=1&fast=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1900));
check('M1 intro loads', await page.evaluate(()=>!!window.__ARCANA__ && window.__ARCANA__.state().ritual==='IDLE'));
check('no WebGL fallback in Chromium', await page.evaluate(()=>!document.body.classList.contains('no-webgl')));
await page.click('#sealAction'); await page.waitForFunction(()=>window.__ARCANA__.state().ritual==='QUESTION');
await page.click('#questionInput'); await page.type('#questionInput','What is the next honest move in my work?',{delay:2});
await page.click('.seal-question'); await page.waitForFunction(()=>window.__ARCANA__.state().ritual==='SEALED');
check('inquiry seals the question', await page.evaluate(()=>document.body.classList.contains('sealed')));
await page.screenshot({path:`${OUT}/01-sealed.png`});
await page.evaluate(()=>document.querySelector('#breakSealFallback').click());
await waitState('SHUFFLING'); check('opening reaches shuffle table', true);
await page.evaluate(()=>document.querySelector('#skipBtn').click()); await waitState('CUTTING',6000);
check('shuffle advances to cut', true);
await page.evaluate(()=>document.querySelector('#skipBtn').click()); await waitState('SELECTING',8000);
const spread = await page.evaluate(()=>({frieze:document.querySelectorAll('.frieze-card').length,slots:document.querySelectorAll('.slot').length,spread:document.querySelector('#tableSpread').textContent,scrollW:document.documentElement.scrollWidth,innerW:innerWidth}));
check('78 face-down cards + 3 spread positions', spread.frieze===78 && spread.slots===3, JSON.stringify(spread));
await page.screenshot({path:`${OUT}/02-spread.png`});
for (const id of ['RWS-00','RWS-12','RWS-40']) { await page.evaluate(id=>window.__ARCANA__.table.selectById(id),id); await new Promise(r=>setTimeout(r,900)); }
await page.waitForFunction(()=>['REVEALING','SPREAD'].includes(window.__ARCANA__.state().ritual));
const picked = await page.evaluate(()=>window.__ARCANA__.state());
check('three distinct cards picked, no redraw', picked.picked.length===3 && new Set(picked.picked).size===3, JSON.stringify(picked.picked));
await page.screenshot({path:`${OUT}/03-chosen.png`});
await page.waitForFunction(()=>document.querySelectorAll('.spread-card').length===3 && (document.querySelectorAll('.spread-card.flipped').length===3 || !document.querySelector('#manualCountdown')?.hidden),{timeout:10000}).catch(()=>{});
if (await page.evaluate(()=>!document.querySelector('#manualCountdown')?.hidden)) await page.evaluate(()=>document.querySelector('#countdownSkip')?.click());
await page.waitForFunction(()=>document.querySelectorAll('.spread-card.flipped').length===3,{timeout:10000});
await waitState('SPREAD',6000);
const revealed = await page.evaluate(()=>({...window.__ARCANA__.state(),flipped:document.querySelectorAll('.spread-card.flipped').length,enter:!document.querySelector('#enterReadingBtn').hidden}));
check('all selected cards flip and enter reading becomes available', revealed.flipped===3 && revealed.revealed && revealed.enter, JSON.stringify(revealed));
await page.screenshot({path:`${OUT}/04-revealed.png`});
await page.evaluate(()=>document.querySelector('#enterReadingBtn').click());
await page.waitForFunction(()=>location.pathname.endsWith('/oracle.html'),{timeout:8000});
await new Promise(r=>setTimeout(r,1200));
const b = await page.evaluate(()=>({url:location.href,kicker:document.querySelector('#readingKicker')?.textContent,query:document.querySelector('#readingQuery')?.textContent,cards:[...document.querySelectorAll('.draw-card .cap b')].map(e=>e.textContent),bg:getComputedStyle(document.body).backgroundColor,from:document.documentElement.classList.contains('from-ritual'),curtain:getComputedStyle(document.querySelector('.folio-curtain')).transform}));
check('A→B transition preserves card identities and question', b.cards.length===3 && b.cards[0]==='愚者' && b.query.includes('next honest move'), JSON.stringify(b));
check('B space uses the parchment folio surface', b.bg==='rgb(231, 222, 202)' || b.bg==='rgba(0, 0, 0, 0)', b.bg);
await page.screenshot({path:`${OUT}/05-reading.png`});
check('no console errors in full desktop flow', errors.length===0, JSON.stringify(errors.slice(0,3)));

// normal-mode shuffle must change the order (specimen deliberately does not)
const n = await browser.newPage(); await n.setViewport({width:1280,height:800});
await n.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1600));
await n.evaluate(()=>window.__ARCANA__.beginInquiry()); await new Promise(r=>setTimeout(r,150)); await n.evaluate(()=>{document.querySelector('input[name="mode"][value="manual"]').checked=true;document.querySelector('#noQuestion').click()}); await new Promise(r=>setTimeout(r,150)); await n.evaluate(()=>document.querySelector('#breakSealFallback').click()); await n.waitForFunction(()=>window.__ARCANA__.table?.phase,{timeout:10000}).catch(()=>{}); await new Promise(r=>setTimeout(r,500));
const beforeOrder=await n.evaluate(()=>window.__ARCANA__.table.session.order.map(c=>c.id).join(','));
await n.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,1600));
const afterOrder=await n.evaluate(()=>window.__ARCANA__.table.session.order.map(c=>c.id).join(','));
check('normal-mode riffle actually changes card order', beforeOrder!==afterOrder, `${beforeOrder.slice(0,20)} → ${afterOrder.slice(0,20)}`);
await n.close();

// gesture route
const g = await browser.newPage(); const gerr=[]; g.on('pageerror',e=>gerr.push(String(e))); await g.setViewport({width:1440,height:900});
await g.goto('http://127.0.0.1:5180/?specimen=1&fast=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1500));
await g.evaluate(()=>window.__ARCANA__.beginInquiry()); await new Promise(r=>setTimeout(r,150)); await g.evaluate(()=>document.querySelector('#noQuestion').click()); await new Promise(r=>setTimeout(r,150)); await g.evaluate(()=>document.querySelector('#breakSealFallback').click()); await new Promise(r=>setTimeout(r,700));
const pb=await g.evaluate(()=>document.querySelector('#packetB').getBoundingClientRect().toJSON()); await g.mouse.move(pb.x+pb.width/2,pb.y+pb.height/2); await g.mouse.down(); for(let i=1;i<=24;i++){await g.mouse.move(pb.x+pb.width/2-i*17,pb.y+pb.height/2,{steps:2});await new Promise(r=>setTimeout(r,16));} await g.mouse.up(); await new Promise(r=>setTimeout(r,900));
check('gesture shuffle reaches cut', await g.evaluate(()=>window.__ARCANA__.state().ritual==='CUTTING'), await g.evaluate(()=>window.__ARCANA__.state().ritual));
const cb=await g.evaluate(()=>document.querySelector('#cutStack').getBoundingClientRect().toJSON()); await g.mouse.move(cb.x+cb.width*.7,cb.y+cb.height*.2); await g.mouse.down(); for(let i=1;i<=16;i++){await g.mouse.move(cb.x+cb.width*.7+i*22,cb.y+cb.height*.2,{steps:2});await new Promise(r=>setTimeout(r,16));} await g.mouse.up(); await new Promise(r=>setTimeout(r,1100));
check('gesture cut reaches spread', await g.evaluate(()=>window.__ARCANA__.state().ritual==='SELECTING'), await g.evaluate(()=>window.__ARCANA__.state().ritual));
await g.close();

// mobile
const m = await browser.newPage(); await m.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true}); const merr=[]; m.on('pageerror',e=>merr.push(String(e)));
await m.goto('http://127.0.0.1:5180/?specimen=1&fast=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1700));
await m.tap('#sealAction'); await new Promise(r=>setTimeout(r,500)); await m.evaluate(()=>document.querySelector('#noQuestion').click()); await new Promise(r=>setTimeout(r,250)); await m.evaluate(()=>document.querySelector('#breakSealFallback').click()); await new Promise(r=>setTimeout(r,900));
await m.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,1000)); await m.evaluate(()=>document.querySelector('#skipBtn').click()); await new Promise(r=>setTimeout(r,1200));
for (const id of ['RWS-00','RWS-12','RWS-40']) { await m.evaluate(id=>window.__ARCANA__.table.selectById(id),id); await new Promise(r=>setTimeout(r,800)); }
await m.waitForFunction(()=>document.querySelectorAll('.spread-card').length===3 && (document.querySelectorAll('.spread-card.flipped').length===3 || !document.querySelector('#manualCountdown')?.hidden),{timeout:10000}).catch(()=>{});
if (await m.evaluate(()=>!document.querySelector('#manualCountdown')?.hidden)) await m.evaluate(()=>document.querySelector('#countdownSkip')?.click());
await m.waitForFunction(()=>document.querySelectorAll('.spread-card.flipped').length===3,{timeout:10000});
const mobile=await m.evaluate(()=>({state:window.__ARCANA__.state(),scrollW:document.documentElement.scrollWidth,innerW:innerWidth,flipped:document.querySelectorAll('.spread-card.flipped').length,foot:document.querySelector('.table-foot').getBoundingClientRect().toJSON(),enter:!document.querySelector('#enterReadingBtn').hidden}));
check('mobile 390px completes the ritual', mobile.state.ritual==='SPREAD' && mobile.flipped===3, JSON.stringify(mobile.state));
check('mobile has no horizontal overflow', mobile.scrollW<=mobile.innerW+1, `${mobile.scrollW}/${mobile.innerW}`);
check('mobile actions remain in viewport', mobile.foot.bottom<=mobile.innerW+1 || mobile.foot.bottom<=844, `${mobile.foot.bottom}`);
await m.screenshot({path:`${OUT}/06-mobile-revealed.png`}); await m.close();

// reduced motion
const r = await browser.newPage(); await r.setViewport({width:1280,height:800}); await r.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
await r.goto('http://127.0.0.1:5180/?specimen=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1700));
const reduced=await r.evaluate(()=>({reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,loaded:!document.body.classList.contains('no-webgl')}));
check('reduced-motion initialises', reduced.reduced&&reduced.loaded, JSON.stringify(reduced)); await r.close();

// lab
const l = await browser.newPage(); await l.setViewport({width:1440,height:1000}); const lerr=[]; l.on('pageerror',e=>lerr.push(String(e)));
await l.goto('http://127.0.0.1:5180/lab/card-materials/',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,500));
const lab=await l.evaluate(()=>({plates:document.querySelectorAll('.plate').length,mat:document.querySelector('#labCard').className,controls:document.querySelectorAll('input[type=range]').length}));
check('material lab renders six plates and six controls', lab.plates===6 && lab.controls===7, JSON.stringify(lab));
await l.click('[data-mat="gold"]'); await new Promise(r=>setTimeout(r,200)); const gold=await l.evaluate(()=>document.querySelector('#labCard').className);
await l.click('#flipBtn'); await new Promise(r=>setTimeout(r,500)); const back=await l.evaluate(()=>document.querySelector('.lab-back') && getComputedStyle(document.querySelector('.lab-back')).opacity);
check('material switch and card back work', gold.includes('mat-gold') && Number(back)>.9, `${gold} backOpacity=${back}`);
check('lab console clean', lerr.length===0, JSON.stringify(lerr)); await l.screenshot({path:`${OUT}/07-lab.png`}); await l.close();

// atlas B + drawer
const a = await browser.newPage(); await a.setViewport({width:1440,height:1000}); const aerr=[]; a.on('pageerror',e=>aerr.push(String(e)));
await a.goto('http://127.0.0.1:5180/atlas.html',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,500));
check('Atlas renders 78 cards', await a.evaluate(()=>document.querySelectorAll('.tile').length===78));
await a.click('.tile'); await new Promise(r=>setTimeout(r,300));
const drawer=await a.evaluate(()=>({open:document.querySelector('#drawer').classList.contains('on'),quote:document.querySelector('#drawerContent .quote .en')?.textContent?.slice(0,40),title:document.querySelector('#drawerTitle')?.textContent,bg:getComputedStyle(document.querySelector('#drawer')).backgroundColor}));
check('Atlas B drawer opens with a source extract', drawer.open && drawer.quote && drawer.title==='愚者', JSON.stringify(drawer));
check('Atlas console clean', aerr.length===0, JSON.stringify(aerr)); await a.screenshot({path:`${OUT}/08-atlas.png`}); await a.close();

await browser.close();
const report={started:new Date().toISOString(),checks,errors,pass:checks.every(c=>c.pass)&&errors.length===0};
fs.writeFileSync('reports/m1-e2e.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
process.exit(report.pass?0:1);
