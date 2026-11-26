class Food extends Vehicle {
  constructor(x, y, value = 100, type = 'plasma') {
    super(x, y);
    this.value = value;
    this.type = type; // 'plasma', 'super', 'shield', 'magnet'
    this.r = (type === 'super') ? 17 : (type === 'plasma' ? 12 : 14);
    this.maxSpeed = 0; // Fixe par défaut selon Reynolds, s'active lors de l'aspiration magnétique
    this.maxForce = 0.8;
    this.pulse = random(TWO_PI);
    this.pulseSpeed = random(0.04, 0.08);
    this.collected = false;
    this.isBeingSucked = false;

    // Satellites d'énergie orbitaux
    this.satellites = [];
    const satCount = (type === 'super') ? 5 : (type === 'magnet' ? 4 : 3);
    for (let i = 0; i < satCount; i++) {
      this.satellites.push({
        angle: (TWO_PI / satCount) * i,
        dist: this.r * 1.8,
        speed: random(0.035, 0.07),
        size: random(2.5, 4.5)
      });
    }
  }

  /**
   * Aspiration magnétique gravitationnelle vers la tête du serpent.
   * @param {p5.Vector} targetPos - Position de la bouche du serpent
   * @param {number} pullStrength - Puissance de l'attraction
   */
  gravitateTowards(targetPos, pullStrength = 1.0) {
    this.isBeingSucked = true;
    this.maxSpeed = 16;
    const steer = this.seek(targetPos);
    steer.mult(pullStrength);
    this.applyForce(steer);
  }

  update() {
    this.pulse += this.pulseSpeed;
    for (let sat of this.satellites) {
      sat.angle += sat.speed;
    }

    if (this.isBeingSucked) {
      // Intégration physique d'Euler lors de l'aspiration
      this.vel.add(this.acc);
      this.vel.limit(this.maxSpeed);
      this.pos.add(this.vel);
      this.acc.set(0, 0);
    }
  }

  show() {
    if (this.collected) return;

    push();
    translate(this.pos.x, this.pos.y);

    const pulseFactor = sin(this.pulse);
    const glowRadius = this.r * (1.6 + 0.3 * pulseFactor);

    // 1. Rayon de halo néon selon le type de collectible
    noStroke();
    let colHalo, colCore, colSat;

    switch (this.type) {
      case 'super':
        colHalo = color(255, 215, 0, 45);
        colCore = color(255, 180, 0);
        colSat = color(255, 240, 100, 220);
        break;
      case 'shield':
        colHalo = color(0, 180, 255, 55);
        colCore = color(0, 240, 255);
        colSat = color(180, 255, 255, 240);
        break;
      case 'magnet':
        colHalo = color(255, 0, 200, 50);
        colCore = color(230, 40, 255);
        colSat = color(255, 160, 255, 240);
        break;
      default: // plasma
        colHalo = color(0, 255, 204, 45);
        colCore = color(0, 255, 180);
        colSat = color(100, 255, 240, 220);
        break;
    }

    // Halo diffus externe
    fill(colHalo);
    circle(0, 0, glowRadius * 2.5);

    // Ligne de champ d'aspiration magnétique si attirée
    if (this.isBeingSucked) {
      stroke(colCore);
      strokeWeight(1.5);
      noFill();
      circle(0, 0, glowRadius * 3.2);
    }

    // 2. Satellites d'énergie orbitaux
    for (let sat of this.satellites) {
      const sx = cos(sat.angle) * sat.dist;
      const sy = sin(sat.angle) * sat.dist;
      fill(colSat);
      circle(sx, sy, sat.size);
    }

    // 3. Noyau d'énergie central
    fill(colCore);
    circle(0, 0, this.r * 1.6);
    fill(255);
    circle(0, 0, this.r * 0.85);

    // 4. Icône centrale pour power-ups spéciaux
    if (this.type === 'shield') {
      stroke(0, 100, 200);
      strokeWeight(2);
      noFill();
      rectMode(CENTER);
      rect(0, 0, this.r * 0.7, this.r * 0.7, 2);
    } else if (this.type === 'magnet') {
      fill(255, 0, 150);
      noStroke();
      circle(0, 0, this.r * 0.4);
    }

    pop();
  }
}
