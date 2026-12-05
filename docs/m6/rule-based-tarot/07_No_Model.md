# 无模型运行

- 正式网站不依赖 5196 Gateway；
- 不使用 11434 Ollama；
- 不配置 API Key；
- 完整释读在浏览器内执行规则引擎。

网络检测：实际页面请求 30 个静态资源，`modelRequests=[]`。  
报告：`no-model-network.json`。

未做真实离线断网测试；只验证无模型请求。
