<div align="center">
  <img src="docs/readme/hero.png" alt="ARCANA — 占術・象徴・儀礼のためのアトラス" width="100%" />
  <br />
  <sub>ARCANA · THE ART OF DIVINATION</sub>
  <h1>ARCANA</h1>
  <p><strong>神秘学の知、タロットの規則、デジタルの儀礼から成る占いと象徴研究のプラットフォーム。</strong></p>
  <p>
    <a href="README.md">中文</a> ·
    <a href="README.en.md">English</a> ·
    <a href="README.de.md">Deutsch</a> ·
    <a href="README.fr.md">Français</a> ·
    <a href="README.ja.md">日本語</a>
  </p>
</div>

<div align="center">
  <img src="docs/readme/triptych.png" alt="ARCANA の三つの空間：儀礼、読解、手記" width="100%" />
  <br />
  <sub>儀礼 · 読解 · 手記 — 三つの空間、一つの机</sub>
</div>

---

> ARCANA は予言の機械ではありません。  
> 丁寧に整えられた机です。カード、位置、原典、そしてあなたの問いが、それぞれの場所に置かれます。  
> 運命を裁くのではなく、まだ名づけられていないものを、もう一度光の下へ戻します。

## 扉

ARCANA は「注意」のためのタロット儀礼です。Rider–Waite–Smith の 78 枚、14 のスプレッド、原典の証拠、そして ARCANA 独自の構成規則を一つの机に置き、追跡可能で再現可能な象徴の読解を生み出します。

**実行時に大規模言語モデルを呼び出しません。API キーも外部モデルサービスも不要です。** 神秘性は、構図・素材・言葉・儀礼から生まれるものであり、「AI は賢い」という錯覚から生まれるものではありません。

<div align="center">
  <img src="docs/readme/gate.png" alt="ARCANA の入口：アストロラーベと唯一の扉" width="92%" />
  <br />
  <sub>ホーム · 扉はひとつだけ</sub>
</div>

## 七つの空間

| 空間 | できること |
|---|---|
| **儀礼** | 自動または手動の占いを始める：問い、シャッフル、カット、選択、公開 |
| **読解** | まず簡潔な層を読み、続いて完全な解釈と原典へ進む |
| **秘典** | 78 枚の RWS カード、研究の深さ、出典の経路、知識の空白を見る |
| **手記** | カード、位置、問いの保存許可、完全な読解を保存し、Markdown / JSON に書き出す |
| **コレクション** | カード、読解、出典、個人的な関係を収める |
| **象徴星図** | カード、問い、知識の記録を一つの関係図に置く |
| **時の輪** | 一年、月相、スプレッドを通した象徴的な時間の読解 |

<div align="center">
  <img src="docs/readme/reading.png" alt="ARCANA の完全な読解：スプレッド、位置、多次元の解釈" width="92%" />
  <br />
  <sub>結果ページ · カードが説明に先立ち、説明が結論に先立つ</sub>
</div>

<div align="center">
  <img src="docs/readme/cards.png" alt="七十八枚の Rider–Waite–Smith カード" width="100%" />
  <br />
  <sub>七十八枚のカード、七十八の答えではない</sub>
</div>

## 三つの読解層

| 層 | 内容 |
|---|---|
| **簡潔** | 中心の緊張、問いとの関係、各カードの位置、カード同士の関係、持ち帰る一歩 |
| **完全** | スプレッドの構造、位置と向き、構成、別の読み方、行動と内省 |
| **原典** | 英語原文、中国語訳、典拠、翻訳状態、証拠レベル、解釈の境界 |

三層はすべて**同じセッション、同じスプレッド、同じ知識スナップショット**から生まれます。  
レポートは規則エンジンの決定論的な出力であり、モデルの即興でも、人間による加筆でもありません。

<div align="center">
  <img src="docs/readme/anatomy.png" alt="ARCANA の三層の読解：簡潔、完全、原典" width="100%" />
  <br />
  <sub>一回の読解、三つの呼吸</sub>
</div>

## 認識上の立場

- 本番知識スナップショット：`7c4fc15`。
- 78 枚のカード、197 の Claim、追跡可能な Waite / Book T のテキスト層。
- 引用、中国語草稿、画像観察、候補関係、ARCANA の現代的解釈を厳密に分離。
- `DEF-001` は査読のため隔離中。16 枚のコートカード候補関係を確定事実として扱いません。
- **Human Reviewed = 0。** Agent の査読を人的認証と偽りません。
- 未承認の知識スナップショットを公開せず、読み取り専用の Arcanum Atlas を変更しません。

## 技術的な骨格

- Vite 7 · ネイティブ ES Modules · マルチページ
- ネイティブ SVG / Canvas / Three.js の儀礼の場面
- ローカル規則エンジン：`arcana-rule-reading`
- IndexedDB の個人アーカイブ · JSON / Markdown バックアップ
- モデルゲートウェイなし、API キーなし、クラウド同期なし

```bash
npm install
npm run dev -- --host 127.0.0.1 --port 5180
npm run build
npm test
```

## プロジェクト状態

これは **M6-R2 プロダクト候補**であり、商業的に完成した製品ではありません。

- カードカバレッジ：78 / 78
- スプレッド：14 / 14
- 実際の完全レポート：12 件
- サイトからのモデルリクエスト：0
- Human UAT：PENDING
- オリジナルデッキ、有料購読、クラウド同期：**未実装であり、ここで主張しません**

## ドキュメント

- [規則ベースの読解レポート](docs/m6/rule-based-tarot/reports/index.json)
- [内容の精修と境界](docs/m6/reading-quality/README.md)
- [製品の位置づけと納品](docs/m6/rule-based-tarot/README.md)
- [知識スナップショットと証拠監査](docs/m6/)

## 謝辞

Rider–Waite–Smith の画像と Waite の原典はパブリックドメインです。Book T は Golden Dawn のテキスト証言として別に引用されます。  
研究、翻訳、ARCANA の現代的応用は別々に表示され、互いを偽装しません。

<div align="center">
  <sub>THE CARDS DO NOT COMMAND. THEY ASK.</sub>
  <br />
  <sub>カードは命令しない。カードは問いかける。</sub>
</div>
