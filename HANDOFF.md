# HANDOFF.md - Protocole de Passation Inter-Assistants IA

> **Destinataires** : Claude Code, Gemini CLI / Antigravity, OpenAI Codex / ChatGPT, Cursor, GitHub Copilot.
> **Date de dernière mise à jour** : 2026-11-23 18:35 UTC
> **Contexte** : Master 2 IA2 Marrakech (2026-2027) - Steering Behaviors (Craig Reynolds GDC 1999) en p5.js.

---

## 1. Contexte du Projet & Objectif Global

Ce projet vise à concevoir un ensemble complet d'applications et de simulations interactives avec **p5.js** illustrant l'ensemble des comportements de pilotage (*Steering Behaviors*) théorisés par **Craig Reynolds** dans son papier de 1999 : [Steering Behaviors For Autonomous Characters](https://www.red3d.com/cwr/steer/gdc99/).

Le projet sert de support pédagogique et d'expérimentation pour le Master 2 IA2. La rigueur architecturale, la lisibilité du code et le respect de la physique des agents autonomes priment sur tout le reste.

---

## 2. Les Règles d'Or Architecturales Inviolables

Tout assistant IA reprenant ce projet **DOIT respecter rigoureusement** les principes suivants :

| Règle | Énoncé | Conséquence Pratique |
| :--- | :--- | :--- |
| **Règle 1** | **1 classe max par fichier** | Chaque classe doit être dans son propre fichier `.js` (ex: `Vehicle.js`, `Obstacle.js`, `Spaceship.js`, `Target.js`). Jamais deux classes dans le même fichier. |
| **Règle 2** | **Tout élément graphique animé est un `Vehicle`** | Tout objet en mouvement dans le canvas est une instance ou sous-classe de `Vehicle`. |
| **Règle 3** | **Les éléments fixes sont AUSSI des `Vehicle`** | Tout obstacle, cible, balise ou checkpoint statique hérite de `Vehicle` (avec `this.maxSpeed = 0` et vitesse nulle). |
| **Règle 4** | **Spécialisation par sous-classement** | Si vous devez créer un joueur, un ennemi, un missile, un serpent, des boids, etc., créez une sous-classe étendant `Vehicle`. |
| **Formule Reynolds** | **Force = Vitesse Désirée - Vitesse Actuelle** | `force = p5.Vector.sub(desiredSpeed, this.vel).limit(this.maxForce);` |
| **Reset Accélération** | **$\vec{a} = \vec{0}$ en fin d'update** | Toujours appeler `this.acc.set(0, 0);` à la fin de la méthode `update()`. |
| **Isolation Graphique** | **`push()` et `pop()` obligatoires** | Toute méthode `show()` doit être encapsulée dans `push()` et `pop()` pour ne pas polluer l'état global du canvas p5. |
| **Mise à Jour Systématique** | **Toujours exécuter `update-readme`** | **Règle absolue de l'utilisateur ("tjr tu l'execute") :** À CHAQUE opération, modification ou création de code, exécuter IMMÉDIATEMENT `node scripts/update-readme.js` et actualiser ce fichier `HANDOFF.md`. Ne jamais laisser l'utilisateur le demander. |

---

## 3. État des Lieux du Dépôt & Modules Implémentés

### 3.1 Inventaire des Modules
- **`1-Seek`** : Implémentation élémentaire de `seek(target)` et `flee(target)`. Classe `Target extends Vehicle`.
- **`2-PursueEvade` & `2-PursueEvade_correction`** : Poursuite et évitement avec prédiction temporelle ($T = d / v_{\max}$). Sous-classe `BouncingBall extends Target`.
- **`3-Arrival` & `3-Arrival_correction`** : Freinage progressif dans un rayon d'arrivée `arrive(target, slowingDistance)`. Sous-classes articulées `Snake extends Vehicle` et `SnakeWander extends Snake`.
- **`4-Wander`** : Déambulation fluide avec projection d'un cercle à distance, déplacement angulaire aléatoire $\Delta \theta$, affichage debug des cercles de projection.
- **`5-RainbowFleet`** *(Scénarios 1, 2 et 3 pleinement opérationnels)* :
  - **Menu déroulant des scénarios** intégré directement dans l'en-tête de l'accordéon :
    - **Scénario 1** : La flotte suit la souris avec le dégradé radial arc-en-ciel.
    - **Scénario 2** : Vaisseaux indépendants de la souris, patrouille aléatoire avec changement de cap toutes les **4 secondes**, et attaque (`seek`) des cibles détectées ($150$ px). Cibles passives.
    - **Scénario 3** : Prédation complète. Vaisseaux en patrouille (4s) et chasse, cibles en fuite active (`flee`) avec boost d'urgence, système d'endurance (2s sprint / 1s recharge) et jauge au-dessus du cercle.
  - **Classes modulaires strictes (1 classe par fichier)** :
    - `Vehicle.js` : Modèle physique de base avec `applyForce`, `update`, `seek`, `flee`, `arrive`, `edges`, et rendu debug des vecteurs vitesse en rouge (`renderDebugVelocity`).
    - `Target.js extends Vehicle` : Cibles circulaires évasives avec vitesse aléatoire ($-7$ à $+7$), rebond sur les bords, points de vie (5 à 10 HP) au centre, système d'endurance (2s fuite / 1s recharge avec jauge visuelle) et fuite boostée.
    - `Spaceship.js extends Vehicle` : Vaisseaux avec patrouille autonome (changement de cap toutes les 4s), cercle de détection réglable (150 px), traque prioritaire de la cible la plus proche (`huntClosestTarget`), impact à $< 5$ px avec dégâts et téléportation, réacteur dynamique et traînée chromatique HSB.
  - **Interface Accordéon Semi-Transparente** : En haut de l'écran avec glassmorphism, pliable/cachable d'un clic ou via la touche <kbd>Espace</kbd>.
  - **Dégradé Radial Arc-en-Ciel** : Suivant la souris avec animation spectrale continue et curseurs de réglage.
  - **Mode Debug Synchronisé** : Touche <kbd>D</kbd> synchronisée avec checkbox (vecteurs vitesse en rouge + cercles de détection).

---

## 4. Suivi d'Avancement des Spécifications (`1-Specification.md`)

| Tâche / Scénario | Intitulé & Description | Statut | Détails Techniques Implémentés |
| :---: | :--- | :---: | :--- |
| **Scénario 1** | **Flotte Suivant la Souris** | ✅ **Terminé** | Vaisseaux convergent vers `mousePos` avec `arrive`. Dégradé radial arc-en-ciel actif à la souris. |
| **Scénario 2** | **Patrouille Aléatoire (4s) & Chasse** | ✅ **Terminé** | Vaisseaux ne suivent plus la souris. Patrouille autonome : changement de direction aléatoire toutes les 4 secondes (timer 4000 ms). Dès qu'une cible est dans le cercle de détection (150 px), le vaisseau lui fonce dessus (`seek`). Les cibles sont passives (vitesse normale, rebond, pas de fuite). |
| **Scénario 3** | **Prédation Complète, Fuite & Éclatement Camembert** | ✅ **Terminé** | Vaisseaux patrouillent (4s) et foncent à vitesse x3 sur les cibles. Cibles fuient (rayon 100 px, boost 10 px/frame, endurance 2s). **Au contact (< 5 px) : la cible éclate en 8 morceaux de camembert (dispersion angulaire pendant 0.3s) puis meurt définitivement sans réapparaître.** |
| **Menu Déroulant** | **Sélecteur de Scénario** | ✅ **Terminé** | Dropdown `<select id="select-scenario">` dans l'en-tête de l'accordéon pour commuter instantanément entre les 3 scénarios. |

---

## 5. Feuille de Route Globale des Comportements Restants

Pour mémoire, les comportements de Craig Reynolds restants à aborder dans les prochains ateliers :
1. **Obstacle Avoidance** : Évitement d'obstacles par boîte/cylindre de détection et poussée latérale.
2. **Path Following** : Suivi de chemin polyline avec projection de point futur.
3. **Flow Field** : Champ vectoriel d'orientation.
4. **Flocking (Reynolds Boids)** : Séparation + Alignement + Cohésion.
5. **Leader Following** : Suivi de meneur avec zone d'exclusion frontale.
6. **Queuing** : Régulation de flux et freinage de file d'attente.

---

## 6. Outils & Automatisation Disponibles

- **Mise à jour automatique du `README.md`** :
  ```bash
  node scripts/update-readme.js
  # ou
  npm run update-readme
  ```
- **Surveillance en temps réel** :
  ```bash
  npm run watch
  ```
- **Serveur local de prévisualisation** :
  ```bash
  npm run serve
  # ou
  python3 -m http.server 8000
  ```

---

## 7. Journal des Modifications (Changelog Session)
- **2026-11-23 18:35** :
  - **Système de vagues** : Quand toutes les cibles sont éliminées en Scénario 3, `spawnNextWave()` crée automatiquement une nouvelle vague avec le nombre de cibles du curseur. Chaque vague est 15% plus rapide (`baseMaxSpeed *= 1 + 0.15 * (wave-1)`) et 8% plus agile (`baseMaxForce *= 1 + 0.08 * (wave-1)`), avec plafond à vitesse 20 et force 2.0 pour éviter l'emballement.
  - **`Target.js`** : Constructeur étendu avec paramètres optionnels `waveMaxSpeed` et `waveMaxForce` pour injecter les valeurs de vague à la création.
  - **`sketch.js`** : Variables `waveNumber`, `WAVE_SPEED_SCALE`, `WAVE_FORCE_SCALE` ajoutées. Détection `targets.length === 0` dans `draw()` → `spawnNextWave()`. Réinitialisation de `waveNumber` à 1 si l'utilisateur change le curseur de cibles.
  - **`index.html`** : Badge `wave-badge` (violet) ajouté dans l'en-tête de l'accordéon.
  - **`style.css`** : Classe `.badge-wave` (violet #c084fc) ajoutée.
  - Exécution systématique de `node scripts/update-readme.js`.
- **2026-11-23 18:33** :
  - **Bug 1 — Correction de la détection de collision dans [Spaceship.js](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/5-RainbowFleet/Spaceship.js)** : La condition de contact utilisait auparavant `distToSurface <= 5 || closestDist < 5` (valeur arbitraire de 5 px incorrecte). Remplacée par la formule correcte de Reynolds : `closestDist < this.r + closestTarget.r` (somme des rayons des deux entités).
  - **Bug 2 — Correction du non-rétablissement de vitesse après fuite dans [Target.js](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/5-RainbowFleet/Target.js)** : Après l'arrêt de la fuite, `maxSpeed` et `maxForce` étaient bien rétablis à leurs valeurs de base, mais le vecteur `vel` conservait sa magnitude boostée jusqu'à la prochaine force appliquée. Fix : ajout de `this.vel.limit(this.baseMaxSpeed)` dans la branche `else` de `fleeThreats()` pour plafonner immédiatement la vélocité résiduelle.
  - Validation syntaxe : `node -c Spaceship.js Target.js` → ✅ Aucune erreur.
  - Exécution systématique de `node scripts/update-readme.js`.
- **2026-11-23 18:28** :
  - Implémentation dans [Target.js](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/5-RainbowFleet/Target.js) de l'animation d'éclatement en 8 parts de camembert d'une durée de 0.3s (300 ms).
  - Dans le Scénario 3, au contact d'un vaisseau (< 5 px), la cible éclate en 8 quartiers angulaires se dispersant radialement avec fondu, puis meurt définitivement sans réapparaître.
  - Mise à jour de [Spaceship.js](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/5-RainbowFleet/Spaceship.js) (déclenchement `explode()`), [sketch.js](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/5-RainbowFleet/sketch.js) (nettoyage des cibles mortes et mise à jour du compteur) et [1-Specification.md](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/1-Specification.md).
  - Exécution systématique de `node scripts/update-readme.js`.
- **2026-11-23 18:14** :
  - Implémentation du boost de vitesse max x3 dans [Spaceship.js](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/5-RainbowFleet/Spaceship.js) : lorsqu'une cible entre dans le rayon de détection du vaisseau, `maxSpeed` est multipliée par 3 (`maxSpeed = baseMaxSpeed * 3`) avec adaptation de `maxForce` et réacteur visuel étendu, puis revient à la normale dès que la cible est hors de portée ou capturée.
  - Mise à jour de [sketch.js](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/5-RainbowFleet/sketch.js) et [1-Specification.md](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/1-Specification.md).
  - Exécution systématique de `node scripts/update-readme.js`.
- **2026-11-23 18:04** :
  - Mise à jour de [1-Specification.md](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/1-Specification.md) avec la documentation complète des 3 Scénarios.
  - Ajout dans [Spaceship.js](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/5-RainbowFleet/Spaceship.js) de la méthode `patrol(dtMs)` avec minuterie de 4000 ms (4 secondes) et cap aléatoire `p5.Vector.random2D()`.
  - Intégration dans [index.html](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/5-RainbowFleet/index.html) et [style.css](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/5-RainbowFleet/style.css) du menu déroulant stylisé des scénarios dans l'en-tête de l'accordéon.
  - Mise à jour de la boucle principale de [sketch.js](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/5-RainbowFleet/sketch.js) pour commuter dynamiquement les comportements des vaisseaux et des cibles selon le scénario sélectionné (Scénario 1, 2 ou 3).
  - Exécution systématique de `node scripts/update-readme.js`.

## 8. Améliorations 2‑PursueEvade (2026‑11‑24)
- Ajout d'une image d'avion comme représentation de la cible.
- Introduction du drapeau `isDetected` et visualisation du rayon de détection.
- Chargement et lecture du son `detect.wav` lors de la première détection.
- Implémentation d'une animation d'explosion (cercle rouge) et lecture du son `explosion.wav` à la capture.
- Mise à jour du comportement de poursuite avec `pursuePerfect` pour un suivi plus précis.
- Ajout d'une propriété `img` dans `Target` pour afficher l'image.
- Ajout de la logique d'évasion (`flee`) lorsque le poursuiveur entre dans le rayon de détection.
- Gestion des explosions temporaires via un tableau `explosions`.
- Préchargement des assets dans `preload()`.
- Mise à jour du script `sketch.js` pour intégrer ces nouvelles fonctionnalités.
- Exécution de `node scripts/update-readme.js` pour synchroniser le README.

- **2026-11-24 10:10** :
  - **Refonte Graphique & Performance Haute Fidélité (Style Jeu Vidéo Spatial)** :
    - **`Meteorite.js` (`class Meteorite extends Vehicle`)** : Astéroïde volcanique avec géométrie polygonale procédurale, cratères, fissures de magma incandescentes et traînée de particules de plasma/braises ardentes persistantes dans l'espace monde.
    - **`Target.js` (`class Target extends Vehicle`)** : Planètes multi-archétypes (Terre, Géante gazeuse, Lave, Glace, Terres extraterrestres) avec pré-rendu en mémoire tampon graphique (`createGraphics`), éclairage 3D sphérique, anneaux inclinés, propulsion ionique d'urgence en fuite et bouclier énergétique holographique pulsant lors de la détection.
    - **Performance 60 FPS constante** : Élimination des opérations de découpage `clip()` répétées grâce au buffer planétaire mis en cache et au fond de nébuleuses pré-calculé `bgCanvas`.
  - **Contrôle d'affichage des flèches Rouge et Verte** :
    - Commutateur interactif dans le panneau HUD et via les touches <kbd>D</kbd> ou <kbd>V</kbd> (`Vehicle.debug`).
    - **Flèche Rouge** : Vecteur vitesse et direction de fuite de la cible.
    - **Flèche Verte** : Vecteur de pilotage vers le point d'impact futur prédit par la Loi des Sinus dans `pursuePerfect()`.
    - **Réticule Vert** : Viseur centré sur le point de collision exact calculé.
  - **Moteur Audio Synthétique Intégré (Zéro Fichier Externe)** :
    - Sonar radar de détection haute fréquence (880Hz -> 1320Hz).
    - Déflagration planétaire profonde combinant sous-harmonique triangulaire (140Hz -> 28Hz) et bruit blanc filtré passe-bas pour un rumble physique immersif.
  - **Effets Spéciaux & HUD Cyberpunk** :
    - Onde de choc circulaire en expansion lumineuse, éclats de roche rotatifs et plasma résiduel.
    - Tremblement d'écran dynamique (*Screen Shake*) proportionnel à la taille de la planète détruite.
    - Interface HUD sci-fi en glassmorphism avec indicateur de FPS en direct, compteurs d'entités, curseurs temps réel et légendes claires.
  - Exécution systématique de `node scripts/update-readme.js`.

- **2026-11-24 10:14** :
  - **Panneau de Contrôle Triple-Onglets Sci-Fi (HUD de Jeu AAA)** :
    - Intégration dans `sketch.js` et `style.css` d'une interface HUD futuriste en verre dépoli (*Glassmorphism*) avec 3 onglets thématiques :
      - **🎮 VITESSE & PHYSIQUE** : Curseurs temps réel pour la vitesse maximale des météorites (`PURSUER_SPEED`), la maniabilité (`PURSUER_FORCE`), la vitesse des planètes (`TARGET_SPEED`), la force de fuite (`TARGET_FORCE`) et le rayon de détection (`RAYON_DETECTION`).
      - **⚙️ FLOTTE & SIMULATION** : Curseurs de population (planètes et météorites), commutateur des flèches d'interception rouge & verte (`Vehicle.debug`), et toggle audio.
      - **✨ FX & VIDÉO** : Sélecteur de qualité des particules (Faible / Élevée / Ultra), commutateurs de tremblement d'écran (*Screen Shake*), ondes de choc et poussières d'ambiance.
  - **Détails Graphiques & d'Animation Avancés** :
    - **`Meteorite.js`** : Panache de flammes multicouche (cœur de plasma incandescent + braises rougeoyantes et fumée de combustion à dérive physique), halo thermique à onde de choc frontale, fissures de magma à pulsation thermique dynamique selon la vitesse, et rotation propre.
    - **`target.js`** : Mini-lunes satellites orbitant en perspective 3D elliptique autour des planètes (avec occultation avant/arrière dynamique), bouclier holographique à onde cyan avec viseur de ciblage tactique HUD `[ ALERTE MENACE ]`, et double réacteur de propulsion ionique avec flammes de distorsion bleue lors des manœuvres d'évasion.
    - **Explosions & Écran** : Flash lumineux d'impact instantané (*Screen Flash*), ondes de choc concentriques et projection de débris polygonaux rotatifs avec dissipation alpha.
    - **Champ Stellaire** : Effet d'optique en croix de diffraction lumineuse (*Lens Flare*) sur les étoiles brillantes.
  - Exécution systématique de `node scripts/update-readme.js`.

- **2026-11-24 10:19** :
  - **Moteur Audio d'Explosion Planétaire Cataclysmique (Synthèse DSP Multicouche Web Audio API)** :
    - Remplacement du son générique par un système audio 4 couches avec processeur de dynamique (*Master Dynamics Compressor*) pour un rendu acoustique d'impact hollywoodien sans distorsion numérique :
      - **Couche 1 (Supersonic Snap - 80ms)** : Onde en dent de scie à chute brutale (320Hz -> 45Hz) pour le claquement de rupture initiale de la croûte planétaire.
      - **Couche 2 (Sismique Sub-Bass - 2.0s)** : Deux oscillateurs sinusoïdal et triangulaire désaccordés glissant de 160Hz jusqu'aux infra-basses (18Hz) avec longue résonance tellurique.
      - **Couche 3 (Broyage & Magma - 2.1s)** : Générateur de bruit rose/brun organique passant dans un filtre passe-bas résonant (Q=4.0) balayant de 1400Hz à 55Hz simulant la déflagration de millions de tonnes de matière.
      - **Couche 4 (Écho du Vide - 2.5s)** : Réverbération basse fréquence filtrée à 35Hz pour la résonance cosmique finale.
    - Synchronisation du tremblement d'écran (*Screen Shake* intensifié à 28px avec décroissance douce) et du flash lumineux blanc/ambre (*Screen Flash* à 130) avec la durée de l'impact sonore.
  - Exécution systématique de `node scripts/update-readme.js`.

- **2026-11-24 10:55** :
  - **Véritable Échantillon Audio d'Explosion Planétaire Agressive & Dévastatrice** :
    - Remplacement de la synthèse basique par un échantillon audio masterisé réel en haute fidélité (`planet_explosion.wav` de 241 Ko, 2.80 secondes, 16-bit 44.1 kHz PCM) :
      - Claquement de rupture supersonique initiale percutant.
      - Déflagration massive de magma et de roche avec distorsion non-linéaire saturée (drive tanh).
      - Renfort d'infra-basses sous-harmoniques sismiques (95Hz -> 18Hz) faisant résonner le caisson de basse.
      - Variation aléatoire de la vitesse de lecture (pitch de 0.85 à 1.1) pour un impact unique à chaque collision.
    - Échantillon de détection tactique radar sonar haute fréquence (`planet_detect.wav`).
    - Chargement pré-décodé ultra-rapide en mémoire tampon Web Audio (`decodeAudioData`) avec secours HTML5 Audio instantané.
  - Exécution systématique de `node scripts/update-readme.js`.


---

## 9. Implémentation Complète 3-Arrival (2026-11-24)

- **Architecture Modulaire Stricte (1 Classe par Fichier)** :
  - **`vehicle.js` (`class Vehicle`)** : Modèle physique de base respectant l'intégration semi-implicite d'Euler et la formule canonique de Craig Reynolds. Implémentation de `seek(target, arrival = false, d = 0, slowingRadius)` et `arrive(target, d = 0, slowingRadius)`. Prise en compte du paramètre d'espacement $d$ : vitesse désirée nulle quand $\text{dist} \le d$, et interpolation continue $\text{map}(\text{dist}, d, \text{slowingRadius}, 0, v_{\max})$ dans la zone de ralentissement. Visualisation debug complète (`Vehicle.debug` / touche <kbd>D</kbd>) avec cercles de freinage et vecteurs vitesse (vert), vitesse désirée (cyan) et force de pilotage (rouge).
  - **`target.js` (`class Target extends Vehicle`)** : Cibles physiques (vitesse nulle par défaut pour cibles fixes, ou animées avec `setDispersalSpeed` en mode dispersion). Support de 3 modes visuels demandés : `normal` (balise holographique réticulée avec pulsation), `small` (minuscule point discret de 4px) et `invisible` (furtivité totale pour chorégraphie pure).
  - **`Spaceship.js` (`class Spaceship extends Vehicle`)** : Vaisseaux spatiaux haute fidélité visuelle (coque furtive angulaire, cockpit en verre luminescent, stabilisateurs d'ailes, flamme de réacteur ionique dynamique proportionnelle à la propulsion, particules d'échappement et bouclier d'énergie de freinage).
  - **`SnakeVehicle.js` (`class SnakeVehicle extends Vehicle`)** : Anneaux et tête cybernétique articulés du serpent. Rendu de la liaison continue entre anneaux via `SnakeVehicle.renderConnection(a, b, col)` avec `strokeCap(ROUND)`, `strokeJoin(ROUND)`, `strokeWeight` ajusté au diamètre des anneaux, semi-transparence et double passe pour la moelle épinière néon.

- **Les 5 Scénarios & Modes Interactifs (Sélecteur HUD & Raccourcis 1-5)** :
  1. **Mode 1 — Duo Live-Coding [1]** : Tableau de 2 véhicules `[v1, v2]`. Le leader arrive sur la position de la souris (`arrive(mouse, 0)`). Le suiveur arrive sur le premier véhicule avec la distance d'éloignement $d$ paramétrable (`arrive(v1.pos, d)`).
  2. **Mode 2 — Cyber Snake [2]** : Chaîne articulée de $N$ véhicules ($N = 22$). La tête suit la souris, et chaque anneau $i$ effectue `arrive(vehicles[i-1].pos, d)` où la vitesse désirée tombe à zéro à la distance $d$ (remplaçant le 0 dans `map`). Rendu continu avec colonne vertébrale arrondie et semi-transparente.
  3. **Mode 3 — Formation en V [3]** : 1 Vaisseau amiral doré leader qui suit la souris, 5 cibles de slots réparties en formation tactique en V orientée selon le cap du leader (rotations matricielles des offsets locaux), et 5 vaisseaux d'escorte interceptant et maintenant leur position dans le V par `arrive`.
  4. **Mode 4 — Morphing de Texte (`textToPoints`) [4]** : Extraction géométrique vectorielle des contours typographiques via `font.textToPoints()` (police `inconsolata.otf` préchargée). Flotte de micro-drones sphériques à halo néon convergeant sur chaque point de lettre (texte modifiable dans le HUD). Répulsion interactive au survol de la souris (`flee`).
  5. **Mode 5 — Mission Grille 20 & Dispersion Temporisée [5]** *(Travail à faire)* :
     - 20 cibles ordonnées alignées sur 4 lignes de 5 colonnes au centre du canvas.
     - 20 vaisseaux spatiaux apparaissant à des positions aléatoires et convergeant chacun vers sa cible attribuée.
     - Sélecteur de visibilité des cibles : Normale, Minuscule ou Invisible.
     - Détection automatique d'arrivée complète (tolérance $\le 9$ px sur les 20 vaisseaux).
     - Déclenchement d'un compte à rebours de **2 secondes** (`setTimeout`), affiché en temps réel dans le HUD et sur le canvas.
     - À l'expiration des 2 secondes : projection instantanée de chaque cible avec une vitesse aléatoire élevée ($9$ à $15$ px/frame) hors de l'écran, les vaisseaux poursuivant les cibles en fuite dans une dispersion spatiale spectaculaire !

- **Qualité Visuelle & Sonore Jeux Vidéo AAA** :
  - HUD cyberpunk futuriste en *glassmorphism* avec typographies Google Fonts `Orbitron` et `Rajdhani`.
  - Télémétrie en temps réel (FPS, compteur d'entités, état de mission).
  - Contrôles interactifs temps réel pour $d$, `slowingRadius`, `maxSpeed`, `maxForce`, visibilité des cibles et texte custom.
  - Champ d'étoiles scintillantes en profondeur et dérive de poussière cosmique.
  - Moteur audio synthétique procédural Web Audio API (carillons d'arrivée harmonique, déflagrations de dispersion, zéro dépendance externe).
  - Validation complète de la syntaxe Node.js et synchronisation automatique de `README.md` via `scripts/update-readme.js`.


- **2026-11-24 12:05 — Transformation en Vrai Jeu de Serpent Cyberpunk (Cyber Snake Arcade)** :
  - **`Food.js` (`class Food extends Vehicle`)** : Orbes énergétiques interactifs à collecte (`plasma` +100 pts, `super` orbe doré +300 pts), anneau néon diffus, satellites orbitaux pulsants et halo thermique.
  - **`Obstacle.js` (`class Obstacle extends Vehicle`)** : Mines spatiales d'antimatière avec barbelés géométriques rotatifs, noyau rouge incandescent et zone de déflagration dangereuse.
  - **`TextParticle.js` (`class TextParticle extends Vehicle`)** : Micro-drones de rendu typographique haute performance. Chaque particule implémente `arrive(targetPos)` vers un point de contour extrait par `font.textToPoints()` et intègre une force d'évasion `flee(mousePos)` interactive avec répulsion au survol du curseur.
  - **`SnakeVehicle.js`** : Ajout du système d'ondes de digestion `triggerDigestion()` se propageant séquentiellement de la tête à la queue lors de chaque prise de nourriture, et méthodes de collision géométrique précises `checkCollision(other)`.
  - **Système de Jeu Arcade Complet ([sketch.js](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/sketch.js))** :
    - Gestion d'états de jeu : `PLAYING`, `PAUSED`, `GAME_OVER`, `VICTORY`.
    - Système de score dynamique avec multiplicateur de Combo ($x1$ à $x5$) minuté, et persistance du meilleur score (`highScore`) dans le `localStorage`.
    - Résistance et survie : 3 boucliers énergétiques avec invulnérabilité temporaire et clignotement lors des impacts de mine.
    - Conditions de fin animées en `textToPoints` :
      - **"GAME OVER"** : Déclenché lors de l'épuisement des boucliers ou d'une auto-collision avec la queue. Des centaines de particules spatiales convergent en `arrive` pour dessiner les glyphes cramoisis de défaite avec onde de choc et grondement de basses.
      - **"VICTOIRE !"** : Déclenché après la collecte de 15 orbes d'énergie. Flotte dorée et cyan dessinant les lettres de victoire accompagnée de feux d'artifice et d'une fanfare synthétisée.
    - Redémarrage immédiat en un clic ou via la touche <kbd>Espace</kbd>.
    - Moteur sonore synthétique Web Audio API réactif : sons de prise d'orbe à fréquence augmentée selon le combo, déflagration de mine, chute de sub-basses Game Over et arpeggio majeur de victoire.
  - **Interface & HUD de Jeu ([index.html](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/index.html) & [style.css](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/style.css))** :
    - Tableau de bord en haut à gauche affichant Score, Record, Combo, Jauges de boucliers hexagonales et jauge d'orbes restants vers la victoire.
    - Clôture laser néon entourant l'arène spatiale avec marqueurs holographiques d'angle.
    - Raccourci <kbd>0</kbd> ou <kbd>G</kbd> pour revenir instantanément au mode jeu depuis les modes de cours.
  - Exécution systématique de `node scripts/update-readme.js`.


- **2026-11-24 12:10 — Améliorations Graphiques & Gameplay AAA (Édition Cyber Dragon)** :
  - **Suppression de l'Auto-Collision Mortelle** : Conformément à la directive utilisateur (*"même que le serpent se touche c'est normal"*), le serpent peut s'enrouler, se croiser et glisser sur ses propres anneaux en totale liberté et fluidité.
  - **Système de Turbo Boost & Endurance** : Accélération dynamique de $7.5$ à $13.5$ px/frame en maintenant le clic gauche ou la barre <kbd>Espace</kbd>/<kbd>Shift</kbd>. Émission d'étincelles turbo et particules de poussée. Jauge d'endurance néon sur le HUD qui se consomme en boost et se recharge en croisière.
  - **Aspiration Magnétique Gravitationnelle** : Lorsque la tête s'approche d'un orbe (rayon $150$ px, étendu à $280$ px avec le power-up Aimant), l'orbe est attiré magnétiquement vers la gueule du serpent avec affichage d'un faisceau tracteur laser.
  - **`EnemyDrone.js` (`class EnemyDrone extends Vehicle`)** : Drones sentinelles de combat patrouillant l'arène via `wander()` et `boundaries()`, équipés d'un projecteur de balayage holographique et de boucliers orbitaux rotatifs.
  - **Power-ups & Collectibles Avancés ([Food.js](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/Food.js))** : 4 types d'orbes (Plasma vert $+100$, Supernova or $+300$ avec croissance double, Batterie de bouclier bleue $+1$ bouclier, Matrice aimant violette doublant le rayon d'attraction pendant 10s).
  - **Graphismes Ultra-Avancés du Serpent ([SnakeVehicle.js](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/SnakeVehicle.js))** : Yeux cybernétiques prédateurs avec clignement périodique réaliste, langue plasma bifide rétractable, mandibules articulées s'ouvrant à l'approche de nourriture ou en boost, nageoires/épines dorsales sur les anneaux et tuyère de queue avec flammes d'échappement.
  - **Boussoles Tactiques / Radar en Bord d'Écran** : Triangles indicateurs sur les marges de l'écran pointant vers les orbes rares ou batteries hors champ.
  - **Animation TextToPoints Optimisée** : Rendu des textes "GAME OVER" et "VICTOIRE !" par des nuages denses de micro-véhicules autonomes avec répulsion interactive au survol de la souris et feux d'artifice.
  - **Validation & Maintien des Règles d'Or** : Syntaxe 100% vérifiée via `node -c`, mise à jour automatique du `README.md` via `scripts/update-readme.js`.


- **2026-11-24 12:15 — Campagne 4 Niveaux, Typographie TextToPoints Haute Lisibilité & Élimination des Superpositions** :
  - **Système de Campagne Progressive (4 Niveaux)** :
    - *Niveau 1 — Secteur Initiation* : 6 orbes d'énergie, 3 mines spatiales, 1 drone de patrouille, vitesse $7.5$, thème vert émeraude.
    - *Niveau 2 — Secteur Patrouille Active* : 10 orbes, 5 mines, 2 drones, vitesse $8.5$, thème ambre/or.
    - *Niveau 3 — Secteur Tempête Plasma* : 14 orbes, 7 mines, 3 drones rapides, vitesse $9.5$, thème violet/magenta.
    - *Niveau 4 — Secteur Vortex Final* : 18 orbes, 9 mines, 4 drones d'élite, vitesse $10.5$, thème rouge/néon menant à la Victoire Ultime !
    - Transitions de niveau avec fanfares triomphales, restauration de bouclier ($+1$), bonus de score ($500 \times \text{niveau}$) et reconfiguration instantanée de l'arène.
  - **Typographie TextToPoints Nette & Parfaitement Lisible ([TextParticle.js](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/TextParticle.js))** :
    - Fond assombri d'isolement cinématique (`fill(3, 6, 14, 220)`) éliminant toute pollution visuelle en arrière-plan.
    - Densité d'échantillonnage augmentée (`sampleFactor: 0.13`) pour des glyphes denses et fermes.
    - Ancrage net des particules à destination (`locked = true` dès que distance $< 1.5$ px) sans aucun sautillement résiduel.
    - **Zéro superposition de texte** : Zones Y strictement cloisonnées entre le titre TextToPoints (`height * 0.38`), le panneau de statistiques récapitulatives (`height * 0.58`) et le bouton d'action de redémarrage (`height * 0.74`).
  - **Refonte Ergonomique & Zéro Superposition d'Éléments ([index.html](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/index.html) & [style.css](file:///Users/rania/Downloads/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/style.css))** :
    - Remplacement des multiples widgets flottants par un **Top Deck Unique & Réactif (`#unified-top-bar`)** ancré en haut (60px) regroupant Logo, Badge Niveau, Score, Record, Combo, Boucliers, Orbes et Jauge d'endurance Turbo.
    - Panneau de configuration `#controlPanel` replié par défaut en tiroir rétractable (`collapsed`), n'empiétant jamais sur l'arène de jeu sauf activation explicite via le bouton ou la touche <kbd>H</kbd>.
    - Arrière-plan optimisé avec grille cybernétique discrète et champ stellaire fluide 60 FPS sans allocations inutiles.
  - **Exécution Systématique** : `README.md` synchronisé via `scripts/update-readme.js`.


- **2026-11-24 12:25 — Sélection Interactive de Difficulté Utilisateur (Facile, Normal, Difficile)** :
  - **Mode FACILE (Easy)** : Conforme à la demande explicite de l'utilisateur (*"pas de objet de detection... qui bouge et cherche et penalise le serpent"*). **Zéro drone sentinelle** (`drones = 0`, aucun drone de détection instancié), 2 mines seulement, 4 boucliers énergétiques, vitesse détendue ($7.0$ px) et collecte d'orbes fluide et sans stress.
  - **Mode NORMAL** : Expérience équilibrée avec 2 drones de détection en patrouille, 5 mines, 3 boucliers, vitesse standard ($8.5$ px) et multiplicateur de score $x1.3$.
  - **Mode DIFFICILE (Hard)** : Défi arcade intense avec 4 drones sentinelles rapides, 8 mines spatiales, 2 boucliers seulement, vitesse élevée ($10.0$ px) et multiplicateur de score $x2.0$.
  - **Sélecteur Ergonomique en Barre Supérieure** : Groupe de boutons segmentés `.difficulty-group` (`FACILE` en vert néon, `NORMAL` en ambre, `DIFFICILE` en rouge vif) intégré directement dans le Top Deck `#unified-top-bar` pour commuter instantanément sans recharger la page.
  - **Validation & Maintien des Règles d'Or** : Syntaxe 100% vérifiée via `node -c`, mise à jour automatique du `README.md` via `scripts/update-readme.js`.


- **2026-11-24 14:30 — Modes Dynamiques S, N, L (Leader Following Reynolds 47) & Combat Boss E avec Missiles Autonomes** :
  - **Touche <kbd>S</kbd> — Mode SNAKE (avec Évitement d'Obstacles)** :
    - Les véhicules s'organisent en chaîne cybernétique continue (`SnakeVehicle`).
    - La tête navigue vers la souris par `arrive` et anticipe les mines par `avoidObstacles`.
    - Chaque anneau suit le précédent avec la distance d'éloignement $d$ et rendu continu des liens articulés.
  - **Touche <kbd>N</kbd> — Mode NORMAL (Flotte Essaim Indépendante)** :
    - Tous les véhicules convergent directement vers la souris avec `arrive(mouseTarget.pos)`.
    - Maintien d'une dispersion harmonieuse via `separation(vehicles) * 1.5` pour éviter l'empilement.
    - Chaque vaisseau contourne activement les obstacles via `avoidObstacles(obstacles) * 2.6`.
  - **Touche <kbd>L</kbd> — Mode LEADER FOLLOWING (Craig Reynolds GDC 1999 — Transparent 47)** :
    - Le premier vaisseau ($v_0$) est le **Leader** guidé par la souris avec évitement d'obstacles.
    - Les autres vaisseaux suivent le leader :
      1. Arrivent sur un point de sillage calculé derrière le leader : $\vec{P}_{\text{behind}} = \vec{P}_{\text{leader}} - \hat{v}_{\text{leader}} \cdot 75$.
      2. **Dégagement d'urgence (Transparent 47)** : Projection d'un point avant $\vec{P}_{\text{ahead}} = \vec{P}_{\text{leader}} + \hat{v}_{\text{leader}} \cdot 60$. Si le leader fait demi-tour ou si un suiveur se trouve dans son cône de progression ($d < 50$ px), le suiveur fuit immédiatement le leader (`flee(leader.pos) * 2.8`) pour lui libérer la voie.
      3. Séparation entre suiveurs (`separation * 1.4`) et évitement d'obstacles (`avoidObstacles * 2.6`).
      4. Traçage holographique discret des lignes vectorielles de formation.
  - **Touche <kbd>E</kbd> — Apparition Ennemi Boss & Tirs de Missiles Guidés Autonomes** :
    - **`EnemyBoss.js` (`class EnemyBoss extends Vehicle`)** : Vaisseau amiral colossal avec jauge de points de vie (HP), coque cuirassée à pointes hexagonales, bouclier rotatif dentelé, cœur d'antimatière et déambulation `wander()`.
    - **Comportement de riposte coordonnée** : Dès l'apparition du Boss, tous les vaisseaux suspendent leur navigation classique, freinent immédiatement (`vel.mult(0.88)`), pivotent face à l'ennemi (`facingAngle = toBoss.heading()`) et ouvrent le feu en barrage continu.
    - **`Missile.js` (`class Missile extends Vehicle`)** : Munitions autoguidées autonomes héritant de `Vehicle` avec propulsion réacteur, traînée de fumée volumétrique, guidage `seek(boss.pos)` ET **évitement complet des obstacles (`avoidObstacles(obstacles) * 2.5`)**.
    - **Résolution du combat** : Dès que les HP du Boss tombent à 0, il explose en double nova de particules, confère $+1500$ points et $+1$ bouclier, largue 3 super orbes dorés, et la flotte reprend automatiquement sa navigation dans le mode précédent.
  - **Ergonomie UI Dédiée** :
    - Boutons interactifs intégrés directement dans le Top Deck (`[S] SNAKE`, `[N] NORMAL`, `[L] LEADER`, `⚠️ BOSS [E]`) et synchronisés avec le tiroir rétractable `#controlPanel`.
  - **Règles d'Or Respectées** : 1 classe par fichier, universel Vehicle pour tous les objets (Boss, Missiles, Drones, Obstacles, Food, Joueurs), syntaxe Node validée, mise à jour systématique de `HANDOFF.md` et exécution immédiate de `node scripts/update-readme.js`.

- Added Three.js scaffold (`main.js`) for 3D game prototype, initialized npm package, installed dependencies.


- **2026-11-24 22:45 — Jeu Vidéo 3D Complet (Cyber Dragon 3D — Three.js + UnrealBloomPass + GSAP + Reynolds 3D)** :
  - **Refonte 100% 3D dans [index.html](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/index.html)** via `importmap` local (`../node_modules/three/build/three.module.js`) et `GSAP` local (`../node_modules/gsap/dist/gsap.min.js`).
  - **Classes 3D modulaires strictes (1 classe par fichier, toutes héritant de `Vehicle3D`)** :
    - `Vehicle3D.js` : Moteur physique 3D Craig Reynolds (`seek`, `arrive`, `flee`, `pursue`, `evade`, `wander`, `avoidObstacles`, `separation`, `boundaries`) avec flèches debug 3D (`Vehicle3D.debug` via touche `D`).
    - `SnakeSegment3D.js` : Tête de Cyber Dragon 3D (visière lumineuse, ailes plasma, propulseur arrière réactif au Turbo) et segments articulés avec onde de digestion.
    - `Food3D.js` : Orbes énergétiques 3D (`plasma`, `super`, `shield`, `magnet`) avec anneaux orbitaux rotatifs et attraction magnétique.
    - `Obstacle3D.js` : Mines spatiales 3D d'antimatière avec pointes lumineuses et anneau laser au sol.
    - `EnemyDrone3D.js` : Drones sentinelles 3D autonomes (`wander` + `pursue` dans leur cône scanner volumétrique + `avoidObstacles`).
    - `Particle3D.js` : Particules d'explosion et d'impact 3D héritant de `Vehicle3D`.
    - `AudioEngine3D.js` : Synthétiseur Web Audio API procédural (clics UI, transition, collecte combo, bouclier, impact, victoire, game over).
  - **Interface Jeu Vidéo AAA ([ui/GameUI.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/ui/GameUI.js) & [game3D.css](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/game3D.css))** :
    - **Menu Principal** sur scène 3D orbitale animée (`▶ JOUER`, `⚙ PARAMÈTRES`, `🏆 MEILLEURS SCORES`).
    - **Paramètres** (Volume Musique/SFX, Qualité 3D Bloom Faible/Moyen/Ultra, Vecteurs Debug, Vitesse Dragon, Rayon de Freinage).
    - **Sélection de Niveau** (`INITIATION`, `PATROUILLE`, `VORTEX FINAL`) avec cartes interactives.
    - **Transition Cinématique** avec barre de chargement glitch + plongée de caméra 3D vers la vue poursuite.
    - **HUD Temps Réel** (Score, Record, Combo `x1`–`x5`, Boucliers, Orbes, Secteur, Jauge Turbo, Pause `P`/`Esc`) et écrans **VICTOIRE !** / **GAME OVER**.

- **2026-11-25 08:43 — Rendu 3D Réaliste (Sans Néon), Caméra Dézoomée & Arène Agrandie** :
  - **Élimination des couleurs néon** : Remplacement du bloom néon intense par un rendu PBR réaliste (`MeshStandardMaterial` mat/métallique, éclairage hémisphérique ciel/sol + soleil directionnel `0xfff4e0`, `UnrealBloomPass` adouci à `0.16` avec seuil `0.75`).
  - **Arène agrandie (`ARENA_HALF = 520`, soit `1040 x 1040`)** : Sol tactique en ardoise, grille sobre, murs d'enceinte métalliques solides et pylônes d'angle.
  - **Caméra dézoomée** : Caméra 3e personne positionnée à `y = 320, z = +340` (`fov = 60°`) et orbite menu à `440` unités pour une vue large et fluide de toute l'arène.

- **2026-11-25 08:53 — Contrôle Total Caméra (OrbitControls), Scène Géante & Serpents Rivaux (`AISnake3D`)** :
  - **Contrôle total de la caméra** : Intégration de `OrbitControls` dans [main.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/main.js) : rotation libre au **clic droit**, zoom/dézoom libre à la **molette** (`minDistance = 70`, `maxDistance = 2400`) pour voir toute l'arène, et déplacement panoramique au **clic molette**.
  - **Scène encore plus grande** : `ARENA_HALF = 950` (arène de **`1900 x 1900`**).
  - **Serpents rivaux autonomes ([AISnake3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/AISnake3D.js))** : Plusieurs serpents IA parcourent l'arène (`wander`, `seek`, `avoidObstacles`, `boundaries`).
  - **Échec immédiat (Game Over)** : Si la tête du joueur touche un autre serpent (`checkHeadCollision`) OU touche les limites de la scène (`|x| >= ARENA_HALF - r` ou `|z| >= ARENA_HALF - r`), la partie se termine immédiatement (`handleFatalHit()`).

- **2026-11-25 09:05 — Scène Géante (`3600 x 3600`), Contrôle 3D 360° & Gameplay Vrai Jeu de Serpent** :
  - **Scène agrandie** : `ARENA_HALF = 1800` (surface **`3600 x 3600`**), 28+ orbes simultanés, 4 à 9 serpents rivaux IA.
  - **Contrôle total 360° de la caméra (`OrbitControls`)** : **Clic gauche + glisser** pour pivoter la scène en 3D dans toutes les directions (`0.05` à `π - 0.05`), **Clic droit + glisser** pour déplacer la scène librement (pan), **Molette** pour zoomer/dézoomer (`60` à `5200`), et touche **`C`** pour basculer entre caméra libre et suivi automatique.
  - **Vrai jeu de serpent (Slither-style)** : le serpent avance en continu (`seek` vers le curseur sans jamais s'arrêter), les serpents rivaux `AISnake3D` mangent les orbes et grandissent, et toucher un autre serpent ou les limites de la scène déclenche un **GAME OVER** immédiat.

- **2026-11-25 09:13 — Environnement Ensoleillé & Gameplay Dynamique (Style Fortnite / Slither 3D)** :
  - **Atmosphère lumineuse et vivante** : Ciel bleu ensoleillé (`0x6ec6ff`), soleil chaud (`0xfff6d6`), arène prairie émeraude (`0x3b8c5a`), murs en grès terre cuite (`0xd96b43`), 36 arbres low-poly stylisés et 18 nuages 3D flottants.
  - **Action constante** : 55+ orbes colorés répartis sur toute la carte, serpent joueur bleu royal & or, et **élimination Slither.io** : si la tête d'un serpent rival touche votre corps, il explose en pluie d'orbes dorés (+500 pts et fanfare `playElimination()`).

- **2026-11-25 09:16 — Serpents 3D Réalistes & Anatomie Naturelle ([SnakeSegment3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/SnakeSegment3D.js))** :
  - **Texture d'écailles procédurale (`CanvasTexture` + `bumpMap`)** : Écailles de reptile réalistes reflétant la lumière du soleil.
  - **Anatomie naturelle de serpent** : Tête sculptée aplatie avec museau arrondi et mâchoire inférieure claire, yeux ambre à **pupilles verticales fendues**, **langue fourchue rouge** animée qui sort périodiquement, corps cylindrique organique continu avec motifs dorsaux et queue effilée.
  - **Espèces naturelles** : Serpent joueur vert émeraude (`0x2d7a3e`), serpents rivaux aux teintes naturelles (crotale du désert, cobra royal, boa terre cuite, mamba ardoise).

- **2026-11-25 09:40 — Campagne 5 Niveaux Progressifs, Suivi d'Avancement & Texte Animé Points→Solide** :
  - **Campagne 5 niveaux ([main.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/main.js), [ui/GameUI.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/ui/GameUI.js))** : `NIVEAU 1 (PRAIRIE)` à `NIVEAU 5 (VORTEX FINAL)` avec difficulté croissante (orbes requis, mines, drones, serpents rivaux et vitesse augmentés à chaque palier). Déblocage persistant dans `localStorage`, bouton `▶ NIVEAU SUIVANT` et barre de progression en direct dans le HUD (`#hud-progress-fill` + `X / 5`).
  - **Animation Points → Texte Solide ([ui/ResultTextAnimator.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/ui/ResultTextAnimator.js))** : Les messages `GAME OVER`, `NIVEAU X RÉUSSI !` et `VICTOIRE !` convergent d'abord en nuage de points (`arrive()`), puis fusionnent proprement en typographie **solide** nette.

- **2026-11-25 09:57 — Environnement Nature Réaliste, Réseau de Neurones + Algorithme Génétique, UI/UX Fortnite/GTA & Caméra Verrouillée Au-Dessus du Sol** :
  - **Obstacles en pierres naturelles ([Obstacle3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/Obstacle3D.js))** : Rochers et galets sculptés avec texture granit (`bumpMap`) et mousse végétale.
  - **Vraie nourriture 3D ([Food3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/Food3D.js))** : Pommes rouges, fruits dorés, myrtilles et oranges avec tige et feuille verte.
  - **Réseau de Neurones & Algorithme Génétique ([NeuralNet.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/NeuralNet.js), [AISnake3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/AISnake3D.js))** : Chaque serpent rival possède un cerveau neuronal (`5 -> 6 -> 2`) qui module son pilotage Reynolds, accumule un score de `fitness`, et transmet ses poids mutés (`clone()` + `mutate()`) à la génération suivante.
  - **Caméra verrouillée au-dessus du sol & dézoomée au départ ([main.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/main.js))** : `maxPolarAngle = Math.PI * 0.465`, `camera.position.y >= 24`, vallée continue jusqu'à l'horizon avec montagnes et forêt, et démarrage de mission dézoomé (`y: 760, z: 820`).
  - **UI/UX style Fortnite / GTA V ([game3D.css](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/game3D.css), [index.html](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/index.html))** : Lobby aligné à gauche sur scène 3D en direct, boutons inclinés dorés/ardoise et HUD épuré.

- **2026-11-25 10:02 — Prédateurs Naturels (Frelons Géants) & UI Unifiée Sans Néon** :
  - **Prédateur naturel ([EnemyDrone3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/EnemyDrone3D.js))** : Remplacement des drones sci-fi par des **Frelons Géants** réalistes (abdomen rayé ambre/noir, dard venimeux, yeux composés, 6 pattes articulées et 4 ailes translucides battant rapidement) qui patrouillent et poursuivent le serpent.
  - **UI 100 % unifiée sans néon ([game3D.css](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/game3D.css), [index.html](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/index.html), [ui/GameUI.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/ui/GameUI.js))** : Tous les écrans (Menu Principal, Paramètres, Classement, Niveaux, Transition, Pause, HUD, Résultat) partagent le même style tactique **ardoise foncée + or + blanc** inspiré Fortnite / GTA V.


- **2026-11-26 08:38 — Mode Debug Reynolds Complet [D], Contrôle Vitesse/Force & Environnement Prairie Détaillé** :
  - **Mode Debug complet ([Vehicle3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/Vehicle3D.js), [index.html](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/index.html), [ui/GameUI.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/ui/GameUI.js))** :
    - Touche **`D`** bascule `Vehicle3D.debug` et affiche en temps réel les vecteurs de **Vélocité** (vert), de **Force Steering** (`_lastForce`, rouge) et le **cercle de rayon** (or) sur toutes les entités (`SnakeSegment3D`, `AISnake3D`, `EnemyDrone3D`, `Butterfly3D`).
    - Panneau télémétrie `#hud-debug` avec valeurs en direct (`|V| / maxSpeed`, `|F| / maxForce`, `Position (X, Z)`, entités actives) et curseurs temps réel pour **Vitesse**, **Force Steering (`maxForce`)** et **Rayon de Freinage** (synchronisés avec l'écran Paramètres).
  - **Environnement naturel enrichi ([main.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/main.js), [Butterfly3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/Butterfly3D.js))** :
    - Arbres variés (pins multi-niveaux, chênes feuillus, buissons), 750 touffes d'herbe instanciées, 220 fleurs sauvages colorées, 160 galets au sol, un lac animé au bord de la vallée, et 12 papillons `Butterfly3D` (étendant `Vehicle3D` avec `wander` et `boundaries`).
  - **Vérification** : Serveur local HTTP 200 OK sur l'ensemble des 17 modules/ressources et vérification complète de correspondance des IDs DOM (`Missing DOM IDs: []`).


- **2026-11-26 09:06 — Audit Complet, Mode Debug Reynolds Avancé (`D`) & Panneau de Contrôle Temps Réel** :
  - **Algorithmes Steering enrichis ([Vehicle3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/Vehicle3D.js))**:
    - Ajout des comportements de groupe `alignment()`, `cohesion()`, `flock()` (avec `perceptionRadius` et `fovAngle`) et `followPath()` (prédiction future + projection scalaire sur segment).
    - Connexion de `separation()`, `avoidObstacles(obstacles, rayLength)`, `mass`, `friction`, et `debugData` complet sur [AISnake3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/AISnake3D.js), [EnemyDrone3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/EnemyDrone3D.js) et [Butterfly3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/Butterfly3D.js).
  - **Mode Debug 3D Complet (`D`) ([Vehicle3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/Vehicle3D.js), [index.html](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/index.html))**:
    - Vecteurs 3D : vélocité (vert), vitesse désirée (cyan), force de steering (rouge), rayons `seeAhead` (orange), ligne obstacle le plus proche (rouge-orange), prédiction `pursue` (magenta), cercle `wander` (violet), projection `followPath` (blanc/or), cercles de perception (bleu), séparation (orange), freinage (cyan), collision `r` (or).
    - HUD `#hud-debug` avec valeurs temps réel : comportement actif, position `(X, Z)`, `|V|`, `|A|`, `|F|`, distance cible, voisins/obstacles détectés, forces individuelles.
  - **Panneau de Contrôle Interactif (`#hud-control-panel`) ([index.html](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/index.html), [ui/GameUI.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/ui/GameUI.js), [main.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/main.js))**:
    - 19 curseurs temps réel connectés à `simParams` (Physique, Poids Steering, Perception) + boutons Pause/Play, Redémarrer, Debug `D`, Effets visuels, `+ / -` Serpents IA, `+ / -` Frelons, et Réinitialiser.
- **2026-11-26 09:09 — Finition Finale (`Flee`/`Evade`, Traînée Turbo & Nettoyage DOM)** :
  - Ajout de `wFlee` et `wEvade` au panneau `#hud-control-panel` (21 curseurs temps réel) et fuite des serpents IA face aux frelons (`AISnake3D.js`).
  - Ajout de la traînée de particules dorées lors du Turbo (`main.js`, désactivable via `effectsEnabled`).
  - Nettoyage des anciens IDs `dbg-speed`/`dbg-force`/`dbg-radius` dans `ui/GameUI.js` (`Missing DOM IDs: []`, `Missing simParams: []`).
- **2026-11-26 09:12 — Corps de Serpent Continu & Homogène ([SnakeBodyMesh3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/SnakeBodyMesh3D.js))**:
  - Remplacement des sphères séparées par un maillage tubulaire organique continu (`BufferGeometry` pré-alloué le long d'une `CatmullRomCurve3` passant par les nœuds `SnakeSegment3D` pilotés par `arrive()`).
  - Effilage progressif du cou jusqu'à la pointe de la queue, texture d'écailles + motifs dorsaux continus, ventre aplati et onde de digestion fluide pour le joueur et tous les serpents IA (`AISnake3D`).
- **2026-11-26 09:15 — Tête de Vipère Sculptée 3D ([SnakeSegment3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/SnakeSegment3D.js))** :
  - Sculpture par déformation de sommets du crâne triangulaire (mâchoire arrière élargie, museau effilé, arcades sourcilières au-dessus des yeux ambre à pupille fendue, narines et mâchoire inférieure assortie).

- **2026-11-26 09:46 — Durée de Jeu Élargie & Panel Debug Unifié** :
  - **Orbes requis augmentés ([main.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/main.js))** : Les `orbsNeeded` ont été multipliés (~x3) pour chaque niveau afin d'allonger significativement la durée de jeu : N1 6→18, N2 9→25, N3 13→35, N4 17→45, N5 22→60. Les descriptions des cartes de niveau dans `index.html` ont été mises à jour en conséquence.
  - **Panel Debug [D] = Panneau de Contrôle Unifié ([ui/GameUI.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/ui/GameUI.js))** : Désormais, appuyer sur `[D]` (ou cliquer sur 🐞 D dans le panneau) ouvre automatiquement le panneau de contrôle complet (21 curseurs temps réel : Physique, Steering Behaviors, Perception) **en même temps** que la télémétrie debug. Désactiver `[D]` referme le panneau. Le bouton panneau reste cliquable indépendamment. Titre du bouton mis à jour : `⚙ PANNEAU STEERING · DEBUG [D]`.
  - **Graphisme conservé** : Zéro modification aux fichiers graphiques (`SnakeBodyMesh3D.js`, `SnakeSegment3D.js`, `main.js` environnement, `game3D.css`).

- **2026-11-26 09:50 — Correction Effet "Spaghetti" à Haute Vitesse ([main.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/main.js), [AISnake3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/AISnake3D.js))** :
  - **Cause** : À grande vitesse (`maxSpeed`, `globalSpeedScale` ou Turbo), `seg.maxForce` restait faible (`0.55`) et les segments suiveurs prenaient du retard sur leur prédécesseur, étirant la courbe `CatmullRomCurve3` comme des spaghettis.
  - **Correction** : Mise à l'échelle de `seg.maxForce` (`Math.max(maxForce, activeSpeed * 0.25)`) pour les segments du corps et ajout d'une contrainte anatomique de distance maximale (`maxSegDist = 17` pour le joueur, `16` pour l'IA) après `seg.update()`, tout en conservant `seg.arrive()` intact.

- **2026-11-26 09:54 — Contrôle Clavier Complet Sans Souris ([main.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/main.js), [index.html](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/index.html))** :
  - Ajout du mode d'entrée hybride `inputMode` (`'mouse'` | `'keyboard'`) avec bascule automatique.
  - Les touches fléchées (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`) orientent `targetWorldPos` par rapport à la caméra (avant/arrière/gauche/droite/diagonales) en conservant exactement le même algorithme `head.seek(this.targetWorldPos)`. Lorsque les flèches sont relâchées, le serpent continue tout droit dans sa direction actuelle.
  - Aucun conflit avec `D` (Debug), `C` (Caméra), `P` (Pause) ou `Espace`/`Shift` (Turbo). Mise à jour de l'indication des touches dans `index.html`.

- **2026-11-26 09:55 — Masquage par Défaut des Panneaux Debug ([ui/GameUI.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/ui/GameUI.js))** :
  - `this.settings.debug` est désormais forcé à `false` au démarrage (même si une ancienne session l'avait sauvegardé dans `localStorage`).
  - `#hud-debug` et `#hud-control-panel` restent entièrement masqués par défaut au menu et en jeu tant que la touche **`D`** n'a pas été pressée.
  - Appuyer sur `D` en jeu affiche simultanément la télémétrie Reynolds (`#hud-debug`) et le panneau de contrôle (`#hud-control-panel`), et réappuyer sur `D` les masque tous les deux.

- **2026-11-26 10:02 — Navigation Clavier Complète dans Tous les Menus ([ui/GameUI.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/ui/GameUI.js), [game3D.css](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/game3D.css))** :
  - Ajout d'une navigation 100 % clavier sur tous les écrans (`MAIN_MENU`, `LEVEL_SELECT`, `SETTINGS`, `SCORES`, `PAUSE`, `RESULT`) :
    - `↑` / `↓` pour naviguer entre les boutons et réglages, `Entrée` / `Espace` pour valider/cliquer.
    - `←` / `→` dans `LEVEL_SELECT` pour changer de niveau débloqué, dans `SETTINGS` pour ajuster les curseurs et sélecteurs, et dans `RESULT` pour passer entre les boutons.
    - `Échap` / `Retour arrière` pour revenir au menu précédent.
  - Focus automatique du bouton principal à chaque changement d'écran avec surbrillance `.kb-focus`.

- **2026-11-26 10:03 — Fluidité au Dézoom & Animation Caméra d'Entrée ([main.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/main.js), [SnakeBodyMesh3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/SnakeBodyMesh3D.js))** :
  - **Optimisation FPS au dézoom** :
    - Plafonnement du `pixelRatio` selon la qualité (`1.0` faible, `1.25` moyen, `1.5` élevé) au lieu de `2.0` sur écran Retina.
    - Shadow map ramenée de `2048×2048` à `1024×1024`, `camera.far = 6500` et `controls.maxDistance = 2400`.
    - Maillage `SnakeBodyMesh3D` optimisé (`40×12` au lieu de `56×14`) et réutilisation de `_camDelta` sans allocation dans la boucle.
  - **Animation d'entrée caméra** : au lancement du niveau, la caméra démarre bien dézoomée `(0, 920, 980)` pour offrir une vue d'ensemble, puis zoome en douceur (`1.5s`, `power2.out`) vers `(0, 360, 420)`, une distance confortable pour jouer et anticiper toutes les directions.

- **2026-11-26 10:07 — Réglage Distance & Animation Caméra ([main.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/main.js))** :
  - Recul de la position finale de l'animation d'entrée de `(0, 360, 420)` à `(0, 620, 680)` (depuis `(0, 960, 1040)` en `1.2s`) pour un zoom doux et non exagéré avec une excellente visibilité dans toutes les directions.
  - `controls.minDistance` relevé de `80` à `220` pour éviter tout zoom excessif à la molette.

- **2026-11-26 10:25 — Détection Continue des Obstacles & Télémétrie Précise ([Vehicle3D.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/Vehicle3D.js), [main.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/main.js), [ui/GameUI.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/ui/GameUI.js))** :
  - **Détection continue sans angle mort (`avoidObstacles`)** : Remplacement du test sur 2 points discrets (`_ahead` et `_ahead2`) par une projection continue segment-cercle en XZ sur toute la longueur du rayon de détection `[0, seeAheadDist]` (en tenant compte de `obs.r + this.r + safeDistance * 0.3`).
  - **Télémétrie précise** :
    - `neighborsDetected` utilise `_isPerceived()` (rayon de perception + champ de vision `fovAngle`) sur les serpents IA **et** les frelons.
    - `individualForces.avoid` est pondéré par `wAvoid` et le comportement actif passe à `Seek + Avoid` dès qu'un obstacle est détecté.
    - Les curseurs du panneau de contrôle sont synchronisés au lancement de chaque niveau (`_syncControlSliders()`) pour correspondre exactement aux valeurs de `simParams` et de la télémétrie (fréquence portée à 30 Hz).

- **2026-11-26 10:33 — Mécaniques Addictives : Mode Frénésie, Kill Streaks, Aimant & Alertes ([main.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/main.js), [ui/GameUI.js](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/ui/GameUI.js), [index.html](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/index.html), [game3D.css](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/3-Arrival/game3D.css))** :
  - **Combo étendu jusqu'à `x8` + Mode Frénésie (`combo >= 5`)** : badge animé `🔥 FRÉNÉSIE`, recharge du Turbo **2× plus rapide** et fenêtre de combo de `3.8s`.
  - **Super Fruits (`+2` fruits)** : les pommes dorées comptent désormais double vers l'objectif du niveau (+2 fruits et +300 pts de base).
  - **Aimant amélioré (9s, rayon `220`)** avec badge compteur en direct (`🧲 AIMANT 9s`).
  - **Kill Streaks** sur les serpents IA éliminés (`ÉLIMINATION`, `DOUBLE ÉLIMINATION`, `TRIPLE ÉLIMINATION`) avec bonus multiplié (`500 × streak`) et micro-secousse caméra.
  - **Alerte de proximité des bords** (`⚠️ ATTENTION : PROCHE DU BORD !`) et bannière d'événements en direct (`#hud-event-banner`).

- **2026-11-26 10:42 — Préparation Livrable, README Concis & Publication GitHub** :
  - Vérification complète (`Missing DOM IDs: []`, syntaxe ESM validée sur tous les fichiers de `3-Arrival/`).
  - Réécriture de [README.md](file:///Users/rania/Desktop/SteeringBehavioursM2IA2_Marrakech_2026_2027-main/README.md) en version claire, concise et structurée pour le livrable (mise en avant du projet principal `3-Arrival/` Wild Serpent 3D, bref aperçu de `2-PursueEvade/` Météorites vs Planètes et des autres dossiers, commandes, assistants IA utilisés).
  - Ajout de `.gitignore` et publication sur GitHub (`Rania-Elhezzam/SteeringBehavioursM2IA2_Marrakech_2026_2027`).
