class Spaceship extends Vehicle {
  constructor(x, y, color = '#00f0ff', size = 18) {
    super(x, y);
    this.r = size;
    this.color = color;
    this.maxSpeed = 6;
    this.maxForce = 0.28;
    this.thrusterParticles = [];
    this.shieldAlpha = 0;
  }

  show() {
    push();

    // 1. Particules de propulsion réactives
    if (this.vel.mag() > 0.4 && frameCount % 2 === 0) {
      const heading = this.vel.heading();
      const backX = this.pos.x - cos(heading) * this.r;
      const backY = this.pos.y - sin(heading) * this.r;
      this.thrusterParticles.push({
        x: backX + random(-3, 3),
        y: backY + random(-3, 3),
        vx: -cos(heading) * random(1, 3) + random(-0.5, 0.5),
        vy: -sin(heading) * random(1, 3) + random(-0.5, 0.5),
        life: 255,
        decay: random(12, 22),
        size: random(3, 7)
      });
    }

    // Mise à jour et dessin des particules d'échappement
    for (let i = this.thrusterParticles.length - 1; i >= 0; i--) {
      const p = this.thrusterParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;

      if (p.life <= 0) {
        this.thrusterParticles.splice(i, 1);
        continue;
      }

      noStroke();
      fill(0, 240, 255, p.life * 0.7);
      circle(p.x, p.y, p.size * (p.life / 255));
    }

    translate(this.pos.x, this.pos.y);
    if (this.vel.mag() > 0.05) {
      rotate(this.vel.heading());
    }

    // 2. Flamme réacteur (s'intensifie avec la vitesse et la force)
    const speedRatio = constrain(this.vel.mag() / this.maxSpeed, 0, 1);
    const flameLen = this.r * (0.6 + speedRatio * 1.2) + random(-2, 2);

    noStroke();
    // Flamme externe jaune/orange
    fill(255, 140, 0, 200 * speedRatio);
    beginShape();
    vertex(-this.r * 0.8, -this.r * 0.35);
    vertex(-this.r * 0.8 - flameLen, 0);
    vertex(-this.r * 0.8, this.r * 0.35);
    endShape(CLOSE);

    // Cœur plasma cyan intense
    fill(0, 240, 255, 240 * speedRatio);
    beginShape();
    vertex(-this.r * 0.8, -this.r * 0.18);
    vertex(-this.r * 0.8 - flameLen * 0.6, 0);
    vertex(-this.r * 0.8, this.r * 0.18);
    endShape(CLOSE);

    // 3. Bouclier énergétique (s'active lors du freinage)
    if (speedRatio < 0.4 && this.vel.mag() > 0.1) {
      noFill();
      stroke(0, 240, 255, 80);
      strokeWeight(1.2);
      circle(0, 0, this.r * 2.6);
    }

    // 4. Ailes et stabilisateurs latéraux
    fill(10, 16, 32);
    stroke(this.color);
    strokeWeight(1.5);

    // Aile gauche
    beginShape();
    vertex(0, -this.r * 0.4);
    vertex(-this.r * 0.9, -this.r * 1.1);
    vertex(-this.r * 0.6, -this.r * 0.4);
    endShape(CLOSE);

    // Aile droite
    beginShape();
    vertex(0, this.r * 0.4);
    vertex(-this.r * 0.9, this.r * 1.1);
    vertex(-this.r * 0.6, this.r * 0.4);
    endShape(CLOSE);

    // 5. Fuselage principal furtif
    fill(18, 28, 52);
    beginShape();
    vertex(this.r * 1.4, 0);             // Proue effilée
    vertex(-this.r * 0.6, -this.r * 0.6); // Aile arrière gauche
    vertex(-this.r * 0.4, 0);             // Encastrement tuyère
    vertex(-this.r * 0.6, this.r * 0.6);  // Aile arrière droite
    endShape(CLOSE);

    // Lignes de structure lumineuses
    stroke(this.color);
    strokeWeight(1.2);
    line(this.r * 0.8, 0, -this.r * 0.3, 0);

    // 6. Cockpit avec éclat néon
    fill(this.color);
    noStroke();
    ellipse(this.r * 0.2, 0, this.r * 0.65, this.r * 0.32);
    fill(255);
    ellipse(this.r * 0.3, 0, this.r * 0.25, this.r * 0.12);

    pop();
  }
}
