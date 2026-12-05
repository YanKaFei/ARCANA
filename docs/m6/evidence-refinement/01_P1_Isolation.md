# M6-A3 · P1 知识缺陷复核与隔离

## 结论：M6-A2 的 P1 分类被**撤回**

M6-A2 曾将 RWS-40 Part III 判为 `MISATTRIBUTED`，理由是该引文在 Part II。  
M6-A3 重新核查 Part III 的 **CUPS Five** 段：

> It is a card of loss, but something remains over; three have been taken, but two are left...

RWS-40 Part III 的存储文本是：

> A card of loss, but something remains over; three taken, two left...

这是 **PARAPHRASE / EXCERPT_WITH_OMISSION**，不是 Part II 误归属。  
所以：

- M6-A2 `MISATTRIBUTED` 是分类器错误；
- 不存在已确认的 P1 misattribution；
- 原审计历史保留在 `data/m6/audit-history/`；
- 不修改 Atlas；
- 不覆盖生产快照。

## DEF-001

仍建立缺陷记录，因为该条目**不是逐字原文**：

- `DEF-001`
- 严重度 P2
- 状态 `PARAPHRASE_REVIEW`
- 卡牌 RWS-40 / Part III
- 展示：保留原文，但明确标注“复核中 / 转述”；不得标成逐字原文
- AI：从 **source-study** 禁用；traditional 需不确定性；本地/云端证据资格均为 false
- 独立 Atlas 任务：补 verbatim 或显式 paraphrase flag

## 隔离

- Claim `CLM-RWS-40-WAITE-III` 标记 `defect_id=DEF-001`；
- 资格矩阵 `forbidden=true`；
- 服务端 claim policy 拒绝该 Claim；
- Evidence Packet 不把该 Part III 引文作为原典证据发送；
- 页面显示“知识条目复核中”，不冒充准确原文。
