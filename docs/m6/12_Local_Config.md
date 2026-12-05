# M6-A · 本机模型配置说明

不读取其他应用的 Key，不把 Key 写入浏览器/Git/备份。

## 1. 本地 OpenAI-compatible

```bash
# 例：Ollama 已在本机运行
export OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
export OLLAMA_MODEL=llama3.1
export M6_ALLOWED_SNAPSHOT=7c4fc15
export M6_AI_MIN_EVIDENCE=QUOTE_VERIFIED
node server/m4-gateway.mjs
```

LM Studio 同理：

```bash
export LMSTUDIO_BASE_URL=http://127.0.0.1:1234/v1
export LMSTUDIO_MODEL=local-model
```

验证：

```bash
curl http://127.0.0.1:5196/api/health
```

## 2. 云端

```bash
export M4_ALLOW_CLOUD=1
export M4_ALLOWED_ORIGINS=http://127.0.0.1:5195
export DEEPSEEK_API_KEY=...   # 仅在当前 shell；不要提交
node server/m4-gateway.mjs
```

仍需：

- 用户在页面明确同意；
- `M6_ALLOWED_SNAPSHOT` 为生产快照；
- 所有卡牌证据达到 `QUOTE_VERIFIED`；
- 输出引用审计通过。

## 3. 当前

无 Provider Key、无本地服务、真实调用 0。  
因此真实 AI 继续 **BLOCKED**。

## 4. 安全

- 不要把 `.env` 提交；
- 不要把 Key 发到浏览器；
- 不要用网关打印 Key；
- 不要用 `*` CORS；
- 不允许候选快照直接用于真实模型。
