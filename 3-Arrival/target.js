class Target extends Vehicle {
  constructor(x, y, r = 16, color = '#00f0ff') {
    super(x, y);
    this.r = r;
    this.color = color;
    this.maxSpeed = 0; // Fixe par défaut (Règle d'or Reynolds : cible statique maxSpeed = 0)
    this.maxForce = 0;
    this.visible = true;
    this.displayMode = 'normal'; // 'normal', 'small', 'invisible'
    this.pulse = random(TWO_PI);
    this.id = Math.floor(random(1000, 9999));
  }

  setDispersalSpeed(speed) {
    this.maxSpeed = speed;
    this.maxForce = 0.5;
    this.vel = p5.Vector.random2D().mult(speed);
  }

  update() {
    this.pulse += 0.06;

    if (this.maxSpeed > 0) {
      // Intégration en mode dispersion dynamique
      this.pos.add(this.vel);
    }
  }

  show() {
    if (!this.visible || this.displayMode === 'invisible') {
      return;
    }

    push();
    translate(this.pos.x, this.pos.y);

    if (this.displayMode === 'small') {
      // Variante cibles très petites (3px à 4px)
      noStroke();
      fill(0, 240, 255, 200);
      circle(0, 0, 5);
      fill(255);
      circle(0, 0, 2);
      pop();
      return;
    }

    // Mode normal : Hologramme Cyberpunk / Balise de ciblage futuriste
    const pulseSize = sin(this.pulse) * 4;
    const currentR = this.r + pulseSize;

    // Anneau holographique d'impulsion
    noFill();
    stroke(0, 240, 255, 90 + sin(this.pulse) * 50);
    strokeWeight(1.5);
    circle(0, 0, currentR * 2.2);

    // Bague interne crantée
    stroke(0, 240, 255, 180);
    strokeWeight(1.8);
    circle(0, 0, currentR * 1.3);

    // Réticule de visée en croix
    stroke(255, 60, 120, 220);
    strokeWeight(1.5);
    line(-currentR * 1.5, 0, -currentR * 0.7, 0);
    line(currentR * 0.7, 0, currentR * 1.5, 0);
    line(0, -currentR * 1.5, 0, -currentR * 0.7);
    line(0, currentR * 0.7, 0, currentR * 1.5);

    // Cœur énergétique central
    noStroke();
    fill(255, 60, 120, 220);
    circle(0, 0, 8);
    fill(255);
    circle(0, 0, 4);

    pop();
  }
}
