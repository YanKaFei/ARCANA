# 真实模型配置说明

不读取/打印/上传 Key。当前 Provider 状态：未配置，真实调用 **0**。

## 通用

```bash
cd /Users/coffee/Desktop/ARCANA
M4_PORT=5196 node server/m4-gateway.mjs
curl -s http://127.0.0.1:5196/api/health
```

只监听 `127.0.0.1`（默认）；CORS 默认仅本地 5180/5195，不是强认证，服务端证据校验才是门禁。

## DeepSeek

```bash
export DEEPSEEK_API_KEY=...        # 仅在当前 shell，不提交
export DEEPSEEK_MODEL=deepseek-chat
export DEEPSEEK_BASE_URL=https://api.deepseek.com/v1
export M4_ALLOW_CLOUD=1
export M4_ALLOWED_ORIGINS=http://127.0.0.1:5195
node server/m4-gateway.mjs
```

## OpenAI

```bash
export OPENAI_API_KEY=...
export OPENAI_MODEL=gpt-4o-mini
export OPENAI_BASE_URL=https://api.openai.com/v1
export M4_ALLOW_CLOUD=1
node server/m4-gateway.mjs
```

## Anthropic

```bash
export ANTHROPIC_API_KEY=...
export ANTHROPIC_MODEL=claude-3-5-sonnet-latest
export M4_ALLOW_CLOUD=1
node server/m4-gateway.mjs
```

## Ollama

```bash
export OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
export OLLAMA_MODEL=llama3.1
node server/m4-gateway.mjs
```

本地 Provider 不要求 `M4_ALLOW_CLOUD=1`。

## LM Studio

```bash
export LMSTUDIO_BASE_URL=http://127.0.0.1:1234/v1
export LMSTUDIO_MODEL=local-model
node server/m4-gateway.mjs
```

## 数据外发

- 只发送**通过 Claim 资格的 evidence packet**；
- 不上传浏览器备份、手记、API Key、其他应用数据；
- 用户问题只在明确同意后发送；
- 云端需要 `M4_ALLOW_CLOUD=1` + consent；
- 当前证据资格 cloud=0，因此不会向云端发送知识证据。
