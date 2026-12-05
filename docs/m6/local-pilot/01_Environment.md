# 本机模型环境报告

实际检测（2026-12-04，非敏感状态）：

| 项 | 结果 |
|---|---|
| 芯片 | Apple M2 Max |
| 架构 | arm64 |
| 内存 | 32 GB |
| CPU | 12 核 |
| Metal | Metal 4 |
| macOS | 27.0.1 / 26A434 |
| Ollama | **已按用户要求删除**；不再安装或监听 11434 |
| LM Studio | 未发现 App/CLI；1234 未监听 |
| 本地模型文件 | 已按用户要求删除；无 qwen2.5 模型 |
| Gateway | 未在试点配置下运行 |
| Gateway providers | 未启动 ollama 试点配置 |
| 其他端口 | 8080 未监听 |
| Key 读取 | 未读取任何 API Key |
| 自动安装 | 未安装软件、未下载模型 |

文件：`reports/m6p0-env.json`。

## 结论

硬件足够；Ollama 已安装。当前阻断点是 **9GB 模型下载未完成**，不是硬件或授权。
