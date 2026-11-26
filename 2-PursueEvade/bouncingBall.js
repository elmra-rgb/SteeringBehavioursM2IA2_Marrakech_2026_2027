// bouncingBall.js — Balle bondissante (sous-classe de Target)
// Rebondit sur les bords de l'écran avec vitesses et rayons variables
class BouncingBall extends Target {
  constructor(x, y) {
    super(x, y);
    // Rayon et vitesse aléatoire variée pour chaque balle
    this.r = random(14, 26);
    this.vel = p5.Vector.random2D().mult(random(3.5, 7.5));
    this.ballColor = color(random(50, 255), random(100, 255), random(200, 255));
  }

  // Surcharge de la méthode edges() : rebond élastique sur les bords de l'écran
  edges() {
    this.testeCollisionAvecBordsDuCanvas();
  }

  testeCollisionAvecBordsDuCanvas() {
    // Bord droit
    if (this.pos.x + this.r >= width) {
      this.pos.x = width - this.r;
      this.vel.x = -abs(this.vel.x);
    }
    // Bord gauche
    else if (this.pos.x - this.r <= 0) {
      this.pos.x = this.r;
      this.vel.x = abs(this.vel.x);
    }

    // Bord bas
    if (this.pos.y + this.r >= height) {
      this.pos.y = height - this.r;
      this.vel.y = -abs(this.vel.y);
    }
    // Bord haut
    else if (this.pos.y - this.r <= 0) {
      this.pos.y = this.r;
      this.vel.y = abs(this.vel.y);
    }
  }

  show() {
    // On peut utiliser le rendu planète hérité ou un rendu orbe énergétique de rebond
    super.show();

    // Effet visuel d'orbe rebondissante supplémentaire
    push();
    translate(this.pos.x, this.pos.y);
    noFill();
    stroke(255, 255, 255, 120);
    strokeWeight(1.2);
    circle(0, 0, this.r * 2.2);
    pop();
  }
}
