# Guide des Bonnes Pratiques de Développement p5.js

Ce guide rassemble les standards et recommandations d'ingénierie logicielle pour le développement d'applications interactives performantes, maintenables et élégantes avec **p5.js**, particulièrement adaptées aux simulations physiques et aux **Steering Behaviors** (systèmes multi-agents).

---

## 1. Cycle de Vie et Structure Globale d'un Sketch

### 1.1 Séparation stricte des responsabilités
- **`preload()`** : Réservé **exclusivement** au chargement asynchrone des assets (images, sons, polices avec `loadImage()`, `loadSound()`, `loadFont()`). Aucune logique métier ni instanciation physique complexe ne doit y figurer.
- **`setup()`** : Initialisation du Canvas (`createCanvas(windowWidth, windowHeight)`), configuration du framerate (`frameRate(60)`), initialisation des gestionnaires d'événements et instanciation initiale des objets (`Vehicle`, cibles, obstacles).
- **`draw()`** : Boucle de rendu à 60 FPS. Ne doit servir que de chef d'orchestre :
  1. Effacer le fond (`background(...)`).
  2. Mettre à jour la physique des agents (`applyBehaviors()`, `update()`, `edges()`).
  3. Effectuer le rendu visuel (`show()`, `renderDebug()`).
- **`windowResized()`** : Ajustement dynamique de la taille du canvas avec `resizeCanvas(windowWidth, windowHeight)` pour garantir la réactivité plein écran.

---

## 2. Programmation Orientée Objet (POO) & Modularité

### 2.1 La règle d'or : Un fichier = Une classe
- Chaque classe réside dans son propre fichier portant son nom exact en PascalCase (ex: `Vehicle.js`, `Obstacle.js`, `Player.js`, `Missile.js`).
- Seules exceptions tolérées : petites structures d'assistance internes ou énumérations strictement locales au fichier.

### 2.2 Ordre d'inclusion dans `index.html`
Les scripts doivent être importés dans un ordre strict respectant la hiérarchie de dépendances :
```html
<!-- 1. Bibliothèques externes -->
<script src="libraries/p5.min.js"></script>
<script src="libraries/p5.sound.min.js"></script>

<!-- 2. Classe de base universelle -->
<script src="vehicle.js"></script>

<!-- 3. Sous-classes dérivées de Vehicle -->
<script src="target.js"></script>
<script src="obstacle.js"></script>
<script src="missile.js"></script>
<script src="player.js"></script>

<!-- 4. Orchestrateur principal -->
<script src="sketch.js"></script>
```

---

## 3. Optimisation des Performances & Gestion de la Mémoire

### 3.1 Gestion du Garbage Collector (GC)
La création répétée d'objets `p5.Vector` dans la boucle `draw()` (60 fois par seconde pour des dizaines ou centaines d'agents) déclenche des pauses fréquentes du Garbage Collector, provoquant des saccades ("stuttering").

- **À ÉVITER** dans les boucles de rendu :
  ```javascript
  // Mauvaise pratique : alloue des dizaines d'objets temporaires par seconde
  for (let v of vehicles) {
    let diff = p5.Vector.sub(target, v.pos);
    let randomOffset = createVector(random(-1, 1), random(-1, 1));
  }
  ```
- **BONNE PRATIQUE** : Réutilisation des vecteurs ou opérations en place :
  ```javascript
  // Bonne pratique : muter des propriétés existantes ou limiter l'allocation
  v.acc.set(0, 0); // Réinitialiser le vecteur existant sans réallouer
  ```

### 3.2 Isolation des contextes graphiques (`push()` et `pop()`)
- Chaque objet responsable de son rendu dans `show()` doit encapsuler ses transformations géométriques et ses styles graphiques entre `push()` et `pop()`.
- Cela garantit qu'un appel à `translate()`, `rotate()`, `fill()` ou `stroke()` n'affecte pas les autres objets de la scène.
```javascript
show() {
  push();
  translate(this.pos.x, this.pos.y);
  rotate(this.vel.heading());
  fill(this.color);
  noStroke();
  // Dessin du sprite ou de la géométrie locale
  triangle(-this.r, -this.r / 2, -this.r, this.r / 2, this.r, 0);
  pop();
}
```

### 3.3 Optimisation des calculs de distance
- Pour tester si deux entités sont à portée ou en collision, privilégier la distance au carré (`distSq` ou `p5.Vector.sub().magSq()`) plutôt que `dist()` ou `mag()`, afin d'éviter le calcul coûteux d'une racine carrée (`Math.sqrt`).

---

## 4. Pratiques de Débogage Visuel

1. **Propriété statique globale `Vehicle.debug`** :
   Permet d'activer ou désactiver globalement l'affichage des vecteurs de force, zones de détection, cercles de déambulation (`wander`) ou boîtes d'évitement.
2. **Bascule interactive** :
   Dans `keyPressed()`, associer une touche (ex: `'d'` ou `'D'`) pour inverser `Vehicle.debug = !Vehicle.debug;`.
3. **Convention de couleurs pour le débogage** :
   - **Vert** : Vitesse désirée (`desiredSpeed`).
   - **Rouge** : Force de pilotage appliquée (`steeringForce`).
   - **Blanc / Gris en pointillés** : Lignes de projection future ou axes d'anticipation.
   - **Jaune / Cyan** : Boîtes d'évitement ou cercles de rayon d'arrivée / détection.

---

## 5. Style de Code et Lisibilité

- Utiliser `const` et `let` ; bannir formellement `var`.
- Commenter les étapes des calculs mathématiques (Étape 1 : Vitesse désirée, Étape 2 : Force de pilotage = désirée - actuelle).
- Séparer nettement la physique (méthode `update()`) du rendu graphique (méthode `show()`).
