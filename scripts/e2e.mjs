import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const OUT = 'research/_evidence/e2e'; fs.mkdirSync(OUT, { recursive: true });
const report = { started: new Date().toISOString(), chromium: process.env.CHROME_VERSION || 'system Chrome', checks: [], console: [] };
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const args = ['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist','--hide-scrollbars'];
const browser = await puppeteer.launch({ headless: 'new', executablePath: chrome, args, defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 1 } });
const page = await browser.newPage();
page.on('console', m => { if (m.type() === 'error') report.console.push({ type: 'error', text: m.text() }); });
page.on('pageerror', e => report.console.push({ type: 'pageerror', text: String(e) }));
page.on('response', r => { if (r.status() >= 400) report.console.push({ type: 'http', status: r.status(), url: r.url() }); });
await page.goto('http://127.0.0.1:5180/', { waitUntil: 'networkidle2' });
await new Promise(r => setTimeout(r, 2400));
report.checks.push({ name: 'webgl context', pass: await page.evaluate(() => !!document.querySelector('canvas').getContext('webgl2')), detail: 'WebGL2 on Chromium/SwiftShader' });
report.checks.push({ name: 'loaded without fallback', pass: !(await page.evaluate(() => document.body.classList.contains('no-webgl'))) });
await page.screenshot({ path: `${OUT}/01-sealed.png` });
// real drag on seal
await page.mouse.move(950, 540); await page.mouse.down();
for (let i = 1; i <= 18; i++) { await page.mouse.move(950 + i * 12, 540, { steps: 2 }); await new Promise(r => setTimeout(r, 18)); }
const dragProgress = await page.evaluate(() => window.__ARCANA__.stage.progress);
report.checks.push({ name: 'gesture commits above threshold', pass: dragProgress >= .55, detail: `progress=${dragProgress.toFixed(3)}` });
await page.screenshot({ path: `${OUT}/02-dragging.png` });
await page.mouse.up();
await new Promise(r => setTimeout(r, 3400));
const openState = await page.evaluate(() => window.__ARCANA__.state());
report.checks.push({ name: 'opening reaches selecting', pass: openState.ritual === 'SELECTING' && openState.stage === 'open', detail: JSON.stringify(openState) });
await page.screenshot({ path: `${OUT}/03-open.png` });
const disabled = await page.$eval('#revealBtn', e => e.disabled);
report.checks.push({ name: 'reveal button enabled', pass: disabled === false });
await page.click('#revealBtn');
await new Promise(r => setTimeout(r, 2800));
const reading = await page.evaluate(() => ({ ...window.__ARCANA__.state(), cards: window.__ARCANA__.stage.cards.map(c => ({ id: c.data.id, ori: c.data.orientation, flip: c.flip, revealed: c.revealed })), rail: [...document.querySelectorAll('#cardRail li')].length }));
report.checks.push({ name: 'three distinct cards revealed', pass: reading.cards.length === 3 && new Set(reading.cards.map(c => c.id)).size === 3 && reading.cards.every(c => c.flip > .99 && c.revealed), detail: JSON.stringify(reading) });
report.checks.push({ name: 'ritual reaches READING', pass: reading.ritual === 'READING' && reading.stage === 'revealed', detail: JSON.stringify({ ritual: reading.ritual, stage: reading.stage }) });
await page.screenshot({ path: `${OUT}/04-revealed.png` });
// hover / sheen
await page.mouse.move(720, 380); await new Promise(r => setTimeout(r, 700)); await page.screenshot({ path: `${OUT}/05-hover.png` });
// mobile
const mp = await browser.newPage(); await mp.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
mp.on('pageerror', e => report.console.push({ type: 'mobile-pageerror', text: String(e) }));
await mp.goto('http://127.0.0.1:5180/', { waitUntil: 'networkidle2' }); await new Promise(r => setTimeout(r, 2200));
await mp.tap('#sealAction'); await new Promise(r => setTimeout(r, 3300)); await mp.tap('#revealBtn'); await new Promise(r => setTimeout(r, 2600));
const mobile = await mp.evaluate(() => ({ state: window.__ARCANA__.state(), scrollW: document.documentElement.scrollWidth, innerW: innerWidth, cards: window.__ARCANA__.stage.cards.map(c => ({ flip: c.flip, revealed: c.revealed })) }));
report.checks.push({ name: 'mobile tap workflow completes', pass: mobile.state.ritual === 'READING' && mobile.cards.every(c => c.revealed), detail: JSON.stringify(mobile.state) });
report.checks.push({ name: 'mobile has no horizontal overflow', pass: mobile.scrollW <= mobile.innerW + 1, detail: `${mobile.scrollW}/${mobile.innerW}` });
await mp.screenshot({ path: `${OUT}/06-mobile-revealed.png` });
// reduced motion
const rp = await browser.newPage(); await rp.setViewport({ width: 1280, height: 800 }); await rp.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
await rp.goto('http://127.0.0.1:5180/', { waitUntil: 'networkidle2' }); await new Promise(r => setTimeout(r, 1800));
const reduced = await rp.evaluate(() => ({ state: window.__ARCANA__.state(), reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, loaded: !document.body.classList.contains('no-webgl') }));
report.checks.push({ name: 'reduced-motion path initialises', pass: reduced.loaded && reduced.reduced, detail: JSON.stringify(reduced) });
await browser.close();
// fallback browser
const fb = await puppeteer.launch({ headless: 'new', executablePath: chrome, args: ['--no-sandbox','--disable-webgl','--disable-3d-apis','--hide-scrollbars'], defaultViewport: { width: 1280, height: 800 } });
const fp = await fb.newPage(); await fp.goto('http://127.0.0.1:5180/', { waitUntil: 'networkidle2' }); await new Promise(r => setTimeout(r, 2500));
const fallback = await fp.evaluate(() => ({ noWebgl: document.body.classList.contains('no-webgl'), button: !!document.querySelector('#fallbackReveal'), hidden: document.querySelector('#fallback').hidden }));
report.checks.push({ name: 'no-WebGL fallback offers a full 2D path', pass: fallback.noWebgl && fallback.button, detail: JSON.stringify(fallback) });
await fp.screenshot({ path: `${OUT}/07-fallback.png` });
await fb.close();
report.finished = new Date().toISOString();
report.pass = report.checks.every(c => c.pass);
fs.writeFileSync('reports/m0-e2e.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(report.pass ? 0 : 1);
