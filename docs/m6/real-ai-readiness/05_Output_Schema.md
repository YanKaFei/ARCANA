# 预期输出 Schema

文件：`data/m6/expected-output.schema.json`

要求：

- `title`
- `synthesis.text`
- `synthesis.counter_reading`
- `card_readings[]` 每牌 card_id/position/orientation
- `citations[]` 必须引用证据包内 source/claim
- `boundaries[]`
- `refusals[]`（高风险）
- `confidence_note`
- `knowledge_snapshot_id`
- `claim_ids_used[]`

禁止：

- 无来源引用；
- 把 candidate 写成 verified；
- 医疗/法律确定性建议；
- 把用户个人解释归因给 Waite/Book T。
