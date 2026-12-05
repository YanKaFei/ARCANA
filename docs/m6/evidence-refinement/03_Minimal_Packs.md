# 三个最小证据包

文件：`data/m6/evidence-packs/`

| Case | 牌阵 | 卡牌 | Claim | 状态 |
|---|---|---|---:|---|
| M6-A-01 | 单牌 | 1 | 3 | CLAIM_LEVEL_PARTIAL_AGGREGATE |
| M6-A-02 | 三牌 | 3 | 9 | 同上 |
| M6-A-04 | 凯尔特十字 | 10 | 30 | 同上 |

每个包包含：

- 固定卡牌 ID / 位置 / 朝向；
- 允许 Claim ID；
- 禁止 Claim ID；
- 引文与定位；
- semantic/review/rights；
- 降级：证据不足 → symbolic-reflection，不作原典断言。

**没有降低标准**：包不把 INDIRECT/candidate 当作确定原典证据；不把 Agent 标记为 Human。
