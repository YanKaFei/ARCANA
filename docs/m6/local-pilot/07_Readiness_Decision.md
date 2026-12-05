# 启动判断

现在是否只需配置模型及授权调用，即可开始？

- **环境**：硬件足够（M2 Max/32GB），但 Ollama/LM Studio/模型都不存在。
- **受控本地试点**：安装并启动后，**是**；只差本地模型与一次明确授权。
- **正式 M6-B1**：**不是**；Human Reviewed 仍为 0，cloud eligibility=0，且没有真实调用审计。

在本轮缺模型/授权的事实下，不能建立 `m6-p0-local-pilot` Tag。  
状态保持 `LOCAL_PILOT_BLOCKED`。
