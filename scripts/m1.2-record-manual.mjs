import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const dir='frames-m1.2-manual'; fs.rmSync(dir,{recursive:true,force:true}); fs.mkdirSync(dir,{recursive:true});
const b=await puppeteer.launch({headless:'new',executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--no-sandbox','--hide-scrollbars','--mute-audio'],defaultViewport:{width:1440,height:900}});
const p=await b.newPage(); const client=await p.target().createCDPSession(); let n=0;
client.on('Page.screencastFrame',async e=>{ n++; fs.writeFileSync(`${dir}/${String(n).padStart(6,'0')}.jpg`,Buffer.from(e.data,'base64')); await client.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{}); });
await p.goto('http://127.0.0.1:5180/?specimen=1',{waitUntil:'networkidle2'}); await new Promise(r=>setTimeout(r,2600));
await client.send('Page.startScreencast',{format:'jpeg',quality:82,maxWidth:1440,maxHeight:900,everyNthFrame:5});
await new Promise(r=>setTimeout(r,1200));
await p.click('#sealAction'); await new Promise(r=>setTimeout(r,900));
await p.click('#questionInput'); await p.type('#questionInput','我应当把注意力放在正在要求被完成的工作里的哪里？',{delay:18}); await new Promise(r=>setTimeout(r,400));
await p.click('.seal-question'); await new Promise(r=>setTimeout(r,900));
// drag the wax seal
await p.mouse.move(950,540); await p.mouse.down();
for(let i=1;i<=26;i++){await p.mouse.move(950+i*9,540,{steps:2});await new Promise(r=>setTimeout(r,22));}
await new Promise(r=>setTimeout(r,300)); await p.mouse.up();
await new Promise(r=>setTimeout(r,2600));
// drag shuffle
const pb=await p.evaluate(()=>document.querySelector('#packetB').getBoundingClientRect().toJSON());
const x=pb.x+pb.width/2,y=pb.y+pb.height/2;
await p.mouse.move(x,y); await p.mouse.down(); for(let i=1;i<=24;i++){await p.mouse.move(x-i*17,y,{steps:2});await new Promise(r=>setTimeout(r,22));} await p.mouse.up();
await new Promise(r=>setTimeout(r,1200));
// cut
const cb=await p.evaluate(()=>document.querySelector('#cutStack').getBoundingClientRect().toJSON());
await p.mouse.move(cb.x+cb.width*.7,cb.y+cb.height*.2); await p.mouse.down(); for(let i=1;i<=16;i++){await p.mouse.move(cb.x+cb.width*.7+i*22,cb.y+cb.height*.2,{steps:2});await new Promise(r=>setTimeout(r,22));} await p.mouse.up();
await new Promise(r=>setTimeout(r,1300));
// select three with visible hover pauses
for (const id of ['RWS-00','RWS-12','RWS-40']) {
  const r=await p.evaluate(id=>document.querySelector(`.frieze-card[data-id="${id}"]`)?.getBoundingClientRect().toJSON(),id);
  if (r) { await p.mouse.move(r.x+r.width/2,r.y+r.height/2); await new Promise(r=>setTimeout(r,350)); await p.mouse.click(r.x+r.width/2,r.y+r.height/2); }
  await new Promise(r=>setTimeout(r,1000));
}
await new Promise(r=>setTimeout(r,700));
await p.evaluate(()=>document.querySelector('#turnAllBtn').click()); await new Promise(r=>setTimeout(r,3200));
await p.evaluate(()=>document.querySelector('#enterReadingBtn').click()); await new Promise(r=>setTimeout(r,2400));
await client.send('Page.stopScreencast').catch(()=>{}); await new Promise(r=>setTimeout(r,400));
await b.close();
console.log(JSON.stringify({frames:n}));
