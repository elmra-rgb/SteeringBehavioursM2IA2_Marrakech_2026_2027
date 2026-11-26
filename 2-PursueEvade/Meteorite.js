// Meteorite.js — Météorite (poursuiveur autonome)
// Hérite de Vehicle avec rendu volcanique détaillé & panache de plasma multicouche
class Meteorite extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.maxSpeed = 8.5;
    this.maxForce = 0.45;
    this.r = random(16, 24);

    // Géométrie irrégulière de l'astéroïde (silhouettes rocheuses uniques)
    this.nPoints = 12;
    this.offsets = [];
    for (let i = 0; i < this.nPoints; i++) {
      this.offsets.push(random(0.72, 1.18));
    }

    // Réseau de fissures magmatiques internes
    this.fissures = [];
    for (let i = 0; i < 5; i++) {
      this.fissures.push({
        x1: random(-this.r * 0.45, this.r * 0.45),
        y1: random(-this.r * 0.45, this.r * 0.45),
        x2: random(-this.r * 0.65, this.r * 0.65),
        y2: random(-this.r * 0.65, this.r * 0.65),
        midX: random(-this.r * 0.35, this.r * 0.35),
        midY: random(-this.r * 0.35, this.r * 0.35)
      });
    }

    // Cratères d'impact sur la roche
    this.craters = [];
    for (let i = 0; i < 3; i++) {
      this.craters.push({
        rx: random(-this.r * 0.4, this.r * 0.4),
        ry: random(-this.r * 0.4, this.r * 0.4),
        cr: random(this.r * 0.12, this.r * 0.22)
      });
    }

    // Système de traînée de particules persistantes (fumée + étincelles + plasma)
    this.trail = [];
    this.maxTrail = 28;
    this.spin = random(-0.025, 0.025);
    this.rockAngle = random(TWO_PI);
    this.heatPulse = random(TWO_PI);
  }

  update() {
    super.update();
    this.rockAngle += this.spin;
    this.heatPulse += 0.12;

    const speed = this.vel.mag();
    if (speed > 0.1) {
      const heading = this.vel.heading();
      // Point d'éjection à l'arrière de l'astéroïde
      const backX = this.pos.x - cos(heading) * (this.r * 0.85);
      const backY = this.pos.y - sin(heading) * (this.r * 0.85);

      // Particule de traînée (braise / plasma en fusion)
      this.trail.unshift({
        x: backX + random(-3, 3),
        y: backY + random(-3, 3),
        vx: -this.vel.x * 0.2 + random(-0.5, 0.5),
        vy: -this.vel.y * 0.2 + random(-0.5, 0.5),
        size: random(this.r * 0.4, this.r * 0.8),
        alpha: 240,
        type: random() > 0.3 ? 'fire' : 'smoke'
      });

      if (this.trail.length > this.maxTrail) {
        this.trail.pop();
      }
    }

    // Mise à jour de la physique de la traînée
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const p = this.trail[i];
      p.x += p.vx;
      p.y += p.vy;
      p.size *= 0.93;
      p.alpha -= 9;
      if (p.alpha <= 0 || p.size < 0.6) {
        this.trail.splice(i, 1);
      }
    }
  }

  show() {
    // 1. Rendu du panache de traînée en espace monde
    push();
    noStroke();
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const p = this.trail[i];
      const prog = i / this.maxTrail;
      if (p.type === 'fire') {
        // Dégradé incandescent : blanc-jaune -> orange -> rouge sombre
        const r = 255;
        const g = lerp(220, 20, prog);
        const b = lerp(80, 0, prog);
        fill(r, g, b, p.alpha * 0.85);
      } else {
        // Fumée de combustion sombre
        const shade = lerp(60, 20, prog);
        fill(shade, shade, shade, p.alpha * 0.45);
      }
      circle(p.x, p.y, p.size);
    }
    pop();

    // 2. Rendu de la météorite
    push();
    translate(this.pos.x, this.pos.y);

    const speed = this.vel.mag();
    const heatGlow = map(speed, 0, this.maxSpeed, 0.6, 1.2);
    const pulse = sin(this.heatPulse) * 0.15 + 1.0;

    // A. Halo incandescent et onde de choc frontale
    push();
    noStroke();
    // Halo thermique diffus
    fill(255, 90, 15, 35 * heatGlow);
    circle(0, 0, this.r * 3.0 * pulse);
    fill(255, 160, 30, 60 * heatGlow);
    circle(0, 0, this.r * 2.3 * pulse);

    // Bouclier thermique avant (arc de compression d'air/plasma)
    rotate(this.vel.heading());
    fill(255, 230, 140, 90 * heatGlow);
    arc(0, 0, this.r * 2.5, this.r * 2.5, -PI * 0.35, PI * 0.35);
    pop();

    // B. Corps rocheux avec rotation propre
    rotate(this.rockAngle);

    // Ombre portée sous le rocher
    noStroke();
    fill(10, 8, 14, 160);
    ellipse(2, 3, this.r * 2.1, this.r * 1.9);

    // Base de basalte sombre
    fill(38, 30, 26);
    stroke(75, 55, 42);
    strokeWeight(1.8);
    beginShape();
    for (let i = 0; i < this.nPoints; i++) {
      const angle = TWO_PI / this.nPoints * i;
      const rad = this.r * this.offsets[i];
      vertex(cos(angle) * rad, sin(angle) * rad);
    }
    endShape(CLOSE);

    // Facettes de relief et d'ombrage 3D
    fill(22, 16, 14, 190);
    noStroke();
    beginShape();
    for (let i = floor(this.nPoints * 0.4); i < this.nPoints * 0.9; i++) {
      const angle = TWO_PI / this.nPoints * i;
      const rad = this.r * this.offsets[i];
      vertex(cos(angle) * rad, sin(angle) * rad);
    }
    vertex(0, 0);
    endShape(CLOSE);

    // Cratères d'impact ombrés
    for (let c of this.craters) {
      fill(18, 12, 10, 220);
      circle(c.rx, c.ry, c.cr * 2);
      noFill();
      stroke(90, 70, 50, 180);
      strokeWeight(1);
      arc(c.rx, c.ry, c.cr * 2, c.cr * 2, PI * 0.8, PI * 1.8);
    }

    // Fissures de magma ardent (Orange flamboyant)
    stroke(255, 130 + sin(this.heatPulse * 2) * 40, 20, 230);
    strokeWeight(2.0);
    noFill();
    for (let f of this.fissures) {
      beginShape();
      vertex(f.x1, f.y1);
      vertex(f.midX, f.midY);
      vertex(f.x2, f.y2);
      endShape();
    }
    // Cœur blanc/jaune intense des fissures
    stroke(255, 245, 160, 240);
    strokeWeight(0.9);
    for (let f of this.fissures) {
      line(f.x1, f.y1, f.midX, f.midY);
    }

    // Reflet de lumière spéculaire
    noStroke();
    fill(255, 210, 160, 85);
    ellipse(-this.r * 0.32, -this.r * 0.32, this.r * 0.5, this.r * 0.35);

    pop();

    // 3. Vecteur vitesse si le mode Debug est activé
    if (Vehicle.debug) {
      this.drawVector(this.pos, this.vel.copy().mult(10));
    }
  }
}
