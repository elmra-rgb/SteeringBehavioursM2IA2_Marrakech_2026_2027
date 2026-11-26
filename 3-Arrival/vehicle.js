class Vehicle {
  static debug = false;

  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
    this.maxSpeed = 6;
    this.maxForce = 0.28;
    this.r = 16;
    this.rayonZoneDeFreinage = 100;

    // Pour le comportement wander
    this.distanceCercle = 120;
    this.wanderRadius = 45;
    this.wanderTheta = -Math.PI / 2;
    this.displaceRange = 0.3;

    // Traînée visuelle et couleur
    this.trail = [];
    this.maxTrail = 8;
    this.color = '#00f0ff';
  }

  // =========================================================================
  // STEERING BEHAVIORS (Craig Reynolds GDC 1999)
  // =========================================================================

  seek(target, arrival = false, d = 0, slowingRadius = this.rayonZoneDeFreinage) {
    const targetPos = target.pos ? target.pos : target;
    const desired = p5.Vector.sub(targetPos, this.pos);
    const distance = desired.mag();

    let desiredSpeed = this.maxSpeed;

    if (arrival) {
      if (Vehicle.debug) {
        push();
        noFill();
        stroke(0, 240, 255, 120);
        strokeWeight(1.5);
        drawingContext.setLineDash([4, 6]);
        circle(targetPos.x, targetPos.y, slowingRadius * 2);

        if (d > 0) {
          stroke(255, 60, 120, 150);
          circle(targetPos.x, targetPos.y, d * 2);
        }
        drawingContext.setLineDash([]);
        pop();
      }

      if (distance <= d) {
        desiredSpeed = 0;
      } else if (distance < slowingRadius) {
        desiredSpeed = map(distance, d, slowingRadius, 0, this.maxSpeed);
        desiredSpeed = constrain(desiredSpeed, 0, this.maxSpeed);
      }
    }

    desired.setMag(desiredSpeed);

    const steer = p5.Vector.sub(desired, this.vel);
    steer.limit(this.maxForce);

    if (Vehicle.debug) {
      push();
      stroke(0, 255, 120);
      strokeWeight(2);
      line(this.pos.x, this.pos.y, this.pos.x + this.vel.x * 10, this.pos.y + this.vel.y * 10);

      stroke(0, 200, 255, 160);
      line(this.pos.x, this.pos.y, this.pos.x + desired.x * 6, this.pos.y + desired.y * 6);

      stroke(255, 50, 100);
      line(this.pos.x + this.vel.x * 10, this.pos.y + this.vel.y * 10,
           this.pos.x + this.vel.x * 10 + steer.x * 40, this.pos.y + this.vel.y * 10 + steer.y * 40);
      pop();
    }

    return steer;
  }

  arrive(target, d = 0, slowingRadius = this.rayonZoneDeFreinage) {
    return this.seek(target, true, d, slowingRadius);
  }

  flee(target) {
    const targetPos = target.pos ? target.pos : target;
    const steer = this.seek(targetPos);
    steer.mult(-1);
    return steer;
  }

  pursue(vehicle) {
    const distance = p5.Vector.dist(this.pos, vehicle.pos);
    const T = distance / this.maxSpeed;
    const predictedPos = p5.Vector.add(vehicle.pos, p5.Vector.mult(vehicle.vel, T));
    return this.seek(predictedPos);
  }

  evade(vehicle) {
    const steer = this.pursue(vehicle);
    steer.mult(-1);
    return steer;
  }

  wander() {
    const circleCenter = this.vel.copy();
    circleCenter.setMag(this.distanceCercle);
    circleCenter.add(this.pos);

    const theta = this.wanderTheta + this.vel.heading();
    const circlePoint = createVector(
      this.wanderRadius * cos(theta),
      this.wanderRadius * sin(theta)
    );
    circlePoint.add(circleCenter);

    this.wanderTheta += random(-this.displaceRange, this.displaceRange);

    const steer = p5.Vector.sub(circlePoint, this.pos);
    steer.setMag(this.maxForce);
    return steer;
  }

  // =========================================================================
  // ÉVITEMENT D'OBSTACLES DE CRAIG REYNOLDS (GDC 1999)
  // =========================================================================
  avoidObstacles(obstacles) {
    const seeAheadDist = max(40, this.vel.mag() * 15);
    const ahead = p5.Vector.add(this.pos, this.vel.copy().setMag(seeAheadDist));
    const ahead2 = p5.Vector.add(this.pos, this.vel.copy().setMag(seeAheadDist * 0.5));

    let mostThreatening = null;
    let closestDist = Infinity;

    for (let obs of obstacles) {
      const d1 = p5.Vector.dist(ahead, obs.pos);
      const d2 = p5.Vector.dist(ahead2, obs.pos);
      const collisionRadius = obs.r + this.r + 8;

      if (d1 < collisionRadius || d2 < collisionRadius) {
        const dCenter = p5.Vector.dist(this.pos, obs.pos);
        if (dCenter < closestDist) {
          closestDist = dCenter;
          mostThreatening = obs;
        }
      }
    }

    if (mostThreatening !== null) {
      // Force latérale répulsive d'évitement
      const steer = p5.Vector.sub(ahead, mostThreatening.pos);
      steer.setMag(this.maxForce * 2.2);

      if (Vehicle.debug) {
        push();
        stroke(255, 0, 0, 180);
        strokeWeight(2);
        line(this.pos.x, this.pos.y, ahead.x, ahead.y);
        line(ahead.x, ahead.y, mostThreatening.pos.x, mostThreatening.pos.y);
        pop();
      }

      return steer;
    }

    return createVector(0, 0);
  }

  // =========================================================================
  // SÉPARATION DE GROUPE (REYNOLDS BOIDS)
  // =========================================================================
  separation(vehicles) {
    const desiredSeparation = this.r * 2.5;
    const steer = createVector(0, 0);
    let count = 0;

    for (let other of vehicles) {
      if (other !== this) {
        const d = p5.Vector.dist(this.pos, other.pos);
        if (d > 0 && d < desiredSeparation) {
          const diff = p5.Vector.sub(this.pos, other.pos);
          diff.normalize();
          diff.div(d); // Plus proche = répulsion exponentielle
          steer.add(diff);
          count++;
        }
      }
    }

    if (count > 0) {
      steer.div(count);
      steer.setMag(this.maxSpeed);
      steer.sub(this.vel);
      steer.limit(this.maxForce * 1.5);
    }

    return steer;
  }

  // =========================================================================
  // LEADER FOLLOWING (TRANSPARENT 47 DE CRAIG REYNOLDS)
  // =========================================================================
  /**
   * Suivi du leader selon le transparent 47 de Reynolds :
   * - Cibler un point d'arrivée situé derrière le leader.
   * - Si le follower se trouve dans le cône frontal devant le leader (ex: demi-tour),
   *   il doit s'écarter immédiatement (flee le leader).
   */
  leaderFollowing(leader, vehicles, distanceBehind = 65, sightDistance = 55, sightRadius = 45) {
    // 1. Point cible derrière le leader
    const tv = leader.vel.copy();
    if (tv.mag() < 0.1) {
      tv.set(cos(leader.pos.heading ? leader.pos.heading() : 0), sin(leader.pos.heading ? leader.pos.heading() : 0));
    }
    tv.normalize().mult(-distanceBehind);
    const targetBehind = p5.Vector.add(leader.pos, tv);

    // Arrive sur ce point derrière le leader
    let force = this.arrive(targetBehind, 15, this.rayonZoneDeFreinage);

    // 2. Cône frontal de détection devant le leader (Transparent 47)
    const ahead = p5.Vector.add(leader.pos, leader.vel.copy().normalize().mult(sightDistance));
    const distToAhead = p5.Vector.dist(this.pos, ahead);
    const distToLeader = p5.Vector.dist(this.pos, leader.pos);

    // Si le follower est devant le leader (dans sa ligne de mire ou son cône de progression)
    if (distToAhead < sightRadius || (distToLeader < sightRadius * 1.2 && p5.Vector.dot(leader.vel, p5.Vector.sub(this.pos, leader.pos)) > 0)) {
      // ÉCARTEMENT D'URGENCE : S'écarter immédiatement (flee) pour dégager la route du leader !
      const fleeForce = this.flee(leader.pos);
      fleeForce.mult(2.8);
      force.add(fleeForce);

      if (Vehicle.debug) {
        push();
        stroke(255, 200, 0);
        strokeWeight(2);
        line(this.pos.x, this.pos.y, leader.pos.x, leader.pos.y);
        circle(ahead.x, ahead.y, sightRadius * 2);
        pop();
      }
    }

    // 3. Séparation entre les suiveurs pour éviter tout empilement
    const sep = this.separation(vehicles);
    sep.mult(1.4);
    force.add(sep);

    return force;
  }

  boundaries(bx, by, bw, bh, d = 50) {
    let desired = null;

    if (this.pos.x < bx + d) {
      desired = createVector(this.maxSpeed, this.vel.y);
    } else if (this.pos.x > bx + bw - d) {
      desired = createVector(-this.maxSpeed, this.vel.y);
    }

    if (this.pos.y < by + d) {
      desired = createVector(this.vel.x, this.maxSpeed);
    } else if (this.pos.y > by + bh - d) {
      desired = createVector(this.vel.x, -this.maxSpeed);
    }

    if (desired !== null) {
      desired.setMag(this.maxSpeed);
      const steer = p5.Vector.sub(desired, this.vel);
      steer.limit(this.maxForce * 1.5);
      return steer;
    }

    return createVector(0, 0);
  }

  applyForce(force) {
    this.acc.add(force);
  }

  update() {
    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.set(0, 0);

    if (frameCount % 2 === 0) {
      this.trail.unshift(this.pos.copy());
      if (this.trail.length > this.maxTrail) {
        this.trail.pop();
      }
    }
  }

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

  show() {
    push();
    for (let i = 0; i < this.trail.length; i++) {
      const alpha = map(i, 0, this.trail.length, 120, 0);
      const s = map(i, 0, this.trail.length, this.r * 0.7, 2);
      noStroke();
      fill(0, 240, 255, alpha);
      circle(this.trail[i].x, this.trail[i].y, s);
    }

    translate(this.pos.x, this.pos.y);
    if (this.vel.mag() > 0.1) {
      rotate(this.vel.heading());
    }

    const thrustSize = map(this.vel.mag(), 0, this.maxSpeed, 2, this.r * 1.2);
    fill(255, 120, 0, 220);
    noStroke();
    triangle(-this.r * 0.9, -this.r * 0.35, -this.r * 0.9, this.r * 0.35, -this.r * 0.9 - thrustSize, 0);
    fill(0, 240, 255, 200);
    triangle(-this.r * 0.9, -this.r * 0.2, -this.r * 0.9, this.r * 0.2, -this.r * 0.9 - thrustSize * 0.6, 0);

    fill(15, 25, 45);
    stroke(0, 240, 255);
    strokeWeight(1.8);
    beginShape();
    vertex(this.r * 1.3, 0);
    vertex(-this.r * 0.8, -this.r * 0.7);
    vertex(-this.r * 0.5, 0);
    vertex(-this.r * 0.8, this.r * 0.7);
    endShape(CLOSE);

    fill(0, 240, 255);
    noStroke();
    ellipse(0, 0, this.r * 0.6, this.r * 0.35);

    pop();
  }
}
