/**
 * M6-R deterministic rule-based tarot reader.
 * No network, no model gateway, no provider. Text assets are authored rules.
 */
import { CARD_BY_ID, SNAPSHOT } from '../knowledge/retrieval.js';
import { SPREADS } from '../ritual/deck.js';
import { analyzeQuestion, highRiskBoundary } from './question.js';
import { analyzeRelations, SUITS } from './relations.js';
import { buildInterpretationPlan } from './planner.js';

const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
const cut=(s,n)=>{s=clean(s);return s.length>n?s.slice(0,n-1)+'…':s};
const ORIENT={upright:'正位',reversed:'逆位'};
const THEME={
  career:{label:'事业与创作',action:'把可验证的行动与对结果的想象分开；先做一件能在一周内完成的事。',lens:'这张牌在你的工作/创作处境里，更像是在指出资源、阻力或节奏，而不是替你宣布成败。'},
  creative:{label:'创作与表达',action:'先保护一个尚未成形的版本，不要用完成度过早交换它的生命力。',lens:'在创作语境里，这张牌可以作为一个工作条件来读：什么需要被允许，什么需要被删减。'},
  relationship:{label:'情感与关系',action:'只讨论你能确认的自己的感受与边界；不把牌当作对方内心的证据。',lens:'在关系语境里，这张牌描述的是你参与关系的方式或你看见的张力，不是对他人的读心。'},
  choice:{label:'选择与行动',action:'把两个选项各自的条件、代价和可逆性写下来，再决定下一步。',lens:'这张牌不能替你作决定；它更适合帮助你看清某个选项背后的条件。'},
  reflection:{label:'自我探索',action:'留意你最想立刻解释掉的那一部分；它可能比结论更接近问题。',lens:'在自我探索语境里，这张牌是一面镜子，不是诊断或人格判决。'},
  long_cycle:{label:'长期节奏',action:'把长期拆成可以回看的阶段；未来位置只作为象征方向，不是事件时间表。',lens:'长期语境里，这张牌更像一个反复出现的主题，而不是某个日期的预言。'},
  present:{label:'当下处境',action:'先确认当下真实的约束，再讨论改变。',lens:'这张牌首先属于当下：它描述的是正在发生的经验结构。'},
  self:{label:'自我与方向',action:'选择一个能保留选择权的小步，而不是要求自己立刻确定全部方向。',lens:'这张牌讨论的是你与方向的关系，不是对你是什么样的人的定论。'},
  none:{label:'通用问询',action:'保留问题，不急着把它压缩成一个答案。',lens:'没有命名问题时，牌阵更适合作为一次注意力的练习。'},
  custom:{label:'通用问询',action:'把问题说得更具体，或允许它暂时保持开放。',lens:'问题没有被系统归入固定主题，因此解释保持一般性。'}
};
const SPREAD_STRATEGY={
  single:{frame:'单牌阵把全部注意力收束为一个象征。它适合给当前处境一个可携带的意象，而不是制造一份冗长报告。',question:'这个象征现在要求你看见什么？'},
  three:{frame:'三牌阵以三个位置形成一条经验线索：过去不是档案，未来也不是保证；它们共同显示事情如何被感知、被承受、被想象。',question:'三个位置之间，哪一处最像你此刻真正站立的地方？'},
  time:{frame:'时间之流把牌放在“来处、当下、趋向”之间。趋势是象征性的，不是对事件日期的预测。',question:'如果未来位置只是一种倾向，你愿意为它保留多少开放？'},
  situation:{frame:'处境之钥从核心、阻力与资源三个方向拆解同一件事。它不是把问题变简单，而是把不同层级分开。',question:'哪一层是你一直用另一层的语言在谈论的？'},
  relationship:{frame:'关系牌阵讨论的是关系结构和提问者的参与方式；它不声称读取另一个人的内心。',question:'你希望对方改变的部分，和你自己愿意改变的部分，是否被放在了同一个位置？'},
  choice:{frame:'双重选择并不替你做决定。它把两条路径的条件、代价和不可逆性并置，让你看见自己正在用什么标准选择。',question:'你害怕失去的，究竟是其中一个选项，还是“仍然可以回头”的感觉？'},
  star:{frame:'五芒之星把处境分散到多个层面：中心、元素、资源与张力。它要求综合，而不是逐张宣布吉凶。',question:'这些层面中，哪一个被你忽略了太久？'},
  shadow:{frame:'阴影牌阵不把负面牌当作审判。它把不被愿意看见的部分放到光下，但拒绝用牌给你的人格下诊断。',question:'如果这不是你的本质，而是一种被推迟的对话，它会说什么？'},
  creative:{frame:'创造之路把灵感、材料、阻力与完成放在同一条工作线上。它不承诺成功，只讨论创作条件。',question:'你现在缺的是灵感，还是允许一个不完整版本存在的空间？'},
  celtic:{frame:'凯尔特十字是一张复杂处境的地图：核心、横阻、根基、过去、目标、近未来、自我、环境、希望/恐惧与趋向彼此牵制。它的价值在于结构，不在于一句判决。',question:'哪一个位置最挑战你原本对这件事的叙述？'},
  seven:{frame:'七牌阵把问题展开为多个相互牵制的层面，适合观察一个已经持续一段时间的处境。',question:'这七张牌里，哪一张最像你一直不愿承认的资源？'},
  lunar:{frame:'月相之轮把经验放在周期性的意象里；周期是反思工具，不是天文或命运因果。',question:'如果这件事有它的季节，你现在处在哪个季节？'},
  year:{frame:'年度之轮提供十二个象征性的关注点，不是十二个月的事件预测。它适合年度反思，不适合替代计划或承诺。',question:'哪一个月相/位置让你想到一个需要提前照顾的领域？'},
  five:{frame:'五牌阵把处境分成几个互相关联的层面；重点是关系与张力，而不是逐牌关键词。',question:'这些牌中，哪两张放在一起最让你不舒服？为什么？'}
};
const THEME_ORDER=['career','creative','relationship','choice','reflection','long_cycle','present','self'];
function profile(card,orientation){
  const base=CARD_BY_ID[card.card_id]||{}; const tr=base.waite_part_iii?.translation||''; const quote=base.waite_part_iii?.quote||'';
  const stripMd=t=>String(t||'').replace(/\*\*/g,''); const parts=tr.split(/逆位[：:]/); const upFull=stripMd(parts[0]||tr||quote); const up=cut(upFull.replace(/占卜义[：:]/g,'。').replace(/图像[^。]*。/,'').replace(/[。；;]+$/,'').trim(),260); const rev=cut(stripMd(parts[1]||'').replace(/[。；;]+$/,''),260);
  const arc=base.arcana_type==='major'?'大阿尔卡那':`${SUITS[base.suit]||base.suit||''}${base.rank?' · '+base.rank:''}`;
  const fallback=orientation==='reversed'?'逆位不自动等于正位的反义；它可能表示阻滞、内化、过度、减弱或延迟，具体要看位置与问题。':'该牌没有可解析的完整中文条目；保留原典缺口，不用现代套话补齐。';
  return {base,tr,quote,up,rev,arc,fallback};
}
function orientationText(p,orientation){
  if(orientation==='reversed'&&p.rev) return `逆位时，传统条目给出：${p.rev}。这只是解释路径之一；本报告不把逆位简化成正位的反义词。`;
  if(orientation==='upright'&&p.up) return `正位时，传统条目集中在：${p.up}`;
  if(p.quote&&!p.tr) return `中文译文未完整解析；英文条目保留为证据，不把未翻译内容自动补写。`;
  return '本牌缺少可解析的中文传统条目；不做确定性补写。';
}
function questionLine(qa){
  if(!qa.has_question)return '这次没有命名问题。牌阵被当作一次注意力的练习，报告不编造你的处境。';
  return `你把问题表述为：“${cut(qa.raw,120)}”。下面把它当作主题线索，而不是已经知道的事实。`;
}
function themeText(t,c,orientation,strategy){
  const T=THEME[t]||THEME.custom;
  return `${T.lens}${orientation==='reversed'?' 逆位提醒：这里的困难可能不是“坏”，而是某种力量还没有找到出口。':''} ${T.action}`;
}
const MAJOR_LENS={'RWS-00':'愚者把注意力放在尚未命名的起点：开放与暴露同时存在。','RWS-01':'魔术师关注意志、工具与表达之间的连接：有力量不等于有方向。','RWS-02':'女祭司把注意力带向尚未说出的知识：沉默、直觉与被保留的部分。','RWS-03':'皇后讨论生成、照顾与丰盛：给予也需要边界。','RWS-04':'皇帝讨论结构、责任与秩序：稳定可能保护，也可能僵化。','RWS-05':'教皇讨论传统、教导与合法性：继承的权威需要被重新理解。','RWS-06':'恋人讨论选择、结合与价值排序：关系不是没有代价的吸引。','RWS-07':'战车讨论方向、意志与推进：速度不能替代校正。','RWS-08':'力量讨论柔韧的承受与自我调节：真正的力量未必是压制。','RWS-09':'隐者讨论退后、审视与内在尺度：独处不是逃避。','RWS-10':'命运之轮讨论周期与转折：变化不等于命运已经写好。','RWS-11':'正义讨论衡量、责任与后果：公平需要事实，而不只是感受。','RWS-12':'倒吊人讨论悬置与视角转换：停顿也可能是主动的。','RWS-13':'死神讨论结束、转化与不可逆：结束不是失败的证据。','RWS-14':'节制讨论调配、节奏与整合：极端之间需要可承受的比例。','RWS-15':'恶魔讨论束缚、欲望与依赖：看见锁链不等于立刻自由。','RWS-16':'高塔讨论结构崩塌与真相显露：破坏也可能清除虚假的安全。','RWS-17':'星星讨论修复、希望与远景：希望不是保证。','RWS-18':'月亮讨论不确定、恐惧与想象：阴影需要被命名，而不是被当成事实。','RWS-19':'太阳讨论清晰、生命力与可见性：光亮也可能让人忽略阴影。','RWS-20':'审判讨论召唤、回顾与重新决定：过去需要被重新听见。','RWS-21':'世界讨论完成、整合与下一个循环：完成不是终点。'};
function cardLens(base,orientation){
  const suit=base.suit;
  const suitText=base.arcana_type==='major'?(MAJOR_LENS[base.card_id]||'大阿尔卡那把问题提升为一个更大的生命主题。'):({Wands:'权杖把注意力带向行动、意志与创造的方向：它问的不是“想不想”，而是“愿意为此做什么”。',Cups:'圣杯把注意力带向情感、关系与想象：它描述的是一种被感受的结构，不是对他人内心的读取。',Swords:'宝剑把注意力带向判断、沟通与冲突：它要求区分事实、解释与恐惧，而不是把尖锐的语言当成真相。',Pentacles:'星币把注意力带向资源、身体与长期建造：它关心可承担的条件，而不是一夜之间的结果。'}[suit]||'这张牌缺少可解析的花色语境；保留一般性。');
  const rank=base.rank;
  const rankMap={Ace:'它处在序列的开端：一个尚未定形的起点。',Two:'它处在两者之间：选择、对照或尚未稳定的平衡。',Three:'它来到初步成形：需要第三项、协作或一次可见的推进。',Four:'它倾向于结构、停驻或边界：稳定与停滞可能只隔一线。',Five:'它进入摩擦：冲突、失落或必须重新分配资源。',Six:'它开始重新调节：修复、交换或从中心移开一步。',Seven:'它面对考验：评估、等待与选择代价。',Eight:'它要求熟练与重复：力量在练习中显现，也可能变成惯性。',Nine:'它接近完成前的临界：积累、疲惫或独自承担。',Ten:'它抵达一个周期的尽头：完成、过量或必须交还。'};
  const rankText=base.arcana_type==='major'?'这张大牌的主题具有跨情境的重量；但仍需放回具体位置，避免把原型当成事件判决。':(base.court_rank?'宫廷牌不是固定人格测验；它更适合作为一种角色、姿态或关系位置来读。':(rankMap[base.rank]||''));
  const rev=orientation==='reversed'?'逆位让这张牌的主题不再直线展开：可能是延迟、内化、过度、减弱或方向改变，具体由位置决定。':'';
  return `${suitText}${rankText}${rev}`;
}
function citationList(packet){
  return (packet.source_passages||[]).slice(0,20).map((p,i)=>({citation_id:`CIT-${String(i+1).padStart(2,'0')}`,source_id:(p.source_ids||[])[0]||'UNKNOWN',record_id:p.record_id,locator:p.locator||'',passage_id:p.passage_id,quote:cut(p.quote,180),claim_supported:'该段落支持对应卡的 Waite/Book T 文本层；不自动支持现实事件预测。',rights_status:p.rights_status}));
}
function spreadFrame(spreadId){return SPREAD_STRATEGY[spreadId]||SPREAD_STRATEGY.three}
export function buildRuleReading(packet,{question=packet?.question||'',themeOverride=null}={}){
  const cards=packet?.card_evidence||[]; const spreadId=packet?.spread_id||'three'; const spread=SPREADS[spreadId]||SPREADS.three; const qa=analyzeQuestion(question); const rel=analyzeRelations(packet); const plan=buildInterpretationPlan(packet,qa,rel,{id:'traditional-tarot',version:'1.0.0'}); const frame=spreadFrame(spreadId); const theme=(themeOverride&&THEME[themeOverride])?themeOverride:(THEME[qa.category]?qa.category:'custom'); const citations=citationList(packet);
  const cardReadings=cards.map((c,idx)=>{
    const p=profile(c,c.orientation); const spreadPos=spread?.positions?.[idx]||{}; const posName=c.position_name_zh||c.position?.name_zh||spreadPos.name_zh||c.position_id||`位置 ${idx+1}`; const fn=c.position_function_zh||c.position?.function_zh||spreadPos.function_zh||'该位置的功能未在牌阵定义中解析。';
    const source=`${p.base.record_id||'—'} · ${p.arc} · ${ORIENT[c.orientation]||c.orientation}`;
    const text=`${posName} · ${p.base.name_zh||c.name_zh}（${ORIENT[c.orientation]||c.orientation}）\n${fn}。${orientationText(p,c.orientation)}\n${cardLens(p.base,c.orientation)}\n证据层：${source}；${p.quote?'有可引用的 Waite Part III 条目':'没有可引用的 Part III 条目，保留缺口'}。`;
    return {card_id:c.card_id,name_zh:p.base.name_zh||c.name_zh,position_id:c.position_id,position_name_zh:posName,summary:`${cardLens(p.base,c.orientation)}${p.up?` 传统条目：${cut(p.up,150)}。`:''}`.replace(/。+/g,'。'),orientation:c.orientation,tradition:'rws / Waite 1910/1922',image_status:c.image?.status||'UNVERIFIED',position_function:fn,reading:text,source_passage_ids:citations.filter(x=>x.record_id===c.record_id).map(x=>x.passage_id),claim_ids:[]};
  });
  const names=cards.map(c=>c.name_zh).join('、');
  const obs=rel.observations||[];
  const relationText=obs.length?obs.map(o=>`- ${o.statement}${o.provenance?`（来源：${o.provenance}）`:''}`).join('\n'):'- 本牌阵没有足够的预设关系；以下只做位置与象征的结构观察，不制造确定联系。';
  const reversed=cards.filter(c=>c.orientation==='reversed').length; const majors=cards.filter(c=>CARD_BY_ID[c.card_id]?.arcana_type==='major').length;
  const overview=`${frame.frame}\n\n本牌阵为「${spread?.name_zh||spreadId}」，共 ${cards.length} 张。${qa.has_question?`问题的主题被系统识别为「${THEME[theme].label}」；你可以修正这个识别，报告不会把它当成你的全部意图。`:'由于问题为空，报告不推断你的处境。'}\n${names} 组成这组牌；正位 ${cards.length-reversed} 张、逆位 ${reversed} 张，大牌 ${majors} 张。数量是结构观察，不是命运概率。`;
  const core=cards.length===1?`${cards[0].name_zh}不是对问题的判决，而是一个可携带的象征。它把注意力从“答案是什么”移向“你正在用什么方式看这件事”。\n\n${questionLine(qa)}\n\n${frame.question}`:`这组牌的核心不是一句“答案”，而是 ${names} 在各自位置上形成的张力。${cards[0]?`${cards[0].name_zh}提供了入口，` :''}${cards[cards.length-1]?`${cards[cards.length-1].name_zh}把视线带向趋向。`:'牌阵没有足够的牌来形成结构。'}\n\n${questionLine(qa)}\n\n${frame.question}`;
  const synthesis=`${THEME[theme].lens} 这组牌（${names}）更适合被读作一张处境地图：先看中心/入口，再看阻力、资源与趋向。${relationText.split('\n')[0]?.replace(/^- /,'')||''}\n\n如果要把它们合成一句话：不要急着把 ${names} 变成对未来的判决；先指出哪一张牌承载了你已经知道的困难，哪一张牌承载了你还没有允许自己看见的资源。问题越具体，越应把解释收回到可验证的行动，而不是扩大确定性。`;
  const alt=`另一种读法会把 ${reversed?`逆位牌（${cards.filter(c=>c.orientation==='reversed').map(c=>c.name_zh).join('、')}）`:`第一张牌 ${cards[0]?.name_zh||''}`} 当作真正的中心，而把其余牌视为对它不够诚实的修饰。此读法只有在你能说明为什么这个位置具有优先性时才成立；否则它只是把熟悉的东西放大了。${qa.high_risk_any?' 这个问题涉及高风险领域，任何读法都不应替代专业意见。':''}`;
  const actions=`1. ${THEME[theme].action}\n2. 回看 ${cards[0]?.name_zh||'第一张牌'} 所在的位置：这里需要的是行动、等待，还是重新命名问题？\n3. 选一张你最想立刻解释掉的牌，保留它的歧义二十四小时；不必马上决定它“好”或“坏”。\n4. 若问题涉及健康、法律、财务或他人内心，请把牌面留在象征层，寻求相应专业意见。`;
  const reflections=[frame.question,`${cards[0]?.name_zh||'第一张牌'}在你心中最像哪一种经验？`,`如果 ${cards[cards.length-1]?.name_zh||'最后一张牌'} 只是一种方向而不是结果，你愿意先做哪一个可逆的小步？`,'这组牌里，哪一个联系是牌阵规定的，哪一个是你刚刚补上的？'];
  const boundaries=[...new Set(['本报告由 ARCANA 规则引擎生成，不调用模型，不声称通灵或预测。','Waite Part III 中文仍为 machine_draft；原典条目不等于对现实事件的保证。','图像未人工目验处，不生成图像学结论。','Book T 1912 只作为 Golden Dawn 文本见证，不建立 RWS 一对一身份。','候选宫廷/跨传统关系不写成已证实事实。',...highRiskBoundary(qa.high_risk)])];
  return {
    schema_version:'1.0.0',generator:'arcana-rule-reading',generator_version:'1.0.0',title:`${spread?.name_zh||'牌阵'} · ${names}`,question:qa.raw||null,
    facts:{spread_id:spreadId,spread_name:spread?.name_zh||spreadId,card_count:cards.length,cards:cards.map(c=>({card_id:c.card_id,position_id:c.position_id,orientation:c.orientation}))},
    theme:{id:theme,label:THEME[theme].label,question_analysis:qa},
    sections:{overview,core,positions:cardReadings.map(c=>c.reading).join('\n\n'),relations:relationText,question_synthesis:synthesis,alternative:alt,actions,evidence:`共 ${citations.length} 条可引用原典段落。${citations.length?'引用列表见下方。':'本牌阵没有可展示的直接原典段落，报告保留证据缺口。'}`},
    card_readings:cardReadings, relations:obs, synthesis:{text:synthesis,counter_reading:alt}, alternatives:[{reading:alt,condition:'当你能说明另一位置为何具有优先性时。'},{reading:'把全部牌平均阅读，通常会得到一份没有中心的清单；本报告的牌阵策略反对这种平均化。',condition:'当问题需要结构而非关键词时。'}], reflections, citations, boundaries,
    gaps:(packet.research_gaps||[]).slice(0,10).map(g=>`${g.card_id||'全局'}：${g.kind}`),
    knowledge_snapshot_id:packet.knowledge_snapshot_id||SNAPSHOT.id, methodology:{id:'traditional-tarot',version:'1.0.0'},model:{provider:'none',status:'RULE_ENGINE',model:'arcana-rule-reading-1.0'},audit:{status:'LOCAL_DETERMINISTIC',checks:[],repair_attempts:0},generated_at:new Date().toISOString()
  };
}
export { THEME, SPREAD_STRATEGY };
