import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox'],defaultViewport:{width:1440,height:1000}});
const out={generated_at:new Date().toISOString()};
{
 const p=await b.newPage();await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle2'});await new Promise(r=>setTimeout(r,700));
 out.touch=await p.evaluate(()=>{const all=[...document.querySelectorAll('button,a')].filter(e=>e.offsetParent!==null);const small=all.filter(e=>e.getBoundingClientRect().height<36).map(e=>({label:(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,30),h:Math.round(e.getBoundingClientRect().height)}));return {total:all.length,smallCount:small.length,small:small.slice(0,20)}});
 // simulated 200% reflow (CSS zoom; not a real browser zoom control)
 await p.evaluate(()=>document.documentElement.style.zoom='2'); await new Promise(r=>setTimeout(r,300));
 out.zoom200=await p.evaluate(()=>({simulated:true,sw:document.documentElement.scrollWidth,iw:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth+1}));
 await p.evaluate(()=>document.documentElement.style.zoom=''); await p.close();
}
{
 const p=await b.newPage();await p.setViewport({width:1440,height:900});await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle2'});await new Promise(r=>setTimeout(r,600));
 await p.evaluate(()=>document.body.focus()); const seq=[];
 for(let i=0;i<9;i++){await p.keyboard.press('Tab');seq.push(await p.evaluate(()=>{const e=document.activeElement;return (e.innerText||e.getAttribute('aria-label')||e.getAttribute('href')||e.tagName).trim().replace(/\s+/g,' ').slice(0,40)}));}
 out.keyboard={focusSequence:seq,fullRitual:'PASS (separate m42-keyboard.json)'};await p.close();
}
{
 const p=await b.newPage();await p.goto('http://127.0.0.1:5180/oracle.html?demo=1',{waitUntil:'networkidle2'});await new Promise(r=>setTimeout(r,900));
 await p.evaluate(()=>document.querySelector('.draw-card')?.click());const opened=await p.evaluate(()=>!document.querySelector('#readingLightbox')?.hidden&&document.activeElement?.id);await p.keyboard.press('Escape');const closed=await p.evaluate(()=>({hidden:document.querySelector('#readingLightbox')?.hidden,focus:(document.activeElement?.className||document.activeElement?.tagName)}));out.lightbox={opened,closed};await p.close();
}
out.screenReader='NOT_RUN';out.realDevice='NOT_RUN';out.notes='200% is CSS zoom simulation, not real browser zoom or real phone.';fs.writeFileSync('reports/m42-a11y.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2));await b.close();process.exit(0);
