# Architecture du Projet - Steering Behaviors (p5.js)
Master 2 IA2 - Université Cadi Ayyad Marrakech (2026-2027)

Ce document formalise les règles architecturales strictes, les principes de conception orientée objet et le catalogue complet des **Steering Behaviors** basés sur les travaux fondateurs de Craig Reynolds (*GDC 1999: "Steering Behaviors For Autonomous Characters"*).

---

## 1. Vision et Modèle Théorique de Craig Reynolds

Dans son article fondateur, Craig Reynolds structure le comportement des agents autonomes selon une hiérarchie en trois niveaux distincts :

```mermaid
flowchart TD
    A["1. Action Selection / Strategy<br><i>(Objectifs de haut niveau : patrouiller, attaquer, survivre)</i>"] --> B["2. Steering Behaviors<br><i>(Calcul des forces de pilotage : seek, arrive, avoid, flock)</i>"]
    B --> C["3. Locomotion<br><i>(Physique locale : intégration d'Euler, frottements, rendu graphique)</i>"]
```

### 1.1 Le Modèle Mathématique du Véhicule
Chaque agent est modélisé comme un véhicule ponctuel possédant une masse $m$ (par défaut $m = 1$), une position $\vec{p}$, une vitesse $\vec{v}$, une orientation $\theta = \text{heading}(\vec{v})$, une vitesse maximale $v_{\max}$ et une force maximale appliquable $f_{\max}$.

### 1.2 La Formule Fondamentale de Reynolds
Tous les comportements de pilotage de Reynolds reposent sur la même formule canonique :
$$\vec{F}_{\text{steering}} = \text{truncate}\left(\vec{V}_{\text{desired}} - \vec{V}_{\text{current}}, f_{\max}\right)$$

1. **Étape 1 (Intention)** : Calcul de la **vitesse désirée** ($\vec{V}_{\text{desired}}$), orientée vers la cible ou l'objectif, à magnitude $v_{\max}$.
2. **Étape 2 (Pilotage)** : Calcul de la **force de pilotage** nécessaire pour faire converger la vitesse actuelle vers la vitesse désirée.
3. **Étape 3 (Limitation)** : La force est tronquée par $f_{\max}$ afin de préserver l'inertie et un mouvement fluide et organique.

### 1.3 Intégration Dynamique (Locomotion)
À chaque frame de la boucle p5 (`draw`) :
$$\vec{a} \leftarrow \vec{a} + \frac{\vec{F}_{\text{steering}}}{m}$$
$$\vec{v} \leftarrow \text{truncate}\left(\vec{v} + \vec{a}, v_{\max}\right)$$
$$\vec{p} \leftarrow \vec{p} + \vec{v}$$
$$\vec{a} \leftarrow \vec{0} \quad \text{(réinitialisation systématique de l'accélération)}$$

---

## 2. Les Règles d'Or de l'Architecture Logicielle

Toute contribution et tout développement dans ce projet doivent scrupuleusement se conformer aux quatre règles d'or ci-dessous :

### Règle 1 : Une classe maximum par fichier
- Chaque classe possède son propre fichier dédié nommé exactement comme la classe en notation camelCase ou PascalCase (ex: `Vehicle.js`, `Obstacle.js`, `Player.js`, `Missile.js`).
- Aucune déclaration de classe multiple dans un même fichier n'est tolérée (exception unique : petite structure utilitaire interne privée et locale).

### Règle 2 : Tout élément graphique animé est un `Vehicle`
- Tout objet visuel qui se déplace, oscille ou interagit avec l'environnement DOIT être une instance directe de `Vehicle` ou hériter d'une classe dérivée de `Vehicle`.
- Il utilise les mécanismes d'accumulation de forces (`applyForce`) et de mise à jour physique (`update`).

### Règle 3 : Les éléments fixes ou statiques sont AUSSI des `Vehicle`
- Les obstacles (rochers, murs, bornes), les cibles statiques (`Target`), les zones de ravitaillement ou les pièges DOIVENT dériver de `Vehicle`.
- Un élément fixe est simplement un véhicule configuré avec :
  ```javascript
  this.maxSpeed = 0; // ou vitesse nulle
  this.isStatic = true;
  ```
- **Avantage clé** : cela permet à tout moment de rendre un obstacle mobile (ex: patrouille d'obstacles, dérive dans l'espace) sans aucune refonte d'architecture.

### Règle 4 : Spécialisation stricte par sous-classes
Toute entité possédant des comportements métiers, un rendu spécifique ou des règles particulières dérive directement ou indirectement de `Vehicle` :
- `Player extends Vehicle` : Vaisseau ou personnage contrôlé par le joueur.
- `Enemy extends Vehicle` : Ennemi avec comportement de poursuite (`pursue`) ou patrouille.
- `Missile extends Vehicle` : Projectile autoguidé avec `seek`/`pursue` et durée de vie.
- `Obstacle extends Vehicle` : Éléments du décor évitables via `avoidObstacles`.
- `BouncingBall extends Target` : Cible rebondissant sur les bords.
- `FloatingScore extends Vehicle` : Texte de score s'élevant avec décélération (`arrive`).
- `Snake extends Vehicle` : Chaîne articulée de véhicules se suivant par `arrive`.

```mermaid
classDiagram
    Vehicle <|-- Target
    Vehicle <|-- Obstacle
    Vehicle <|-- Player
    Vehicle <|-- Enemy
    Vehicle <|-- Missile
    Vehicle <|-- FloatingScore
    Vehicle <|-- Snake
    Target <|-- BouncingBall

    class Vehicle {
        +Vector pos
        +Vector vel
        +Vector acc
        +Number maxSpeed
        +Number maxForce
        +Number r
        +applyForce(force)
        +update()
        +show()
        +seek(target)
        +flee(target)
        +arrive(target, slowingDistance)
        +pursue(vehicle)
        +evade(vehicle)
        +wander()
        +avoidObstacles(obstacles)
        +flock(boids)
    }

    class Obstacle {
        +Boolean isStatic
        +Number radius
    }

    class Player {
        +handleInput()
    }

    class Missile {
        +Vehicle target
        +Number lifespan
    }
```

---

## 3. Catalogue Complet des Steering Behaviors (Craig Reynolds - GDC 1999)

L'article de Craig Reynolds identifie et formalise les comportements standards suivants :

### 3.1 Comportements Individuels Simples

| Comportement | Description Mathématique & Principe |
| :--- | :--- |
| **1. Seek** | Vitesse désirée $\vec{V}_d = \text{normalize}(\vec{P}_{\text{target}} - \vec{P}) \times v_{\max}$. Pousse le véhicule directement vers la cible statique. |
| **2. Flee** | Inverse exact de Seek : $\vec{V}_d = \text{normalize}(\vec{P} - \vec{P}_{\text{target}}) \times v_{\max}$. Éloigne le véhicule d'une menace. |
| **3. Pursuit** | Prédiction de la position future de la cible dynamique : $\vec{P}_{\text{future}} = \vec{P}_{\text{target}} + \vec{V}_{\text{target}} \times T$, où $T = \frac{d}{v_{\max}}$. Applique ensuite `seek` sur cette position anticipée. |
| **4. Evade** | Inverse de Pursuit : prédiction de la position future de la menace et application de `flee` vers cette coordonnée anticipée. |
| **5. Offset Pursuit** | Poursuite avec maintien d'une position relative fixe dans le repère local de la cible (idéal pour les formations de vol en escadrille). |
| **6. Arrival** | Variateur de vitesse selon la distance $d$ à la cible : si $d < r_{\text{slowing}}$, la vitesse désirée décroît proportionnellement : $\vec{V}_d = \text{normalize}(\vec{\Delta}) \times \left(v_{\max} \cdot \frac{d}{r}\right)$. Empêche le véhicule d'osciller autour de la cible. |
| **7. Wander** | Déambulation fluide sans à-coups : projection d'un cercle imaginaire à une distance $d$ devant le véhicule, placement d'un point cible sur ce cercle à un angle $\theta$, et variation aléatoire continue de cet angle $\Delta \theta \in [-\delta, +\delta]$. |
| **8. Obstacle Avoidance** | Détection anticipée via un cylindre / boîte de projection rectangulaire devant le véhicule. Si un obstacle intersecte ce volume, génération d'une force latérale de répulsion orthogonale et optionnellement d'une force de freinage proportionnelle à la proximité. |
| **9. Path Following** | Suivi d'un chemin polyline : projection future de la position de l'agent, projection orthogonale sur le segment le plus proche, puis ciblage d'un point situé un peu plus loin sur le chemin (`target = projectedPoint + lookAhead`). |
| **10. Wall Following & Containment** | **Containment** : Si l'agent s'approche des limites d'un périmètre ou sort du champ de navigation, une force de répulsion normale aux murs est appliquée. **Wall Following** : L'agent longe une surface murale à distance constante. |
| **11. Flow Field Following** | L'espace est discrétisé en une grille de vecteurs (champ vectoriel). Le véhicule échantillonne le vecteur à sa position courante et l'utilise directement comme vitesse désirée. |
| **12. Unaligned Collision Avoidance** | Détection des risques de collision mutuelle entre plusieurs véhicules en mouvement libre. Calcul du moment de rapprochement minimal ($t_{\text{cpa}}$). Si la distance future estimée est inférieure à un seuil de sécurité, une force d'évitement latérale d'urgence est produite. |

---

### 3.2 Comportements de Groupe (Flocking & Boids)

Dans son article, Reynolds réintègre ses célèbres règles de vie artificielle (Boids 1987) et les complète pour les groupes :

| Comportement | Description Mathématique & Principe |
| :--- | :--- |
| **13. Separation** | Répulsion à l'égard de tous les voisins situés à l'intérieur d'un rayon de confort critique : $\vec{F}_{\text{sep}} = \sum \frac{\vec{P} - \vec{P}_{\text{voisin}}}{d^2}$. |
| **14. Cohesion** | Force de rappel vers le centre de masse (barycentre des positions) des voisins visibles. Calculé via un `seek` dirigé vers le centre moyen. |
| **15. Alignment** | Alignement de la vitesse de l'agent sur la moyenne des vecteurs vitesse de ses voisins visibles. |
| **16. Flocking** | Synthèse des 3 forces élémentaires : $\vec{F}_{\text{flock}} = w_1 \vec{F}_{\text{sep}} + w_2 \vec{F}_{\text{align}} + w_3 \vec{F}_{\text{coh}}$. |
| **17. Leader Following** | Un véhicule suit un meneur désigné en ciblant un point d'offset situé derrière lui (`arrive`). S'il se trouve par mégarde directement dans le cône frontal d'avancement du leader, il s'écarte immédiatement par répulsion latérale. |
| **18. Queuing** | Régulation de flux dans un goulet d'étranglement : lorsqu'un agent en mouvement détecte qu'un autre agent est arrêté ou avance plus lentement immédiatement devant lui, il freine et attend son tour. |

---

## 4. Stratégies de Combinaison des Forces

Plusieurs forces de pilotage agissent simultanément sur un même véhicule (ex: *Arrive* vers l'objectif + *Avoid Obstacles* + *Separation*). Reynolds propose deux techniques d'arbitrage :

### 4.1 Combinaison Linéaire Pondérée (Weighted Blending)
Chaque comportement renvoie un vecteur force $\vec{f}_i$, pondéré par un coefficient $w_i$ :
$$\vec{F}_{\text{total}} = \text{truncate}\left(\sum_{i} w_i \vec{f}_i, f_{\max}\right)$$
*Exemple :* `forceTotale = (fObstacles * 3.0) + (fSeparation * 1.5) + (fSeek * 1.0);`

### 4.2 Allocation Prioritaire d'Accélération (Prioritized Dicing)
Les forces sont évaluées par ordre décroissant de priorité (1: Évitement d'obstacles d'urgence, 2: Séparation, 3: Objectif de trajectoire). On accumule les forces tant que le budget total ne dépasse pas $f_{\max}$ :
```javascript
applyPrioritizedForce(force) {
  let remainingForce = this.maxForce - this.acc.mag();
  if (remainingForce <= 0) return;
  force.limit(remainingForce);
  this.acc.add(force);
}
```

---

## 5. Pratiques de Développement & Débogage dans ce Projet

1. **Isolation stricte dans `show()`** : Toujours utiliser `push()` et `pop()` pour que les styles et transformations géométriques ne polluent pas les autres éléments.
2. **Mode Débogage interactif** :
   - Variable statique `Vehicle.debug = false;`
   - Activée/désactivée par la touche `'d'` dans `sketch.js`.
   - Affiche les cercles de projection, les vecteurs de force, les boîtes d'évitement et les cibles anticipées.
3. **Réutilisation de vecteurs** : Ne pas recréer de vecteurs inutiles dans `draw()` pour ménager le Garbage Collector de JavaScript.
4. **Gestion des bords** :
   - Mode tore / rebouclage : méthode `edges()` ou `wrap()`.
   - Mode boîte fermée / rebond : méthode `bounce()`.
   - Mode répulsion / confinement : comportement `containment()`.
