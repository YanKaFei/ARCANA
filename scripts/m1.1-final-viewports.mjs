import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:900}});
for(const [w,h,label] of [[1920,1080,'1920'],[1440,900,'1440'],[1280,800,'1280'],[768,1024,'768'],[390,844,'390'],[375,667,'375']]){
 let p=await b.newPage(); await p.setViewport({width:w,height:h,isMobile:w<500,hasTouch:w<500}); await p.goto('http://127.0.0.1:5180/',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,700)); await p.screenshot({path:`docs/assets/m1.1/home-${label}.png`}); await p.close();
 if(['390','375'].includes(label)){
  for(const [id,url] of [['atlas','http://127.0.0.1:5180/atlas.html'],['oracle','http://127.0.0.1:5180/oracle.html?demo=1'],['typo','http://127.0.0.1:5180/lab/typography/'],['lab','http://127.0.0.1:5180/lab/card-materials/']]){const q=await b.newPage(); await q.setViewport({width:w,height:h,isMobile:true,hasTouch:true}); await q.goto(url,{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,500)); await q.screenshot({path:`docs/assets/m1.1/${id}-${label}.png`}); await q.close();}
 }
}
await b.close(); process.exit(0);
