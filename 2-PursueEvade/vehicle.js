class Vehicle {
  // Mode debug global pour afficher/masquer les vecteurs et flèches
  static debug = true;

  constructor(x, y) {
    // position du véhicule
    this.pos = createVector(x, y);
    // vitesse du véhicule
    this.vel = createVector(0, 0);
    // accélération du véhicule
    this.acc = createVector(0, 0);
    // vitesse maximale du véhicule
    this.maxSpeed = 10;
    // force maximale appliquée au véhicule
    this.maxForce = 0.25;
    // rayon du véhicule
    this.r = 16;
  }

  /*
   seek : se diriger vers une position cible
   Formule de Craig Reynolds : F = limit(V_desired - V_current, maxForce)
  */
  seek(target) {
    let targetPos = target.pos ? target.pos : target;
    let desired = p5.Vector.sub(targetPos, this.pos);
    desired.setMag(this.maxSpeed);
    let force = p5.Vector.sub(desired, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  /*
   flee : s'éloigner d'une cible
   Inverse la vitesse désirée par rapport à seek
  */
  flee(target) {
    let targetPos = target.pos ? target.pos : target;
    let desired = p5.Vector.sub(this.pos, targetPos);
    desired.setMag(this.maxSpeed);
    let force = p5.Vector.sub(desired, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  /*
   pursue : Poursuite avec prédiction temporelle T (en frames d'animation)
   Calcule le point futur devant la cible : P_ahead = Pos + Vel * T
   Vise ce point avec seek() et dessine un cercle vert/bleu sur ce point
  */
  pursue(target, predictionFrames = 10) {
    if (!target) return createVector(0, 0);

    // 1. Calcul du point prédit T frames dans le futur (P_ahead = Pos + Vel * T)
    let targetAhead = p5.Vector.add(target.pos, p5.Vector.mult(target.vel, predictionFrames));

    // 2. Dessin systématique du point prédit sous la forme d'un petit cercle coloré
    push();
    stroke(255);
    strokeWeight(1.5);
    fill(0, 220, 255, 220); // Cercle cyan lumineux
    circle(targetAhead.x, targetAhead.y, 10);
    noFill();
    stroke(0, 220, 255, 120);
    strokeWeight(1);
    circle(targetAhead.x, targetAhead.y, 18);
    pop();

    // 3. Affichage des flèches rouge et verte si le mode debug/flèches est activé
    if (Vehicle.debug) {
      // Flèche ROUGE : vecteur vitesse de la cible multiplié par le temps de prédiction T
      drawArrow(target.pos, p5.Vector.mult(target.vel, predictionFrames), '#ff3344');
      // Flèche VERTE : vecteur reliant le poursuiveur au point d'interception prédit
      drawArrow(this.pos, p5.Vector.sub(targetAhead, this.pos), '#00ff88');
    }

    // 4. Appel à seek vers ce point prédit
    return this.seek(targetAhead);
  }

  /*
   evade : Évasion prédictive (inverse de pursue)
   RÈGLE ARCHITECTURALE FONDAMENTALE :
   Comme pour flee, on inverse la VITESSE DÉSIRÉE et NON la force renvoyée par pursuit !
  */
  evade(target, predictionFrames = 10) {
    if (!target) return createVector(0, 0);

    // 1. Calcul du point où le poursuiveur va arriver dans T frames
    let targetAhead = p5.Vector.add(target.pos, p5.Vector.mult(target.vel, predictionFrames));

    // 2. Inversion de la vitesse désirée : on fuit le point prédit
    let desired = p5.Vector.sub(this.pos, targetAhead);
    desired.setMag(this.maxSpeed);

    // 3. Calcul de la force de pilotage selon Reynolds : F = limit(V_desired - V_current, maxForce)
    let force = p5.Vector.sub(desired, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  /**
   * pursuePerfect : Fonction de poursuite parfaite (Loi des sinus)
   * Calcule le triangle de collision géométrique exact
   */
  pursuePerfect(vehicle) {
    if (!vehicle) return createVector(0, 0);

    const speedRatio = vehicle.vel.mag() / (this.maxSpeed || 0.001);
    const toTarget = p5.Vector.sub(this.pos, vehicle.pos);
    const targetAngle = vehicle.vel.angleBetween(toTarget);
    const sinMyAngle = sin(targetAngle) * speedRatio;

    let targetPoint;
    if (abs(sinMyAngle) <= 1) {
      const myAngle = asin(sinMyAngle);
      const dist = this.pos.dist(vehicle.pos);
      const denom = sin(PI - myAngle - targetAngle);
      if (abs(denom) > 0.001) {
        const prediction = dist * sin(myAngle) / denom;
        targetPoint = vehicle.vel.copy().setMag(prediction).add(vehicle.pos);
      } else {
        targetPoint = vehicle.pos.copy();
      }
    } else {
      // Si la cible est trop rapide pour un triangle d'interception fermé
      const dist = p5.Vector.dist(this.pos, vehicle.pos);
      const t = dist / (this.maxSpeed || 1);
      targetPoint = p5.Vector.add(vehicle.pos, p5.Vector.mult(vehicle.vel, t));
    }

    // Dessin du point d'interception
    push();
    stroke(0, 255, 136, 180);
    strokeWeight(1.5);
    noFill();
    circle(targetPoint.x, targetPoint.y, 16);
    fill(0, 255, 136, 230);
    noStroke();
    circle(targetPoint.x, targetPoint.y, 6);
    pop();

    // Affichage des flèches rouge et verte si activé
    if (Vehicle.debug) {
      // Flèche ROUGE : Vecteur vitesse / trajectoire future de la cible
      drawArrow(vehicle.pos, p5.Vector.mult(vehicle.vel, 18), '#ff3344');
      // Flèche VERTE : Vecteur d'interception du poursuiveur vers le point prévu
      drawArrow(this.pos, p5.Vector.sub(targetPoint, this.pos), '#00ff88');
    }

    return this.seek(targetPoint);
  }

  // Application de la force (accumulation d'accélération A += F / m avec m=1)
  applyForce(force) {
    this.acc.add(force);
  }

  update() {
    // Intégration d'Euler conforme Craig Reynolds
    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    // Reset strict d'accélération
    this.acc.set(0, 0);
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());

    stroke(255);
    strokeWeight(2);
    fill(255);
    triangle(-this.r, -this.r / 2, -this.r, this.r / 2, this.r, 0);
    pop();

    if (Vehicle.debug) {
      this.drawVector(this.pos, this.vel.copy().mult(10));
    }
  }

  drawVector(pos, v) {
    push();
    strokeWeight(2);
    stroke('#ff3344');
    line(pos.x, pos.y, pos.x + v.x, pos.y + v.y);
    let arrowSize = 6;
    translate(pos.x + v.x, pos.y + v.y);
    rotate(v.heading());
    fill('#ff3344');
    noStroke();
    triangle(0, arrowSize / 2, 0, -arrowSize / 2, arrowSize, 0);
    pop();
  }

  // Rebond sur les bords pour que le véhicule poursuiveur reste dans l'écran
  edgesBounce() {
    if (this.pos.x < this.r) {
      this.pos.x = this.r;
      this.vel.x = abs(this.vel.x);
    } else if (this.pos.x > width - this.r) {
      this.pos.x = width - this.r;
      this.vel.x = -abs(this.vel.x);
    }
    if (this.pos.y < this.r) {
      this.pos.y = this.r;
      this.vel.y = abs(this.vel.y);
    } else if (this.pos.y > height - this.r) {
      this.pos.y = height - this.r;
      this.vel.y = -abs(this.vel.y);
    }
  }

  // Enroulement torique classique (wrap-around)
  edges() {
    if (this.pos.x > width + this.r) {
      this.pos.x = -this.r;
    } else if (this.pos.x < -this.r) {
      this.pos.x = width + this.r;
    }
    if (this.pos.y > height + this.r) {
      this.pos.y = -this.r;
    } else if (this.pos.y < -this.r) {
      this.pos.y = height + this.r;
    }
  }
}

// Fonction utilitaire pour dessiner une flèche avec pointe nette
function drawArrow(base, vec, myColor) {
  if (!vec || vec.magSq() === 0) return;
  push();
  stroke(myColor);
  strokeWeight(2);
  fill(myColor);
  translate(base.x, base.y);
  line(0, 0, vec.x, vec.y);
  rotate(vec.heading());
  let arrowSize = 8;
  translate(vec.mag() - arrowSize, 0);
  triangle(0, arrowSize / 2, 0, -arrowSize / 2, arrowSize, 0);
  pop();
}
