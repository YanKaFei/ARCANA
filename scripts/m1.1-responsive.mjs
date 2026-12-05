import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const OUT='docs/assets/m1.1'; fs.mkdirSync(OUT,{recursive:true});
const vps=[[1920,1080,'1920'],[1440,900,'1440'],[1280,800,'1280'],[768,1024,'768'],[390,844,'390'],[375,667,'375']];
const pages=[['home','http://127.0.0.1:5180/'],['atlas','http://127.0.0.1:5180/atlas.html'],['oracle','http://127.0.0.1:5180/oracle.html?demo=1'],['typo','http://127.0.0.1:5180/lab/typography/'],['lab','http://127.0.0.1:5180/lab/card-materials/']];
const out={};
for(const [w,h,label] of vps){
 for(const [id,url] of pages){
  const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:w,height:h,deviceScaleFactor:1,isMobile:w<500,hasTouch:w<500}});
  const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e))); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await p.goto(url,{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,700));
  const key=`${id}-${label}`; out[key]=await p.evaluate(()=>({
    scrollW:document.documentElement.scrollWidth,innerW:innerWidth,
    overflowEls:[...document.querySelectorAll('button,a')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>innerWidth+1||r.left<-1)}).length,
    smallText:[...document.querySelectorAll('p,span,li')].filter(e=>{const s=getComputedStyle(e);const fs=parseFloat(s.fontSize);return e.offsetParent!==null&&fs>0&&fs<9&&e.innerText.trim().length>2}).length,
    title:document.title,h1:document.querySelector('h1')?.innerText.slice(0,20)
  }));
  if(['1440','390','768','1920'].includes(label) || (id==='home'&&label==='375')) await p.screenshot({path:`${OUT}/${id}-${label}.png`});
  await b.close();
 }
}
fs.writeFileSync('reports/m1.1-responsive.json',JSON.stringify(out,null,2));
for(const [k,v] of Object.entries(out)) console.log(k,'overflow',v.overflowEls,'scroll',v.scrollW+'/'+v.innerW,'small',v.smallText);
process.exit(0);
