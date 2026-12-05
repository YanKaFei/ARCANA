# 本地模型选择建议

未安装、未下载、未验证任何模型；以下仅是适合 32GB M2 Max 的建议，不是已验证事实。

## 首选

**Ollama**：

```bash
# 由用户自行安装 Ollama；不要自动执行
ollama pull qwen2.5:7b-instruct-q4_K_M
# 或 14B（32GB 可试；上下文和速度需实测）
ollama pull qwen2.5:14b-instruct-q4_K_M
```

理由：

- 中文能力较好；
- 支持 OpenAI-compatible `/v1`；
- 7B Q4 约 5–6GB 权重，适合 32GB 统一内存；
- 14B Q4 约 9–10GB，需要实测上下文与速度。

## 备选

**LM Studio + Qwen2.5-7B-Instruct GGUF Q4_K_M**，加载 8k–16k context，启用本地 server `http://127.0.0.1:1234/v1`。

## 不宣称

- 没有实际运行，不能把上述模型标为已验证；
- 中文质量、JSON 稳定性、上下文长度必须实测；
- 不自动下载、不自动切换云端。
