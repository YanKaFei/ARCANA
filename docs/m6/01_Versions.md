# M6-A · 两个项目实际版本

## ARCANA

| 项 | 值 |
|---|---|
| HEAD | `ac4ceca` |
| 分支 | `m6-a-knowledge-evidence` |
| 产品候选 | `m5-product-candidate` / `m5-candidate-close` |
| Personal DB | v3 |
| Backup | 1.2.0 |
| 生产知识快照 | **7c4fc15** |
| VDS | v2.0 Candidate |
| 真实 AI | **BLOCKED** |

## Arcanum Atlas

- 审计期间 HEAD：先 `beef53e`，随后实际前进到 **`8c9f70e`**
- 工作区：clean
- 最近提交：M80-M85；Mathers 78-card meanings、Book T refs、Papus/Gebelin 进展
- 只读方式：`git archive 8c9f70e vault/records vault/relationships` → ARCANA 内部；未运行 Atlas 脚本、未改 Atlas。
- 当前生产 ARCANA **仍使用 7c4fc15**，未因 Atlas 前进自动升级。

## 结论

Atlas 已前进，但生产快照未自动跟随。`8c9f70e` 仅建立为 **candidate**，未发布。
