import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const shots='docs/assets/screenshots'; fs.mkdirSync(shots,{recursive:true});
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser=await puppeteer.launch({headless:'new',executablePath:chrome,args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:900,deviceScaleFactor:1}});
const page=await browser.newPage();
const errors=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,2200));
await page.screenshot({path:`${shots}/01-limnen-sealed.png`});
await page.click('#sealAction'); await new Promise(r=>setTimeout(r,1100)); await page.screenshot({path:`${shots}/02-opening.png`});
await new Promise(r=>setTimeout(r,2500)); await page.screenshot({path:`${shots}/03-cards-face-down.png`});
await page.click('#revealBtn'); await new Promise(r=>setTimeout(r,2600)); await page.screenshot({path:`${shots}/04-revealed.png`});
await page.mouse.move(720,380); await new Promise(r=>setTimeout(r,700)); await page.screenshot({path:`${shots}/05-hover.png`});
// mobile
const mp=await browser.newPage(); await mp.setViewport({width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true});
await mp.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,2000)); await mp.screenshot({path:`${shots}/06-mobile-sealed.png`});
await mp.tap('#sealAction'); await new Promise(r=>setTimeout(r,3300)); await mp.tap('#revealBtn'); await new Promise(r=>setTimeout(r,2600)); await mp.screenshot({path:`${shots}/07-mobile-revealed.png`});
// oracle
const op=await browser.newPage(); await op.setViewport({width:1440,height:1000,deviceScaleFactor:1});
await op.goto('http://127.0.0.1:5180/oracle.html?demo=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,700)); await op.screenshot({path:`${shots}/08-oracle-full.png`,fullPage:true});
// atlas
const ap=await browser.newPage(); await ap.setViewport({width:1440,height:1000,deviceScaleFactor:1});
await ap.goto('http://127.0.0.1:5180/atlas.html',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,800)); await ap.screenshot({path:`${shots}/09-atlas-full.png`,fullPage:true});
// directions
const dp=await browser.newPage(); await dp.setViewport({width:1440,height:1000,deviceScaleFactor:1});
await dp.goto('http://127.0.0.1:5180/directions/',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,500)); await dp.screenshot({path:`${shots}/10-directions-index.png`,fullPage:true});
await dp.goto('http://127.0.0.1:5180/directions/emblema.html',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,300)); await dp.screenshot({path:`${shots}/11-direction-emblema.png`,fullPage:true});
await dp.goto('http://127.0.0.1:5180/directions/sublunar.html',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,300)); await dp.screenshot({path:`${shots}/12-direction-sublunar.png`,fullPage:true});
const sizes=Object.fromEntries(fs.readdirSync(shots).map(f=>[f,fs.statSync(`${shots}/${f}`).size]));
console.log(JSON.stringify({sizes,errors},null,2)); await browser.close(); process.exit(errors.length?1:0);
