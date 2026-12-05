# M6-P0 · 本地模型试点

## 状态：LOCAL_PILOT_BLOCKED

原因：

1. Ollama 0.40.21 已安装并验证 loopback，但 Qwen2.5-14B Q4_K_M 仅下载约 998MB/9GB（11%），没有可用模型；
2. 已记录用户授权；但没有可用模型，未启动 Gateway，未发起生成。
3. ARCANA Gateway 目前只有 mock configured，cloud_allowed=false。

**未建立 `m6-p0-local-pilot` Tag。**  
没有真实模型调用，没有 Mock 冒充真实输出，没有写入用户档案。

- [本机环境报告](01_Environment.md)
- [模型建议](02_Model_Recommendation.md)
- [授权与预算](03_Authorization.md)
- [固定案例与证据](04_Case_Evidence.md)
- [无运行记录](05_No_Run_Record.md)
- [下一步](06_Next_Steps.md)
