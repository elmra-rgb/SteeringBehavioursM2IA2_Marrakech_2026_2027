class SnakeVehicle extends Vehicle {
  constructor(x, y, r = 22, isHead = false, isTail = false, color = '#00ffcc') {
    super(x, y);
    this.r = r;
    this.baseR = r;
    this.isHead = isHead;
    this.isTail = isTail;
    this.color = color;
    this.maxSpeed = isHead ? 8 : 13;
    this.maxForce = isHead ? 0.42 : 2.0;

    // Systèmes d'animation avancés
    this.eyePulse = random(TWO_PI);
    this.blinkTimer = floor(random(120, 260));
    this.isBlinking = false;
    this.digestPulse = 0;

    // Tête : langue plasma & mandibules dynamiques
    this.tongueTimer = 0;
    this.mouthOpen = 0; // 0 à 1 (s'ouvre à proximité de nourriture ou en boost)

    // Particules de poussée / étincelles turbo
    this.exhaustParticles = [];
  }

  triggerDigestion() {
    this.digestPulse = 1.0;
  }

  checkCollision(other) {
    const d = p5.Vector.dist(this.pos, other.pos);
    return d < (this.r + other.r);
  }

  /**
   * Trace une liaison continue, arrondie et semi-transparente entre deux anneaux successifs.
   * Conforme à la demande explicite de l'utilisateur :
   * "Et si on dessinait une ligne entre chaque anneau du serpent, de la même largeur que les anneaux ?
   * Avec un peu de transparence c'est encore mieux, et des bords arrondis (strokeCap(ROUND), strokeWeight)."
   */
  static renderConnection(a, b, col, isBoosting = false) {
    push();
    strokeCap(ROUND);
    strokeJoin(ROUND);

    const avgR = (a.r + b.r) * 0.5;

    // 1. Derme musculaire externe translucide
    const baseCol = color(col);
    baseCol.setAlpha(isBoosting ? 180 : 130);
    stroke(baseCol);
    strokeWeight(avgR * 1.85);
    line(a.pos.x, a.pos.y, b.pos.x, b.pos.y);

    // 2. Armure chitineuse intermédiaire
    fill(14, 22, 36, 120);
    noStroke();

    // 3. Moelle épinière néon lumineuse (pulsation continue)
    const spineCol = isBoosting ? color(255, 255, 100) : color(col);
    spineCol.setAlpha(240);
    stroke(spineCol);
    strokeWeight(avgR * (isBoosting ? 0.6 : 0.45));
    line(a.pos.x, a.pos.y, b.pos.x, b.pos.y);

    // Éclat central blanc
    stroke(255, 255, 255, isBoosting ? 250 : 160);
    strokeWeight(avgR * 0.18);
    line(a.pos.x, a.pos.y, b.pos.x, b.pos.y);

    pop();
  }

  show(isBoosting = false, isNearFood = false) {
    push();

    // Gestion de l'onde de digestion
    if (this.digestPulse > 0.01) {
      this.digestPulse *= 0.91;
    } else {
      this.digestPulse = 0;
    }
    const currentR = this.baseR * (1 + this.digestPulse * 0.45);
    this.r = currentR;

    translate(this.pos.x, this.pos.y);
    if (this.facingAngle !== undefined) {
      rotate(this.facingAngle);
    } else if (this.vel.mag() > 0.05) {
      rotate(this.vel.heading());
    }

    if (this.isHead) {
      this.renderDragonHead(currentR, isBoosting, isNearFood);
    } else if (this.isTail) {
      this.renderDragonTail(currentR, isBoosting);
    } else {
      this.renderDragonSegment(currentR, isBoosting);
    }

    pop();
  }

  // =========================================================================
  // RENDU ULTRA-AVANCÉ DE LA TÊTE (CYBER DRAGON / MECHA VIPER)
  // =========================================================================

  renderDragonHead(r, isBoosting, isNearFood) {
    // 1. Halo néon thermique
    noStroke();
    fill(0, 255, 204, isBoosting ? 85 : 45);
    circle(0, 0, r * 3.0);

    // 2. Gestion de l'ouverture de bouche et de la langue plasma
    if (isNearFood || isBoosting) {
      this.mouthOpen = lerp(this.mouthOpen, 1.0, 0.2);
    } else {
      this.mouthOpen = lerp(this.mouthOpen, 0.0, 0.1);
    }

    // Langue bifide plasma rétractable
    this.tongueTimer++;
    if (this.tongueTimer % 45 < 18) {
      const tongueLen = r * (1.6 + sin(this.tongueTimer * 0.5) * 0.6);
      stroke(255, 0, 128);
      strokeWeight(2.2);
      line(r * 1.3, 0, r * 1.3 + tongueLen, 0);
      // Fourche de la langue
      line(r * 1.3 + tongueLen, 0, r * 1.3 + tongueLen + 6, -5);
      line(r * 1.3 + tongueLen, 0, r * 1.3 + tongueLen + 6, 5);
    }

    // 3. Mandibules cybernétiques articulées
    const jawSpread = this.mouthOpen * 6;
    fill(10, 20, 32);
    stroke(this.color);
    strokeWeight(2.2);

    // Mandibule supérieure
    beginShape();
    vertex(r * 1.5, -jawSpread);
    vertex(r * 0.5, -r * 0.95 - jawSpread);
    vertex(-r * 0.9, -r * 0.7);
    vertex(-r * 0.5, 0);
    endShape(CLOSE);

    // Mandibule inférieure
    beginShape();
    vertex(r * 1.5, jawSpread);
    vertex(r * 0.5, r * 0.95 + jawSpread);
    vertex(-r * 0.9, r * 0.7);
    vertex(-r * 0.5, 0);
    endShape(CLOSE);

    // 4. Crâne blindé central & Visière frontale
    fill(18, 32, 48);
    beginShape();
    vertex(r * 1.6, 0);
    vertex(r * 0.7, -r * 0.6);
    vertex(-r * 0.7, -r * 0.45);
    vertex(-r * 0.5, 0);
    vertex(-r * 0.7, r * 0.45);
    vertex(r * 0.7, r * 0.6);
    endShape(CLOSE);

    // 5. Yeux prédateurs à clignement réaliste
    this.blinkTimer--;
    if (this.blinkTimer <= 0) {
      this.isBlinking = true;
      if (this.blinkTimer < -6) {
        this.isBlinking = false;
        this.blinkTimer = floor(random(140, 280));
      }
    }

    if (!this.isBlinking) {
      this.eyePulse += 0.08;
      const eyeIntensity = isBoosting ? 255 : (200 + sin(this.eyePulse) * 55);
      fill(255, 30, 90, eyeIntensity);
      noStroke();
      ellipse(r * 0.55, -r * 0.48 - jawSpread * 0.3, r * 0.45, r * 0.28);
      ellipse(r * 0.55, r * 0.48 + jawSpread * 0.3, r * 0.45, r * 0.28);

      fill(255, 255, 200);
      ellipse(r * 0.6, -r * 0.48 - jawSpread * 0.3, r * 0.2, r * 0.12);
      ellipse(r * 0.6, r * 0.48 + jawSpread * 0.3, r * 0.2, r * 0.12);
    } else {
      // Paupière fermée métallique
      stroke(this.color);
      strokeWeight(1.8);
      line(r * 0.35, -r * 0.48, r * 0.75, -r * 0.48);
      line(r * 0.35, r * 0.48, r * 0.75, r * 0.48);
    }

    // 6. Cornes / Antennes sensorielles d'écoute
    stroke(this.color);
    strokeWeight(1.8);
    line(r * 0.2, -r * 0.5, -r * 0.4, -r * 1.3);
    line(r * 0.2, r * 0.5, -r * 0.4, r * 1.3);
    fill(0, 255, 200);
    noStroke();
    circle(-r * 0.4, -r * 1.3, 4);
    circle(-r * 0.4, r * 1.3, 4);
  }

  // =========================================================================
  // RENDU D'UN ANNEAU DU CORPS AVEC ÉPINES DORSALES DYNAMIQUES
  // =========================================================================

  renderDragonSegment(r, isBoosting) {
    // 1. Épines dorsales orientées (nageoires énergétiques latérales)
    stroke(this.color);
    strokeWeight(1.6);
    fill(12, 24, 38, 180);

    const finLen = r * (isBoosting ? 1.6 : 1.2);
    // Nageoire gauche
    triangle(0, -r * 0.8, -r * 0.7, -finLen, -r * 0.4, -r * 0.4);
    // Nageoire droite
    triangle(0, r * 0.8, -r * 0.7, finLen, -r * 0.4, r * 0.4);

    // 2. Disque d'armure principal
    fill(15, 25, 40);
    stroke(this.color);
    strokeWeight(1.8);
    circle(0, 0, r * 2);

    // 3. Noyau énergétique central
    noStroke();
    if (this.digestPulse > 0.05 || isBoosting) {
      fill(255, 240, 100, 240);
      circle(0, 0, r * 1.35);
    } else {
      fill(this.color);
      circle(0, 0, r * 0.95);
    }

    fill(255, 255, 255, 230);
    circle(0, 0, r * 0.42);
  }

  // =========================================================================
  // RENDU DE LA QUEUE AVEC TUYÈRE DE PROPULSION
  // =========================================================================

  renderDragonTail(r, isBoosting) {
    // Éperon caudal pointu
    fill(12, 22, 36);
    stroke(this.color);
    strokeWeight(2);
    beginShape();
    vertex(r * 0.8, -r * 0.6);
    vertex(-r * 1.6, 0); // Pointe effilée de queue
    vertex(r * 0.8, r * 0.6);
    endShape(CLOSE);

    // Flamme de réacteur d'échappement si en boost
    if (isBoosting) {
      fill(255, 120, 0, 220);
      noStroke();
      triangle(-r * 1.5, -4, -r * 1.5, 4, -r * 1.5 - random(15, 30), 0);
      fill(0, 240, 255, 240);
      triangle(-r * 1.5, -2, -r * 1.5, 2, -r * 1.5 - random(8, 16), 0);
    }
  }
}
