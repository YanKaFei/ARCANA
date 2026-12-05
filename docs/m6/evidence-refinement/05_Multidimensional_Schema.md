# 多维证据 Schema

文件：`data/m6/evidence-record.schema.json`

独立维度：

- source_status
- locator_status
- quote_status
- semantic_status
- review_status
- rights_status
- tradition
- claim_type
- conflict_status
- snapshot_id
- aggregate_level（仅聚合展示）

规则：

- 维度不可被单一 `QUOTE_VERIFIED` 覆盖；
- `PARTIAL` 可以聚合展示，但不能替代维度；
- 旧数据不会因迁移自动升级；
- `HUMAN_REVIEWED` 只能人工写入。

代码：`src/knowledge/evidence-levels.js`、`src/knowledge/ai-policy.js`。
