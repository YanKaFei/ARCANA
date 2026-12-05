<div align="center">
  <img src="docs/readme/hero.png" alt="ARCANA — ein Atlas der Divination, Symbolik und des Rituals" width="100%" />
  <br />
  <sub>ARCANA · THE ART OF DIVINATION</sub>
  <h1>ARCANA</h1>
  <p><strong>Eine Plattform für Tarot-Divination und symbolische Forschung — aus okkultem Wissen, Tarot-Regeln und digitalem Ritual.</strong></p>
  <p>
    <a href="README.md">中文</a> ·
    <a href="README.en.md">English</a> ·
    <a href="README.de.md">Deutsch</a> ·
    <a href="README.fr.md">Français</a> ·
    <a href="README.ja.md">日本語</a>
  </p>
</div>

<div align="center">
  <img src="docs/readme/triptych.png" alt="ARCANA drei Räume: Ritual, Lesung, Archiv" width="100%" />
  <br />
  <sub>Ritual · Lesung · Archiv — drei Räume, ein Tisch</sub>
</div>

---

> ARCANA ist keine Vorhersagemaschine.  
> Es ist ein sorgfältig gedeckter Tisch: Karten, Positionen, Quellen und deine Frage nehmen ihren Platz ein.  
> Es entscheidet nicht über dein Schicksal. Es bringt das noch Unbenannte zurück ins Licht.

## Die Schwelle

ARCANA ist ein Tarot-Ritual der Aufmerksamkeit. Die 78 Karten des Rider–Waite–Smith-Decks, vierzehn Legesysteme, Primärquellen und die eigenen Kompositionsregeln von ARCANA liegen auf einem Tisch. Daraus entstehen nachvollziehbare und reproduzierbare Lesungen.

**Zur Laufzeit wird kein großes Sprachmodell aufgerufen. Es gibt keinen API-Schlüssel und keinen externen Modelldienst.** Das Geheimnisvolle entsteht aus Komposition, Material, Sprache und Ritual — nicht aus der Illusion, „die KI sei klug“.

<div align="center">
  <img src="docs/readme/gate.png" alt="ARCANA Startseite: Astrolabium und der einzige Eingang" width="92%" />
  <br />
  <sub>Die Startseite · nur eine Schwelle</sub>
</div>

## Sieben Räume

| Raum | Was du tun kannst |
|---|---|
| **Ritual** | Eine automatische oder selbst geführte Legung beginnen: Frage, Mischen, Schneiden, Ziehen, Aufdecken |
| **Lesung** | Zuerst die knappe Ebene, dann die vollständige Deutung und die Primärquellen |
| **Atlas** | 78 RWS-Karten, Forschungstiefe, Quellenweg und Wissenslücken betrachten |
| **Journal** | Karten, Positionen, Einwilligung zur Frage und die vollständige Lesung bewahren; Markdown / JSON exportieren |
| **Sammlung** | Karten, Lesungen, Quellen und persönliche Beziehungen sammeln |
| **Konstellation** | Karten, Fragen und Wissenseinträge in einer Beziehungskarte zusammenführen |
| **Rad der Zeit** | Symbolische Zeitlesungen durch Jahr, Mondphasen und Legesysteme |

<div align="center">
  <img src="docs/readme/reading.png" alt="ARCANA vollständige Lesung: Legung, Positionen und mehrdimensionale Deutung" width="92%" />
  <br />
  <sub>Die Leseseite · Karten vor der Deutung, Deutung vor dem Schluss</sub>
</div>

<div align="center">
  <img src="docs/readme/cards.png" alt="Die achtundsiebzig Rider–Waite–Smith-Karten" width="100%" />
  <br />
  <sub>Achtundsiebzig Karten, nicht achtundsiebzig Antworten</sub>
</div>

## Drei Ebenen der Lesung

| Ebene | Inhalt |
|---|---|
| **Knapp** | Kernthema, Bezug zur Frage, Kartenpositionen, Beziehungen der Karten, ein Schritt zum Mitnehmen |
| **Vollständig** | Struktur der Legung, Position und Ausrichtung, Komposition, eine alternative Lesart, Handlung und Reflexion |
| **Primärquellen** | Englischer Text, chinesische Übersetzung, Fundstelle, Übersetzungsstatus, Evidenzgrad und Grenzen |

Alle drei Ebenen stammen aus **derselben Sitzung, derselben Legung und demselben Wissensstand**.  
Der Bericht ist eine deterministische Ausgabe der Regel-Engine — keine improvisierte Modellantwort und keine menschliche Nachbearbeitung.

<div align="center">
  <img src="docs/readme/anatomy.png" alt="ARCANA drei Lesungsebenen: knapp, vollständig, Quellen" width="100%" />
  <br />
  <sub>Eine Lesung, drei Atemzüge</sub>
</div>

## Erkenntnishaltung

- Produktions-Wissensstand: `7c4fc15`.
- 78 Karten, 197 Claims und nachvollziehbare Textschichten von Waite / Book T.
- Zitate, chinesische Entwürfe, Bildbeobachtungen, Kandidatenbeziehungen und ARCANA-Interpretation bleiben streng getrennt.
- `DEF-001` bleibt zur Prüfung isoliert; die 16 Kandidatenbeziehungen der Hofkarten werden nicht als gesicherte Fakten dargestellt.
- **Human Reviewed = 0.** ARCANA gibt Agentenprüfung nicht als menschliche Zertifizierung aus.
- Es wird kein ungeprüfter Wissensstand veröffentlicht; der schreibgeschützte Arcanum Atlas wird nicht verändert.

## Technisches Gerüst

- Vite 7 · native ES-Module · Mehrseiten-Anwendung
- Native SVG- / Canvas- / Three.js-Ritualszenen
- Lokale Regel-Engine: `arcana-rule-reading`
- IndexedDB-Personenarchiv · JSON- / Markdown-Sicherung
- Kein Modell-Gateway, kein API-Schlüssel, keine Cloud-Synchronisierung

```bash
npm install
npm run dev -- --host 127.0.0.1 --port 5180
npm run build
npm test
```

## Projektstatus

Dies ist ein **Produktkandidat M6-R2**, kein kommerziell fertiges Produkt.

- Kartenabdeckung: 78 / 78
- Legesysteme: 14 / 14
- Tatsächliche vollständige Berichte: 12
- Modellanfragen der Website: 0
- Human UAT: PENDING
- Eigenes Deck, Abonnement, Cloud-Synchronisierung: **nicht umgesetzt und hier nicht behauptet**

## Dokumentation

- [Regelbasierte Lesungsberichte](docs/m6/rule-based-tarot/reports/index.json)
- [Inhaltliche Feinung und Grenzen](docs/m6/reading-quality/README.md)
- [Produktpositionierung und Lieferung](docs/m6/rule-based-tarot/README.md)
- [Wissensstand und Evidenzprüfung](docs/m6/)

## Dank

Die Rider–Waite–Smith-Bilder und Waites Primärtext sind gemeinfrei. Book T wird separat als Textzeuge der Golden Dawn zitiert.  
Forschung, Übersetzung und ARCANA-Anwendung sind getrennt gekennzeichnet und geben sich nicht füreinander aus.

<div align="center">
  <sub>THE CARDS DO NOT COMMAND. THEY ASK.</sub>
  <br />
  <sub>Die Karten befehlen nicht. Sie fragen.</sub>
</div>
