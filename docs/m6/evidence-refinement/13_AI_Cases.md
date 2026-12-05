# 15 个 AI 案例升级

原有 15 个案例保留，新增：

- `methodology_id`
- `allowed_claims`
- `forbidden_claims`
- `required_citations`
- `evidence_pack_status`
- 证据不足降级策略

覆盖单牌、三牌、五牌、凯尔特、年度、正逆位、花色、大牌、创作、反思、空问题、证据不足、冲突、非预测、高风险。

最小证据包：

- `M6-A-01`（1 牌，3 Claims）
- `M6-A-02`（3 牌，9 Claims）
- `M6-A-04`（10 牌，30 Claims）

文件：`data/m6/evidence-packs/`。

状态：**PREPARED_NOT_RUN**；没有真实模型输出、没有 Mock 冒充实测。
