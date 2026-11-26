class Obstacle extends Vehicle {
  constructor(x, y, r = 24) {
    super(x, y);
    this.r = r;
    this.maxSpeed = 0; // Fixe selon la règle Reynolds
    this.maxForce = 0;
    this.rotAngle = random(TWO_PI);
    this.rotSpeed = random(-0.02, 0.02);
    this.pulse = random(TWO_PI);
    this.hazardAlpha = 180;
  }

  update() {
    this.rotAngle += this.rotSpeed;
    this.pulse += 0.05;
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.rotAngle);

    // 1. Cercle de détection / zone de danger rougeoyante
    const warnPulse = sin(this.pulse) * 4;
    noStroke();
    fill(255, 0, 60, 30 + sin(this.pulse) * 20);
    circle(0, 0, (this.r + warnPulse) * 2.5);

    // 2. Barbelés énergétiques / Pointes de la mine spatiale
    fill(20, 10, 18);
    stroke(255, 30, 80);
    strokeWeight(1.8);

    const spikes = 8;
    beginShape();
    for (let i = 0; i < spikes * 2; i++) {
      const angle = (TWO_PI / (spikes * 2)) * i;
      const radius = (i % 2 === 0) ? this.r * 1.3 : this.r * 0.75;
      const sx = cos(angle) * radius;
      const sy = sin(angle) * radius;
      vertex(sx, sy);
    }
    endShape(CLOSE);

    // 3. Cœur d'antimatière instable
    noStroke();
    fill(255, 0, 70, 200 + sin(this.pulse) * 55);
    circle(0, 0, this.r * 0.7);

    fill(255);
    circle(0, 0, this.r * 0.3);

    // 4. Bague holographique extérieure
    noFill();
    stroke(255, 50, 100, 140);
    strokeWeight(1.2);
    drawingContext.setLineDash([4, 6]);
    circle(0, 0, this.r * 2.8);
    drawingContext.setLineDash([]);

    pop();
  }
}
