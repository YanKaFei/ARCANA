import { SPREADS } from '../ritual/deck.js';
import recommendationData from '../../data/m2/recommendations.json';
import '../styles/spread-lab.css';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const spreads = Object.values(SPREADS);
const official = spreads.filter(s => s.source_type !== 'legacy');
const label = s => s.source_type === 'historical_adaptation' ? '历史改编' : s.source_type === 'arcana_original' ? 'ARCANA 原创' : s.source_type === 'modern_common' ? '现代常见' : s.source_type === 'legacy' ? 'M1 保留' : '有来源';
const badgeClass = s => s.source_type === 'arcana_original' ? 'original' : s.source_type === 'legacy' ? 'legacy' : '';
let filter = 'all';

function mini(s) {
  const spots = s.layout.desktop;
  return `<div class="mini-board">${spots.map((p, i) => `<div class="mini-card-slot" style="left:${p.x};top:${p.y};--r:${p.rotate || 0}deg"><span>${esc(s.positions[i]?.name_zh || '')}</span></div>`).join('')}</div>`;
}
function render() {
  const list = spreads.filter(s => filter === 'all' ? true : filter === 'official' ? s.source_type !== 'legacy' : filter === 'legacy' ? s.source_type === 'legacy' : filter === 'original' ? s.source_type === 'arcana_original' : ['historical','historical_adaptation','modern_common'].includes(s.source_type));
  $('#spreadGrid').innerHTML = list.map(s => `<button class="spread-card-lab" data-id="${s.spread_id}" type="button"><div class="top"><span class="badge ${badgeClass(s)}">${label(s)}</span><span class="badge">${s.count} 张</span></div><h2>${esc(s.name_zh)}</h2><p class="en">${esc(s.name_original || '')}</p>${mini(s)}<p class="use">${esc(s.use_case)}</p><div class="foot"><span>${esc(s.category)}</span><span>v${esc(s.version)}</span></div></button>`).join('');
  $('#spreadGrid').querySelectorAll('.spread-card-lab').forEach(el => el.addEventListener('click', () => open(el.dataset.id)));
  $('#labNote').textContent = `${list.length} 个牌阵 · 点击查看位置、关系与来源。卡片只画结构，不代表抽到的牌。`;
}
function open(id) {
  const s = SPREADS[id]; if (!s) return;
  const recs = recommendationData.categories.filter(c => c.spread === id).map(c => c.name_zh);
  $('#drawerContent').innerHTML = `<p class="eyebrow">${label(s)} · ${s.category}</p><h2>${esc(s.name_zh)}</h2><p class="sub">${esc(s.name_original || '')}</p><div class="source"><strong>${s.count} 张 · 版本 ${esc(s.version)} · 研究状态 ${esc(s.research_status)}</strong><br>${esc(s.source_refs?.join(' · ') || '—')}<br>${esc(s.notes || '')}</div><p style="font-family:var(--display);font-size:14px;line-height:1.8;color:rgba(223,210,182,.72)">${esc(s.use_case)}</p>${recs.length ? `<p class="spread-detail">适合的问题类型：${esc(recs.join('、'))}</p>` : ''}<h3 style="font-family:var(--mono);font-size:8px;letter-spacing:.18em;color:var(--gold);text-transform:uppercase;margin-top:26px">位置</h3><div class="pos-list">${s.positions.map(p => `<div class="pos-row"><b>${p.order}. ${esc(p.name_zh)}</b><span>${esc(p.function_zh)}</span></div>`).join('')}</div>${s.relations?.length ? `<h3 style="font-family:var(--mono);font-size:8px;letter-spacing:.18em;color:var(--gold);text-transform:uppercase;margin-top:24px">关系结构</h3><ul class="rel-list">${s.relations.map(r => `<li>${esc(r.from)} → ${esc(r.to)} · ${esc(r.description_zh)}</li>`).join('')}</ul>` : ''}`;
  $('#spreadDrawer').classList.add('on'); $('#drawerBg').classList.add('on'); $('#spreadDrawer').setAttribute('aria-hidden','false'); document.body.style.overflow='hidden';
}
function close() { $('#spreadDrawer').classList.remove('on'); $('#drawerBg').classList.remove('on'); $('#spreadDrawer').setAttribute('aria-hidden','true'); document.body.style.overflow=''; }
$('#drawerClose').addEventListener('click', close); $('#drawerBg').addEventListener('click', close); document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
document.querySelectorAll('.lab-filters button').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('.lab-filters button').forEach(x => x.classList.remove('on')); b.classList.add('on'); filter = b.dataset.filter; render(); }));
render();
