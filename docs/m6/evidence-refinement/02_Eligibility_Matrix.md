# 197 Claim 证据使用矩阵

文件：`data/m6/evidence-eligibility.json` / `.csv`

每行独立判断：

- base_meaning
- traditional_tarot
- source_study
- hypothesis_only
- uncertainty_required
- candidate
- forbidden
- local_model
- cloud_model

## 当前

| 用途 | 允许 |
|---|---:|
| 基础牌义 | 92 |
| 传统塔罗释读 | 102 |
| 原典研究 | 92 |
| 仅解释假设 | 196 |
| 需不确定性 | 197 |
| 未完成候选 | 16 |
| 完全禁止 | 1（DEF-001） |
| 本地模型 | 196 |
| 云端模型 | **0** |

限制：

- 知识准确性、Human review、权利分别判断；
- 本地可接收不等于可作原典断言；
- 云端必须 `HUMAN_REVIEWED` + 明确 consent；当前 0；
- 16 宫廷仍是 candidate_unresolved；
- 不以一个维度通过代替其他门禁。
