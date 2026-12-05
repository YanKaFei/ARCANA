import puppeteer from 'puppeteer-core'; import fs from 'node:fs';
const sites=[
 ['shuge','https://www.shuge.org/'],
 ['ctext','https://ctext.org/zh'],
 ['shidian','https://www.shidianguji.com/'],
 ['zdic','https://www.zdic.net/'],
 ['founder','https://www.foundertype.com/'],
 ['hanyi','https://www.hanyi.com.cn/'],
 ['tosummer','https://www.tosummers.com/'],
 ['dpm','https://www.dpm.org.cn/']
];
const out={};
for(const [id,url] of sites){
 const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars'],defaultViewport:{width:1440,height:900}});
 const p=await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 try{await p.goto(url,{waitUntil:'domcontentloaded',timeout:25000}); await new Promise(r=>setTimeout(r,5000)); await p.screenshot({path:`docs/assets/m1.1/cases/${id}.png`});
  out[id]=await p.evaluate(()=>{const h=document.querySelector('h1,h2,.title');const cs=e=>e?getComputedStyle(e):null;return {title:document.title,text:document.body.innerText.slice(0,400),h1:h?.innerText?.slice(0,80),h1font:cs(h)?.fontFamily,h1size:cs(h)?.fontSize,bodyfont:getComputedStyle(document.body).fontFamily,bg:getComputedStyle(document.body).backgroundColor,canvas:document.querySelectorAll('canvas').length};});
 }catch(e){out[id]={status:String(e)};}
 out[id].errs=errs.slice(0,2); console.log(id,out[id].title||out[id].status,out[id].h1font); await b.close();
}
fs.writeFileSync('reports/m1.1-zh-cases.json',JSON.stringify(out,null,2));
