# 授权与预算

## 当前授权状态

- 未记录到用户对“一次真实本地模型生成”的明确授权；
- 未调用任何模型；
- 未启用云端。

## 首次试点预算

```bash
export M4_PORT=5196
export M4_ALLOW_CLOUD=0
export M4_ALLOWED_ORIGINS=http://127.0.0.1:5195
export M4_MAX_CALLS=1
export M4_TOKEN_BUDGET=6000
export OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
export OLLAMA_MODEL=qwen2.5:7b-instruct-q4_K_M
node server/m4-gateway.mjs
```

- 只允许 1 次真实调用；
- 重试不得绕过 `M4_MAX_CALLS`；
- 不扩大预算；
- 不自动启用云端回退；
- 首次结果不理想时不得偷偷重复调用。

## 数据边界

- 不发送真实手记/私人问题；
- 只发送 M6-A-02 固定测试证据包；
- 不发送 Key；
- 不把输出自动收入用户档案。
