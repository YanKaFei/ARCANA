import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox'],defaultViewport:{width:1280,height:900}});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});const w=ms=>new Promise(r=>setTimeout(r,ms));
await p.goto('http://127.0.0.1:5180/?specimen=1',{waitUntil:'networkidle2'});await w(1500);
await p.focus('#sealAction');await p.keyboard.press('Enter');await w(500);
const inquiry=await p.evaluate(()=>({state:window.__ARCANA__.state().ritual,focus:document.activeElement?.id}));
await p.focus('#noQuestion');await p.keyboard.press('Enter');await w(500);
const sealed=await p.evaluate(()=>({state:window.__ARCANA__.state().ritual,fallback:!document.querySelector('#breakSealFallback').hidden,focus:document.activeElement?.id}));
await p.focus('#breakSealFallback');await p.keyboard.press('Enter');await p.waitForFunction(()=>window.__ARCANA__.table,{timeout:12000}).catch(()=>{});await w(900);
const shuffle=await p.evaluate(()=>({phase:window.__ARCANA__.table?.phase,focus:document.activeElement?.id}));
await p.focus('#packetB');for(let i=0;i<4;i++)await p.keyboard.press('ArrowLeft');await p.keyboard.press('Enter');await w(1300);
const cut=await p.evaluate(()=>({phase:window.__ARCANA__.table?.phase,focus:document.activeElement?.id}));
await p.focus('#cutStack');for(let i=0;i<6;i++)await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');await w(1300);
const spread=await p.evaluate(()=>({phase:window.__ARCANA__.table?.phase,frieze:document.querySelectorAll('.frieze-card').length,focus:document.activeElement?.className,ritual:window.__ARCANA__.state().ritual})); console.log('SPREAD',spread); await p.waitForSelector('.frieze-card',{timeout:5000});
for(let i=0;i<3;i++){await p.focus('.frieze-card:not([disabled])');await p.keyboard.press('Enter');await w(1200);}
const countdown=await p.evaluate(()=>({phase:window.__ARCANA__.table?.phase,shown:!document.querySelector('#manualCountdown')?.hidden,focus:document.activeElement?.id,picked:window.__ARCANA__.table?.picked.length}));
// Tab trap: skip -> abort -> back to skip
await p.keyboard.press('Tab');const tab1=await p.evaluate(()=>document.activeElement?.id);await p.keyboard.press('Tab');const tab2=await p.evaluate(()=>document.activeElement?.id);
await p.focus('#countdownSkip');await p.keyboard.press('Enter');await w(500);
const revealed=await p.evaluate(()=>({phase:window.__ARCANA__.table?.phase,flipped:document.querySelectorAll('.spread-card.flipped').length,enter:!document.querySelector('#enterReadingBtn').hidden,focus:document.activeElement?.id}));
await p.focus('#enterReadingBtn');await p.keyboard.press('Enter');await p.waitForNavigation({waitUntil:'domcontentloaded',timeout:8000}).catch(()=>{});await w(900);
const reading=await p.evaluate(()=>({url:location.href,cards:document.querySelectorAll('#drawStrip .draw-card').length,rail:!!document.querySelector('.reading-rail'),focus:document.activeElement?.tagName}));
const out={inquiry,sealed,shuffle,cut,spread,countdown,tabTrap:[tab1,tab2],revealed,reading,errors:errs,pass:inquiry.state==='QUESTION'&&sealed.state==='SEALED'&&shuffle.phase==='shuffle'&&cut.phase==='cut'&&spread.phase==='spread'&&countdown.phase==='countdown'&&countdown.picked===3&&revealed.flipped===3&&revealed.enter&&reading.cards===3&&errs.length===0};fs.writeFileSync('reports/m42-keyboard.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2));await b.close();process.exit(out.pass?0:1);
