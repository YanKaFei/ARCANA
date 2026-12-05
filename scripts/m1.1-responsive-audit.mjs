import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const vps=[[1920,1080,'1920'],[1440,900,'1440'],[1280,800,'1280'],[768,1024,'768'],[390,844,'390'],[375,667,'375']];
const pages=[['home','http://127.0.0.1:5180/'],['atlas','http://127.0.0.1:5180/atlas.html'],['oracle','http://127.0.0.1:5180/oracle.html?demo=1'],['typo','http://127.0.0.1:5180/lab/typography/'],['lab','http://127.0.0.1:5180/lab/card-materials/']];
const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:900}}); const out={};
for(const [w,h,label] of vps){
 for(const [id,url] of pages){
  const p=await b.newPage(); await p.setViewport({width:w,height:h,isMobile:w<500,hasTouch:w<500}); await p.goto(url,{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,350));
  out[`${id}-${label}`]=await p.evaluate(()=>{
   const visible=e=>{const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&e.getBoundingClientRect().width>0};
   const bad=[...document.querySelectorAll('button,a')].filter(e=>{const r=e.getBoundingClientRect();return visible(e)&&(r.right>innerWidth+1||r.left<-1)}).map(e=>e.className||e.tagName);
   const small=[...document.querySelectorAll('p,span,li')].filter(e=>{const s=getComputedStyle(e);return e.offsetParent!==null&&parseFloat(s.fontSize)<9&&e.innerText.trim().length>2}).map(e=>getComputedStyle(e).fontSize);
   return {scrollW:document.documentElement.scrollWidth,innerW:innerWidth,overflowEls:bad.length,bad,smallText:small.length,small,title:document.title,h1:document.querySelector('h1')?.innerText.slice(0,20)};
  }); await p.close();
 }
}
await b.close(); fs.writeFileSync('reports/m1.1-responsive.json',JSON.stringify(out,null,2));
const summary={}; for(const [k,v] of Object.entries(out)){const p=k.split('-')[0]; summary[p]??={}; summary[p][k.split('-')[1]]={scroll:v.scrollW===v.innerW,overflow:v.bad.length,small:v.smallText};}
console.log(JSON.stringify(summary,null,2)); process.exit(0);
