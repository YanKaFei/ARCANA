<div align="center">
  <img src="docs/readme/hero.png" alt="ARCANA — un atlas de divination, de symbolique et de rituel" width="100%" />
  <br />
  <sub>ARCANA · THE ART OF DIVINATION</sub>
  <h1>ARCANA</h1>
  <p><strong>Une plateforme de divination tarot et de recherche symbolique, tissée de savoir occulte, de règles du tarot et de rituel numérique.</strong></p>
  <p>
    <a href="README.md">中文</a> ·
    <a href="README.en.md">English</a> ·
    <a href="README.de.md">Deutsch</a> ·
    <a href="README.fr.md">Français</a> ·
    <a href="README.ja.md">日本語</a>
  </p>
</div>

<div align="center">
  <img src="docs/readme/triptych.png" alt="ARCANA trois espaces : rituel, lecture, archive" width="100%" />
  <br />
  <sub>Rituel · Lecture · Archive — trois espaces, une table</sub>
</div>

---

> ARCANA n’est pas une machine à prédire.  
> C’est une table préparée avec soin : les cartes, leurs positions, les sources et votre question y prennent place.  
> ARCANA ne tranche pas votre destin. Il ramène à la lumière ce qui n’a pas encore été nommé.

## Le Seuil

ARCANA est un rituel tarot de l’attention. Les 78 cartes Rider–Waite–Smith, quatorze tirages, les sources primaires et les règles de composition propres à ARCANA sont réunis sur une même table. Il en naît des lectures traçables et reproductibles.

**Aucun grand modèle de langage n’est appelé à l’exécution. Aucune clé API n’est requise. Aucun service de modèle externe n’intervient.** Le mystère vient de la composition, de la matière, de la langue et du rituel — non de l’illusion que « l’IA serait intelligente ».

<div align="center">
  <img src="docs/readme/gate.png" alt="Accueil ARCANA : l’astrolabe et l’unique entrée" width="92%" />
  <br />
  <sub>La page d’accueil · un seul seuil</sub>
</div>

## Sept Espaces

| Espace | Ce que vous pouvez faire |
|---|---|
| **Rituel** | Commencer un tirage automatique ou guidé : question, mélange, coupe, choix, révélation |
| **Lecture** | Lire d’abord la couche concise, puis l’interprétation complète et les sources primaires |
| **Atlas** | Parcourir les 78 cartes RWS, la profondeur de recherche, la trace des sources et les lacunes |
| **Journal** | Conserver cartes, positions, consentement à la question et lecture complète ; exporter Markdown / JSON |
| **Collection** | Garder cartes, lectures, sources et relations personnelles |
| **Constellation** | Réunir cartes, questions et notices de savoir dans une même carte relationnelle |
| **Roue du Temps** | Des lectures symboliques du temps par l’année, les phases lunaires et les tirages |

<div align="center">
  <img src="docs/readme/reading.png" alt="Lecture complète ARCANA : tirage, positions et interprétation multidimensionnelle" width="92%" />
  <br />
  <sub>La page de lecture · les cartes avant l’explication, l’explication avant la conclusion</sub>
</div>

<div align="center">
  <img src="docs/readme/cards.png" alt="Les soixante-dix-huit cartes Rider–Waite–Smith" width="100%" />
  <br />
  <sub>Soixante-dix-huit cartes, pas soixante-dix-huit réponses</sub>
</div>

## Trois Niveaux de Lecture

| Niveau | Contenu |
|---|---|
| **Concis** | Tension centrale, lien avec la question, positions, relations entre cartes, un pas à emporter |
| **Complet** | Structure du tirage, position et orientation, composition, autre lecture possible, action et réflexion |
| **Sources primaires** | Texte anglais, traduction chinoise, localisation, statut de traduction, niveau de preuve et limites |

Les trois niveaux proviennent de **la même session, du même tirage et du même instantané de connaissances**.  
Le rapport est une sortie déterministe du moteur de règles — ni réponse improvisée d’un modèle, ni retouche humaine.

<div align="center">
  <img src="docs/readme/anatomy.png" alt="ARCANA trois niveaux de lecture : concis, complet, sources" width="100%" />
  <br />
  <sub>Une lecture, trois respirations</sub>
</div>

## Position Épistémique

- Instantané de production : `7c4fc15`.
- 78 cartes, 197 claims et des couches textuelles traçables de Waite / Book T.
- Citations, brouillons chinois, observations d’images, relations candidates et interprétation contemporaine ARCANA restent strictement séparés.
- `DEF-001` reste isolé pour révision ; les 16 relations candidates des cartes de cour ne sont pas présentées comme des faits établis.
- **Human Reviewed = 0.** ARCANA ne fait pas passer la revue d’un agent pour une certification humaine.
- Aucun instantané non approuvé n’est publié ; l’Arcanum Atlas en lecture seule n’est pas modifié.

## Ossature Technique

- Vite 7 · modules ES natifs · application multi-pages
- Scènes rituelles SVG / Canvas / Three.js natives
- Moteur de règles local : `arcana-rule-reading`
- Archive personnelle IndexedDB · sauvegarde JSON / Markdown
- Ni passerelle de modèle, ni clé API, ni synchronisation cloud

```bash
npm install
npm run dev -- --host 127.0.0.1 --port 5180
npm run build
npm test
```

## État du Projet

Il s’agit d’un **candidat produit M6-R2**, non d’un produit commercial fini.

- Couverture des cartes : 78 / 78
- Tirages : 14 / 14
- Rapports complets réels : 12
- Requêtes de modèle depuis le site : 0
- Human UAT : PENDING
- Jeu original, abonnement, synchronisation cloud : **non réalisés, non revendiqués ici**

## Documentation

- [Rapports de lecture par règles](docs/m6/rule-based-tarot/reports/index.json)
- [Raffinement du contenu et limites](docs/m6/reading-quality/README.md)
- [Positionnement produit et livraison](docs/m6/rule-based-tarot/README.md)
- [Instantané de connaissances et audit des preuves](docs/m6/)

## Remerciements

Les images Rider–Waite–Smith et le texte primaire de Waite sont dans le domaine public. Book T est cité séparément comme témoin textuel de la Golden Dawn.  
Recherche, traduction et application contemporaine ARCANA sont étiquetées séparément et ne se font pas passer les unes pour les autres.

<div align="center">
  <sub>THE CARDS DO NOT COMMAND. THEY ASK.</sub>
  <br />
  <sub>Les cartes ne commandent pas. Elles interrogent.</sub>
</div>
