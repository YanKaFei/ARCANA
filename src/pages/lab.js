import deck from '../../data/deck.rws.json';
import { ZH, cardName } from '../i18n/zh.js';
import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/lab.css';
const $ = s => document.querySelector(s);
const PLATES = ['RWS-00','RWS-02','RWS-10','RWS-13','RWS-18','RWS-19'];
const byId = Object.fromEntries(deck.cards.map(c => [c.id, c]));
const card = $('#labCard'), img = $('#labImage'), wrap = $('#stageWrap');
let plate = 'RWS-00', mat = 'etching', flipped = false, mobile = false;
const values = { light:135, tiltX:8, tiltY:-10, texture:35, highlight:55, iridescence:40, edge:18 };
const roots = document.documentElement;
function update() {
  roots.style.setProperty('--lx', `${25 + values.light / 4}%`);
  roots.style.setProperty('--ly', `${20 + values.tiltX / 2}%`);
  card.style.setProperty('--tilt-x', `${values.tiltX}deg`);
  card.style.setProperty('--tilt-y', `${values.tiltY}deg`);
  card.style.setProperty('--texture', String(values.texture / 100));
  card.style.setProperty('--highlight', String(values.highlight / 100));
  card.style.setProperty('--iridescence', String(values.iridescence / 100));
  card.style.setProperty('--edge', `${values.edge}px`);
  $('#lightVal').textContent = `${values.light}°`; $('#tiltXVal').textContent = `${values.tiltX}°`; $('#tiltYVal').textContent = `${values.tiltY}°`;
  $('#textureVal').textContent = values.texture; $('#highlightVal').textContent = values.highlight; $('#iridescenceVal').textContent = values.iridescence; $('#edgeVal').textContent = values.edge;
  card.style.setProperty('--light', String(values.light));
}
function setPlate(id) {
  plate = id; const c = byId[id];
  img.src = c.image; img.alt = cardName(c);
  $('#labNo').textContent = `${c.roman || c.rank || ''} · ${cardName(c)}`;
  $('#labName').textContent = cardName(c); $('#labZh').textContent = c.name;
  document.querySelectorAll('.plate').forEach(p => p.classList.toggle('on', p.dataset.id === id));
}
function setMat(m) {
  mat = m; card.classList.remove('mat-etching','mat-gold','mat-holo'); card.classList.add(`mat-${m}`);
  $('#matName').textContent = ZH.lab.materials[m];
  document.querySelectorAll('.segmented button').forEach(b => b.classList.toggle('on', b.dataset.mat === m));
}
$('#plates').innerHTML = PLATES.map(id => `<button class="plate ${id === plate ? 'on' : ''}" data-id="${id}" type="button" aria-label="${cardName(byId[id])}"><img src="${byId[id].thumb}" alt="${cardName(byId[id])}" /></button>`).join('');
$('#plates').querySelectorAll('.plate').forEach(b => b.addEventListener('click', () => setPlate(b.dataset.id)));
$('#materials').querySelectorAll('button').forEach(b => b.addEventListener('click', () => setMat(b.dataset.mat)));
for (const [id, val] of Object.entries(values)) {
  const input = $('#' + id); if (!input) continue;
  input.value = val;
  input.addEventListener('input', () => { values[id] = Number(input.value); update(); });
}
$('#flipBtn').addEventListener('click', () => { flipped = !flipped; card.classList.toggle('flipped', flipped); $('#flipBtn').textContent = flipped ? '查看牌面' : '查看牌背'; });
$('#mobileBtn').addEventListener('click', () => { mobile = !mobile; wrap.classList.toggle('mobile', mobile); $('#mobileBtn').textContent = mobile ? '桌面预览' : '移动预览'; });
$('#resetBtn').addEventListener('click', () => { Object.assign(values, { light:135, tiltX:8, tiltY:-10, texture:35, highlight:55, iridescence:40, edge:18 }); for (const [id,val] of Object.entries(values)) $('#' + id).value = val; flipped = false; card.classList.remove('flipped'); $('#flipBtn').textContent = '查看牌背'; setMat('etching'); setPlate('RWS-00'); update(); });
// pointer tilt on stage (not on the card itself, so the sliders stay authoritative)
wrap.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  const r = wrap.getBoundingClientRect();
  values.tiltY = Math.round(((e.clientX - r.left) / r.width - .5) * 24);
  values.tiltX = Math.round(((e.clientY - r.top) / r.height - .5) * -18);
  $('#tiltX').value = values.tiltX; $('#tiltY').value = values.tiltY; update();
});
update(); setMat('etching'); setPlate('RWS-00');
