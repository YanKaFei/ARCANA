<div align="center">
  <img src="docs/readme/hero.png" alt="ARCANA · 秘仪 — 以神秘学、塔罗与仪式构成的象征研究平台" width="100%" />
  <br />
  <sub>ARCANA · THE ART OF DIVINATION</sub>
  <h1>秘 仪</h1>
  <p><strong>以神秘学知识、塔罗规则与数字仪式构成的占卜与象征研究平台。</strong></p>
  <p>
    <a href="README.md">中文</a> ·
    <a href="README.en.md">English</a> ·
    <a href="README.de.md">Deutsch</a> ·
    <a href="README.fr.md">Français</a> ·
    <a href="README.ja.md">日本語</a>
  </p>
</div>

<div align="center">
  <img src="docs/readme/triptych.png" alt="ARCANA 三个空间：仪式、释读、手记" width="100%" />
  <br />
  <sub>仪式 · 释读 · 手记 —— 三个空间，一张桌子</sub>
</div>

---

> 秘仪不是一台预测机器。  
> 它是一张被认真布置的桌子：牌面、位置、原典与你的问题各就其位。  
> 它不替你裁决命运，只把那些尚未被命名的东西，放回光下。

## 门 · The Threshold

ARCANA 是一场关于注意力的塔罗仪式。它把 Rider–Waite–Smith 的 78 张牌、十四种牌阵、原典证据与 ARCANA 自有的组合规则放在同一张桌面上，生成可追溯、可复现的象征阅读。

网站运行时**不调用任何大语言模型，不需要 API Key，不依赖外部模型服务**。神秘感来自构图、材质、文本与仪式，而不是来自“AI 很聪明”的错觉。

<div align="center">
  <img src="docs/readme/gate.png" alt="ARCANA 首页：星盘与唯一的入口" width="92%" />
  <br />
  <sub>首页 · 只有一道门</sub>
</div>

## 七个空间

| 空间 | 你能做什么 |
|---|---|
| **秘仪** | 开启一次自动或自主的占卜：问询、洗牌、切牌、择牌、显现 |
| **释读** | 先读简明层，再进入完整释读与原典依据 |
| **秘典** | 浏览 78 张 RWS 卡牌、研究深度、原典来源与知识缺口 |
| **手记** | 保存牌面、位置、问题授权与完整释读；可导出 Markdown / JSON |
| **收藏室** | 收藏牌、释读、来源与个人关系 |
| **象征星图** | 把你的牌、问题与知识条目放回同一张关系图 |
| **时间之轮** | 以年度、月相与牌阵为象征性的时间阅读 |

<div align="center">
  <img src="docs/readme/reading.png" alt="ARCANA 完整释读：牌阵、位置与多维度解释" width="92%" />
  <br />
  <sub>结果页 · 牌先于解释，解释先于结论</sub>
</div>

<div align="center">
  <img src="docs/readme/cards.png" alt="七十八张 Rider–Waite–Smith 卡牌" width="100%" />
  <br />
  <sub>七十八张牌，不是七十八个答案</sub>
</div>

## 释读的三层

| 层 | 内容 |
|---|---|
| **简明** | 核心张力、问题关联、逐牌位置、牌与牌之间、可带走的一步 |
| **完整** | 牌阵结构、逐牌位置与正逆位、组合关系、另一种理解、行动与反思 |
| **原典研究** | 英文原文、中文翻译、文献定位、翻译状态、证据等级与边界 |

三层来自**同一会话、同一牌阵、同一知识快照**。  
报告是规则引擎的确定性输出，不是模型即兴生成，也不是人工补写。

<div align="center">
  <img src="docs/readme/anatomy.png" alt="ARCANA 三层释读结构：简明、完整、原典" width="100%" />
  <br />
  <sub>一次阅读，三层呼吸</sub>
</div>

## 知识立场

- 生产知识快照：`7c4fc15`。
- 78 张卡牌、197 条 Claim 与可追溯的 Waite / Book T 文本层。
- 原典引用、中文草稿、图像观察、候选关系与 ARCANA 当代解释严格分层。
- `DEF-001` 仍在复核隔离中；16 张宫廷牌候选关系不被写成已证实事实。
- **Human Reviewed = 0**。ARCANA 不把 Agent 审阅冒充人工认证。
- 不发布未经批准的新知识快照，不修改只读的 Arcanum Atlas。

## 技术骨架

- Vite 7 · 原生 ES Modules · 多页面
- 原生 SVG / Canvas / Three.js 仪式场景
- 本地规则引擎：`arcana-rule-reading`
- IndexedDB 私人档案 · JSON / Markdown 备份
- 无模型网关、无 API Key、无云同步

```bash
npm install
npm run dev -- --host 127.0.0.1 --port 5180
npm run build
npm test
```

## 项目状态

这是 **M6-R2 产品候选**，不是完成商业发布的最终产品。

- 78 卡覆盖：78 / 78
- 牌阵：14 / 14
- 实际完整报告：12 份
- 页面模型请求：0
- Human UAT：PENDING
- 原创牌组、付费订阅、云同步：**未实现，也不在本 README 中宣传**

## 文档

- [规则释读报告](docs/m6/rule-based-tarot/reports/index.json)
- [内容精修与边界](docs/m6/reading-quality/README.md)
- [产品定位与交付](docs/m6/rule-based-tarot/README.md)
- [知识快照与证据审计](docs/m6/)

## 致谢

Rider–Waite–Smith 图像与 Waite 原典属于公共领域；Book T 作为 Golden Dawn 文本见证被分层引用。  
研究、翻译与 ARCANA 当代应用解释分别标注，不互相冒充。

<div align="center">
  <sub>THE CARDS DO NOT COMMAND. THEY ASK.</sub>
  <br />
  <sub>牌不命令。牌只提问。</sub>
</div>
