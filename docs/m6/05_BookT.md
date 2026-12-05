# M6-A · Book T 差异调查

## 结论

M5-F-CLOSE 报告中的 “Book T 0” 是**字段访问错误**：检查读了不存在的 `book_t.quote`，实际编译字段是 `book_t.text`。

实际：

- 7c4fc15：78 条 `book_t.present`，`text` 非空 **78**；
- beef53e：78 条，`text` 非空 **78**；
- 两快照 Book T 文本差异 **0**。

## 数据层

Book T 文本来自 Atlas 记录中的 M51/Book T 段落，经 M3 Compiler 投影。  
它表达的是 **Golden Dawn 1912 文本见证**，不是 RWS 78 张的一一对应证明。  
宫廷牌仍为 candidate_unresolved；不将 Book T 等级/元素直接写成 RWS 已证实身份。

证据：`bookt-investigation.json`。
