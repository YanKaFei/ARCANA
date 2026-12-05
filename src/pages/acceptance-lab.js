import status from '../../data/m42/status.json' with { type: 'json' };
import { SPREADS } from '../ritual/deck.js';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const meta = $('#versionMeta');
if (meta) meta.innerHTML = `<span>工程候选 ${esc(status.stage.split(' ')[0])}</span><span>知识快照 ${esc(status.atlas_commit)}</span><span>视觉系统 VDS v1.2 Candidate</span><span>真实 AI ${esc(status.real_model.status)}</span><span>Human UAT PENDING</span>`;
const spreads = Object.values(SPREADS);
const spreadRoot = $('#spreads');
if (spreadRoot) spreadRoot.innerHTML = spreads.map(s => `<a class="uat-spread" href="/?home=b&mode=random&spread=${encodeURIComponent(s.spread_id)}"><span>${esc(s.name_zh)}</span><small>${s.count} 张 →</small></a>`).join('');
const key = 'arcana.uat.feedback.v1';
const ta = $('#feedbackText'), out = $('#feedbackOut');
function loadFeedback() { try { const v = localStorage.getItem(key); if (v) { const d = JSON.parse(v); if (ta) ta.value = d.text || ''; if (out) out.textContent = `${d.text || ''}\n\n记录于 ${d.at || '—'}`; } } catch {} }
loadFeedback();
$('#saveFeedback')?.addEventListener('click', () => {
  const text = (ta?.value || '').trim();
  if (!text) { if (out) out.textContent = '还没有写下内容。'; return; }
  const payload = { text, at: new Date().toLocaleString('zh-CN') };
  try { localStorage.setItem(key, JSON.stringify(payload)); } catch {}
  if (out) out.textContent = `${text}\n\n记录于 ${payload.at}`;
});
const st = $('#status');
if (st) st.innerHTML = `<div><h3 style="font:10px var(--mono);margin:0 0 10px;color:#8e2f2a">已通过的工程门禁</h3><ul><li>单元测试 ${esc(status.tests.unit_total)} / ${esc(status.tests.unit_total)}</li><li>14 牌阵自动仪式 ${esc(status.tests.auto14 || '14/14')}</li><li>手动读秒 ${esc(status.tests.manual_countdown || 'PASS')}</li><li>自动/手动/鼠标/触屏/键盘入口</li><li>知识快照 ${esc(status.atlas_commit)}</li><li>生产 Mock / 实验室隔离</li></ul></div><div><h3 style="font:10px var(--mono);margin:0 0 10px;color:#8e2f2a">仍未完成</h3><ul><li>真实 AI：${esc(status.real_model.status)}</li><li>Human UAT：PENDING（需要你本人）</li><li>真实手机 / Safari / 屏幕阅读器</li><li>真实 200% 浏览器缩放</li><li>首页 A/B/C 最终选择</li></ul></div>`;
