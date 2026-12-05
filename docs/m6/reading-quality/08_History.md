# 历史释读保存

`archive.rule_reading` 新增保存：

- generator/generator_version
- knowledge_snapshot_id
- theme
- generated_at
- title/sections/citations/boundaries

历史档案不会在规则更新后自动改写；用户可重新生成，新结果作为新内容保存。  
私人问题仍遵守原有 `question_saved` 授权。

未完成：完整备份/恢复的 rule_reading 新旧版本对照尚未单独脚本化；字段随 archive 备份。
