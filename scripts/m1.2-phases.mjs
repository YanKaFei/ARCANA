import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const OUT='docs/assets/m1.2'; fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:900}});
const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://127.0.0.1:5180/?hold=1',{waitUntil:'networkidle2'}); await sleep(900); await p.evaluate(()=>window.__ARCANA__.beginInquiry()); await sleep(220); await p.evaluate(()=>{document.querySelector('input[name=spread][value=three]').checked=true;window.__ARCANA__.sealQuestion('')});
await sleep(1000); await p.screenshot({path:`${OUT}/03-auto-opening.png`});
const seen=new Set();
for(let i=0;i<80;i++){
 const info=await p.evaluate(()=>({phase:document.querySelector('#autoPhase')?.innerText.replace(/\s+/g,' '),state:window.__ARCANA__.state(),cards:document.querySelectorAll('.spread-card').length,flipped:document.querySelectorAll('.spread-card.flipped').length}));
 for(const [token,file] of [['II','04-auto-deconstruct'],['III','05-auto-aggregate'],['IV','06-auto-manifest'],['V','07-auto-gaze']]){
  if(info.phase.includes(token)&&!seen.has(token)){seen.add(token);await p.screenshot({path:`${OUT}/${file}.png`});}
 }
 if(info.phase.includes('V')&&info.cards===3&&info.flipped===3){await p.screenshot({path:`${OUT}/08-random-final.png`});break;}
 await sleep(250);
}
console.log('seen',[...seen],'state',await p.evaluate(()=>window.__ARCANA__.state()),'errs',errs); await b.close(); process.exit(0);
