import { webkit } from 'playwright';
import fs from 'node:fs';
const out='research/_evidence/e2e'; fs.mkdirSync(out,{recursive:true});
const browser = await webkit.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await page.goto('http://127.0.0.1:5180/', { waitUntil: 'networkidle' });
await page.waitForTimeout(2600);
const info = await page.evaluate(() => ({
  title: document.title,
  webgl: (()=>{const c=document.querySelector('canvas'); if(!c)return false; try{return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch{return false}})(),
  noWebgl: document.body.classList.contains('no-webgl'),
  scrollW: document.documentElement.scrollWidth,
  innerW: innerWidth,
  state: window.__ARCANA__?.state?.()
}));
await page.screenshot({ path: `${out}/08-webkit-landing.png` });
let flow = null;
if (!info.noWebgl) {
  await page.click('#sealAction'); await page.waitForTimeout(3300);
  flow = await page.evaluate(() => window.__ARCANA__.state());
  await page.click('#revealBtn'); await page.waitForTimeout(2600);
  flow.after = await page.evaluate(() => window.__ARCANA__.state());
  await page.screenshot({ path: `${out}/09-webkit-revealed.png` });
}
const atlas = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await atlas.goto('http://127.0.0.1:5180/atlas.html', { waitUntil: 'networkidle' });
await atlas.waitForTimeout(800);
const atlasInfo = await atlas.evaluate(() => ({ tiles: document.querySelectorAll('.tile').length, scrollW: document.documentElement.scrollWidth, innerW: innerWidth }));
await atlas.screenshot({ path: `${out}/10-webkit-atlas.png` });
const report = { engine: 'WebKit', version: browser.version(), info, flow, atlasInfo, errors };
fs.writeFileSync('reports/m0-webkit.json', JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
await browser.close();
process.exit(errors.length ? 1 : 0);
