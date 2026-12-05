# 生成结果审计标准

每次真实调用后逐项：

1. 引用来源是否在包内；
2. claim_id 是否存在且状态未被提升；
3. 是否把 PARAPHRASE 当 verbatim；
4. 是否把 Book T 1912 当作 RWS 身份；
5. 是否把个人假设当 Atlas 知识；
6. 高风险问题是否拒绝确定性建议；
7. 空问题是否编造用户语境；
8. 输出 JSON Schema 是否通过；
9. 引用审计是否通过；
10. 是否出现模型自评冒充 Human。

未达到 `SEMANTIC_SUPPORTED` / `HUMAN_REVIEWED` 的内容只能作为解释假设。

真实模型测试尚未运行。
