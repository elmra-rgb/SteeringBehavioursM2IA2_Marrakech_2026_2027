class Missile extends Vehicle {
  constructor(x, y, targetEnemy, obstacles = []) {
    super(x, y);
    this.targetEnemy = targetEnemy;
    this.obstacles = obstacles;
    this.r = 7;
    this.maxSpeed = 14;
    this.maxForce = 0.85;
    this.color = '#ff9900';
    this.life = 260; // Portée maximale de vol
    this.smokeParticles = [];

    // Impulsion initiale dirigée vers l'ennemi
    const initialDir = p5.Vector.sub(targetEnemy.pos, this.pos).normalize().mult(4);
    this.vel = initialDir;
  }

  updateBehavior() {
    this.life--;

    if (this.targetEnemy && this.targetEnemy.hp > 0) {
      // 1. SEEK vers l'ennemi
      const seekForce = this.seek(this.targetEnemy.pos);
      this.applyForce(seekForce);

      // 2. ÉVITEMENT D'OBSTACLES ("les missiles évitent aussi les obstacles")
      if (this.obstacles && this.obstacles.length > 0) {
        const avoidForce = this.avoidObstacles(this.obstacles);
        avoidForce.mult(2.5);
        this.applyForce(avoidForce);
      }
    }

    this.update();

    // Particules de fumée et flamme de roquette
    if (frameCount % 2 === 0) {
      this.smokeParticles.push({
        x: this.pos.x,
        y: this.pos.y,
        size: random(3, 6),
        alpha: 220
      });
    }
  }

  show() {
    push();

    // Rendu de la traînée de fumée
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const p = this.smokeParticles[i];
      p.alpha -= 16;
      if (p.alpha <= 0) {
        this.smokeParticles.splice(i, 1);
        continue;
      }
      noStroke();
      fill(255, 140, 0, p.alpha * 0.7);
      circle(p.x, p.y, p.size * (p.alpha / 220));
    }

    translate(this.pos.x, this.pos.y);
    if (this.vel.mag() > 0.1) {
      rotate(this.vel.heading());
    }

    // Flamme réacteur du missile
    fill(255, 220, 0);
    noStroke();
    triangle(-this.r * 1.4, -2.5, -this.r * 1.4, 2.5, -this.r * 1.4 - random(8, 16), 0);
    fill(255, 60, 0);
    triangle(-this.r * 1.4, -1.5, -this.r * 1.4, 1.5, -this.r * 1.4 - random(4, 9), 0);

    // Fuselage ogival du missile
    fill(230, 235, 245);
    stroke(255, 60, 0);
    strokeWeight(1.2);
    beginShape();
    vertex(this.r * 1.8, 0);
    vertex(-this.r * 1.2, -this.r * 0.5);
    vertex(-this.r * 0.8, 0);
    vertex(-this.r * 1.2, this.r * 0.5);
    endShape(CLOSE);

    // Ailerons de stabilisation
    fill(255, 0, 70);
    noStroke();
    triangle(-this.r * 0.8, -this.r * 0.5, -this.r * 1.3, -this.r * 1.1, -this.r * 0.3, -this.r * 0.5);
    triangle(-this.r * 0.8, this.r * 0.5, -this.r * 1.3, this.r * 1.1, -this.r * 0.3, this.r * 0.5);

    pop();
  }
}
