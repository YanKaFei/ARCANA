# 网关伪造证据负向测试

真实调用：**0**。所有测试在证据校验前返回，不触达 Provider。

| 攻击/错误 | 返回 |
|---|---|
| 伪造 evidence_status=QUOTE_VERIFIED | 403 EVIDENCE_VERIFICATION_FAILED |
| 伪造 source_id | 403 EVIDENCE_VERIFICATION_FAILED |
| 篡改引文 | 403 EVIDENCE_VERIFICATION_FAILED |
| 伪造 claim_id | 403 UNKNOWN_CLAIM |
| 未批准快照 8c9f70e | 403 SNAPSHOT_BLOCKED |
| 未达证据门槛 | 403 EVIDENCE_GATE |
| 合格 Claim + traditional-tarot | 证据通过，但因无云授权返回 503 MODEL_BLOCKED |
| 无 Origin / 外源 Origin | 403 ORIGIN_DENIED |

服务端不信任客户端提交的 `evidence_level`、`semantic_status`、`rights_status`、`source_id`、`snapshot_id`。

文件：`reports/m6a2-gateway-forgery.json`、`reports/m6a2-claim-policy.json`。
