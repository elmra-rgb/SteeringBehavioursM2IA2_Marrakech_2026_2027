class EnemyDrone extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = 20;
    this.maxSpeed = random(2.5, 4.2);
    this.maxForce = 0.18;
    this.rotAngle = random(TWO_PI);
    this.searchlightAngle = 0;
    this.searchlightLength = 110;
    this.color = '#ff0055';
    this.pulse = random(TWO_PI);
    this.shieldAngle = 0;
  }

  patrolArena(arenaW, arenaH) {
    // 1. Déambulation fluide de Reynolds
    const wanderForce = this.wander();
    wanderForce.mult(0.8);
    this.applyForce(wanderForce);

    // 2. Maintien dans les limites de l'arène
    const boundForce = this.boundaries(30, 30, arenaW - 60, arenaH - 60, 60);
    boundForce.mult(1.5);
    this.applyForce(boundForce);

    this.update();

    this.pulse += 0.06;
    this.shieldAngle += 0.04;
    this.searchlightAngle = this.vel.heading();
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);

    // 1. Cône de balayage / Phare de détection holographique
    push();
    rotate(this.searchlightAngle);
    noStroke();
    const coneAlpha = 25 + sin(this.pulse * 2) * 12;
    fill(255, 0, 80, coneAlpha);
    beginShape();
    vertex(this.r * 0.8, 0);
    vertex(this.searchlightLength, -this.searchlightLength * 0.35);
    vertex(this.searchlightLength, this.searchlightLength * 0.35);
    endShape(CLOSE);
    pop();

    // 2. Bouclier orbital à doubles segments rotatifs
    noFill();
    stroke(255, 0, 80, 160);
    strokeWeight(1.5);
    push();
    rotate(this.shieldAngle);
    arc(0, 0, this.r * 2.8, this.r * 2.8, 0, PI * 0.65);
    arc(0, 0, this.r * 2.8, this.r * 2.8, PI, PI * 1.65);
    pop();

    // 3. Châssis de combat furtif hexagonal
    push();
    if (this.vel.mag() > 0.1) {
      rotate(this.vel.heading());
    }

    fill(18, 10, 22);
    stroke(255, 30, 90);
    strokeWeight(2);

    beginShape();
    vertex(this.r * 1.2, 0);
    vertex(this.r * 0.3, -this.r * 0.9);
    vertex(-this.r * 0.8, -this.r * 0.7);
    vertex(-this.r * 0.4, 0);
    vertex(-this.r * 0.8, this.r * 0.7);
    vertex(this.r * 0.3, this.r * 0.9);
    endShape(CLOSE);

    // 4. Noyau d'énergie rouge à impulsions
    noStroke();
    fill(255, 0, 60, 220);
    circle(0, 0, this.r * 0.75 + sin(this.pulse) * 3);

    fill(255, 220, 240);
    circle(0, 0, this.r * 0.3);

    // Tuyères de propulsion latérales
    fill(0, 240, 255, 180);
    circle(-this.r * 0.6, -this.r * 0.45, 4);
    circle(-this.r * 0.6, this.r * 0.45, 4);

    pop();
    pop();
  }
}
