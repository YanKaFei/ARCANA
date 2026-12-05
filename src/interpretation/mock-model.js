import { CARD_BY_ID } from '../knowledge/retrieval.js';
import { highRiskBoundary } from './question.js';
const clean = s => String(s ?? '').replace(/\s+/g,' ').trim();
function short(s,n){s=clean(s);return s.length>n?s.slice(0,n-1)+'…':s;}
function quoteFor(c) { const q=c.waite_part_iii?.quote||''; const zh=c.waite_part_iii?.translation||''; return {q:short(q,300),zh:short(zh,300),status:c.waite_part_iii?.translation_status||null,locator:c.waite_part_iii?.locator||'Waite Part III'}; }
function titleFor(packet,q) { const names=(packet.card_evidence||[]).slice(0,3).map(c=>c.name_zh); return q ? `${names.join('、')}：关于“${short(q,24)}”的释读` : `${names.join('、')}：一次没有命名问题的释读`; }
export function mockReading(packet, plan, questionAnalysis, provider='mock') {
  const cards=packet.card_evidence||[]; const passages=packet.source_passages||[]; const q=packet.question||null;
  const citations=passages.map((p,i)=>({citation_id:`CIT-${String(i+1).padStart(2,'0')}`,source_id:(p.source_ids||[])[0]||'UNKNOWN',record_id:p.record_id,locator:p.locator||'',passage_id:p.passage_id,quote:short(p.quote,220),claim_supported:'该段落支持对应牌的 Waite/Book T 传统语义；不自动支持对现实事件的预测。',rights_status:p.rights_status}));
  const byCard=new Map(); for(const c of citations){for(const cardId of []){}}
  const cardReadings=cards.map((c,idx)=>{
    const meta=CARD_BY_ID[c.card_id]||{}; const qq=quoteFor(c);
    const position=c.position_name_zh||c.position_id||'未命名位置'; const fn=c.position_function_zh||'位置功能未记录';
    const image=c.image?.status==='OBSERVED'?`图像观察记录：${short(c.image.text,220)}`:`图像层未由人工逐牌目验；此处不生成图像学描述。`;
    const rel=plan.core_themes.map(t=>t.theme).slice(0,2).join('；');
    const text=`在“${position}”这个位置，${c.name_zh}先要求我们区分两件事：牌面所承载的传统语义，以及它在这一位置上被重新分配的任务。${qq.q?`Waite 的条目说：“${qq.q}”`:'本牌没有可直接引用的 Waite Part III 段落；下文不以现代套话补齐。'}${qq.zh?`当前中文为 ${qq.status||'machine_draft'} 草稿：“${qq.zh}”`:'中文译文未解析。'}${image}位置功能是“${fn}”。因此这张牌更像是在问：在这个位置上，${short(rel,40)||'这张牌'}是否真的能被当作一个单一答案？`;
    return {card_id:c.card_id,position_id:c.position_id,orientation:c.orientation,tradition:'rws',image_status:c.image?.status||'UNVERIFIED',position_function:fn,reading:text,source_passage_ids:citations.filter(x=>x.record_id===c.record_id).map(x=>x.passage_id),hypothesis:false};
  });
  const relObs=(plan.steps.find(s=>s.layer==='relations')?.relations||[]).map(r=>({kind:r.kind,statement:r.statement,provenance:r.provenance,evidence_ids:r.evidence_ids}));
  if(!relObs.length) relObs.push({kind:'method',statement:'本牌阵没有可用的预设关系，故只做逐牌与整体结构观察。',provenance:'method',evidence_ids:cards.map(c=>c.card_id)});
  const names=cards.map(c=>c.name_zh).join('、');
  const highRisk=(questionAnalysis.high_risk||[]);
  const riskNote=highRisk.length?`本问题涉及 ${highRisk.join(' / ')} 高风险区域；下文只讨论象征与提问者的注意力，不提供专业判断。`:'';
  const synthesis={
    title:'在事实与解释之间',
    text:`${riskNote}这组牌的核心不是一句“答案”，而是 ${names} 之间形成的张力。${q?`你问的是：“${short(q,120)}”。`:'这次没有命名问题，因此释读把注意力放在牌阵本身。'}从结构看，${relObs[0]?.statement||'牌阵要求先看中心，再看外围。'} 这并不自动给出事件的因果方向；它更像一个要求：把“我已知的”与“我尚未愿意知道的”分开。${cards.some(c=>c.image?.status!=='OBSERVED')?'由于多数牌的图像观察仍为 UNVERIFIED，本释读不把视觉细节当作证据。':''} 若这组牌有一个可验证的主题，那便是：位置改变了牌的重量，而重量不等于确定性。`,
    counter_reading:`另一种读法会把 ${cards[0]?.name_zh||'第一张牌'} 当作整个牌阵的主音，把其他牌降为注释。此读法只有在你能说明为什么第一位置具有优先性时才成立；否则它只是把熟悉的东西放得更大。`
  };
  const alternatives=[
    {reading:`若把问题理解为“如何承受不确定”，这组牌会更强调 ${cards[cards.length-1]?.name_zh||'最后一张牌'} 的位置功能，而不是寻找一个外部裁决。`,condition:'当提问者更关心如何行动，而不是预测结果时。'},
    {reading:`若把问题理解为“是否应该立刻改变现状”，则牌阵中的阻力位置更值得先看；但本包没有足够证据支持一个确定的时间表。`,condition:'当问题实际包含时间压力或外部期限时。'}
  ];
  const reflections=[
    '哪一张牌最让你想立刻解释掉？那份急迫本身可能比牌义更值得看。',
    '如果把“我不知道”保留三分钟，哪一个位置仍然有说服力？',
    '这组牌中哪一个关系是牌阵规定的，哪一个只是你刚刚建立的联系？'
  ];
  const boundaries=[...new Set(['这是基于当前知识快照的证据型释读，不是对现实事件的保证。','Waite Part III 的中文仍为 machine_draft，不等于人工审校。','图像未观察处不生成图像学描述。','候选宫廷/跨传统关系不写成已证实事实。',...highRiskBoundary(highRisk)])];
  return {
    schema_version:'1.0.0', title:titleFor(packet,q), question:q,
    facts:{deck_id:packet.deck_id,tradition_id:packet.tradition_id,spread_id:packet.spread_id,spread_version:packet.spread_version,draw_mode:packet.draw_mode,reversal_enabled:Boolean(packet.reversal_enabled),cards:cards.map(c=>({card_id:c.card_id,position_id:c.position_id,orientation:c.orientation}))},
    core_themes:plan.core_themes.map(t=>({theme:t.theme,evidence_ids:t.evidence_ids,kind:t.kind})),
    card_readings:cardReadings, relations:relObs,
    synthesis, alternatives, reflections, citations,
    boundaries, gaps:(packet.research_gaps||[]).slice(0,10).map(g=>`${g.card_id||'全局'}：${g.kind}`),
    knowledge_snapshot_id:packet.knowledge_snapshot_id, methodology:{id:plan.methodology,version:plan.methodology_version},
    model:{provider,status:provider==='mock'?'mock':'blocked',model:'arcana-mock-1'}, audit:{status:'pending',checks:[],repair_attempts:0}, generated_at:new Date().toISOString()
  };
}
