import { pickCards, reshuffle, remainingDrawIds } from './session.js';
import { ZH, cardName, posName, orientation } from '../i18n/zh.js';

const $ = (s, root = document) => root.querySelector(s);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));

export function createTableView({ session, knowledge, audio, onShuffleDone, onCutDone, onSpreadReady, onPick, onAllRevealed, onEnterReading, onUndo, onSelect, mode = 'manual' }) {
  const autoMode = mode === 'random';
  const table = $('#tablePhase'), frieze = $('#frieze'), board = $('#spreadBoard'), hint = $('#tableHint'), friezeWrap = $('#friezeWrap');
  const skip = $('#skipBtn'), undo = $('#undoBtn'), autoDrawBtn = $('#autoDrawBtn'), turnAll = $('#turnAllBtn'), enter = $('#enterReadingBtn'), skipAuto = $('#skipAutoBtn'), abort = $('#abortBtn'), autoPhase = $('#autoPhase');
  const stepIndex = $('#stepIndex'), stepLabel = $('#stepLabel'), tableSpread = $('#tableSpread');
  const shuffleProgress = $('#shuffleProgress'), shuffleCaption = $('#shuffleCaption');
  const packetA = $('#packetA'), packetB = $('#packetB'), cutStack = $('#cutStack');
  const countdown = $('#manualCountdown'), countdownNumber = $('#countdownNumber'), countdownSkip = $('#countdownSkip'), countdownAbort = $('#countdownAbort');
  let countdownActive = false, countdownTimer = 0, countdownToken = 0, autoFast = false;
  const phaseNames = { shuffle: ['II','洗牌'], cut: ['III','切牌'], spread: ['IV','择牌'], countdown: ['V','读秒'], reveal: ['V','翻牌'], complete: ['VI','牌阵'] };
  let phase = 'shuffle', picked = [], pickedIds = [], revealStarted = false, allRevealed = false, fast = false, ready = false, selectingLock = false, autoDrawing = false, autoStarted = false, autoSkipped = false, autoToken = 0, autoDeck = null, autoTask = null;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shuffle = { down: false, x0: 0, p: 0, done: false };
  let cut = { down: false, x0: 0, p: 0, done: false };
  let current = { ...session, picked: null };
  let lightboxOpen = false;

  tableSpread.textContent = `${ZH.spreads[session.spreadId]?.name || session.spread.name} · ${String(session.spread.count).padStart(2,'0')}`;
  table.dataset.spread = session.spreadId;
  table.dataset.mode = mode;
  table.dataset.complex = String(session.spread.count >= 7);
  document.body.classList.toggle('auto-mode', autoMode);
  table.setAttribute('aria-hidden', 'false');

  function setAutoFast(v) { autoFast = Boolean(v); }
  function setFast(v) { fast = v; document.body.classList.toggle('fast', v); $('#fastToggle').classList.toggle('on', v); $('#fastToggle').setAttribute('aria-pressed', String(v)); }
  function durations() { return fast ? { merge: 420, cut: 280, fly: 360, flip: 450, stagger: 250 } : { merge: 850, cut: 600, fly: 620, flip: 880, stagger: 620 }; }
  function setStep(p) {
    phase = p;
    table.dataset.phase = p;
    const [n, label] = phaseNames[p] || ['II','洗牌'];
    stepIndex.textContent = n; stepLabel.textContent = label;
  }
  function setHint(html) { hint.innerHTML = html; }
  function setAutoPhase(n, label) { if (!autoPhase) return; autoPhase.hidden = false; autoPhase.querySelector('span').textContent = n; autoPhase.querySelector('b').textContent = label; }
  function show(el, yes = true) { el.hidden = !yes; }

  function buildPacket(el, count = 9) {
    el.querySelectorAll('.mini-card').forEach(n => n.remove());
    for (let i = 0; i < count; i++) {
      const c = document.createElement('div'); c.className = 'mini-card';
      c.style.setProperty('--k', String(i)); el.appendChild(c);
    }
  }
  buildPacket(packetA, 9); buildPacket(packetB, 9);

  /* ---------- shuffle ---------- */
  function applyShuffle(p) {
    shuffle.p = p;
    const travel = Math.min(260, innerWidth * .3);
    packetB.style.transform = `translateX(${-p * travel}px) rotateY(${-p * 18}deg) translateZ(${p*35}px)`;
    packetA.style.transform = `translateX(${p * travel * .22}px)`;
    packetB.querySelectorAll('.mini-card').forEach((c, i) => {
      c.style.transform = `translate(${i*0.75 - p*8}px, ${-i*1.6 + p*(i%2?8:-7)}px) rotate(${i*.35 + p*(i%2?4:-4)}deg)`;
    });
    shuffleProgress.style.width = `${p*100}%`;
    shuffleCaption.textContent = p > .55 ? ZH.table.shuffleRelease : p > .05 ? ZH.table.shuffleHold : ZH.table.shuffleCaption;
    packetB.setAttribute('aria-valuenow', String(Math.round(p*100)));
  }
  function shuffleDown(e) {
    if (phase !== 'shuffle' || shuffle.done) return;
    if (e.pointerType === 'mouse' && e.button) return;
    shuffle.down = true; shuffle.x0 = e.clientX; packetB.setPointerCapture?.(e.pointerId); packetB.classList.add('dragging');
  }
  function shuffleMove(e) {
    if (!shuffle.down || shuffle.done) return;
    const dx = e.clientX - shuffle.x0;
    applyShuffle(clamp(-dx / (innerWidth * .38), 0, 1));
  }
  function shuffleUp() {
    if (!shuffle.down) return; shuffle.down = false; packetB.classList.remove('dragging');
    if (shuffle.p >= .55) commitShuffle(); else { applyShuffle(0); packetB.style.transition = 'transform .35s var(--ease)'; setTimeout(() => packetB.style.transition = '', 380); }
  }
  async function commitShuffle(skipped = false, visualOnly = false, instant = false, force = false) {
    if (shuffle.done) {
      if (force) { showCut(); onShuffleDone?.(); }
      return;
    }
    shuffle.done = true; show(skip, false);
    audio.shuffle?.(skipped ? .2 : .5);
    const d = durations();
    packetA.style.transition = packetB.style.transition = `transform ${d.merge}ms cubic-bezier(.2,.75,.2,1)`;
    packetA.style.transform = 'translateX(38px)'; packetB.style.transform = 'translateX(-38px) rotateY(-12deg) scale(.94)';
    await sleep(instant ? 0 : d.merge + 80);
    packetA.style.opacity = packetB.style.opacity = '0';
    if (!visualOnly && !session.specimen) { reshuffle(session, 'riffle', Math.round(performance.now() * 1000) ^ Math.round(shuffle.p * 100000)); current = { ...session, picked: null }; }
    setHint(session.specimen ? '<b>牌已混合。</b>演示样本保持固定牌序，便于复查。' : ZH.table.shuffleMixed);
    await sleep(instant ? 0 : 180);
    if (autoSkipped && !force) return;
    showCut();
    onShuffleDone?.();
  }

  /* ---------- cut ---------- */
  function applyCut(p) {
    cut.p = p;
    const upper = cutStack.querySelectorAll('.upper');
    const dx = p * Math.min(260, innerWidth * .3);
    upper.forEach((c, i) => { c.style.transform = `translate(${dx + i*0.4}px, ${-2 - p*10}px) rotate(${-1.4 + p*7}deg)`; });
    cutStack.setAttribute('aria-valuenow', String(Math.round(p*100)));
    $('#cutCaption').textContent = p > .5 ? '松开，完成切牌' : p > .04 ? '保持 · 切口正在打开' : ZH.table.cutCaption;
  }
  function cutDown(e) {
    if (phase !== 'cut' || cut.done) return;
    if (e.pointerType === 'mouse' && e.button) return;
    cut.down = true; cut.x0 = e.clientX; cutStack.setPointerCapture?.(e.pointerId);
  }
  function cutMove(e) {
    if (!cut.down || cut.done) return;
    applyCut(clamp((e.clientX - cut.x0) / 160, 0, 1));
  }
  function cutUp() {
    if (!cut.down) return; cut.down = false;
    if (cut.p >= .5) commitCut(); else { applyCut(0); }
  }
  async function commitCut(instant = false, force = false) {
    if (cut.done) {
      if (force) { onCutDone?.(); setSpread(); }
      return;
    }
    cut.done = true; show(skip, false);
    audio.cut?.();
    const d = durations();
    applyCut(1);
    setHint(ZH.table.cutMade);
    await sleep(instant ? 0 : d.cut + 380);
    if (autoSkipped && !force) return;
    onCutDone?.();
    setSpread();
  }

  function showCut() {
    setStep('cut'); show(skip, !autoMode); show(skipAuto, autoMode); show(abort, true); show(turnAll, false); show(enter, false); show(undo, false);
    if (autoMode) setAutoPhase('III','聚合');
    skip.textContent = '跳过切牌';
    setHint(autoMode ? ZH.auto.aggregate : ZH.table.cutHint);
    applyCut(0);
    if (autoMode && $('#cutCaption')) $('#cutCaption').textContent = '牌组正在聚合 · 不需要操作';
    if (!autoMode) setTimeout(() => cutStack.focus(), 240);
  }

  /* ---------- spread / choose ---------- */
  function currentLayout() {
    const l = session.spread.layout;
    if (innerWidth < 620) return (autoMode && l.autoMobile) ? l.autoMobile : l.mobile;
    return (autoMode && l.autoDesktop) ? l.autoDesktop : l.desktop;
  }
  function buildBoard() {
    board.innerHTML = '';
    const positions = session.spread.positions;
    currentLayout().forEach((pos, i) => {
      const slot = document.createElement('div');
      slot.className = 'slot'; slot.dataset.index = String(i);
      slot.style.setProperty('--x', pos.x); slot.style.setProperty('--y', pos.y); slot.style.setProperty('--w', `${pos.w}px`); slot.style.setProperty('--rotate', `${pos.rotate || 0}deg`); slot.style.zIndex = String(pos.zIndex || i + 1);
      slot.innerHTML = `<div class="slot-outline"></div><div class="slot-empty">${String(i+1).padStart(2,'0')}</div><div class="slot-label"><b>${posName(positions[i])}</b></div>`;
      board.appendChild(slot);
    });
  }
  function buildAutoDeck() {
    const deck = document.createElement('div');
    deck.className = 'auto-deck'; deck.id = 'autoDeck'; deck.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 5; i++) { const c = document.createElement('div'); c.className = 'mini-card'; deck.appendChild(c); }
    board.appendChild(deck); autoDeck = deck;
  }
  function buildFrieze() {
    frieze.innerHTML = '';
    session.order.forEach((card, i) => {
      const b = document.createElement('button');
      b.className = 'frieze-card'; b.type = 'button'; b.dataset.id = card.id; b.dataset.index = String(i);
      b.setAttribute('aria-label', ZH.table.cardAria.replace('{n}', String(i + 1)));
      b.style.setProperty('--i', String(i));
      b.tabIndex = i === 0 ? 0 : -1;
      b.addEventListener('click', () => choose(card.id, b));
      frieze.appendChild(b);
    });
  }
  function setSpread() {
    setStep('spread'); show(skip, false); show(undo, false); show(autoDrawBtn, !autoMode); if (!autoMode) autoDrawBtn.textContent = '自动补齐'; show(skipAuto, autoMode); show(abort, true); show(turnAll, false); show(enter, false);
    buildBoard(); if (autoMode) { buildAutoDeck(); if (autoPhase) { autoPhase.hidden = false; autoPhase.querySelector('span').textContent = 'IV'; autoPhase.querySelector('b').textContent = '显现'; } } else buildFrieze();
    setHint(autoMode ? ZH.auto.pick : ZH.table.chooseHint.replace('{n}', String(session.spread.count)));
    ready = autoMode; onSpreadReady?.();
    if (!autoMode) { setHint('牌背正在落位…'); frieze.classList.add('settling'); setTimeout(() => { ready = true; frieze.classList.remove('settling'); setHint(ZH.table.chooseHint.replace('{n}', String(session.spread.count))); const f = frieze.querySelector('.frieze-card:not([disabled])'); if (f) { friezeWrap.tabIndex = -1; friezeWrap.focus?.(); f.focus({preventScroll:true}); } }, 520); }
  }
  async function choose(id, el, internal = false) {
    if (autoDrawing && !internal) return;
    if (phase !== 'spread' || !ready || selectingLock || pickedIds.length >= session.spread.count) return;
    selectingLock = true;
    if (pickedIds.includes(id)) { selectingLock = false; return; }
    const index = pickedIds.length;
    const slot = board.querySelector(`.slot[data-index="${index}"]`);
    const raw = session.order.find(c => c.id === id);
    if (!slot || !raw) { selectingLock = false; return; }
    const card = { ...raw, position: session.spread.positions[index] };
    el.classList.add('taken'); el.disabled = true;
    const fig = buildSpreadCard(card, index);
    slot.appendChild(fig);
    await fly(el, slot, fig);
    slot.classList.add('filled');
    picked.push(card); pickedIds.push(id);
    onSelect?.(card, pickedIds);
    show(undo, true); undo.disabled = false;
    audio.place?.();
    setHint(ZH.table.chosen.replace('{n}', String(pickedIds.length)).replace('{total}', String(session.spread.count)).replace('{next}', pickedIds.length === session.spread.count ? ZH.table.complete : ZH.table.chooseAnother));
    selectingLock = false;
    if (!autoMode && pickedIds.length < session.spread.count) setTimeout(() => frieze.querySelector('.frieze-card:not([disabled])')?.focus(), 260);
    if (pickedIds.length === session.spread.count) {
      current = pickCards(session, pickedIds);
      onPick?.(current);
      show(skip, false); show(autoDrawBtn, false); show(undo, false); show(turnAll, false);
      beginCountdown();
    }
  }
  function clearCountdown() {
    countdownToken++;
    clearTimeout(countdownTimer); countdownTimer = 0; countdownActive = false;
    if (countdown) countdown.hidden = true;
    document.body.classList.remove('counting');
  }
  function finishCountdown() {
    if (!countdownActive) return;
    clearCountdown();
    setStep('reveal');
    show(turnAll, false); show(skip, false); show(undo, false);
    setHint('<b>牌阵已定。</b>牌不会改变；现在让它们显现。');
    turnAllCards();
    setTimeout(() => enter?.focus?.(), 900);
  }
  function beginCountdown() {
    if (countdownActive) return;
    if (autoMode || fast) { setStep('reveal'); show(turnAll, false); show(undo, false); turnAllCards(); return; }
    countdownActive = true; const token = ++countdownToken;
    setStep('countdown'); document.body.classList.add('counting');
    if (countdown) countdown.hidden = false;
    if (turnAll) turnAll.hidden = true;
    if (undo) undo.hidden = true;
    let n = 3;
    const paint = () => {
      if (!countdownNumber) return;
      countdownNumber.textContent = String(n);
      countdownNumber.classList.remove('tick'); void countdownNumber.offsetWidth; countdownNumber.classList.add('tick');
      audio.tick?.();
    };
    paint();
    const step = () => {
      if (!countdownActive || token !== countdownToken) return;
      n -= 1;
      if (n <= 0) { finishCountdown(); return; }
      paint();
      countdownTimer = setTimeout(step, reduceMotion ? 260 : 1000);
    };
    countdownTimer = setTimeout(step, reduceMotion ? 260 : 1000);
    setHint('<b>牌阵已定。</b>给注意力三秒钟，牌不会改变。');
    countdownSkip?.focus?.();
  }
  function skipCountdown() { if (countdownActive) { clearCountdown(); setStep('reveal'); show(turnAll, false); finalizeInstant(); setTimeout(() => enter?.focus?.(), 80); } }

  function buildSpreadCard(card, index) {
    const fig = document.createElement('button');
    fig.type = 'button'; fig.className = 'spread-card'; fig.dataset.id = card.id; fig.dataset.index = String(index);
    fig.setAttribute('aria-label', `第 ${posName(card.position)} 张牌背。点击翻开。`);
    const name = cardName(card), position = posName(card.position), orient = orientation(card.orientation);
    fig.innerHTML = `<div class="flip-inner"><div class="card-side back"></div><div class="card-side front"><img src="${card.image}" alt="${name}" loading="lazy" /><div class="card-face-caption">${name}<span>${position} · ${orient}</span></div></div></div>`;
    fig.addEventListener('click', () => {
      if (!fig.classList.contains('flipped')) flip(fig, card); else openLightbox(card);
    });
    return fig;
  }
  async function fly(fromEl, toEl, fig) {
    const from = fromEl.getBoundingClientRect(), to = toEl.getBoundingClientRect();
    const ghost = fromEl.cloneNode(true);
    const flyMs = autoMode ? 460 : durations().fly;
    ghost.style.cssText = `position:fixed;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;z-index:100;pointer-events:none;transition:transform ${flyMs}ms cubic-bezier(.2,.8,.2,1),opacity ${flyMs}ms ease;transform-origin:top left;`;
    document.body.appendChild(ghost);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const dx = to.left + (to.width - from.width) / 2 - from.left, dy = to.top + (to.height - from.height) / 2 - from.top;
    ghost.style.transform = `translate(${dx}px,${dy}px) scale(${to.width / from.width},${to.height / from.height})`;
    ghost.style.opacity = '0';
    await sleep(flyMs);
    ghost.remove();
  }
  function remainingCards() {
    return remainingDrawIds(session, pickedIds).map(id => session.order.find(c => c.id === id)).filter(Boolean);
  }
  async function autoDrawCards() {
    if (phase !== 'spread' || !ready || autoDrawing || selectingLock || pickedIds.length >= session.spread.count) return;
    autoDrawing = true; show(autoDrawBtn, false); show(undo, false);
    setHint(ZH.table.autoDrawHint);
    try {
      for (const raw of remainingCards()) {
        const el = frieze.querySelector(`[data-id="${raw.id}"]`);
        if (el) await choose(raw.id, el, true);
      }
    } finally { autoDrawing = false; }
    if (pickedIds.length === session.spread.count) {
      await sleep(120);
      turnAllCards();
      setHint(ZH.table.autoDrawDone);
    }
  }
  async function autoSelectRandom({ instant = false, token = autoToken } = {}) {
    if (!autoMode || autoDrawing && token !== autoToken) return;
    autoDrawing = true;
    const figs = [];
    try {
      const source = autoDeck || board;
      for (const raw of remainingCards()) {
        if (autoToken !== token) return;
        const index = pickedIds.length;
        const slot = board.querySelector(`.slot[data-index="${index}"]`);
        if (!slot) continue;
        const card = { ...raw, position: session.spread.positions[index] };
        const fig = buildSpreadCard(card, index);
        slot.appendChild(fig); figs.push(fig);
        if (!instant && !autoFast) await fly(source, slot, fig); else if (!instant) await sleep(22);
        if (autoToken !== token) { fig.remove(); return; }
        slot.classList.add('filled');
        picked.push(card); pickedIds.push(raw.id);
        onSelect?.(card, pickedIds.slice());
        if (!instant) await sleep(80);
        if (autoToken !== token) return;
      }
      if (autoDeck) autoDeck.style.opacity = '0';
      if (pickedIds.length !== session.spread.count) return;
      current = pickCards(session, pickedIds);
      setStep('reveal'); onPick?.(current);
      show(skip, false); show(autoDrawBtn, false); show(turnAll, false); show(undo, false);
      await revealAuto({ instant, token });
    } finally { autoDrawing = false; }
  }
  async function revealAuto({ instant = false, token = autoToken } = {}) {
    const figs = [...board.querySelectorAll('.spread-card')];
    for (let i = 0; i < figs.length; i++) {
      if (autoToken !== token) return;
      const fig = figs[i];
      if (fig.classList.contains('flipped')) continue;
      if (!instant && !autoFast) await sleep(autoMode ? Math.min(durations().stagger, 480) : durations().stagger); else if (!instant) await sleep(35);
      if (autoToken !== token) return;
      const card = picked[i];
      if (card) flip(fig, card);
      if (!instant) await sleep(autoMode ? 60 : 120);
    }
  }
  function finalizeInstant() {
    const need = session.spread.count;
    for (let index = 0; index < need; index++) {
      const card = picked[index];
      if (!card) continue;
      const slot = board.querySelector(`.slot[data-index="${index}"]`);
      if (!slot) continue;
      let figs = [...slot.querySelectorAll('.spread-card')];
      if (!figs.length) { const fig = buildSpreadCard(card, index); slot.appendChild(fig); figs = [fig]; }
      figs.slice(1).forEach(f => f.remove());
      const fig = figs[0];
      fig.classList.add('flipped');
      fig.classList.toggle('reversed', card.orientation === 'reversed');
      fig.setAttribute('aria-label', `${cardName(card)}，${orientation(card.orientation)}，${posName(card.position)}`);
      slot.classList.add('filled');
    }
    if (autoDeck) autoDeck.style.opacity = '0';
    allRevealed = true; revealStarted = true;
    if (current) current.session_status = 'revealed';
    show(turnAll, false); show(enter, true);
    setHint(session.spread.count === 1 ? ZH.table.revealHint1 : ZH.table.revealHint.replace('{n}', String(session.spread.count)));
    onAllRevealed?.();
  }
  async function skipAutoFlow() {
    if (!autoMode || autoSkipped) return;
    autoSkipped = true; autoToken++; autoDrawing = false;
    show(skipAuto, false); setAutoPhase('V', '凝视'); setHint(ZH.auto.instant);
    try {
      if (phase === 'shuffle') await commitShuffle(true, true, true, true);
      if (phase === 'cut') await commitCut(true, true);
      if (phase !== 'spread' && phase !== 'reveal') setSpread();
      if (pickedIds.length < session.spread.count) autoTask = autoSelectRandom({ instant: true, token: autoToken });
      else autoTask = revealAuto({ instant: true, token: autoToken });
      await autoTask; autoTask = null;
      finalizeInstant();
      await sleep(180);
      finalizeInstant();
      await sleep(450);
      if (!new URLSearchParams(location.search).has('hold')) enterReading();
    } catch (err) { console.warn('auto skip', err); }
  }
  async function runAuto({ reduced = false } = {}) {
    if (!autoMode || autoStarted) return;
    autoStarted = true; show(skipAuto, true); show(abort, true); setAutoPhase('I', '开启');
    if (reduced) { await sleep(80); await skipAutoFlow(); return; }
    try {
      setHint(ZH.auto.open); await sleep(autoFast ? 120 : 260);
      setAutoPhase('II', '解构'); await commitShuffle(true, true);
      if (autoSkipped) return;
      setAutoPhase('III', '聚合'); await sleep(autoFast ? 120 : 260); await commitCut();
      if (autoSkipped) return;
      setAutoPhase('IV', '显现'); autoTask = autoSelectRandom({ instant: false }); await autoTask; autoTask = null;
      if (autoSkipped) return;
      setAutoPhase('V', '凝视'); setHint(ZH.auto.settle); await sleep(autoFast ? 220 : 600);
      if (!autoSkipped && !new URLSearchParams(location.search).has('hold')) enterReading();
    } catch (err) { console.warn('auto ritual', err); }
  }
  function flip(fig, card) {
    if (fig.classList.contains('flipped')) return;
    fig.classList.add('flipped');
    if (phase === 'spread') setStep('reveal');
    if (card.orientation === 'reversed') fig.classList.add('reversed');
    fig.setAttribute('aria-label', `${cardName(card)}，${orientation(card.orientation)}，${posName(card.position)}`);
    audio.flip();
    if (!revealStarted) { revealStarted = true; show(undo, false); }
    if ([...board.querySelectorAll('.spread-card')].every(c => c.classList.contains('flipped'))) {
      allRevealed = true; if (current) current.session_status = 'revealed'; show(turnAll, false); show(enter, true); setTimeout(() => enter.focus(), 260); setHint(session.spread.count === 1 ? ZH.table.revealHint1 : ZH.table.revealHint.replace('{n}', String(session.spread.count)));
      audio.reveal?.(); onAllRevealed?.(current);
    }
  }
  function turnAllCards() {
    if (phase !== 'spread' && phase !== 'reveal') return;
    if (revealStarted) return;
    const figs = [...board.querySelectorAll('.spread-card')];
    figs.forEach((fig, i) => setTimeout(() => {
      const raw = session.order.find(c => c.id === fig.dataset.id);
      const idx = Number(fig.dataset.index);
      const card = raw ? { ...raw, position: session.spread.positions[idx] } : null;
      if (card && !fig.classList.contains('flipped')) flip(fig, card);
    }, i * durations().stagger));
  }
  function openLightbox(card) {
    const lightbox = $('#cardLightbox'); if (!lightbox) return;
    const known = knowledge?.cards?.[card.id];
    $('#lightboxImg').src = card.image; $('#lightboxImg').alt = cardName(card);
    $('#lightboxTitle').textContent = cardName(card); $('#lightboxZh').textContent = card.name;
    const quote = (known?.waite_part_iii?.quote || known?.quote_en) ? `“${(known.waite_part_iii?.quote || known.quote_en).slice(0, 260)}${(known.waite_part_iii?.quote || known.quote_en).length > 260 ? '…' : ''}”` : '仅基础摘录。M3 释读空间不虚构完整解释。';
    $('#lightboxText').textContent = quote;
    $('#lightboxMeta').textContent = known ? `${known.record_id || known.record} · ${known.maturity || '—'} · 待审校` : '没有深度档案';
    lightbox.classList.add('on'); lightboxOpen = true; setTimeout(() => $('#lightboxClose').focus(), 50);
  }
  function closeLightbox() { const l = $('#cardLightbox'); l.classList.remove('on'); lightboxOpen = false; }
  function undoLast() {
    if (revealStarted || !pickedIds.length) return;
    const id = pickedIds.pop(); picked.pop();
    const slot = board.querySelector(`.slot[data-index="${pickedIds.length}"]`);
    slot?.classList.remove('filled'); slot?.querySelector('.spread-card')?.remove();
    const back = frieze.querySelector(`[data-id="${id}"]`); if (back) { back.classList.remove('taken'); back.disabled = false; }
    current.picked = null; allRevealed = false; revealStarted = false; setStep('spread'); ready = true; show(turnAll, false); show(enter, false);
    show(undo, pickedIds.length > 0); show(autoDrawBtn, pickedIds.length < session.spread.count);
    setHint(ZH.table.undo.replace('{n}', String(pickedIds.length)).replace('{total}', String(session.spread.count)));
    onUndo?.();
  }
  function enterReading() {
    if (!allRevealed) return;
    onEnterReading?.(current);
  }

  /* frieze keyboard: one tab stop, arrows move, Enter chooses */
  frieze.setAttribute('role','group');
  frieze.setAttribute('aria-label',ZH.table.friezeAria);
  frieze.addEventListener('focusin', e => {
    if (!e.target.classList.contains('frieze-card')) return;
    frieze.querySelectorAll('.frieze-card').forEach(x => x.tabIndex = -1);
    e.target.tabIndex = 0;
  });
  frieze.addEventListener('keydown', e => {
    if (!e.target.classList.contains('frieze-card')) return;
    const list = [...frieze.querySelectorAll('.frieze-card:not([disabled])')];
    const i = list.indexOf(e.target); if (i < 0) return;
    let j = i;
    if (e.key === 'ArrowRight') j = Math.min(list.length - 1, i + 1);
    else if (e.key === 'ArrowLeft') j = Math.max(0, i - 1);
    else if (e.key === 'ArrowDown') j = Math.min(list.length - 1, i + 26);
    else if (e.key === 'ArrowUp') j = Math.max(0, i - 26);
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = list.length - 1;
    else return;
    e.preventDefault(); list[j]?.focus();
  });

  /* listeners */
  packetB.addEventListener('pointerdown', shuffleDown);
  packetB.addEventListener('pointermove', shuffleMove);
  window.addEventListener('pointerup', shuffleUp);
  packetB.addEventListener('keydown', e => {
    if (phase !== 'shuffle') return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); applyShuffle(clamp(shuffle.p + .14, 0, 1)); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shuffle.done ? null : (applyShuffle(1), commitShuffle()); }
  });
  cutStack.addEventListener('pointerdown', cutDown);
  cutStack.addEventListener('pointermove', cutMove);
  window.addEventListener('pointerup', cutUp);
  cutStack.addEventListener('keydown', e => {
    if (phase !== 'cut') return;
    if (e.key === 'ArrowRight') { e.preventDefault(); applyCut(clamp(cut.p + .2, 0, 1)); }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cut.done ? null : commitCut(); }
  });
  skip.addEventListener('click', () => { if (phase === 'shuffle') commitShuffle(true); else if (phase === 'cut') commitCut(); });
  undo.addEventListener('click', undoLast);
  autoDrawBtn.addEventListener('click', autoDrawCards);
  skipAuto?.addEventListener('click', skipAutoFlow);
  abort?.addEventListener('click', () => { clearCountdown(); autoToken++; autoSkipped = true; location.assign('/'); });
  turnAll.addEventListener('click', turnAllCards);
  enter.addEventListener('click', enterReading);
  $('#fastToggle').addEventListener('click', () => setFast(!fast));
  countdownSkip?.addEventListener('click', skipCountdown);
  countdown?.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const f = [countdownSkip, countdownAbort].filter(Boolean);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  countdownAbort?.addEventListener('click', () => { clearCountdown(); location.assign('/'); });
  $('#lightboxClose').addEventListener('click', closeLightbox);
  $('#cardLightbox').addEventListener('click', e => { if (e.target.id === 'cardLightbox') closeLightbox(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && lightboxOpen) closeLightbox();
    if (e.key === 'Escape' && countdownActive) skipCountdown();
    if (e.key === 'f' && !lightboxOpen && (phase === 'spread' || phase === 'reveal')) turnAllCards();
    if (e.key === 'e' && !lightboxOpen && allRevealed) enterReading();
  });

  function showShuffle() { ready = false; setStep('shuffle'); show(skip, !autoMode); skip.textContent = '跳过洗牌'; show(skipAuto, autoMode); show(abort, true); if (autoMode) { setAutoPhase('II','解构'); setHint(ZH.auto.open); const cap = $('#shuffleCaption'); if (cap) cap.textContent = '牌组正在解构 · 不需要操作'; } else setHint(ZH.table.shuffleHint); applyShuffle(0); }
  function skipAll() { if (phase === 'shuffle') commitShuffle(true); else if (phase === 'cut') commitCut(); }
  function setPhase(p) {
    if (p === 'reveal') { setStep('reveal'); show(turnAll, true); }
    if (p === 'complete') { setStep('complete'); show(enter, true); }
  }
  function destroy() {
    clearCountdown();
    window.removeEventListener('pointerup', shuffleUp); window.removeEventListener('pointerup', cutUp);
  }

  return { showShuffle, showCut, setSpread, showSpread: setSpread, choose, runAuto, skipAuto: skipAutoFlow, selectById: id => { const b = frieze.querySelector(`[data-id="${id}"]`); if (b) b.click(); }, turnAllCards, undoLast, enterReading, setFast, setPhase, skipAll, destroy, get session() { return current; }, get picked() { return pickedIds.slice(); }, get phase() { return phase; }, get allRevealed() { return allRevealed; }, setAutoFast };
}
