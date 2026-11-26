class EnemyBoss extends Vehicle {
  constructor(x, y, maxHp = 100) {
    super(x, y);
    this.r = 34;
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.maxSpeed = 2.2;
    this.maxForce = 0.12;
    this.color = '#ff0044';
    this.pulse = 0;
    this.shieldRotation = 0;
    this.isDead = false;
    this.hitFlash = 0;
  }

  takeDamage(amount = 20) {
    this.hp -= amount;
    this.hitFlash = 1.0;
    if (this.hp <= 0) {
      this.hp = 0;
      this.isDead = true;
    }
  }

  updateBoss(arenaW, arenaH) {
    this.pulse += 0.05;
    this.shieldRotation += 0.03;

    if (this.hitFlash > 0.05) {
      this.hitFlash *= 0.85;
    } else {
      this.hitFlash = 0;
    }

    // Déambulation lente
    const wanderForce = this.wander();
    this.applyForce(wanderForce);

    // Maintien dans les limites
    const boundForce = this.boundaries(40, 70, arenaW - 80, arenaH - 90, 80);
    this.applyForce(boundForce);

    this.update();
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);

    // 1. Barre de points de vie (HP Bar) au-dessus de l'ennemi
    const barW = 70;
    const barH = 7;
    const hpRatio = constrain(this.hp / this.maxHp, 0, 1);

    push();
    rectMode(CENTER);
    noStroke();
    // Fond de la barre
    fill(10, 15, 25, 210);
    rect(0, -this.r * 1.7, barW + 4, barH + 4, 3);

    // Jauge de vie restante
    rectMode(CORNER);
    fill(lerpColor(color(255, 0, 60), color(0, 255, 120), hpRatio));
    rect(-barW / 2, -this.r * 1.7 - barH / 2, barW * hpRatio, barH, 2);

    // Texte HP
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(9);
    text(`BOSS HP : ${Math.ceil(this.hp)}`, 0, -this.r * 1.7 - 10);
    pop();

    // 2. Halo énergétique pulsant
    const glowRadius = this.r * (1.6 + sin(this.pulse) * 0.25);
    noStroke();
    fill(255, 0, 70, 35 + sin(this.pulse) * 20);
    circle(0, 0, glowRadius * 2);

    // 3. Bouclier orbital rotatif à doubles segments dentés
    push();
    rotate(this.shieldRotation);
    noFill();
    stroke(255, 40, 100, 190);
    strokeWeight(2);
    drawingContext.setLineDash([8, 12]);
    circle(0, 0, this.r * 2.6);
    drawingContext.setLineDash([]);
    pop();

    // 4. Coque cuirassée de combat
    fill(this.hitFlash > 0.1 ? color(255, 255, 255) : color(24, 10, 18));
    stroke(255, 0, 80);
    strokeWeight(2.4);

    const spikes = 6;
    beginShape();
    for (let i = 0; i < spikes * 2; i++) {
      const angle = (TWO_PI / (spikes * 2)) * i;
      const rad = (i % 2 === 0) ? this.r * 1.35 : this.r * 0.85;
      vertex(cos(angle) * rad, sin(angle) * rad);
    }
    endShape(CLOSE);

    // 5. Cœur d'antimatière instable
    noStroke();
    fill(255, 20, 80, 230);
    circle(0, 0, this.r * 0.85);

    fill(255);
    circle(0, 0, this.r * 0.35);

    pop();
  }
}
