# 102 条引文定位

Witness：`WIT-WAITE-1910-WS`，Wikisource rendered text；public domain。

每个 locator 包含：

- card_id / part / card locator
- witness_id / chapter
- `char_start` / `char_end`
- `paragraph_id`（上下文哈希）
- `quote_sha256`
- `match_status`

结果：

| 状态 | 数量 |
|---|---:|
| EXACT_MATCH | 92 |
| NORMALIZED_MATCH | 1（RWS-10 Part III，零宽字符） |
| EXCERPT_WITH_OMISSION | 7 |
| PARAPHRASE | 1 |
| PARAPHRASE (RWS-40) | 1 |
| 合计 | 102 |

没有伪造纸本页码。定位是数字 witness 字符范围 + 自建段落哈希，可重新解析。

文件：`data/m6/locators.json`、`data/m6/witnesses/waite-pictorial-key-1910.json`。
