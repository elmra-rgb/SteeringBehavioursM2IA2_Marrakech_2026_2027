# Steering Behaviors — Master 2 IA2 (2026 - 2027)

Dépôt regroupant mes réalisations autour des **Steering Behaviors** de Craig Reynolds (JavaScript / Three.js / p5.js).

---

## 🎯 Ce qu'il faut regarder en priorité

### 1. Projet principal : `3-Arrival/` — **Wild Serpent 3D** *(ce qui m'a pris le plus de temps)*
Un jeu de survie 3D en temps réel (Three.js) dans une vallée naturelle avec **5 niveaux progressifs**.
- **Concept** : Le joueur dirige un serpent 3D (à la souris ou **100 % au clavier** avec les flèches) pour manger des fruits, déclencher des combos / mode Frénésie, éviter les rochers et piéger les serpents rivaux IA et les frelons.
- **Comportements utilisés** : `seek`, `arrive` (chaîne des segments du corps), `wander`, `pursue`, `evade`, `flee`, `avoidObstacles`, `separation`, `alignment`, `cohesion`, `flock`, `followPath` et `boundaries`.
- **Ce qui m'a demandé le plus de temps et de difficultés** :
  - Transformer le serpent d'un ensemble de sphères séparées en un **corps 3D continu et homogène** (`SnakeBodyMesh3D.js`) avec une tête sculptée (`SnakeSegment3D.js`), sans qu'il ne s'étire en "spaghettis" à haute vitesse.
  - Corriger la **détection d'obstacles** pour qu'elle soit continue sans angle mort (`Vehicle3D.js`).
  - Optimiser la fluidité sur Mac M2 lors du dézoom et intégrer une navigation complète au clavier.
- **Ce dont je suis le plus fier** :
  - Le rendu organique du serpent combiné au **Mode Debug `[D]`** : il affiche les vecteurs 3D en direct, la télémétrie exacte et un panneau interactif de **21 paramètres Steering** modifiables en temps réel.

---

### 2. Projet secondaire : `2-PursueEvade/` — **Météorites vs Planètes**
Un mini-jeu spatial 2D sous **p5.js** mettant en scène des météorites qui traquent des planètes et des cibles rebondissantes.
- **Concept** : Illustration directe de la poursuite prédictive (`pursue`, avec mode classique ou loi des sinus), de l'esquive (`evade`), de la fuite (`flee`) et du `seek`, avec effets de particules, explosions et mode debug.

---

### 3. Autres dossiers d'exercices (base du TP)
- `1-Seek/` : Démonstration de base `seek` et `flee` (p5.js).
- `4-Wander/` : Expérimentation du comportement d'errance `wander` (p5.js).
- `5-RainbowFleet/` : Flotte de vaisseaux utilisant `seek`, `arrive` et `flee` (p5.js).

---

## 🚀 Lancer les projets en local
1. Installer les dépendances locales une seule fois : `npm install` (nécessaire pour Three.js et GSAP dans `3-Arrival/`).
2. Ouvrir `3-Arrival/index.html` (ou `2-PursueEvade/index.html`) avec **VS Code Live Server** (ex. `http://127.0.0.1:5500/3-Arrival/index.html`).

### Commandes dans *Wild Serpent 3D* (`3-Arrival/`)
- **Déplacement** : Souris **ou** Flèches directionnelles (`↑ ↓ ← →`)
- **Turbo** : `Espace` ou `Shift`
- **Mode Debug + Panneau Steering** : `D`
- **Caméra libre / suivi** : `C` (Clic gauche = rotation, Molette = zoom)
- **Pause / Navigation menus** : `P` / `Échap` (`↑ ↓ ← →` + `Entrée` dans les menus)

---

## 🤖 Assistants IA utilisés
- **Gemini** et **Claude** (via Antigravity IDE) : utilisés pour l'aide à la mise en place de l'architecture Three.js, la résolution de bugs de physique/rendu et l'optimisation des performances.
