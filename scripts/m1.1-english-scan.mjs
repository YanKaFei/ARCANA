import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const pages=[['home','http://127.0.0.1:5180/'],['atlas','http://127.0.0.1:5180/atlas.html'],['oracle','http://127.0.0.1:5180/oracle.html?demo=1'],['lab','http://127.0.0.1:5180/lab/card-materials/'],['compare','http://127.0.0.1:5180/lab/card-materials/compare.html'],['typo','http://127.0.0.1:5180/lab/typography/'],['directions','http://127.0.0.1:5180/directions/'],['emblema','http://127.0.0.1:5180/directions/emblema.html'],['sublunar','http://127.0.0.1:5180/directions/sublunar.html']];
const whitelist=JSON.parse(fs.readFileSync('data/english-whitelist.json','utf8'));
const known=new Set([...whitelist.brand_and_technical,...whitelist.source_words,...whitelist.secondary_latin,...whitelist.roman]);

const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:1000}});
const out={};
for(const [id,url] of pages){const p=await b.newPage(); await p.goto(url,{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,250));
 out[id]=await p.evaluate(({secondary,roman})=>{
  const allowedExtra = t => secondary.some(x => t.includes(x)) || roman.includes(t) || /\b[0-9a-f]{7}\b/.test(t) || /^\s*(THE|FIVE|FOUR|THREE|TWO|SIX|SEVEN|EIGHT|NINE|TEN|PAGE|KNIGHT|QUEEN|KING|ACE)\b/.test(t);
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); const lines=[], flagged=[];
  while(walker.nextNode()){
   const n=walker.currentNode; const el=n.parentElement; if(!el||['SCRIPT','STYLE','NOSCRIPT'].includes(el.tagName))continue;
   const t=n.textContent.trim(); if(!/[A-Za-z]{2,}/.test(t))continue;
   const ctx=el.closest('blockquote,cite,.quote .en,.src,.src-line,.source-list,.tile .zh,.card-face-caption span,.draw-card .cap span,.spec-card-cap span,.lab-zh,.brand-latin,.specimen-top,.reading-meta,.tag,.field,.small,.type-notes,[lang="en"]');
   lines.push({text:t.slice(0,180),context:ctx?ctx.className||ctx.tagName:''});
   const ctxName=ctx?String(ctx.className||ctx.tagName):'';
   const allowed=Boolean(ctx) || /SRC-|RSCH-|IMG-|Waite|Book T|The Pictorial|The Equinox|Wikimedia|RWS|ARCANA|ATLAS|M1\.1|M1|M0|L3|L2|WebGL|CSS|HTML|CST|MMXXVI/.test(t);
   if(!allowed && !allowedExtra(t)) flagged.push(t.slice(0,180));
  }
  return {title:document.title,lines,flagged};
 }, {secondary:whitelist.secondary_latin,roman:whitelist.roman}); await p.close();}
await b.close();
const report={whitelist,flaggedTotal:Object.values(out).reduce((n,v)=>n+v.flagged.length,0),pages:out};
fs.writeFileSync('reports/m1.1-english-scan.json',JSON.stringify(report,null,2));
for(const [k,v] of Object.entries(out)){console.log(k,'flagged',v.flagged.length,v.flagged.slice(0,5));}
process.exit(0);
