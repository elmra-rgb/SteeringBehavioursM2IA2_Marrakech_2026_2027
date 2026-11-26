class TextParticle extends Vehicle {
  constructor(x, y, targetX, targetY, col = '#00f0ff', size = 4.2) {
    super(x, y);
    this.targetPos = createVector(targetX, targetY);
    this.baseCol = color(col);
    this.r = size;
    this.maxSpeed = 16;
    this.maxForce = 0.9;
    this.rayonZoneDeFreinage = 90;
    this.locked = false;
  }

  updateBehavior(mousePos = null) {
    const dTarget = p5.Vector.dist(this.pos, this.targetPos);

    // 1. Répulsion interactive au passage du curseur
    let fleeApplied = false;
    if (mousePos) {
      const dMouse = p5.Vector.dist(this.pos, mousePos);
      if (dMouse < 70) {
        const fleeForce = this.flee(mousePos);
        fleeForce.mult(map(dMouse, 0, 70, 5, 0));
        this.applyForce(fleeForce);
        this.locked = false;
        fleeApplied = true;
      }
    }

    // 2. Si non repoussée et très proche de la cible, ancrage net (netteté absolue)
    if (!fleeApplied && dTarget < 1.5) {
      this.pos.set(this.targetPos.x, this.targetPos.y);
      this.vel.set(0, 0);
      this.acc.set(0, 0);
      this.locked = true;
      return;
    }

    // 3. Comportement principal : ARRIVE sur la coordonnée vectorielle de la police
    const arriveForce = this.arrive(this.targetPos, 0, this.rayonZoneDeFreinage);
    this.applyForce(arriveForce);

    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.set(0, 0);
    this.locked = false;
  }

  show() {
    push();
    noStroke();

    // Rendu haute lisibilité : halo d'ambiance + disque net + cœur blanc
    if (!this.locked) {
      this.baseCol.setAlpha(80);
      fill(this.baseCol);
      circle(this.pos.x, this.pos.y, this.r * 2.4);
    }

    this.baseCol.setAlpha(255);
    fill(this.baseCol);
    circle(this.pos.x, this.pos.y, this.r * 1.5);

    fill(255, 255, 255, 230);
    circle(this.pos.x, this.pos.y, this.r * 0.7);

    pop();
  }
}
