# 真实 AI 启动门禁

## 必须全部满足

- [ ] 显式用户授权；Human UAT 不被冒充
- [ ] Provider 已配置；health 可见
- [ ] `M6_ALLOWED_SNAPSHOT=7c4fc15`
- [ ] 服务端 evidence registry + Claim hash 校验
- [ ] 至少一个 Claim 满足 `traditional-tarot` 或 `source-study`
- [ ] 权利/righs 过滤通过
- [ ] `M4_MAX_CALLS` / `M4_TOKEN_BUDGET` 设置
- [ ] 15 案例中至少 3 个最小包已人工确认
- [ ] 输出 Schema、引用审计、拒绝路径已准备
- [ ] 记录真实调用日志（不含 Key）

## 当前结果

- 真实 Provider：**未配置**
- 真实调用：**0**
- 云端资格 Claim：**0**
- Human Reviewed：**0**
- **不满足启动门禁**

## 结论

现在**不能**仅配置模型就开始正式 M6-B1 验收；仍需：
1. 至少一条 Claim 获得 Human Reviewed / SEMANTIC_SUPPORTED；
2. 配置并跑一次受控真实调用；
3. 通过输出引用审计；
4. 不把本轮准备状态称为 AI 通过。
