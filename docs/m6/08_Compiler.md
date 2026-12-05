# M6-A · Knowledge Compiler 改进

## 现状

`scripts/m3-compile.mjs` 已：

- 只读 `git archive`；
- 输出 cards/records/sources/relations/search/coverage；
- 保留 rights/maturity/translation；
- 不把 proposed 升级为 accepted；
- 不发布 raw。

## 本轮改进

1. 新增证据等级模块 `src/knowledge/evidence-levels.js`；packet 不再只有 `human_reviewed / machine_draft_unreviewed` 二元状态。
2. 新增 AI 证据门槛 `gatePacketForAI`；网关在真实 Provider 前执行。
3. 新增 M6-A 审计脚本：`m6a-audit.mjs`、`m6a-c1c4.mjs`。
4. 候选快照 `beef53e` 独立生成，未 publish。

## 未做

- 没有把 102 条 C4 语义复核自动写回；
- 没有修改 Atlas；
- 没有发布新快照；
- 没有把摘要索引当全文来宣称引文存在。
