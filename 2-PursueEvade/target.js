// target.js — Planète (cible évasive autonome)
// Hérite de Vehicle avec mise en mémoire tampon graphique, lunes en orbite et bouclier tactique
class Target extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.vel = p5.Vector.random2D().mult(random(2.5, 4.0));
    this.maxSpeed = 4.2;
    this.maxForce = 0.8;
    this.rayonDetection = 120;
    this.isDetected = false;

    // Rayon physique du corps planétaire
    this.r = random(18, 32);
    this.pulsePhase = random(TWO_PI);

    // Archétypes de planètes (Terre, Géante gazeuse, Lave, Glace, Terres extraterrestres)
    const planetTypes = [
      { name: 'Océanique', base: [25, 95, 210], band: [35, 175, 110], atm: [70, 190, 255] },
      { name: 'Géante Gazeuse', base: [225, 125, 55], band: [185, 75, 35], atm: [255, 175, 115] },
      { name: 'Monde de Glace', base: [110, 210, 250], band: [210, 248, 255], atm: [170, 235, 255] },
      { name: 'Monde Volcanique', base: [215, 35, 15], band: [255, 130, 0], atm: [255, 70, 25] },
      { name: 'Monde Alien', base: [130, 35, 215], band: [215, 70, 255], atm: [175, 90, 255] }
    ];
    this.type = random(planetTypes);
    this.hasRing = random() > 0.45;
    this.ringTilt = random(-0.35, 0.35);

    // Système de mini-lunes en orbite
    this.moons = [];
    if (this.r > 22 && random() > 0.3) {
      const moonCount = random() > 0.6 ? 2 : 1;
      for (let m = 0; m < moonCount; m++) {
        this.moons.push({
          dist: this.r * (1.6 + m * 0.55),
          speed: random(0.015, 0.035) * (random() > 0.5 ? 1 : -1),
          angle: random(TWO_PI),
          size: random(3.5, 6),
          col: random([180, 200, 220]),
          tilt: random(-0.2, 0.2)
        });
      }
    }

    // Pré-rendu haute performance dans un buffer graphique dédié (une seule fois en mémoire !)
    this.renderBuffer();
  }

  // Génération unique de la texture de la planète pour garantir 60 FPS constants
  renderBuffer() {
    const pad = this.r * 3.5;
    const size = ceil(pad * 2);
    this.gfx = createGraphics(size, size);
    const g = this.gfx;
    const cx = size / 2;
    const cy = size / 2;

    g.push();
    g.translate(cx, cy);

    // 1. Anneau arrière (arrière-plan du disque)
    if (this.hasRing) {
      g.push();
      g.rotate(this.ringTilt);
      g.noFill();
      for (let rOffset = this.r * 1.5; rOffset <= this.r * 2.3; rOffset += 2) {
        const ringAlpha = map(rOffset, this.r * 1.5, this.r * 2.3, 140, 25);
        g.stroke(this.type.atm[0], this.type.atm[1], this.type.atm[2], ringAlpha);
        g.strokeWeight(2);
        g.ellipse(0, 0, rOffset * 2, rOffset * 0.65);
      }
      g.pop();
    }

    // 2. Halo atmosphérique externe (diffusion de Rayleigh)
    g.noStroke();
    for (let h = 4; h >= 1; h--) {
      g.fill(this.type.atm[0], this.type.atm[1], this.type.atm[2], 16 * h);
      g.circle(0, 0, (this.r + h * 3.2) * 2);
    }

    // 3. Disque planétaire 3D
    g.push();
    let ctx = g.drawingContext;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, this.r, 0, Math.PI * 2);
    ctx.clip();

    // Couleur de base
    g.fill(this.type.base[0], this.type.base[1], this.type.base[2]);
    g.circle(0, 0, this.r * 2);

    // Bandes atmosphériques et continents
    const numBands = floor(random(3, 7));
    for (let i = 0; i < numBands; i++) {
      const yPos = map(i, 0, numBands, -this.r * 0.9, this.r * 0.9);
      const bandHeight = this.r * random(0.25, 0.45);
      g.fill(this.type.band[0], this.type.band[1], this.type.band[2], 160);
      g.rect(-this.r, yPos, this.r * 2, bandHeight);
    }

    // Éclairage sphérique 3D réaliste (lumière en haut à gauche, ombre en bas à droite)
    let grad = ctx.createRadialGradient(
      -this.r * 0.35, -this.r * 0.35, this.r * 0.1,
      0, 0, this.r
    );
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
    grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.05)');
    grad.addColorStop(0.82, 'rgba(4, 5, 14, 0.75)');
    grad.addColorStop(1, 'rgba(0, 0, 4, 0.98)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, this.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    g.pop();

    // 4. Anneau avant (premier plan au bas du disque)
    if (this.hasRing) {
      g.push();
      g.rotate(this.ringTilt);
      g.noFill();
      for (let rOffset = this.r * 1.5; rOffset <= this.r * 2.3; rOffset += 2) {
        const ringAlpha = map(rOffset, this.r * 1.5, this.r * 2.3, 190, 35);
        g.stroke(this.type.atm[0], this.type.atm[1], this.type.atm[2], ringAlpha);
        g.strokeWeight(2);
        g.arc(0, 0, rOffset * 2, rOffset * 0.65, 0, PI);
      }
      g.pop();
    }

    g.pop();
  }

  update() {
    super.update();
    // Mise à jour de l'orbite des lunes
    this.moons.forEach(m => {
      m.angle += m.speed;
    });
  }

  show() {
    this.pulsePhase += 0.08;

    push();
    translate(this.pos.x, this.pos.y);

    // 1. Rendu des lunes qui passent DERRIÈRE la planète (sin(angle) < 0)
    this.moons.forEach(m => {
      if (sin(m.angle) < 0) {
        this.renderMoon(m);
      }
    });

    // 2. Propulsion d'urgence ionique quand la planète fuit
    if (this.isDetected && this.vel.magSq() > 0.1) {
      push();
      const oppHeading = this.vel.heading() + PI;
      rotate(oppHeading);
      noStroke();
      const thrusterLen = this.r * (1.3 + sin(this.pulsePhase * 3) * 0.35);

      // Double jet de propulsion ionique
      for (let side of [-this.r * 0.35, this.r * 0.35]) {
        fill(40, 180, 255, 180);
        ellipse(this.r * 0.85, side, thrusterLen, this.r * 0.3);
        fill(255, 255, 255, 230);
        ellipse(this.r * 0.8, side, thrusterLen * 0.5, this.r * 0.15);
      }
      pop();
    }

    // 3. Rendu ultra-rapide de la planète pré-calculée
    imageMode(CENTER);
    image(this.gfx, 0, 0);

    // 4. Rendu des lunes qui passent DEVANT la planète (sin(angle) >= 0)
    this.moons.forEach(m => {
      if (sin(m.angle) >= 0) {
        this.renderMoon(m);
      }
    });

    // 5. Bouclier défensif holographique & HUD tactique en cas de détection
    if (this.isDetected) {
      push();
      noFill();
      const shieldGlow = 180 + sin(this.pulsePhase * 4) * 65;
      const shieldR = this.r * (1.45 + sin(this.pulsePhase * 2) * 0.07);

      // Onde de force énergétique cyan
      stroke(0, 240, 255, shieldGlow);
      strokeWeight(2.5);
      circle(0, 0, shieldR * 2);

      // Anneau de contention rouge
      stroke(255, 60, 60, 150);
      strokeWeight(1.2);
      circle(0, 0, (shieldR + 4) * 2);

      // Viseur de ciblage tactique HUD [ LOCK ]
      stroke(255, 50, 50, 210);
      strokeWeight(1.5);
      const bSize = shieldR * 1.35;
      const bLen = 8;
      // Coins haut-gauche, haut-droit, bas-gauche, bas-droit
      line(-bSize, -bSize, -bSize + bLen, -bSize);
      line(-bSize, -bSize, -bSize, -bSize + bLen);
      line(bSize, -bSize, bSize - bLen, -bSize);
      line(bSize, -bSize, bSize, -bSize + bLen);
      line(-bSize, bSize, -bSize + bLen, bSize);
      line(-bSize, bSize, -bSize, bSize - bLen);
      line(bSize, bSize, bSize - bLen, bSize);
      line(bSize, bSize, bSize, bSize - bLen);

      // Label d'alerte
      noStroke();
      fill(255, 80, 80, 230);
      textSize(8);
      textAlign(CENTER);
      text('ALERTE MENACE', 0, -bSize - 5);
      pop();
    }

    // 6. Champ de vision / Rayon de détection radar (toujours visible conformément au TP)
    push();
    noFill();
    if (this.isDetected) {
      stroke(255, 60, 60, 200);
      strokeWeight(1.8);
    } else {
      stroke(0, 220, 255, 80);
      strokeWeight(1.2);
    }
    drawingContext.setLineDash([6, 6]);
    circle(0, 0, this.rayonDetection * 2);
    drawingContext.setLineDash([]);
    pop();

    pop();

    if (Vehicle.debug) {
      // Vecteur vitesse de la planète en orange
      this.drawVector(this.pos, this.vel.copy().mult(10));
    }
  }

  // Enroulement torique des cibles aux bords de l'écran (wrap-around)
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

  // Rendu 3D d'une petite lune en orbite
  renderMoon(m) {
    push();
    rotate(m.tilt);
    const mx = cos(m.angle) * m.dist;
    const my = sin(m.angle) * (m.dist * 0.35); // Projection elliptique en perspective
    noStroke();
    // Ombrage de la lune
    fill(m.col, m.col, m.col);
    circle(mx, my, m.size);
    fill(20, 20, 25, 170);
    arc(mx, my, m.size, m.size, -PI * 0.5, PI * 0.5);
    pop();
  }

  // Libération propre des ressources graphiques lors de la destruction
  destroy() {
    if (this.gfx) {
      this.gfx.remove();
    }
  }
}
