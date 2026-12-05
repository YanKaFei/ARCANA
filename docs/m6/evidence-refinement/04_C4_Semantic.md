# C4 逐项语义审阅

方法：

- 确定性引文/定位比对；
- Agent 语义分类；
- **没有 Human Reviewed**。

结果：

| 语义状态 | 数量 |
|---|---:|
| DIRECT_SUPPORT | 170 |
| PARTIAL_SUPPORT | 11 |
| INDIRECT_INFERENCE | 16 |
| CONTRADICTED | 0（M6-A2 的 1 条已复核为 PARAPHRASE） |
| NOT_REVIEWED | 0 |
| HUMAN_REVIEWED | **0** |

直接支持最多来自“原典段落确实记载该文本”这一 Claim 层；不等于整张牌的所有现代解释都成立。  
Book T Claim 只支持 1912 witness，不是 RWS 已证实身份。

文件：`data/m6/c4-review.json`、`data/m6/c4-semantic.json`、`data/m6/review-queue.json`。
