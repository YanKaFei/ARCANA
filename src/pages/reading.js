import seed from '../../data/atlas-seed.json';
import deck from '../../data/deck.rws.json' with { type: 'json' };
import sourcesData from '../../data/knowledge/indexes/current/sources.json' with { type: 'json' };
import manifest from '../../data/knowledge/indexes/current/manifest.json' with { type: 'json' };
import { buildEvidencePacket } from '../knowledge/evidence.js';
import { CARD_BY_ID, SNAPSHOT } from '../knowledge/retrieval.js';
import '../styles/tokens.css'; import '../styles/base.css'; import '../styles/reading.css'; import '../styles/folio.css'; import '../styles/personal.css';
import { saveReading, findArchiveBySession } from '../personal/archive.js';
import { bindBookmark } from '../personal/bookmark.js';
import { getPrefs, initPrefs } from '../personal/prefs.js';
initPrefs();
import { ZH, cardName, posName, orientation } from '../i18n/zh.js';
import { SPREADS } from '../ritual/deck.js';
const $=s=>document.querySelector(s); const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const deckById=Object.fromEntries(deck.cards.map(c=>[c.id,c])); const sourceById=Object.fromEntries(sourcesData.sources.map(s=>[s.id,s]));
const params=new URLSearchParams(location.search); let payload=null; try{payload=JSON.parse(sessionStorage.getItem('arcana.reading')||'null')}catch{}
const useRitual=params.get('reading')==='1'&&payload&&Array.isArray(payload.cards);
const directResult=Boolean(payload?.direct_result)||params.get('direct')==='1';
const autoRitual=Boolean(payload?.auto_ritual);
const readingSpreadId=payload?.spreadId||payload?.session?.spread_id||payload?.spread?.spread_id||'three';
const seedById=Object.fromEntries(seed.cards.map(c=>[c.id,c]));
const baseCards=useRitual?payload.cards.map(c=>({...deckById[c.id],...CARD_BY_ID[c.id],...c})):seed.cards.map(c=>({...deckById[c.id],...CARD_BY_ID[c.id],title:c.title,orientation:c.orientation,position:c.position}));
const cards=baseCards;
const question=useRitual?(payload.question||''):'我应当把注意力放在正在要求被完成的工作里的哪里？';
const specimenSet=cards.length===3&&['RWS-00','RWS-12','RWS-40'].every(id=>cards.some(c=>c.id===id));
const specimenMode=useRitual?Boolean(payload.specimen):true;
const demoSession={session_id:'demo-specimen',spread:{spread_id:'three',version:'1.0.0',positions:cards.map(c=>c.position)},spread_id:'three',spread_version:'1.0.0',deck_id:'rws-1909',tradition_id:'rider-waite-smith',cards:cards.map(c=>({...c,card_id:c.card_id||c.id})),draw_mode:'manual',reversal_enabled:true};
const packet=buildEvidencePacket(useRitual?{...(payload.session||{}),cards:payload.cards,spread:payload.spread||null,spread_id:payload.session?.spread_id||payload.spreadId,spread_version:payload.session?.spread_version}:demoSession,{budget:'standard'});
const sessionSnapshot=useRitual?(payload.session?.knowledge_snapshot_id||null):null;
const snapshotMismatch=Boolean(useRitual&&sessionSnapshot&&sessionSnapshot!==SNAPSHOT.id);
const evidenceByCard=Object.fromEntries(packet.card_evidence.map(e=>[e.card_id,e]));
const cs=manifest.coverage;
const coverage=[
 ['RWS 牌 ID 映射',78,78],
 ['Waite Part III 占卜义',cs.waite_part_iii,78],
 ['Waite Part II 大牌',cs.waite_part_ii,22],
 ['Part III 中文机器草稿',cs.chinese_part_iii,78],
 ['图像人工观察',cs.image_analysis,78],
 ['L3/L4 深度档案',cs.deep_dossier,78],
 ['人工审校',cs.human_reviewed,78]
];
$('#readingKicker').textContent=specimenMode?'ARCANA · 演示样本':'ARCANA · 一次占卜的阅读';
if(snapshotMismatch){const warn=document.createElement('p');warn.className='small';warn.style.color='var(--crimson)';warn.textContent=`本次抽牌原快照 ${sessionSnapshot} 当前不可用；页面使用 ${SNAPSHOT.id} 展示证据，但不静默替换原会话快照。`;document.querySelector('.reading-meta').appendChild(warn);}
$('#readingCn').textContent=`${SPREADS[readingSpreadId]?.name_zh||ZH.reading.cn.replace('{n}',String(cards.length))} · ${cards.length} 张`;
$('#readingMetaLabel').textContent=question?ZH.reading.question:ZH.reading.noQuestion;
$('#readingQuery').textContent=question||'没有命名问题。这次牌阵被当作一次注意力的练习。';
$('#readingSeed').textContent=ZH.reading.seed.replace('{seed}',String(useRitual?payload.seed:'1225906')).replace('{n}',String(cards.length));
$('#readingMode').textContent=`${specimenMode?'演示样本':autoRitual?'自动仪式 · 牌匣自行开启 / 洗牌 / 切牌 / 揭示':directResult?'直接结果 · 无仪式等待':'正式抽牌'} · 规则引擎 + 证据包 / 本地计算 · 快照 ${SNAPSHOT.id}`;
const footerSnapshot=$('#readingFooterSnapshot'); if(footerSnapshot)footerSnapshot.textContent=`规则引擎种子 ${useRitual?payload.seed:'1225906'} · 知识快照 ${SNAPSHOT.id}`;
const strip=$('#drawStrip'); strip.classList.toggle('single',cards.length===1); strip.dataset.count=String(cards.length);
strip.innerHTML=cards.map(c=>`<article class="draw-card"><img src="${c.image}" alt="${esc(cardName(c))}" /><div class="cap"><b>${esc(cardName(c))}</b><span>${esc(orientation(c.orientation))}</span></div><div class="pos">${esc(posName(c.position))}</div></article>`).join('');
const finalBoard=$('#finalBoard'), boardViewport=$('#boardViewport'), spreadViewTools=$('#spreadViewTools'), readingList=$('#readingList');
const finalSpread=SPREADS[readingSpreadId];
const finalLayout=finalSpread?.layout?.desktop||null;
if(finalBoard&&cards.length>3&&finalLayout){
  strip.hidden=true; spreadViewTools.hidden=false; boardViewport.hidden=false; finalBoard.hidden=false; finalBoard.dataset.count=String(cards.length);
  boardViewport.classList.toggle('mobile-canvas', innerWidth<620);
  finalBoard.innerHTML=cards.map((c,i)=>{const pos=finalLayout[i]||{x:'50%',y:String(12+i*8)+'%',w:80};const style=`--x:${pos.x};--y:${pos.y};--w:${pos.w}px;--r:${pos.rotate||0}deg;--z:${pos.zIndex||i+1}`;return `<button type="button" class="final-slot ${c.orientation==='reversed'?'reversed':''}" data-card-id="${esc(c.card_id||c.id)}" style="${style}" aria-label="${esc(cardName(c))}，${esc(posName(c.position))}，${esc(orientation(c.orientation))}"><img src="${c.image}" alt="${esc(cardName(c))}" loading="eager"/><span class="fcap">${esc(cardName(c))}</span><span class="fpos">${esc(posName(c.position))} · ${esc(orientation(c.orientation))}</span></button>`}).join('');
  readingList.innerHTML=cards.map(c=>{const e=evidenceByCard[c.card_id||c.id];const wa=e?.waite_part_iii;return `<article class="reading-list-item ${c.orientation==='reversed'?'reversed':''}" data-card-id="${esc(c.card_id||c.id)}" tabindex="0" role="button"><img src="${c.image}" alt="${esc(cardName(c))}" loading="lazy"/><div class="reading-list-copy"><div class="rl-meta">${esc(orientation(c.orientation))} · ${esc(e?.record_id||'—')}</div><h3>${esc(cardName(c))}</h3><p class="rl-pos">${esc(posName(c.position))}</p><p>${wa?.translation?esc(wa.translation):'本牌没有可解析的中文原典译文；不以现代套语补齐。'}</p>${wa?.quote?`<div class="rl-quote">“${esc(wa.quote.slice(0,320))}”</div>`:''}</div></article>`}).join('');
  const setReadView=view=>{const full=view==='board';boardViewport.hidden=!full;readingList.hidden=full;spreadViewTools.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.view===view));$('#spreadViewNote').textContent=full?'横向拖动查看完整结构；牌阵位置保持原样。':'按牌阵位置顺序阅读；切换不改变牌面。';if(full&&innerWidth<620)setTimeout(()=>{boardViewport.scrollLeft=(boardViewport.scrollWidth-boardViewport.clientWidth)/2;},0);};
  spreadViewTools.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>setReadView(b.dataset.view)));
  readingList.querySelectorAll('.reading-list-item').forEach(el=>{el.addEventListener('click',()=>openLightbox(finalCardById(el.dataset.cardId),el));el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}});});
  setReadView(innerWidth<620?'list':'board');
  setTimeout(() => window.scrollTo({top:0,left:0,behavior:'instant'}), 60);
}
function finalCardById(id){return cards.find(c=>(c.card_id||c.id)===id);}
let lightboxReturn=null, lightboxCard=null;
function openLightbox(card, opener=document.activeElement){const lb=$('#readingLightbox');if(!lb||!card)return;lightboxReturn=opener;lightboxCard=card;$('#readingLbImg').src=card.image;$('#readingLbImg').alt=cardName(card);$('#readingLbTitle').textContent=cardName(card);$('#readingLbMeta').textContent=`${posName(card.position)} · ${orientation(card.orientation)} · ${card.name||''}`;lb.hidden=false;document.body.classList.add('lb-open');$('#readingLbClose').focus();bindBookmark($('#readingCollect'),{entity_type:'card',entity_id:card.card_id||card.id,entity_title:card.name_zh||card.name,snapshot:SNAPSHOT.id,rights:card.rights_status||'public_domain_verified',source_info:`释读 · ${card.record_id||''} · 快照 ${SNAPSHOT.id}`,metadata:{image:card.image,thumb:card.thumb||card.image,record_id:card.record_id||''}},{onChange:r=>{const s=$('#readingCollectState');if(s)s.textContent=r.removed?'已取消收藏':'已收入收藏室';}});}
function closeLightbox(){const lb=$('#readingLightbox');if(!lb)return;lb.hidden=true;document.body.classList.remove('lb-open');lightboxReturn?.focus?.();}
document.querySelectorAll('.draw-card').forEach(el=>{el.tabIndex=0;el.setAttribute('role','button');el.addEventListener('click',()=>{const t=el.querySelector('.cap b')?.textContent;openLightbox(cards.find(c=>cardName(c)===t),el);});el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}});});
$('#finalBoard')?.addEventListener('click',e=>{const b=e.target.closest('.final-slot');if(b)openLightbox(finalCardById(b.dataset.cardId),b);});
$('#readingLbClose')?.addEventListener('click',closeLightbox);
$('#readingLightbox')?.addEventListener('click',e=>{if(e.target.id==='readingLightbox')closeLightbox();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#readingLightbox')?.hidden)closeLightbox();});

$('#facts').innerHTML=cards.map(c=>{const e=evidenceByCard[c.card_id||c.id];return `<div class="fact"><span>${esc(posName(c.position))}</span><b>${esc(cardName(c))}</b><i>${esc(c.name)} · ${esc(orientation(c.orientation))} · ${esc(e?.record_id||c.record_id||'—')}</i></div>`}).join('');
$('#quotes').innerHTML=cards.map(c=>{const e=evidenceByCard[c.card_id||c.id];const wa=e?.waite_part_iii;if(!wa?.quote)return `<div class="quote"><div class="tag">本牌没有可解析的 Waite Part III 条目；不以现代套语补齐。</div></div>`;return `<div class="quote">${wa.review_notice?`<div class="tag" style="color:#b0714f">知识条目复核中 · ${esc(wa.review_notice)}</div>`:''}<div class="tag">Waite Part III · ${esc(e.record_id)}</div><div class="en">“${esc(wa.quote)}”</div>${wa.translation?`<div class="zh">${esc(wa.translation)}</div>`:'<div class="tag">中文译文未解析；不伪造。</div>'}<div class="tag">${esc(wa.translation_status||'—')} · ${esc(wa.locator||'')} · 正逆位条目 ${wa.reversed_present?'已见':'未标记'}</div></div>`}).join('');
$('#images').innerHTML=cards.map(c=>{const e=evidenceByCard[c.card_id||c.id];return `<div class="quote"><div class="tag">图像观察 · ${e?.image?.status||'UNVERIFIED'}</div><div class="zh">${e?.image?.status==='OBSERVED'?esc(e.image.text):'Atlas 未记录人工逐牌目验；本页不根据牌名生成图像学描述。'}</div>${e?.book_t?.present?`<p class="small"><strong>Book T 1912 摘录。</strong> ${esc(e.book_t.text)}</p>`:''}</div>`}).join('');
$('#positions').innerHTML=cards.map(c=>{const e=evidenceByCard[c.card_id||c.id];return `<p><strong>${esc(cardName(c))}</strong> 位于<em>${esc(posName(c.position))}</em>，${esc(orientation(c.orientation))}。${esc(c.position?.function_zh||c.position?.meaning||'')} <span class="small">证据：${esc(e?.record_id||'—')} · ${esc(e?.research_maturity||'—')} · ${esc(e?.record_status||'—')}</span></p>`}).join('');
$('#structureBody').innerHTML=`<p>本牌阵的证据包保留每张牌的位置功能、朝向、原典条目、来源与缺口。牌阵位置语义与历史牌义分开记录：位置来自 ARCANA 牌阵版本 ${esc(packet.spread_version||'—')}，不冒充 Waite 原文。</p><p class="small">检索：${esc(packet.retrieval_trace.strategy.join(' → '))} · 卡片 ${packet.card_evidence.length} · 来源段落 ${packet.source_passages.length} · 关系 ${packet.relation_evidence.length} · 缺口 ${packet.research_gaps.length}。</p>`;
$('#questionLayer').innerHTML=`<p>${question?`问题是：<strong>${esc(question)}</strong>。`:'没有命名问题。'}本页只呈现抽牌事实、原典与证据层；不生成针对现实事件的确定判断，也不把静态拼接冒充综合释读。</p><p>系统区分：抽牌事实 / 原典解释 / 传统释义 / 图像观察 / 候选关系 / 知识缺口。完整的问题性综合由本地规则引擎生成；证据包仍是它的输入，而不是替代品。</p>`;
$('#reflections').innerHTML=(specimenSet?cards.map(c=>seedById[c.id]?.reflection_zh||seedById[c.id]?.reflection).filter(Boolean):ZH.reading.reflections).map(r=>`<li>${esc(r)}</li>`).join('');
$('#atlasSnapshot').textContent=`知识快照 ${SNAPSHOT.id} · ${manifest.record_count} 条记录 · ${manifest.edge_count} 条关系；Atlas 更新不会静默替换本会话。`;
const srcs=(packet.rights_constraints||[]).map(r=>sourceById[r.source_id]||{id:r.source_id,title_zh:r.title,url:null,rights_status:r.rights}).filter(Boolean);
$('#sources').innerHTML=srcs.length?srcs.map(s=>`<li><a href="${s.url||'/atlas.html'}" ${s.url?'target="_blank" rel="noopener"':''}>${esc(s.title_zh||s.title_en||s.id)}<span>${s.id} · ${esc(s.rights_status||'')}</span></a></li>`).join(''):'<li class="small">本包没有可展示的来源元数据。</li>';
$('#evidencePacket').innerHTML=`<div class="quote"><div class="tag">READING EVIDENCE PACKET · ${esc(packet.packet_id)}</div><div class="zh">快照 ${esc(packet.knowledge_snapshot_id)} · 牌 ${packet.card_evidence.length} · 原典段落 ${packet.source_passages.length} · 符号 ${packet.symbol_evidence.length} · 关系 ${packet.relation_evidence.length} · 缺口 ${packet.research_gaps.length} · 未解决 ${packet.unresolved_claims.length}</div><div class="tag">权利：${packet.rights_constraints.map(r=>r.rights).filter((v,i,a)=>a.indexOf(v)===i).map(esc).join(' · ')||'—'}</div><div class="tag">解释边界：${packet.interpretation_boundaries.map(b=>esc(b.id)).join(' · ')}</div></div><p class="small">本包是机器可读证据输入；它不包含综合占卜结论。正式网站不依赖语言模型；本包只支持本地规则解释。</p>`;
if(useRitual)setTimeout(()=>document.documentElement.classList.remove('from-ritual'),240);

// Preserve the reading's opening at the top when arriving from the table.
if (useRitual) { window.scrollTo(0, 0); setTimeout(() => window.scrollTo({top:0,left:0,behavior:'instant'}), 40); }

// M6-R — deterministic local rule-reading. No model, no provider, no network.
import { buildRuleReading } from '../interpretation/rule-reading.js';
const aiGenerate=$('#aiGenerate'), aiStatus=$('#aiStatus'), aiOutputEl=$('#aiOutput'); let lastRule=null;
function paragraphs(text){return String(text||'').split(/\n{2,}/).map(p=>`<p>${esc(p).replace(/\n/g,'<br>')}</p>`).join('');}
function renderRule() {
  try {
    const o=buildRuleReading(packet,{question,themeOverride:$('#ruleTheme')?.value||null}); lastRule=o;
    aiStatus.className='ai-status';
    aiStatus.textContent=`规则引擎 · 本地 · 无需模型 · ${o.facts.card_count} 张 · 快照 ${o.knowledge_snapshot_id} · 未调用任何模型`;
    const cites=(o.citations||[]).map(c=>`<div><b>${esc(c.citation_id)}</b> ${esc(c.source_id)} · ${esc(c.record_id)} · ${esc(c.locator)}<br>${esc(c.quote||'')}</div>`).join('');
    const rel=(o.relations||[]).map(r=>`<li>${esc(r.statement)} <span class="small">（${esc(r.provenance)}）</span></li>`).join('');
    const concise=`${o.sections.overview.split('\n\n')[0]}\n\n${o.sections.core.split('\n\n')[0]}\n\n${o.sections.question_synthesis.split('\n\n')[0]}`;
aiOutputEl.innerHTML=`<div class="rule-tabs"><button type="button" data-rule-view="concise">简明</button><button type="button" data-rule-view="full" class="on">完整</button><a href="#quotes">原典依据</a></div><div class="rule-concise" hidden>${paragraphs(concise)}</div><div class="rule-full"><div class="ai-sub">ARCANA RULE ENGINE · ${esc(o.generator_version)} · ${esc(o.theme.label)} · 不调用模型</div><h2 class="ai-title">${esc(o.title)}</h2><div class="ai-prose">${paragraphs(o.sections.overview)}</div><h3 class="rule-h">壹 · 核心象征</h3><div class="ai-prose">${paragraphs(o.sections.core)}</div><h3 class="rule-h">贰 · 逐牌与位置</h3><div class="ai-prose">${paragraphs(o.sections.positions)}</div><h3 class="rule-h">叁 · 牌与牌之间</h3><ul class="reflect">${rel||'<li>本牌阵没有预设关系；不制造确定联系。</li>'}</ul><h3 class="rule-h">肆 · 针对问题的综合</h3><div class="ai-prose">${paragraphs(o.sections.question_synthesis)}</div><h3 class="rule-h">伍 · 另一种理解</h3><div class="ai-warning">${paragraphs(o.sections.alternative)}</div><h3 class="rule-h">陆 · 行动与反思</h3><div class="ai-prose">${paragraphs(o.sections.actions)}</div><ul class="reflect">${(o.reflections||[]).map(r=>`<li>${esc(r)}</li>`).join('')}</ul><h3 class="rule-h">柒 · 证据与边界</h3><div class="ai-citations">${cites||'本牌阵没有可展示的直接原典段落；保留证据缺口。'}</div><div class="ai-warning">${(o.boundaries||[]).map(esc).join('<br>')}</div><p class="small">知识快照 ${esc(o.knowledge_snapshot_id)} · 生成器 ${esc(o.model.model)} · 结果可复现；不保存到用户档案。</p></div>`;
    aiOutputEl.querySelectorAll('[data-rule-view]').forEach(b=>b.onclick=()=>{aiOutputEl.querySelectorAll('[data-rule-view]').forEach(x=>x.classList.toggle('on',x===b));const concise=b.dataset.ruleView==='concise';aiOutputEl.querySelector('.rule-concise').hidden=!concise;aiOutputEl.querySelector('.rule-full').hidden=concise;});
    renderQuick(o);
  } catch(e) { aiStatus.className='ai-status error'; aiStatus.textContent='规则释读生成失败：'+e.message; }
}
const quickEl=$('#quickReading'), quickMore=$('#quickMore');
const plain=t=>String(t||'').replace(/\*\*/g,'').replace(/\s+/g,' ').trim();
function renderQuick(o){
  if(!quickEl)return;
  const cards=(o.card_readings||[]).map(c=>{const t=plain(c.summary||c.reading);return `<li><b>${esc(c.position_name_zh||c.position_id)} · ${esc(c.name_zh||'')}</b>${c.orientation==='reversed'?' · 逆位':' · 正位'}<br>${esc(t.slice(0,240))}${t.length>240?'…':''}</li>`}).join('');
  const rel=(o.relations||[]).slice(0,3).map(r=>`<li>${esc(plain(r.statement))}</li>`).join('');
  const core=plain(o.sections.core).split(/(?<=。)/).slice(0,3).join('');
  const synth=plain(o.sections.question_synthesis).split(/(?<=。)/).slice(0,2).join('');
  const actions=String(o.sections.actions||'').split('\n').filter(Boolean).slice(0,3).map(x=>`<li>${esc(x.replace(/^\d+\.\s*/,''))}</li>`).join('');
  quickEl.innerHTML=`<div class="quick-grid"><div><h3>核心张力</h3><p>${esc(core)}</p></div><div><h3>与你的问题</h3><p>${esc(synth)}</p></div></div><div class="quick-two"><div><h3>逐牌位置</h3><ul>${cards}</ul></div><div><h3>牌与牌之间</h3><ul>${rel||'<li>没有可用的预设关系；不制造确定联系。</li>'}</ul></div></div><div><h3>可以带走的一步</h3><ul>${actions}</ul></div><p class="small">这是规则引擎生成的简明层。它不预测事件，不读取他人内心；完整报告与证据在下方。</p>`;
  quickMore?.addEventListener('click',()=>$('#aiReading')?.scrollIntoView({behavior:'smooth',block:'start'}),{once:true});
}
if(aiGenerate) aiGenerate.addEventListener('click',renderRule);
$('#ruleTheme')?.addEventListener('change',()=>{if(aiOutputEl?.innerText)renderRule();});
const aiState=$('#aiState'), railStatus=$('#railAiStatus'), aiConfigNote=$('#aiConfigNote');
if(aiState) aiState.textContent='本地规则引擎 · 无需模型';
if(railStatus) railStatus.textContent='规则引擎';
if(aiStatus) aiStatus.textContent='尚未生成。点击后完全在本机计算，不发送任何外部请求。';
if(aiConfigNote) aiConfigNote.textContent='正式网站不依赖模型服务；历史模型网关不属于运行依赖。';
if(packet?.card_evidence?.length){renderRule();}
// On arrival, place keyboard focus in the reading document, not the hidden curtain/body.
const mainLandmark=document.querySelector('main');
if(mainLandmark){mainLandmark.tabIndex=-1;setTimeout(()=>{mainLandmark.focus({preventScroll:true});},80);}

/* M5-B · consent-gated local archive. Nothing is saved until the explicit confirm. */
if (useRitual && !specimenMode) {
  const saveBtn=$('#saveJournalBtn'), saveLink=$('#journalLink'), dlg=$('#saveJournalDialog'), status=$('#saveJournalStatus');
  const sessionId=payload?.session?.session_id||null;
  const questionHas=Boolean((payload?.question||'').trim());
  let saving=false;
  const existing=async()=>{try{return sessionId?await findArchiveBySession(sessionId):null}catch{return null}};
  const markExisting=a=>{if(!a)return;if(saveBtn)saveBtn.hidden=true;if(saveLink){saveLink.hidden=false;saveLink.href=`/journal.html?archive=${encodeURIComponent(a.archive_id)}`;saveLink.textContent='已收入手记 · 查看';}};
  existing().then(a=>{if(a)markExisting(a);else if(saveBtn)saveBtn.hidden=false;});
  const preview=()=>{const q=document.querySelector('#saveQuestion')?.checked;const p=$('#savePreview');if(p)p.textContent=`将保存：牌阵、牌面位置、朝向、知识快照${document.querySelector('#saveInterpretation')?.checked?'、结构化基础释读':''}、你填写的标题/标签/手记。${q?'私人问题会永久保存。':'私人问题不会保存，释读层也不包含问题。'}`;};
  const open=async()=>{if(!dlg||saving)return;try{const ps=await getPrefs();const q=$('#saveQuestion');if(q&&questionHas)q.checked=Boolean(ps.privacy?.questionSaveByDefault)}catch{};dlg.hidden=false;document.body.classList.add('save-open');if(questionHas){const w=$('#saveQuestionWrap');w.hidden=false;const prev=$('#saveQuestionPreview');prev.textContent='默认关闭。若勾选，问题会写入本机档案和导出；不勾选时不会保存问题，也不会把它放进释读层。'}else{$('#saveQuestionWrap').hidden=true;}preview();$('#saveTitle')?.focus();};
  const close=()=>{if(dlg){dlg.hidden=true;document.body.classList.remove('save-open');saveBtn?.focus();}};
  saveBtn?.addEventListener('click',()=>{if(saveBtn.textContent.includes('已收入')){location.href=saveLink?.getAttribute('href')||'/journal.html';return;}open();});
  $('#saveJournalClose')?.addEventListener('click',close);$('#saveJournalCancel')?.addEventListener('click',close);
  $('#saveQuestion')?.addEventListener('change',preview);$('#saveInterpretation')?.addEventListener('change',preview);
  dlg?.addEventListener('keydown',e=>{if(e.key==='Escape'){close();return;}if(e.key!=='Tab')return;const f=[...dlg.querySelectorAll('button:not([disabled]),textarea,input:not([type=hidden]):not([disabled]),a[href]')].filter(x=>x.offsetParent!==null);if(!f.length)return;const first=f[0],last=f[f.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}});
  $('#saveJournalConfirm')?.addEventListener('click',async()=>{
    if(saving)return;saving=true;const btn=$('#saveJournalConfirm');if(btn){btn.disabled=true;btn.textContent='正在写入本机…';}if(status)status.textContent='';
    try{
      const title=$('#saveTitle')?.value||'';const q=Boolean(questionHas&&$('#saveQuestion')?.checked);const tags=($('#saveTags')?.value||'').split(/[,，]/).map(x=>x.trim()).filter(Boolean);const note=$('#saveNote')?.value||'';
      const r=await saveReading(payload,{packet,title,questionSaved:q,includeInterpretation:Boolean(document.querySelector('#saveInterpretation')?.checked),tags,note,ruleReport:lastRule});
      if(r.existing){if(status)status.innerHTML=`这份占卜已经收入手记。<a href="/journal.html?archive=${encodeURIComponent(r.archive.archive_id)}">打开已有档案 →</a>`;}
      else{if(status)status.innerHTML=`已保存。<a href="/journal.html?archive=${encodeURIComponent(r.archive.archive_id)}">打开本次手记 →</a>`;markExisting(r.archive);}
      if(saveBtn)saveBtn.hidden=true;if(saveLink){saveLink.hidden=false;saveLink.href=`/journal.html?archive=${encodeURIComponent((r.archive&&r.archive.archive_id)||'')}`;saveLink.textContent='已收入手记 · 查看';}
      if(btn){btn.disabled=false;btn.textContent='保存到本机手记';}
    }catch(err){if(status)status.textContent=`保存失败：${err?.message||'本机存储暂不可用'}。本次释读仍在页面中，可稍后重试。`;if(btn){btn.disabled=false;btn.textContent='保存到本机手记';}}
    finally{saving=false;}
  });
}
