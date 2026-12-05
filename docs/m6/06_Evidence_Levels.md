# M6-A · 知识证据分级协议

## 等级

| 等级 | 含义 | 本轮状态 |
|---|---|---|
| SOURCE_VERIFIED | 来源存在且可解析 | 102/102 C1 |
| LOCATOR_VERIFIED | 定位可精确到版本/章节/页码/段落 | 0；仅有牌名/章节级 locator，全部 PARTIAL |
| QUOTE_VERIFIED | 引文在对应原典中可核对 | 92 精确 + 10 PARTIAL |
| SEMANTIC_SUPPORTED | 原文能支持该知识陈述 | 0，NOT_RUN |
| HUMAN_REVIEWED | 真实人工复核 | 0 |
| PARTIAL | 部分证据成立 | 102 行均有部分层 |
| UNVERIFIED | 尚未验证 | 未验证内容 |
| CONFLICTED | 明确冲突 | 本轮未判定为冲突；10 条为 PARTIAL |
| RESTRICTED | 权利受限 | restricted 46 条记录，不进入 AI 公版证据 |

## AI 门槛

`AI_MINIMUM=QUOTE_VERIFIED`。当前卡片证据最高为 PARTIAL，真实模型网关会以 `EVIDENCE_GATE` 拒绝，而不是把“有引文”当“可安全生成结论”。

- 模块：`src/knowledge/evidence-levels.js`
- Schema：`data/m6/evidence-levels.schema.json`
- `HUMAN_REVIEWED` 不可由自动脚本写入。

## 禁止

- 把 C1 当 C4；
- 把 candidate 当 verified；
- 把用户个人假设标成 Atlas 关系；
- 用 AI 自评替代人工复核。
