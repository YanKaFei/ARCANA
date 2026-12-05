import './styles/tokens.css';
import './styles/base.css';
import './styles/limen.css';
import './styles/ritual-m1.css';
import deckData from '../data/deck.rws.json';
import cardsData from '../data/knowledge/indexes/current/cards.json' with { type: 'json' };
const knowledge = { cards: Object.fromEntries(cardsData.cards.map(c => [c.card_id, { record: c.record_id, record_id: c.record_id, waite_part_iii: c.waite_part_iii, quote_en: c.waite_part_iii?.quote || '', maturity: c.research_maturity, rights: c.rights_status }])) };
import { SPREADS } from './ritual/deck.js';
import recommendationData from '../data/m2/recommendations.json';
import { createDeckSession, pickCards, remainingDrawIds } from './ritual/session.js';
import { buildSessionRecord } from './ritual/protocol.js';
import { createRitualMachine } from './ritual/state.js';
import { createAudioM1 } from './audio.js';
import { createStage } from './three/stage.js';
import { createTableView } from './ritual/table-view.js';
import { ZH } from './i18n/zh.js';
import { getPrefs, applyDisplayPrefs, watchPrefs } from './personal/prefs.js';

const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);
const specimen = params.get('specimen') === '1' || params.has('seed');
const fixedSeed = Number(params.get('seed') || 1225906);
const randomSeed = () => {
  const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0];
};
const seed = specimen ? fixedSeed : randomSeed();
const fastQuery = params.get('fast') === '1';
/* Home art direction: three runnable compositions on one ritual engine. */
const homeVariant = ['a','b','c','base'].includes(params.get('home')) ? params.get('home') : 'b';
const HOME_COPY = {
  a: { eyebrow:'私人收藏 · 第一号 · 七十八张', title:['帷幕','记得'], cn:'秘仪 · 黑曜圣匣', lede:'不是预言。它是一面朝向你已经隐约知道之处的桌面。提出问题，让桌面替你抽取；也可以亲手完成洗牌、切牌与择牌。', alt:'秘仪 · 黑曜圣匣' },
  b: { eyebrow:'空间装置 · 未显之门 · 七十八张', title:['未显','之门'], cn:'在光线抵达之前', lede:'门没有上锁。它只是尚未被看见。把问题放在这里，让桌面替你完成开启、洗牌、抽取与显现。', alt:'秘仪 · 未显之门' },
  c: { eyebrow:'秘典收藏室 · 卷一 · 七十八张', title:['秘典','收藏'], cn:'关于注意力与象征的档案', lede:'一件被收藏的桌面，一份尚未写下的释读。问题、牌阵与注意力，在此处成为可被阅读的物件。', alt:'秘仪 · 秘典收藏室' },
  base: { eyebrow:'一场关于注意力的秘仪 · 七十八张', title:['帷幕','记得'], cn:'秘仪 · 在尚未命名的时刻', lede:'不是预言。它是一面朝向你已经隐约知道之处的桌面。提出问题，让桌面替你抽取；也可以亲手完成洗牌、切牌与择牌。', alt:'秘仪 · 首页基准' }
};
function applyHomeVariant(){
  const copy = HOME_COPY[homeVariant];
  document.body.classList.add(`home-${homeVariant}`);
  document.documentElement.dataset.home = homeVariant;
  document.title = `秘仪 · ${homeVariant === 'a' ? '黑曜圣匣' : homeVariant === 'b' ? '未显之门' : homeVariant === 'c' ? '秘典收藏室' : '首页基准'}`;
  const mark = document.querySelector('.brand-wordmark'); if (mark) mark.setAttribute('aria-label', copy.alt);
  const set = (sel, text) => { const el = document.querySelector(sel); if (el) el.textContent = text; };
  set('.hero .eyebrow', copy.eyebrow); set('.cn-title', copy.cn); set('.lede', copy.lede);
  const spans = document.querySelectorAll('#hero-title span'); if (spans[0]) spans[0].textContent = copy.title[0]; if (spans[1]) spans[1].textContent = copy.title[1];
  const meta = document.querySelector('.side-meta'); if (meta) meta.innerHTML = `<span>材质 / ${homeVariant === 'c' ? '纸 · 墨 · 档案' : '黑曜 · 金 · 蜡'}</span><i class="dot"></i><span>${homeVariant === 'b' ? '未编号 / 未显' : homeVariant === 'c' ? '第 001 卷 / 已归档' : '第 001 号 / 已封存'}</span><span id="seedLabel">演示种子 000</span>`;
}
applyHomeVariant();
function applyRitualPrefs(p){prefs=p;applyDisplayPrefs(p);if(p?.ritual){const m=p.ritual.mode==='manual'?'manual':'random';const mr=document.querySelector(`input[name="mode"][value="${m}"]`);if(mr)mr.checked=true;mode=m;if(spreadSelect&&SPREADS[p.ritual.spread]){spreadSelect.value=p.ritual.spread;const sr=spreadRadios?.querySelector(`input[name="spread"][value="${p.ritual.spread}"]`);if(sr)sr.checked=true;}mute?.setAttribute('aria-pressed',String(!p.ritual.sound));audio.setMuted(!p.ritual.sound);audio.setVolume?.(p.ritual.volume);}}
getPrefs().then(applyRitualPrefs);watchPrefs(applyRitualPrefs);
const machine = createRitualMachine('IDLE');
const audio = createAudioM1();
let stage, stageReady = false, noWebgl = false, fast = fastQuery;
let session = null, table = null, tableStarted = false;
let question = '';
let spreadId = 'three';
let questionCategory = 'self';
let mode = 'random';
let openingSkipTimer = 0, autoFallbackTimer = 0, submitting = false, prefs = null;

const loading = $('#loading');
const meterFill = $('#meterFill');
const meterValue = $('#meterValue');
const hint = $('#hint');
const sealAction = $('#sealAction');
const mute = $('#mute');
const inquiry = $('#inquiryPanel');
const inquiryPanel = inquiry;
const questionInput = $('#questionInput');
const inquiryForm = $('#inquiryForm');
const skipOpening = $('#skipOpening');
const modeNote = $('#modeNote');
const submitQuestion = $('#submitQuestion');
const spreadSelect = $('#spreadSelect');
const categorySelect = $('#categorySelect');
const spreadRadios = $('#spreadRadios');
const spreadDetail = $('#spreadDetail');
const recName = $('#recName');
const recMeta = $('#recMeta');
const recReason = $('#recReason');
const applyRecommendation = $('#applyRecommendation');
const sealedCaption = $('#sealedCaption');
const tablePhase = $('#tablePhase');
const seedLabel = $('#seedLabel');
const autoCinema = $('#autoCinema');

if (specimen) seedLabel.textContent = `演示样本 · 种子 ${seed}`;

function setProgress(p) {
  meterFill.style.transform = `scaleX(${p})`;
  meterValue.textContent = String(Math.round((1 - p) * 100)).padStart(3, '0');
  if (machine.state === 'SEALED') {
    if (p > .02 && p < .55) hint.innerHTML = '<b>停住 · 再拉远一点 →</b> &nbsp;火漆正在抵抗';
    else if (p >= .55) hint.innerHTML = '<b>松开，破封</b>';
    else hint.innerHTML = '<b>拖动火漆 →</b> &nbsp;或按回车';
  }
  if (p > .02 && machine.state === 'SEALED') machine.send('START_TEAR');
  if (p <= .001 && machine.state === 'TEARING') machine.send('CANCEL');
}

function trapInquiry(e) {
  if (e.key !== 'Tab') return;
  const f = [...inquiryPanel.querySelectorAll('button:not([disabled]), textarea, input:not([disabled]), a[href]')].filter(el => el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
function syncMode() {
  mode = document.querySelector('input[name="mode"]:checked')?.value || 'random';
  if (submitQuestion) submitQuestion.innerHTML = `${mode === 'random' ? '开启占卜' : '封印问题'} <span aria-hidden="true">→</span>`;
  if (modeNote) modeNote.textContent = mode === 'random'
    ? '随机占卜：牌匣仍会开启、洗牌、切牌、抽取与翻牌；不需要逐张操作，仪式可跳过，结果不会改变。'
    : '自主择牌：亲手破封、洗牌、切牌，并从七十八张牌背中选出。所有动作都由你完成。';
}
function isAuto() { return mode === 'random' && !specimen; }
function autoOpen() {
  if (!document.body.classList.contains('sealed')) return;
  if (noWebgl) { startTable(); return; }
  if (stageReady) breakSeal(); else setTimeout(autoOpen, 120);
}
const categoryRules = new Map(recommendationData.categories.map(c => [c.id, c]));
function officialSpreads() { return Object.values(SPREADS).filter(s => s.source_type !== 'legacy'); }
function selectedSpreadId() {
  return document.querySelector('input[name="spread"]:checked')?.value || spreadSelect?.value || spreadId;
}
function updateSpreadDetail() {
  const s = SPREADS[selectedSpreadId()] || SPREADS.three;
  if (spreadDetail) spreadDetail.textContent = `${s.count} 张 · ${s.use_case} · ${s.source_type === 'historical_adaptation' ? '历史改编' : s.source_type === 'arcana_original' ? 'ARCANA 原创' : s.source_type === 'modern_common' ? '现代常见' : '保留牌阵'}`;
}
function updateRecommendation() {
  const rule = categoryRules.get(categorySelect?.value) || categoryRules.get('self');
  const s = SPREADS[rule.spread];
  if (!s) return;
  if (recName) recName.textContent = s.name_zh;
  if (recMeta) recMeta.textContent = `${s.count} 张`;
  if (recReason) recReason.textContent = rule.reason;
  if ($('#recSchematic')) $('#recSchematic').innerHTML = s.layout.desktop.map(p => `<i style="left:${p.x};top:${p.y};width:${Math.max(4, p.w / 14)}px;height:${Math.max(6, p.w / 8)}px;--r:${p.rotate || 0}deg"></i>`).join('');
}
function renderSpreadUI() {
  if (!spreadSelect || !spreadRadios) return;
  const groups = [
    ['基础', ['single','three','time','situation']],
    ['专题', ['relationship','choice','star','shadow','creative']],
    ['复杂', ['celtic','seven','lunar','year']],
    ['保留', ['five']]
  ];
  const esc = v => String(v).replace(/[&<>"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  spreadSelect.innerHTML = groups.map(([label, ids]) => `<optgroup label="${label}">${ids.filter(id => SPREADS[id]).map(id => `<option value="${id}">${esc(SPREADS[id].name_zh)} · ${SPREADS[id].count} 张</option>`).join('')}</optgroup>`).join('');
  spreadRadios.innerHTML = Object.values(SPREADS).map(s => `<input type="radio" name="spread" value="${s.spread_id}" ${s.spread_id === 'three' ? 'checked' : ''} />`).join('');
  spreadSelect.value = 'three';
  if (categorySelect) {
    categorySelect.innerHTML = recommendationData.categories.map(c => `<option value="${c.id}">${esc(c.name_zh)}</option>`).join('');
    categorySelect.value = 'self';
  }
  spreadSelect.addEventListener('change', () => {
    const r = spreadRadios.querySelector(`[name="spread"][value="${spreadSelect.value}"]`);
    if (r) r.checked = true;
    updateSpreadDetail();
  });
  spreadRadios.querySelectorAll('input[name="spread"]').forEach(r => r.addEventListener('change', () => { if (spreadSelect) spreadSelect.value = r.value; updateSpreadDetail(); }));
  categorySelect?.addEventListener('change', updateRecommendation);
  applyRecommendation?.addEventListener('click', () => {
    const rule = categoryRules.get(categorySelect.value) || categoryRules.get('self');
    spreadSelect.value = rule.spread;
    const r = spreadRadios.querySelector(`[name="spread"][value="${rule.spread}"]`); if (r) r.checked = true;
    updateSpreadDetail();
  });
  updateSpreadDetail(); updateRecommendation();
}
function beginInquiry() {
  if (machine.state !== 'IDLE') return;
  try { sessionStorage.removeItem('arcana.reading'); } catch {}
  machine.send('BEGIN_QUESTION');
  if (machine.state !== 'QUESTION') return;
  document.body.classList.add('inquiry');
  setTimeout(() => questionInput.focus(), 420);
  inquiryPanel.addEventListener('keydown', trapInquiry);
  inquiry.setAttribute('aria-hidden', 'false');
  audio.tick?.();
}
function closeInquiry() {
  if (machine.state !== 'QUESTION') return;
  machine.send('BACK');
  inquiryPanel.removeEventListener('keydown', trapInquiry);
  document.body.classList.remove('inquiry');
  inquiry.setAttribute('aria-hidden', 'true');
  sealAction?.focus();
}
function sealQuestion(text) {
  if (submitting) return;
  submitting = true;
  document.querySelectorAll('#submitQuestion, #noQuestion').forEach(b => { b.disabled = true; });
  question = (text || '').trim().slice(0, 280);
  spreadId = selectedSpreadId();
  questionCategory = categorySelect?.value || 'self';
  mode = document.querySelector('input[name="mode"]:checked')?.value || 'random';
  if (machine.state !== 'QUESTION') return;
  session = createDeckSession(deckData.cards, spreadId, { seed, reversalRate: .5, specimen, mode, question, questionCategory });
  // Automatic mode keeps a short, skippable ritual: cabinet, shuffle, cut,
  // draw and reveal. The rules stay identical; only the pacing is automatic.
  machine.send('SEAL');
  document.body.classList.remove('inquiry');
  document.body.classList.add('sealed');
  inquiry.setAttribute('aria-hidden', 'true');
  $('#tableQuestion').textContent = question || ZH.table.questionNone;
  $('#tableSpread').textContent = `${ZH.spreads[session.spreadId]?.name || session.spread.name} · ${String(session.spread.count).padStart(2,'0')}`;
  hint.innerHTML = isAuto() ? '<b>桌面正在开启</b> &nbsp;· 不需要拖动；可跳过开场' : '<b>破封</b> &nbsp;· 拖动火漆，或按回车';
  seedLabel.textContent = specimen ? `演示样本 · 种子 ${seed}` : (mode === 'random' ? '随机占卜 · 已封存' : '自主择牌 · 已封存');
  skipOpening.hidden = !isAuto();
  if (isAuto()) skipOpening.textContent = '跳过开场';
  $('#breakSealFallback').hidden = isAuto();
  if (isAuto()) {
    sealedCaption.querySelector('p:last-child').innerHTML = '桌面会自行打开牌匣。<br><span>你可以什么都不做。</span>';
    setTimeout(autoOpen, 450);
    autoFallbackTimer = setTimeout(() => { if (!tableStarted) startTable(); }, 2600);
  }
  if (noWebgl && !isAuto()) setTimeout(startTable, 250);
  setTimeout(() => $('#stage')?.focus?.(), 50);
}

function onOpenStart() {
  if (!['SEALED', 'TEARING'].includes(machine.state)) return;
  document.body.classList.add('opening');
  hint.innerHTML = '<b>封印正在让开</b> &nbsp;· 保持不动';
  $('#breakSealFallback').hidden = true;
  skipOpening.hidden = false;
  setProgress(1);
  audio.crack();
  if (machine.state === 'TEARING') machine.send('COMMIT');
  if (fast) openingSkipTimer = setTimeout(startTable, 380);
  else if (isAuto()) openingSkipTimer = setTimeout(startTable, 900);
}
function onOpened() {
  if (tableStarted) return;
  startTable();
}
function startTable() {
  if (tableStarted) return;
  tableStarted = true;
  clearTimeout(openingSkipTimer); clearTimeout(autoFallbackTimer);
  if (!session) session = createDeckSession(deckData.cards, spreadId, { seed, reversalRate: .5, specimen, mode, question, questionCategory });
  document.body.classList.remove('inquiry', 'sealed', 'opening', 'opened', 'auto-exit');
  document.body.classList.add('table');
  document.body.classList.toggle('auto-mode', isAuto());
  if (isAuto() && autoCinema) { autoCinema.hidden = false; requestAnimationFrame(() => autoCinema.classList.add('on')); }
  tablePhase.setAttribute('aria-hidden', 'false');
  skipOpening.hidden = true;
  if (autoCinema) autoCinema.hidden = true;
  stage?.pause?.();
  if (machine.state === 'SEALED') machine.send('OPEN');
  if (machine.state === 'OPENING') machine.send('DECK_READY');
  table = createTableView({
    session, knowledge, audio,
    onShuffleDone: () => {
      if (machine.state === 'SHUFFLING') machine.send('SHUFFLE_DONE');
    },
    onCutDone: () => {
      if (machine.state === 'CUTTING') machine.send('CUT_DONE');
    },
    onSpreadReady: () => {
      if (machine.state === 'SPREADING') machine.send('SPREAD_READY');
    },
    onPick: picked => {
      session = picked;
      if (machine.state === 'SELECTING') machine.send('CARDS_SELECTED');
    },
    onUndo: () => {
      if (machine.state === 'REVEALING') machine.send('UNDO_SELECTION');
    },
    onAllRevealed: () => {
      if (machine.state === 'REVEALING') machine.send('ALL_REVEALED');
      persistReading(session);
    },
    onEnterReading: picked => {
      if (machine.state !== 'SPREAD') return;
      machine.send('ENTER_READING');
      enterReading(picked);
    },
    mode: isAuto() ? 'random' : 'manual'
  });
  if (fast || isAuto()) table.setFast(true);
  if (isAuto()) table.setAutoFast(true);
  table.showShuffle();
  if (isAuto()) { const cap = $('#shuffleCaption'); if (cap) cap.textContent = '牌组正在解构 · 不需要操作'; }
  if (isAuto()) setTimeout(() => table.runAuto({ reduced: reduce.matches || fast }), 280);
  else setTimeout(() => $('#packetB')?.focus(), 700);
}

function makeReadingPayload(picked) {
  const record = buildSessionRecord(picked, { status: picked.session_status || 'revealed', question });
  return {
    version: 2,
    protocol_version: '1.0.0',
    question,
    question_category: questionCategory,
    spreadId: picked.spreadId,
    direct_result: Boolean(picked.direct_result),
    auto_ritual: isAuto(),
    spreadName: picked.spread?.name_zh || ZH.spreads[picked.spreadId]?.name,
    seed: picked.seed,
    specimen,
    draw_mode: record.draw_mode,
    session: record,
    createdAt: picked.createdAt,
    cards: picked.picked.map(card => ({
      id: card.id, card_id: card.card_id || card.id,
      name: card.name, name_zh: card.name_zh,
      arcana: card.arcana, arcana_type: card.arcana_type,
      suit: card.suit, rank: card.rank, roman: card.roman,
      image: card.image, thumb: card.thumb,
      orientation: card.orientation,
      position: card.position
    }))
  };
}
function persistReading(picked) {
  try { sessionStorage.setItem('arcana.reading', JSON.stringify(makeReadingPayload(picked))); } catch {}
}
function enterReading(picked) {
  const payload = makeReadingPayload(picked);
  try { sessionStorage.setItem('arcana.reading', JSON.stringify(payload)); } catch {}
  document.body.classList.add('to-reading');
  if (isAuto()) { document.body.classList.add('auto-exit'); autoCinema?.classList.remove('on'); }
  audio.reveal?.();
  setTimeout(() => { location.href = '/oracle.html?reading=1'; }, fast ? 420 : 1050);
}

/* inquiry events */
document.querySelectorAll('input[name="mode"]').forEach(r => r.addEventListener('change', syncMode));
if (specimen) { const r = document.querySelector('input[name="mode"][value="manual"]'); if (r) r.checked = true; }
renderSpreadUI();
// Acceptance-lab deep links: preselection only, not a second flow.
const initialSpread=params.get('spread');
if(initialSpread&&SPREADS[initialSpread]){spreadId=initialSpread;const r=document.querySelector(`input[name="spread"][value="${initialSpread}"]`);if(r)r.checked=true;if(spreadSelect)spreadSelect.value=initialSpread;}
const initialMode=params.get('mode');
if(initialMode==='manual'||initialMode==='random'){const r=document.querySelector(`input[name="mode"][value="${initialMode}"]`);if(r)r.checked=true;}
syncMode();
const resumeLink = $('#resumeReading');
if (resumeLink) { try { const saved = sessionStorage.getItem('arcana.reading'); resumeLink.hidden = !saved; } catch {} }
sealAction?.addEventListener('click', beginInquiry);
$('#inquiryBack')?.addEventListener('click', closeInquiry);
inquiryForm?.addEventListener('submit', e => { e.preventDefault(); sealQuestion(questionInput.value); });
$('#noQuestion')?.addEventListener('click', () => sealQuestion(''));
document.querySelectorAll('.prompt').forEach(b => b.addEventListener('click', () => {
  if (!b.dataset.prompt) { questionInput.value = ''; questionInput.focus(); return; }
  questionInput.value = b.dataset.prompt; questionInput.focus(); questionInput.setSelectionRange(questionInput.value.length, questionInput.value.length);
  $('#questionCount').textContent = String(questionInput.value.length);
}));
questionInput?.addEventListener('input', () => { $('#questionCount').textContent = String(questionInput.value.length); });
questionInput?.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); sealQuestion(questionInput.value); } if (e.key === 'Escape') closeInquiry(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.body.classList.contains('inquiry')) closeInquiry();
  if ((e.key === 'Enter' || e.key === ' ') && machine.state === 'IDLE' && !e.target.closest('input,textarea,button,a,select,textarea')) { e.preventDefault(); beginInquiry(); }
});

/* seal keyboard fallback */
$('#stage')?.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && machine.state === 'SEALED') { e.preventDefault(); breakSeal(); }
});
function breakSeal() {
  if (machine.state !== 'SEALED') return;
  if (noWebgl) { startTable(); return; }
  if (!stageReady) return;
  machine.send('START_TEAR');
  stage?.breakSeal();
}
skipOpening?.addEventListener('click', startTable);
$('#breakSealFallback')?.addEventListener('click', breakSeal);
$('#fallbackContinue')?.addEventListener('click', () => {
  $('#fallback').hidden = true;
  document.body.classList.remove('no-webgl');
  beginInquiry();
});
$('#mute')?.addEventListener('click', () => {
  const next = mute.getAttribute('aria-pressed') !== 'true';
  mute.setAttribute('aria-pressed', String(next)); audio.setMuted(next); if (!next) audio.chime(); getPrefs().then(p=>import('./personal/prefs.js').then(m=>m.savePrefs({ritual:{...p.ritual,sound:!next}})));
});

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
if (reduce.matches) fast = true;
stage = createStage({
  canvas: $('#stage'), cards: deckData.cards.slice(0, 3),
  onReady: info => {
    if (info?.error) {
      noWebgl = true; loading.classList.add('gone'); loading.style.pointerEvents = 'none'; loading.inert = true; document.body.classList.add('no-webgl');
      $('#fallback').hidden = false; $('#fallbackNote').style.display = 'block';
      return;
    }
    stageReady = true; setTimeout(() => loading.classList.add('gone'), 220);
  },
  onProgress: setProgress,
  onOpen: onOpenStart,
  onOpened,
  onFlip: () => {},
  onAllRevealed: () => {},
  onCardSelect: () => {}
});
// The 3D stage only receives pointer events once the question is sealed.
const stageCanvas = $('#stage');
const syncStageLock = () => { stageCanvas.style.pointerEvents = machine.state === 'SEALED' ? 'auto' : 'none'; };
machine.subscribe(syncStageLock); syncStageLock();
stage?.setReduced(reduce.matches || fast);

window.__ARCANA__ = {
  machine, get stage() { return stage; }, get table() { return table; }, get session() { return session; },
  seed: String(seed), specimen, beginInquiry, sealQuestion, startTable, enterReading,
  selectById: id => table?.selectById(id),
  state: () => ({ ritual: machine.state, table: table?.phase || null, picked: table?.picked || [], revealed: table?.allRevealed || false }),
  async completeSpecimen() {
    if (!table) throw new Error('table not started');
    for (const id of ['RWS-00','RWS-12','RWS-40']) { table.selectById(id); await new Promise(r => setTimeout(r, 760)); }
    await new Promise(r => setTimeout(r, 300));
    table.turnAllCards();
    await new Promise(r => setTimeout(r, 2800));
  }
};
