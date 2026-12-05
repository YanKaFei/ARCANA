# 10 条 PARTIAL 引文差异

| 卡牌 | Part | 分类 | 说明 |
|---|---|---|---|
| RWS-00 | III | EXCERPT_WITH_OMISSION | 句中有省略/合并 |
| RWS-01 | II | EXCERPT_WITH_OMISSION | “A youthful figure ...” 省略号压缩 |
| RWS-10 | III | NORMALIZED_MATCH | 原文 `for ​ tune` 零宽/空格，规范化后匹配 |
| RWS-12 | II | PARAPHRASE | “The gallows forms ...” 改写原文 |
| RWS-15 | III | EXCERPT_WITH_OMISSION | 原文有零宽分隔；句尾压缩 |
| RWS-17 | III | EXCERPT_WITH_OMISSION | 逗号/句读差异 |
| RWS-40 | II | EXCERPT_WITH_OMISSION | 牌面描述被截短 |
| RWS-40 | III | PARAPHRASE | M6-A3 复核：Part III Cups Five 有对应句；存储文本是转述/节选，不是 Part II 误归属。M6-A2 MISATTRIBUTED 已撤回 |
| RWS-54 | II | EXCERPT_WITH_OMISSION | 牌面描述被压缩 |
| RWS-54 | III | EXCERPT_WITH_OMISSION | 句尾有省略/变体 |

规则：

- 意译/截短不得标为 verbatim；
- 保留原字段；
- DEF-001（P2 paraphrase review）形成独立 Atlas 任务；M6-A2 P1 撤回记录保留；
- 不因本轮分类自动修改 Atlas。

文件：`data/m6/partial-diff.json`。
