import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const pages=[['home','http://127.0.0.1:5180/'],['atlas','http://127.0.0.1:5180/atlas.html'],['oracle','http://127.0.0.1:5180/oracle.html?demo=1'],['typo-b','http://127.0.0.1:5180/lab/typography/?scheme=b']];
const out={};
for(const [id,url] of pages){
 const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:900}});
 const p=await b.newPage(); await p.evaluateOnNewDocument(()=>{window.__cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__cls+=e.value}).observe({type:'layout-shift',buffered:true});});
 await p.goto(url,{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,1800));
 const m=await p.evaluate(async()=>{await document.fonts.ready; const rs=performance.getEntriesByType('resource').filter(e=>/\.woff2(\?|$)/.test(e.name)); return {fonts:rs.map(e=>({name:e.name.split('/').pop(),transfer:e.transferSize,encoded:e.encodedBodySize,duration:Math.round(e.duration)})),fontBytes:rs.reduce((s,e)=>s+e.encodedBodySize,0),fontCount:rs.length,cls:window.__cls,fontStatus:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family).filter((v,i,a)=>a.indexOf(v)===i)};});
 out[id]=m; await b.close();
}
fs.writeFileSync('reports/m1.1-font-performance.json',JSON.stringify(out,null,2)); console.log(JSON.stringify(out,null,2)); process.exit(0);
