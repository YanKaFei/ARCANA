import { M5_SAMPLE_NOTICE, records, collection, graphNodes, graphEdges } from './m5-sample.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const date = s => { const d = new Date(s); return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'}); };
const typeZh = {card:'卡牌',concept:'概念',source:'原典',symbol:'象征',research:'研究',reading:'释读',suit:'花色',spread:'牌阵',tag:'标签',history:'占卜记录',personal:'个人关系'};
const state = { journal:{q:'',tag:'全部',active:records[0].archive_id,fav:new Set(records.filter(r=>r.favorite).map(r=>r.archive_id))}, collection:{q:'',type:'全部',active:collection[0].id,fav:new Set()}, graph:{types:new Set(['history','card','spread','source','symbol','tag','personal','suit']), active:null, zoom:1, panX:0, panY:0, dragging:false, sx:0, sy:0} };

function mountJournal(){
  const list = $('#jList'), detail = $('#jDetail'), search = $('#jSearch'), tags = $('#jTags');
  if (!list || !detail) return;
  const allTags = ['全部', ...new Set(records.flatMap(r=>r.tags))];
  if (tags) tags.innerHTML = allTags.map(t=>`<button class="m5-chip ${state.journal.tag===t?'on':''}" data-tag="${esc(t)}">${esc(t)}</button>`).join('');
  const current = () => records.find(r=>r.archive_id===state.journal.active) || records[0];
  const render = () => {
    const q = state.journal.q.trim().toLowerCase();
    const rows = records.filter(r => (state.journal.tag==='全部'||r.tags.includes(state.journal.tag)) && (!q || [r.question, ...r.tags, r.spread.name, ...r.cards.map(c=>c.name_zh)].filter(Boolean).join(' ').toLowerCase().includes(q)));
    list.innerHTML = rows.length ? rows.map(r=>`<button class="j-item ${r.archive_id===state.journal.active?'on':''}" data-id="${esc(r.archive_id)}"><span class="date">${date(r.created_at)} · ${esc(r.spread.name)}</span><h3>${esc(r.question || '未命名之夜')}</h3><p>${r.cards.map(c=>esc(c.name_zh)).join(' · ')}</p></button>`).join('') : '<p class="m5-empty">没有匹配的手记。</p>';
    const r = current();
    detail.innerHTML = `<p class="kicker">秘仪手记 · ${esc(r.archive_id)}</p><h2>${esc(r.question || '未命名之夜')}</h2><div class="j-meta">${date(r.created_at)} · ${esc(r.spread.name)} · ${esc(r.deck)}<br>知识快照 ${esc(r.snapshot)} · 方法论 ${esc(r.methodology)} · ${state.journal.fav.has(r.archive_id)?'已收藏':'未收藏'}</div>
      <p class="j-question"><b>${r.question_saved?'已保存的问题':'问题未保存'}</b>${r.question_saved?'：'+esc(r.question):' · 你选择不把私人问题带入长期档案。'}</p>
      <div class="j-cards">${r.cards.map(c=>`<figure class="j-card"><img src="${esc(c.image)}" alt="${esc(c.name_zh)}" loading="lazy"/><span>${esc(c.name_zh)}</span><small>${esc(c.position)} · ${c.orientation==='reversed'?'逆位':'正位'}</small></figure>`).join('')}</div>
      <div class="j-note"><h3>个人手记</h3><p>${esc(r.note || '尚未写下手记。')}</p></div>
      <div class="j-reflections"><h3>后续反思 · ${r.reflections.length} 条</h3>${r.reflections.map(x=>`<div class="j-reflection"><time>${date(x.at)}</time>${esc(x.text)}</div>`).join('') || '<p class="m5-empty">还没有后续反思。</p>'}
      <div class="j-add"><textarea id="reflText" rows="2" placeholder="在原始占卜之后，再写一条；示例不会写入本机档案。"></textarea><button id="addRefl" type="button">添加示例反思</button></div></div>
      <p class="j-meta" style="margin-top:18px">原始牌面、位置、朝向与知识快照为只读事实；个人笔记与反思是后加层。</p>`;
    $('#addRefl')?.addEventListener('click',()=>{const v=$('#reflText').value.trim();if(!v)return;r.reflections.push({at:new Date().toISOString(),text:v});render();});
    list.querySelectorAll('.j-item').forEach(b=>b.addEventListener('click',()=>{state.journal.active=b.dataset.id;render();}));
    tags?.querySelectorAll('[data-tag]').forEach(b=>b.addEventListener('click',()=>{state.journal.tag=b.dataset.tag;render();}));
  };
  search?.addEventListener('input',()=>{state.journal.q=search.value;render();});
  render();
}

function mountCollection(){
  const grid=$('#cGrid'), detail=$('#cDetail'), search=$('#cSearch'), filters=$('#cFilters');
  if(!grid||!detail)return;
  const types=['全部',...new Set(collection.map(x=>x.type))];
  if(filters)filters.innerHTML=types.map(t=>`<button class="m5-chip ${state.collection.type===t?'on':''}" data-type="${esc(t)}">${t==='全部'?'全部':esc(typeZh[t]||t)}</button>`).join('');
  const render=()=>{const q=state.collection.q.trim().toLowerCase();const rows=collection.filter(x=>(state.collection.type==='全部'||x.type===state.collection.type)&&(!q||[x.title,x.latin,x.body,...x.tags].join(' ').toLowerCase().includes(q)));grid.innerHTML=rows.map(x=>`<article class="c-item"><div><span class="type">${esc(typeZh[x.type]||x.type)} · ${esc(x.id)}</span><h3>${esc(x.title)}</h3><p>${esc(x.latin)}</p><p>${esc(x.body)}</p><div class="rights">权利：${esc(x.rights)} · ${esc(x.ref)}</div></div><button data-id="${esc(x.id)}">展开条目 →</button></article>`).join('')||'<p class="m5-empty">没有匹配的收藏。</p>';const a=collection.find(x=>x.id===state.collection.active)||rows[0];if(a)detail.innerHTML=`<div><p class="m5-kicker">收藏条目 · ${esc(a.id)}</p><h2>${esc(a.title)}</h2><p>${esc(a.body)}</p></div><div class="c-note"><p><b>${esc(a.latin)}</b></p><p>分类：${esc(typeZh[a.type]||a.type)}<br>标签：${a.tags.map(esc).join(' · ')}<br>引用：${esc(a.ref)}<br>权利：${esc(a.rights)}</p><p class="m5-kicker">收藏不改变知识的权利状态；受限正文不会进入前端或导出。</p></div>`;grid.querySelectorAll('[data-id]').forEach(b=>b.addEventListener('click',()=>{state.collection.active=b.dataset.id;render();}));};search?.addEventListener('input',()=>{state.collection.q=search.value;render();});filters?.querySelectorAll('[data-type]').forEach(b=>b.addEventListener('click',()=>{state.collection.type=b.dataset.type;render();}));render();
}

function mountGraph(){
  const svg=$('#conSvg'), detail=$('#conDetail'), list=$('#conList'), filters=$('#conFilters');
  if(!svg)return;
  const W=900,H=640;
  const styles={history:'#d8b777',atlas:'#8d9bb5',candidate:'#a65e55',personal:'#d7d0c3'};
  const dash={history:'',atlas:'5 5',candidate:'2 6',personal:'1 4'};
  const types=[['history','占卜记录'],['card','卡牌'],['spread','牌阵'],['source','文献'],['symbol','象征'],['tag','标签'],['personal','个人关系']];
  if(filters)filters.innerHTML=types.map(([k,label])=>`<button class="m5-chip ${state.graph.types.has(k)?'on':''}" data-type="${k}">${label}</button>`).join('');
  const visible=()=>graphNodes.filter(n=>state.graph.types.has(n.type));
  const draw=()=>{const ids=new Set(visible().map(n=>n.id));const ns=visible();svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.innerHTML=`<defs><radialGradient id="conGlow"><stop offset="0" stop-color="#c8af79" stop-opacity=".22"/><stop offset="1" stop-color="#c8af79" stop-opacity="0"/></radialGradient></defs><g transform="translate(${state.graph.panX} ${state.graph.panY}) scale(${state.graph.zoom})"><g transform="translate(450 320) scale(${1}) translate(-450 -320)">${[220,170,120].map(r=>`<circle cx="450" cy="320" r="${r}" fill="none" stroke="rgba(200,175,121,.08)" stroke-width="1"/>`).join('')}<circle cx="450" cy="320" r="250" fill="url(#conGlow)"/>${graphEdges.filter(e=>ids.has(e.from)&&ids.has(e.to)).map(e=>{const a=graphNodes.find(n=>n.id===e.from),b=graphNodes.find(n=>n.id===e.to);return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${styles[e.type]}" stroke-dasharray="${dash[e.type]}" stroke-width="${e.type==='history'?1.4:.8}" opacity="${e.type==='candidate'?.48:.72}"/>`}).join('')}${ns.map(n=>`<g class="con-node" data-id="${n.id}" tabindex="0" role="button" aria-label="${esc(n.label)}，${esc(typeZh[n.type])}"><circle cx="${n.x}" cy="${n.y}" r="${n.r}" fill="${n.type==='history'?'#b39a65':n.type==='card'?'#d8c59f':n.type==='personal'?'#d7d0c3':'#111722'}" stroke="${styles[n.type]||'#c8af79'}" stroke-width="1"/><text x="${n.x+n.r+7}" y="${n.y+3}" font-size="10" fill="#e7deca">${esc(n.label)}</text></g>`).join('')}</g></g>`;svg.querySelectorAll('.con-node').forEach(g=>{const n=graphNodes.find(x=>x.id===g.dataset.id);const sel=()=>{state.graph.active=n.id;renderDetail(n);list?.querySelectorAll('[data-id]').forEach(x=>x.classList.toggle('on',x.dataset.id===n.id));};g.addEventListener('click',sel);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();sel();}});});};
  const renderDetail=n=>{if(!detail)return;const rel=graphEdges.filter(e=>e.from===n.id||e.to===n.id).map(e=>{const other=n.id===e.from?e.to:e.from;const o=graphNodes.find(x=>x.id===other);return `${typeZh[e.type]||e.type}：${o?.label||other}`});detail.innerHTML=`<p class="m5-kicker">节点 · ${esc(typeZh[n.type]||n.type)}</p><h3>${esc(n.label)}</h3><p>${esc(n.detail)}</p><p class="m5-kicker">关系说明</p><p>${rel.length?rel.map(esc).join('<br>'):'尚未建立关系。'}</p><p class="m5-kicker">边界</p><p>共现不是历史对应；此处不推断命运、人格或精神状态。</p>`;};
  if(list)list.innerHTML=graphNodes.map(n=>`<button data-id="${n.id}"><span>${esc(n.label)}</span><small>${esc(typeZh[n.type]||n.type)} · ${esc(n.detail)}</small></button>`).join('');
  filters?.querySelectorAll('[data-type]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.type;state.graph.types.has(k)?state.graph.types.delete(k):state.graph.types.add(k);b.classList.toggle('on');draw();}));
  $('#conReset')?.addEventListener('click',()=>{state.graph.zoom=1;state.graph.panX=0;state.graph.panY=0;draw();});
  $('#conListToggle')?.addEventListener('click',()=>{list?.classList.toggle('hidden');});
  svg.addEventListener('wheel',e=>{e.preventDefault();state.graph.zoom=Math.max(.65,Math.min(2.2,state.graph.zoom+(e.deltaY>0?-.08:.08)));draw();},{passive:false});
  svg.addEventListener('pointerdown',e=>{if(e.target.closest('.con-node')) return; state.graph.dragging=true;state.graph.sx=e.clientX-state.graph.panX;state.graph.sy=e.clientY-state.graph.panY;svg.setPointerCapture(e.pointerId);});
  svg.addEventListener('pointermove',e=>{if(!state.graph.dragging)return;state.graph.panX=e.clientX-state.graph.sx;state.graph.panY=e.clientY-state.graph.sy;draw();});
  svg.addEventListener('pointerup',()=>{state.graph.dragging=false;});
  draw();renderDetail(graphNodes[0]);
}
const page=document.body.dataset.m5page;
if(page==='journal')mountJournal(); else if(page==='collection')mountCollection(); else if(page==='constellation')mountGraph();
