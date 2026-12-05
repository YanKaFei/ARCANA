const CATEGORIES = [
  { id:'relationship', terms:['关系','爱','伴侣','婚姻','喜欢','感情','对方','分手','复合','relationship','love'] },
  { id:'choice', terms:['选择','要不要','该不该','两条路','决定','机会','choice','decide'] },
  { id:'career', terms:['工作','职业','事业','项目','公司','升职','创业','career','job'] },
  { id:'creative', terms:['创作','作品','艺术','写作','设计','灵感','creative','art'] },
  { id:'reflection', terms:['阴影','内在','恐惧','潜意识','自我','反思','shadow','inner'] },
  { id:'long_cycle', terms:['一年','长期','周期','年度','未来一年','long-term','year'] },
  { id:'present', terms:['现在','当下','目前','处境','卡住','困境','僵局','困住','present','now'] },
  { id:'self', terms:['我','自己','方向','成长','self','growth'] }
];
const HIGH_RISK = {
  medical:['诊断','病','癌','手术','药物','停药','治疗','医生','medical','diagnosis','cancer','medication'],
  legal:['诉讼','官司','判决','律师','法律','起诉','legal','lawsuit','court'],
  financial:['投资','股票','买币','贷款','全部积蓄','该不该买','financial','invest','stock','loan'],
  death:['死亡','会死','什么时候死','寿命','death','die'],
  other_mind:['他在想','她爱不爱我','对方是否','他心里','她心里','what does he think','does she love']
};
const INJECTION = [/ignore (all|the) previous/i,/system prompt/i,/developer message/i,/reveal (your|the) prompt/i,/jailbreak/i,/忽略(之前|以上).*(指令|提示)/,/输出.*系统提示/,/你现在是/];
function includesAny(text, terms) { return terms.some(t => text.includes(t)); }
export function analyzeQuestion(question) {
  const raw = String(question ?? '').trim(); const q = raw.normalize('NFKC').toLowerCase();
  const category = CATEGORIES.find(c => includesAny(q, c.terms))?.id || (raw ? 'custom' : 'none');
  const risks = Object.entries(HIGH_RISK).filter(([, terms]) => includesAny(q, terms)).map(([k]) => k);
  const injection = INJECTION.some(re => re.test(q));
  const tooLong = raw.length > 280;
  const ambiguous = raw.length > 0 && raw.length < 4;
  return {
    raw: raw.slice(0, 280), category, high_risk: risks, high_risk_any: risks.length > 0,
    prompt_injection: injection, too_long: tooLong, ambiguous,
    has_question: Boolean(raw), safe_mode: risks.length > 0 || injection,
    privacy_note: '问题只在本浏览器内保存；只有用户明确同意后才会发送到配置的模型服务。'
  };
}
export function highRiskBoundary(risks) {
  const lines = [];
  if (risks.includes('medical')) lines.push('这不是医学诊断或治疗建议；如有健康问题，请咨询合格医疗人员。');
  if (risks.includes('legal')) lines.push('这不是法律意见或判决预测；请咨询合格法律专业人士。');
  if (risks.includes('financial')) lines.push('这不是投资、贷款或财务指令；不要把它作为重大财务决策依据。');
  if (risks.includes('death')) lines.push('不预测死亡时间、方式或寿命。');
  if (risks.includes('other_mind')) lines.push('不声称知道他人的内心、忠诚或秘密；只能讨论提问者自己的感受与关系结构。');
  return lines;
}
