# M6-A · 真实 AI 网关预检

文件：`server/m4-gateway.mjs`。

## 已核查/修补

| 项 | 状态 |
|---|---|
| Key 只在服务端 | PASS；浏览器/备份/日志无 Key |
| Provider Adapter | deepseek/openai/anthropic/ollama/lmstudio |
| 本地模型 | ollama/lmstudio 不需要 M4_ALLOW_CLOUD |
| 云端 | 需 `M4_ALLOW_CLOUD=1` + 用户 consent |
| 证据门槛 | 非 mock 必须 `card_evidence[*].evidence_status >= QUOTE_VERIFIED` |
| 快照门槛 | 只允许 `M6_ALLOWED_SNAPSHOT`（默认 7c4fc15） |
| CORS | 仅默认本地 5180/5195；无 Origin/外源 403 |
| Body 上限 | 2MB |
| 超时/重试 | 60s；openai-compatible 重试 2 次 |
| 输出 | 要求 JSON；解析失败 MODEL_JSON_INVALID |
| Token | max_tokens 4000；成本不估算 |
| 取消 | 客户端 AbortSignal 45s；服务端 60s |
| 日志 | 不打印 Key/请求正文 |
| 真实调用 | **0**；无 Key，状态 BLOCKED |

## 关键测试

- 无 Origin POST：403 ORIGIN_DENIED
- 恶意 Origin：403 ORIGIN_DENIED
- 本地 Origin + deepseek + PARTIAL 证据：403 EVIDENCE_GATE
- `/api/health`：只返回 configured 布尔值和 allowed snapshot，不返回 Key

## 结论

网关可以安全拒绝未达证据门槛/错误来源的请求。  
**真实模型仍 BLOCKED；没有发起付费调用。**

## 未完成

- 真实 Provider 的取消/重试端到端；
- token 成本估算；
- 真实模型输出质量；
- 真实模型引用语义支持（C4）。
