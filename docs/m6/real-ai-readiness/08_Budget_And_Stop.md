# 调用预算与紧急停止

## 环境变量

| 变量 | 默认 | 作用 |
|---|---|---|
| `M4_MAX_CALLS` | 0 | 0 表示不限制；建议首次设为 1 |
| `M4_TOKEN_BUDGET` | 0 | 0 表示不限制；按 usage.total_tokens 累计 |
| `M6_AI_MIN_EVIDENCE` | QUOTE_VERIFIED | 卡片聚合门槛 |
| `M6_ALLOWED_SNAPSHOT` | 7c4fc15 | 只允许生产快照 |
| `M4_ALLOW_CLOUD` | 0 | 云端开关 |

## 紧急停止

1. `Ctrl-C` / kill gateway；
2. 取消 `M4_ALLOW_CLOUD`；
3. 将 `M4_MAX_CALLS` 设为已经用尽；
4. 不删除浏览器个人数据；不删除证据审计。

## 取消

客户端 `AbortSignal.timeout(45s)`；服务端上游 60s 超时；传输失败最多 2 次尝试。  
真实调用尚未执行，不能宣称取消/重试已通过真实 Provider 验收。
