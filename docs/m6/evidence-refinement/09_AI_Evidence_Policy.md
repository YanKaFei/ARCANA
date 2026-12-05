# 证据级 AI 使用策略

不再只用整张卡片的单一 aggregate 状态。

## 模式

| 模式 | 允许 |
|---|---|
| source-study | 原典研究：locator + quote + DIRECT_SUPPORT |
| traditional-tarot | 传统释读：DIRECT/PARTIAL + quote/locator |
| symbolic-reflection | 证据不足时降级；不作原典断言 |

Claim 级策略在 `src/knowledge/ai-policy.js`：

- `claimAllowed(claim, mode)`；
- `allowedClaims`；
- `downgradeForGaps`。

## 门槛

- 伪造 source/status/rights 由服务端拒绝；
- 无合适 Claim 不得调用真实模型；
- 证据不足显示降级，不静默降低门槛；
- 模式切换不能绕过隐私/权利。

## 当前

Claim 级策略可通过单牌/三牌/复杂牌阵证据包；真实 Provider 仍未配置，因此最终 **MODEL_BLOCKED**。
