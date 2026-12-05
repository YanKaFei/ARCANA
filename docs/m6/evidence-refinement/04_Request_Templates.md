# 三个真实模型测试请求模板

文件：

- `data/m6/request-templates/single.json`
- `three.json`
- `celtic.json`

模板只包含测试文本、固定牌阵、Claim 引用和模型参数；不含真实用户问题、不含 Key。

调用前必须：

1. 服务端启动并配置 Provider；
2. `M4_ALLOW_CLOUD`（云端）或本地 Provider；
3. 明确 consent；
4. Claim 资格通过；
5. 设置 `M4_MAX_CALLS` / `M4_TOKEN_BUDGET`；
6. 记录一次调用的 request_id / 响应 / 引用审计。

状态：**PREPARED_NOT_RUN**。
