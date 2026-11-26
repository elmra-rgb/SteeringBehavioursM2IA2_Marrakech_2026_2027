# 1-Specification.md - Cahier des Charges & Spécifications

> **Module** : Simulation Flotte & Dégradé Radial Interactif (`5-RainbowFleet`)
> **Cours** : Master 2 IA2 - Steering Behaviors (Craig Reynolds GDC 1999) - p5.js
> **Dernière mise à jour** : 2026-11-23

---

## 🎬 Architecture des Scénarios de Simulation (Menu Déroulant)

Un sélecteur de scénario dans l'en-tête de l'accordéon permet de commuter instantanément entre 3 modes de simulation :

### 🌟 Scénario 1 : Flotte Suivant la Souris & Dégradé Arc-en-Ciel
- Les vaisseaux convergent vers la position du pointeur de la souris (`mouseX, mouseY`) avec le comportement `arrive` (décélération fluide dans la zone `slowingDistance`).
- Le dégradé radial arc-en-ciel dynamique suit la souris en temps réel.
- Les cibles circulaires (si actives) dérivent sur le canvas en rebondissant sur les parois.

### 🧭 Scénario 2 : Patrouille Aléatoire des Vaisseaux & Chasse Passive
- **Indépendance de la souris** : Les vaisseaux ne suivent plus la souris.
- **Déplacement aléatoire (Patrouille)** : En l'absence de cible dans leur cercle de détection ($150$ px), les vaisseaux changent de direction aléatoirement toutes les **4 secondes** ($4000$ ms).
- **Attaque ciblée** : Dès qu'une cible pénètre dans le cercle de détection d'un vaisseau, celui-ci lui fonce dessus (`seek` sur la cible la plus proche).
- **Comportement des cibles** : Les cibles se déplacent à leur vitesse normale sans fuir les vaisseaux. Au contact ($< 5$ px), la cible perd 1 PV et réapparaît aléatoirement.

### ⚔️ Scénario 3 : Chasse Complète, Fuite Évasive & Éclatement Camembert
- **Vaisseaux prédateurs** : Patrouille aléatoire (changement de cap toutes les 4s), boost de vitesse max $\times 3$ dès qu'une cible est en vue, et foncent dessus.
- **Fuite active des cibles** : Dès qu'un vaisseau entre dans leur rayon de détection ($100$ px), les cibles fuient avec accélération et boost de vitesse ($10$ px/frame) jusqu'à une distance de sécurité ($300$ px).
- **Système d'endurance** : Les cibles ne peuvent sprinter que pendant **2 secondes**, puis nécessitent **1 seconde** de recharge (jauge visuelle au-dessus du cercle).
- **Éclatement en Camembert (8 Morceaux) & Mort Définitive** :
  - Lorsqu'une cible est touchée par un vaisseau (distance $< 5$ px), elle **éclate en 8 morceaux angulaires comme un camembert** ($\frac{2\pi}{8} = 45^\circ$ par part).
  - L'animation de dispersion radiale et de fondu dure exactement **0.3 seconde** ($300$ ms).
  - À l'issue des 0.3 seconde, la cible **meurt définitivement et ne réapparaît plus** (retirée du canvas).

---

## 🎯 Tâche 1 : Contrôle Dynamique de Flotte et Mode Débogage

- **Nombre de vaisseaux (`fleetSize`)** : `1` à `200` (step `1`).
- **Vitesse maximale (`maxSpeed`)** : `0` à `20` (step `0.01`).
- **Accélération / Force maximale (`maxForce`)** : `0` à `10` (step `0.01`).
- **Interface Accordéon Semi-Transparente** : Fixée en haut d'écran avec effet de verre dépoli (*Glassmorphism*), cachable/pliable d'un clic ou par la touche <kbd>Espace</kbd>.
- **Mode Debug Synchronisé** :
  - Bascule par la touche <kbd>D</kbd> ou par la checkbox intégrée.
  - Synchronisation bidirectionnelle stricte entre la touche <kbd>D</kbd> et la checkbox.
  - Debug ON : Affichage des vecteurs vitesse en **rouge** et des cercles de détection.
  - Debug OFF : Masquage des vecteurs et cercles.

---

## 🌈 Tâche 2 : Dégradé Radial Arc-en-Ciel Animé

- Dégradé radial suivant la position de la souris avec Canvas 2D `createRadialGradient`.
- Cycle spectral arc-en-ciel continu au fil des frames.
- Curseurs associés : Rayon du dégradé (`20..400 px`), vitesse du cycle spectral (`0..5`), opacité (`0.05..1.0`).

---

## 🎯 Tâche 3 & 4 : Cibles Multiples, Détection Vaisseaux, Fuite & Endurance

- **Cibles circulaires (`Target extends Vehicle`)** :
  - Vitesse aléatoire initiale entre `-7` et `+7` px/frame.
  - Rebond sur les bords du canvas (`bounce`).
  - Rayon entre 10 et 100 px, couleur claire aléatoire.
  - Points de vie (5 à 10) affichés lisiblement au centre.
  - Jauge d'endurance (2s fuite / 1s recharge).
- **Vaisseaux (`Spaceship extends Vehicle`)** :
  - Cercle de détection réglable (20 à 200 px).
  - Patrouille autonome toutes les 4 secondes (`patrol()`).
  - Traque de la cible la plus proche (`huntClosestTarget()`).
  - **Boost d'assaut vitesse max x3** : Dès qu'une cible est détectée dans le cercle, la vitesse max du vaisseau est multipliée par 3 (`maxSpeed = baseMaxSpeed * 3`).
  - Contact à $< 5$ px entraînant dégât et téléportation.
