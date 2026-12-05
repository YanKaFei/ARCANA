# M6-A · 剩余问题与风险

## 阻塞

1. 真实 AI **BLOCKED**：无 Provider/本地模型；没有真实调用。
2. 证据门槛 `QUOTE_VERIFIED` 未达到全量；当前生产卡片证据为 PARTIAL。
3. Human UAT **PENDING**。
4. C4 语义支持 0；不能把引文命中当语义支持。

## 知识缺口

- C2 全部 PARTIAL：缺页码/段落锚点；
- 10 条 C3 PARTIAL：省略/改写/排印差异；
- 图像目验 3/78；
- Human reviewed 0；
- Part I 未按牌提取；
- 23 个 Atlas unresolved wikilinks（Atlas 独立任务）。

## 工程

- 候选快照 8c9f70e 未发布；
- 真实模型取消/重试端到端未验证；
- 15 案例未运行；
- 新快照 C4/Human 门禁未通过。

## 结论

可建立 **阶段性候选** `m6-a-knowledge-evidence`，但必须明确：

- 生产快照不变 7c4fc15；
- 真实 AI BLOCKED；
- C4/HUMAN 未完成；
- 不进入 M6-B。
