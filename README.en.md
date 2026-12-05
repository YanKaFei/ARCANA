<div align="center">
  <img src="docs/readme/hero.png" alt="ARCANA — an atlas of divination, symbolism and ritual" width="100%" />
  <br />
  <sub>ARCANA · THE ART OF DIVINATION</sub>
  <h1>ARCANA</h1>
  <p><strong>A platform for tarot divination and symbolic research, built from occult knowledge, tarot rules and digital ritual.</strong></p>
  <p>
    <a href="README.md">中文</a> ·
    <a href="README.en.md">English</a> ·
    <a href="README.de.md">Deutsch</a> ·
    <a href="README.fr.md">Français</a> ·
    <a href="README.ja.md">日本語</a>
  </p>
</div>

<div align="center">
  <img src="docs/readme/triptych.png" alt="ARCANA three spaces: ritual, reading, archive" width="100%" />
  <br />
  <sub>Ritual · Reading · Archive — three spaces, one table</sub>
</div>

---

> ARCANA is not a prediction machine.  
> It is a table, carefully set: the cards, their positions, the sources and your question each take their place.  
> It does not decide your fate. It brings what has not yet been named back into the light.

## The Threshold

ARCANA is a tarot ritual of attention. It brings the 78 Rider–Waite–Smith cards, fourteen spreads, primary-source evidence and ARCANA’s own composition rules to one table, producing readings that are traceable and reproducible.

**No large language model is called at runtime. No API key is required. No external model service is involved.** The mystery comes from composition, material, language and ritual — not from the illusion that “AI is clever”.

<div align="center">
  <img src="docs/readme/gate.png" alt="ARCANA home: the astrolabe and the single entrance" width="92%" />
  <br />
  <sub>The home page · one threshold only</sub>
</div>

## Seven Spaces

| Space | What you can do |
|---|---|
| **Ritual** | Begin an automatic or self-directed reading: question, shuffle, cut, choose, reveal |
| **Reading** | Read the concise layer, then the full interpretation and primary sources |
| **Atlas** | Browse 78 RWS cards, research depth, source trail and knowledge gaps |
| **Journal** | Preserve cards, positions, question consent and the full reading; export Markdown / JSON |
| **Collection** | Keep cards, readings, sources and personal relations |
| **Constellation** | Place your cards, questions and knowledge records into one relation map |
| **Wheel of Time** | Symbolic time readings through the year, lunar phases and spreads |

<div align="center">
  <img src="docs/readme/reading.png" alt="ARCANA full reading: spread, positions and a multidimensional interpretation" width="92%" />
  <br />
  <sub>The reading page · cards before explanation, explanation before conclusion</sub>
</div>

<div align="center">
  <img src="docs/readme/cards.png" alt="The seventy-eight Rider–Waite–Smith cards" width="100%" />
  <br />
  <sub>Seventy-eight cards, not seventy-eight answers</sub>
</div>

## Three Layers of Reading

| Layer | Content |
|---|---|
| **Concise** | Core tension, relation to the question, card positions, relations between cards, one step to carry away |
| **Full** | Spread structure, position and orientation, composition, an alternative reading, action and reflection |
| **Primary sources** | English text, Chinese translation, locator, translation status, evidence level and limits |

All three layers come from **the same session, the same spread and the same knowledge snapshot**.  
The report is a deterministic output of the rule engine — not an improvised model response and not human retouching.

<div align="center">
  <img src="docs/readme/anatomy.png" alt="ARCANA three reading layers: concise, full, primary sources" width="100%" />
  <br />
  <sub>One reading, three breaths</sub>
</div>

## Epistemic Position

- Production knowledge snapshot: `7c4fc15`.
- 78 cards, 197 claims and traceable Waite / Book T textual layers.
- Citations, Chinese drafts, image observations, candidate relations and ARCANA’s contemporary interpretation are kept strictly separate.
- `DEF-001` remains quarantined for review; the 16 court-card candidate relations are not presented as established facts.
- **Human Reviewed = 0.** ARCANA does not pass agent review off as human certification.
- No unapproved knowledge snapshot is published; the read-only Arcanum Atlas is not modified.

## Technical Skeleton

- Vite 7 · native ES modules · multi-page
- Native SVG / Canvas / Three.js ritual scenes
- Local rule engine: `arcana-rule-reading`
- IndexedDB personal archive · JSON / Markdown backup
- No model gateway, no API key, no cloud sync

```bash
npm install
npm run dev -- --host 127.0.0.1 --port 5180
npm run build
npm test
```

## Project Status

This is an **M6-R2 product candidate**, not a commercially finished product.

- Card coverage: 78 / 78
- Spreads: 14 / 14
- Actual full reports: 12
- Model requests from the site: 0
- Human UAT: PENDING
- Original deck, paid subscription, cloud sync: **not implemented; not claimed here**

## Documentation

- [Rule-based reading reports](docs/m6/rule-based-tarot/reports/index.json)
- [Content refinement and boundaries](docs/m6/reading-quality/README.md)
- [Product positioning and delivery](docs/m6/rule-based-tarot/README.md)
- [Knowledge snapshot and evidence audit](docs/m6/)

## Acknowledgements

The Rider–Waite–Smith images and Waite’s primary text are in the public domain. Book T is cited separately as a Golden Dawn textual witness.  
Research, translation and ARCANA’s contemporary application are labelled separately. They do not impersonate one another.

<div align="center">
  <sub>THE CARDS DO NOT COMMAND. THEY ASK.</sub>
  <br />
  <sub>牌不命令。牌只提问。</sub>
</div>
