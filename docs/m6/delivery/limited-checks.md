# M6-R2 有限范围核查

测试数据为隔离临时数据；不涉及真实用户档案。

## A. 版本可追溯性

- 现有 12 份报告的生成器版本均为 `arcana-rule-reading 1.0.0`。
- M6-R 与 M6-R2 的文本变化记录在 Git 检查点，但**没有独立的每报告内容版本号**。
- 结论：**部分通过**。没有数据损坏；但仅凭报告字段无法区分两次内容修订。未在本轮引入新版本体系。

## B. 私人问题是否间接保存

- 修复前：完整规则报告可能把问题文本写入 `rule_reading.sections`，即使 `question_saved=false`。
- 修复：`rule_reading` 只在 `questionSaved=true` 时写入。
- 未授权测试结果：`archive.question=null`、`question_saved=false`、`rule_reading=null`。
- 结论：**PASS**。

## C. JSON 备份恢复

- 隔离上下文 A：生成并保存一份含规则报告的档案，导出 envelope。
- 隔离上下文 B：导入 envelope。
- 结果：`accepted=1`、`conflicts=0`；恢复后 `rule_reading` 仍在，`sections=8`。
- 结论：**PASS**。
- 证据：`backup-restore.json`。

## D. Markdown 导出

- 对授权保存的档案调用 `markdownFor`。
- 结果：包含 `## 完整释读`，长度 2395 字符。
- 结论：**PASS**。

## E. 规则更新是否改写历史

- `rule_reading` 以生成时快照、生成器版本和 sections 存储；没有自动重算路径。
- 恢复后保留原版本；未观察到自动改写。
- 结论：**PASS**（仅验证存储路径，不等于长期兼容性保证）。
