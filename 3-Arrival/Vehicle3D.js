// Vehicle3D.js – Base 3D autonomous agent following Craig Reynolds' GDC 1999 formulation
import * as THREE from 'three';

export class Vehicle3D {
  static debug = false;

  constructor(x = 0, y = 0, z = 0) {
    // 1. Locomotion state (Euler integration)
    this.pos = new THREE.Vector3(x, y, z);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.acc = new THREE.Vector3(0, 0, 0);
    this.maxSpeed = 6;
    this.maxForce = 0.28;
    this.mass = 1;
    this.friction = 0.0; // 0 = no drag, 0..0.15 = air/ground resistance
    this.r = 12;

    // 2. Perception & Steering parameters
    this.rayonZoneDeFreinage = 100;
    this.perceptionRadius = 175;
    this.obstacleDetectionDist = 95;
    this.separationDistance = 32;
    this.safeDistance = 40;
    this.fovAngle = Math.PI; // Half-angle in radians (PI = 360° omnidirectional)

    // 3. Wander state (X-Z arena plane)
    this.distanceCercle = 90;
    this.wanderRadius = 35;
    this.wanderTheta = -Math.PI / 2;
    this.displaceRange = 0.3;

    // 4. Reusable scratch vectors (avoid GC allocations in render loop)
    this._desired = new THREE.Vector3();
    this._steer = new THREE.Vector3();
    this._ahead = new THREE.Vector3();
    this._ahead2 = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this._diff = new THREE.Vector3();
    this._circleCenter = new THREE.Vector3();
    this._circlePoint = new THREE.Vector3();
    this._lastForce = new THREE.Vector3();
    this._lastAcc = new THREE.Vector3();
    this._segAB = new THREE.Vector3();
    this._segAP = new THREE.Vector3();
    this._projPoint = new THREE.Vector3();
    this._pathTarget = new THREE.Vector3();

    // 5. Internal telemetry for Debug Mode [D] (mutated in-place, zero GC)
    this.debugData = {
      activeBehavior: 'Idle',
      desired: new THREE.Vector3(),
      targetPos: new THREE.Vector3(),
      hasTarget: false,
      targetDist: 0,
      predictedPos: new THREE.Vector3(),
      hasPrediction: false,
      ahead: new THREE.Vector3(),
      ahead2: new THREE.Vector3(),
      hasAhead: false,
      closestObstaclePos: new THREE.Vector3(),
      closestObstacleDist: Infinity,
      obstaclesDetected: 0,
      neighborsDetected: 0,
      wanderCenter: new THREE.Vector3(),
      wanderPoint: new THREE.Vector3(),
      hasWander: false,
      pathProj: new THREE.Vector3(),
      pathTarget: new THREE.Vector3(),
      hasPath: false,
      individualForces: {
        primary: new THREE.Vector3(),
        avoid: new THREE.Vector3(),
        separation: new THREE.Vector3(),
        alignment: new THREE.Vector3(),
        cohesion: new THREE.Vector3(),
        bounds: new THREE.Vector3(),
      },
    };

    this.mesh = null;
    this._debugGroup = null;
    this._velArrow = null;
    this._desiredArrow = null;
    this._steerArrow = null;
    this._aheadLine = null;
    this._targetLine = null;
    this._obsLine = null;
    this._radiusRing = null;
    this._perceptionRing = null;
    this._separationRing = null;
    this._slowingRing = null;
    this._wanderCircle = null;
    this._predMarker = null;
    this._projMarker = null;
  }

  /**
   * Accumulate a steering force using Newton's 2nd law: a += F / m
   */
  applyForce(force) {
    if (this.mass > 0 && this.mass !== 1) {
      this._diff.copy(force).divideScalar(this.mass);
      this.acc.add(this._diff);
    } else {
      this.acc.add(force);
    }
  }

  _applyForce(force) {
    this.applyForce(force);
  }

  /**
   * Euler locomotion integration: v = limit(v + a * dt, maxSpeed), p += v * dt, a = 0
   */
  update(dt = 1) {
    this._lastAcc.copy(this.acc);
    this._lastForce.copy(this.acc).multiplyScalar(this.mass || 1);

    this.vel.addScaledVector(this.acc, dt);
    if (this.friction > 0) {
      this.vel.multiplyScalar(Math.max(0, 1 - this.friction * dt));
    }
    this.vel.clampLength(0, this.maxSpeed);
    this.pos.addScaledVector(this.vel, dt);
    this.acc.set(0, 0, 0);

    if (this.mesh) {
      this.mesh.position.copy(this.pos);
    }
    this._updateDebugVisuals();
  }

  /**
   * Reynolds Seek / Arrive:
   * V_desired = normalize(target - pos) * desiredSpeed
   * F_steer   = limit(V_desired - V_current, maxForce)
   */
  seek(targetPos, arrival = false, d = 0, slowingRadius = this.rayonZoneDeFreinage) {
    const target = targetPos.pos ? targetPos.pos : targetPos;
    this._desired.subVectors(target, this.pos);
    const distance = this._desired.length();

    this.debugData.targetPos.copy(target);
    this.debugData.hasTarget = true;
    this.debugData.targetDist = distance;
    this.debugData.activeBehavior = arrival ? 'Arrive' : 'Seek';

    if (distance < 0.0001) {
      this.debugData.desired.set(0, 0, 0);
      return this._steer.set(0, 0, 0).clone();
    }

    let desiredSpeed = this.maxSpeed;
    if (arrival) {
      if (distance <= d) {
        desiredSpeed = 0;
      } else if (distance < slowingRadius) {
        desiredSpeed = ((distance - d) / Math.max(0.001, slowingRadius - d)) * this.maxSpeed;
        desiredSpeed = Math.min(Math.max(desiredSpeed, 0), this.maxSpeed);
      }
    }

    this._desired.setLength(desiredSpeed);
    this.debugData.desired.copy(this._desired);

    this._steer.subVectors(this._desired, this.vel);
    this._steer.clampLength(0, this.maxForce);
    return this._steer.clone();
  }

  arrive(targetPos, d = 0, slowingRadius = this.rayonZoneDeFreinage) {
    return this.seek(targetPos, true, d, slowingRadius);
  }

  flee(targetPos) {
    const steer = this.seek(targetPos);
    steer.negate();
    this.debugData.desired.negate();
    this.debugData.activeBehavior = 'Flee';
    return steer;
  }

  /**
   * Reynolds Pursuit:
   * Predicts future target position: P_future = P_target + V_target * T, T = dist / maxSpeed
   */
  pursue(vehicle) {
    const distance = this.pos.distanceTo(vehicle.pos);
    const T = distance / Math.max(0.1, this.maxSpeed);
    this._desired.copy(vehicle.pos).addScaledVector(vehicle.vel, T);
    this.debugData.predictedPos.copy(this._desired);
    this.debugData.hasPrediction = true;
    const steer = this.seek(this._desired);
    this.debugData.activeBehavior = 'Pursue';
    return steer;
  }

  evade(vehicle) {
    const steer = this.pursue(vehicle);
    steer.negate();
    this.debugData.desired.negate();
    this.debugData.activeBehavior = 'Evade';
    return steer;
  }

  /**
   * Reynolds Wander:
   * Projects a circle ahead of the vehicle and perturbs a target angle on its circumference.
   */
  wander() {
    if (this.vel.lengthSq() < 0.001) {
      this.vel.set(Math.cos(this.wanderTheta), 0, Math.sin(this.wanderTheta)).multiplyScalar(0.5);
    }
    this._circleCenter.copy(this.vel).setLength(this.distanceCercle).add(this.pos);
    const heading = Math.atan2(this.vel.z, this.vel.x);
    const theta = this.wanderTheta + heading;

    this._circlePoint.set(
      this.wanderRadius * Math.cos(theta),
      0,
      this.wanderRadius * Math.sin(theta)
    ).add(this._circleCenter);

    this.wanderTheta += (Math.random() * 2 - 1) * this.displaceRange;
    this._steer.subVectors(this._circlePoint, this.pos);
    this._steer.clampLength(0, this.maxForce);

    this.debugData.wanderCenter.copy(this._circleCenter);
    this.debugData.wanderPoint.copy(this._circlePoint);
    this.debugData.hasWander = true;
    this.debugData.desired.copy(this._steer).setLength(this.maxSpeed);
    this.debugData.activeBehavior = 'Wander';
    return this._steer.clone();
  }

  /**
   * Reynolds Obstacle Avoidance:
   * Casts two look-ahead feeler points along velocity and steers away from the closest threat.
   */
  avoidObstacles(obstacles, rayLength = this.obstacleDetectionDist) {
    const speed = this.vel.length();
    if (speed < 0.01) {
      this.debugData.hasAhead = false;
      this.debugData.obstaclesDetected = 0;
      this.debugData.closestObstacleDist = Infinity;
      return new THREE.Vector3(0, 0, 0);
    }

    const seeAheadDist = Math.max(45, Math.min(rayLength * 1.5, speed * (rayLength / 5.5)));
    this._dir.copy(this.vel).divideScalar(speed);
    this._ahead.copy(this.pos).addScaledVector(this._dir, seeAheadDist);
    this._ahead2.copy(this.pos).addScaledVector(this._dir, seeAheadDist * 0.5);

    this.debugData.ahead.copy(this._ahead);
    this.debugData.ahead2.copy(this._ahead2);
    this.debugData.hasAhead = true;

    let mostThreatening = null;
    let closestDist = Infinity;
    let detectedCount = 0;

    // Continuous XZ ray/capsule-to-circle intersection test (zero blind spots)
    const dirLenSq = this._dir.x * this._dir.x + this._dir.z * this._dir.z;
    const invDirLen = dirLenSq > 0.0001 ? 1 / Math.sqrt(dirLenSq) : 1;
    const dxNorm = this._dir.x * invDirLen;
    const dzNorm = this._dir.z * invDirLen;

    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      const obsR = obs.r || 10;
      const collisionRadius = obsR + this.r + (this.safeDistance * 0.3);

      const ox = obs.pos.x - this.pos.x;
      const oz = obs.pos.z - this.pos.z;
      const proj = ox * dxNorm + oz * dzNorm;

      // Check along the forward look-ahead corridor [0, seeAheadDist] (plus immediate overlap)
      if (proj < -obsR || proj > seeAheadDist + obsR) continue;

      const clampedProj = Math.max(0, Math.min(seeAheadDist, proj));
      const perpX = ox - dxNorm * clampedProj;
      const perpZ = oz - dzNorm * clampedProj;
      const perpSq = perpX * perpX + perpZ * perpZ;

      if (perpSq <= collisionRadius * collisionRadius) {
        detectedCount++;
        const dCenter = Math.hypot(ox, oz);
        if (dCenter < closestDist) {
          closestDist = dCenter;
          mostThreatening = obs;
        }
      }
    }

    this.debugData.obstaclesDetected = detectedCount;
    this.debugData.closestObstacleDist = closestDist;

    if (mostThreatening) {
      this.debugData.closestObstaclePos.copy(mostThreatening.pos);
      // Lateral avoidance perpendicular/away from obstacle center relative to look-ahead
      this._steer.set(this._ahead.x - mostThreatening.pos.x, 0, this._ahead.z - mostThreatening.pos.z);
      if (this._steer.lengthSq() < 0.001) {
        this._steer.set(-dzNorm, 0, dxNorm);
      }
      this._steer.setLength(this.maxForce * 2.4);
      return this._steer.clone();
    }
    return new THREE.Vector3(0, 0, 0);
  }

  /**
   * Helper: checks whether another agent is inside perceptionRadius and FOV cone.
   */
  _isPerceived(other, radius = this.perceptionRadius) {
    if (other === this) return -1;
    const d = this.pos.distanceTo(other.pos);
    if (d <= 0 || d > radius) return -1;
    if (this.fovAngle < Math.PI - 0.01 && this.vel.lengthSq() > 0.001) {
      this._diff.subVectors(other.pos, this.pos).normalize();
      this._dir.copy(this.vel).normalize();
      const cosAng = Math.max(-1, Math.min(1, this._dir.dot(this._diff)));
      if (Math.acos(cosAng) > this.fovAngle) return -1;
    }
    return d;
  }

  /**
   * Reynolds Separation: steers away from neighbors within separationDistance.
   */
  separation(vehicles, sepDist = this.separationDistance) {
    const desiredSeparation = Math.max(this.r * 2.0, sepDist);
    const steer = new THREE.Vector3(0, 0, 0);
    let count = 0;

    for (let i = 0; i < vehicles.length; i++) {
      const other = vehicles[i];
      if (other !== this) {
        const d = this.pos.distanceTo(other.pos);
        if (d > 0 && d < desiredSeparation) {
          this._diff.subVectors(this.pos, other.pos).normalize().divideScalar(d);
          steer.add(this._diff);
          count++;
        }
      }
    }

    if (count > 0) {
      steer.divideScalar(count);
      if (steer.lengthSq() > 0.0001) {
        steer.setLength(this.maxSpeed);
        steer.sub(this.vel);
        steer.clampLength(0, this.maxForce * 1.5);
      }
    }
    return steer;
  }

  /**
   * Reynolds Alignment (Boids): steers toward the average heading/velocity of perceived neighbors.
   */
  alignment(vehicles, radius = this.perceptionRadius) {
    const sum = new THREE.Vector3(0, 0, 0);
    let count = 0;
    for (let i = 0; i < vehicles.length; i++) {
      if (this._isPerceived(vehicles[i], radius) > 0) {
        sum.add(vehicles[i].vel);
        count++;
      }
    }
    this.debugData.neighborsDetected = count;
    if (count > 0) {
      sum.divideScalar(count);
      if (sum.lengthSq() > 0.0001) {
        sum.setLength(this.maxSpeed);
        sum.sub(this.vel);
        sum.clampLength(0, this.maxForce);
      }
    }
    return sum;
  }

  /**
   * Reynolds Cohesion (Boids): steers toward the center of mass of perceived neighbors.
   */
  cohesion(vehicles, radius = this.perceptionRadius) {
    const center = new THREE.Vector3(0, 0, 0);
    let count = 0;
    for (let i = 0; i < vehicles.length; i++) {
      if (this._isPerceived(vehicles[i], radius) > 0) {
        center.add(vehicles[i].pos);
        count++;
      }
    }
    this.debugData.neighborsDetected = Math.max(this.debugData.neighborsDetected, count);
    if (count > 0) {
      center.divideScalar(count);
      return this.seek(center);
    }
    return new THREE.Vector3(0, 0, 0);
  }

  /**
   * Reynolds Flocking: weighted combination of Separation, Alignment, and Cohesion.
   */
  flock(vehicles, wSep = 1.5, wAlign = 1.0, wCoh = 1.0) {
    const sep = this.separation(vehicles).multiplyScalar(wSep);
    const ali = this.alignment(vehicles).multiplyScalar(wAlign);
    const coh = this.cohesion(vehicles).multiplyScalar(wCoh);
    this.debugData.individualForces.separation.copy(sep);
    this.debugData.individualForces.alignment.copy(ali);
    this.debugData.individualForces.cohesion.copy(coh);
    this.debugData.activeBehavior = 'Flock';
    return sep.add(ali).add(coh);
  }

  /**
   * Reynolds Path Following:
   * Predicts future position, computes scalar projection onto closest polyline segment,
   * and steers toward a look-ahead point along the path if outside pathRadius.
   */
  followPath(waypoints, pathRadius = 40) {
    if (!waypoints || waypoints.length < 2) return new THREE.Vector3(0, 0, 0);

    // Predict future position
    const speed = Math.max(0.5, this.vel.length());
    this._dir.copy(this.vel).normalize();
    if (this.vel.lengthSq() < 0.001) this._dir.set(1, 0, 0);
    this._ahead.copy(this.pos).addScaledVector(this._dir, Math.max(25, speed * 5));

    let worldRecord = Infinity;
    let bestProj = null;
    let bestTarget = null;

    for (let i = 0; i < waypoints.length; i++) {
      const a = waypoints[i];
      const b = waypoints[(i + 1) % waypoints.length];

      // Scalar projection of AP onto AB
      this._segAP.subVectors(this._ahead, a);
      this._segAB.subVectors(b, a);
      const abLenSq = this._segAB.lengthSq();
      if (abLenSq < 0.0001) continue;

      let t = this._segAP.dot(this._segAB) / abLenSq;
      t = Math.max(0, Math.min(1, t));
      this._projPoint.copy(a).addScaledVector(this._segAB, t);

      const dist = this._ahead.distanceTo(this._projPoint);
      if (dist < worldRecord) {
        worldRecord = dist;
        bestProj = this._projPoint.clone();
        const dirSeg = this._segAB.clone().normalize();
        bestTarget = bestProj.clone().addScaledVector(dirSeg, 35);
      }
    }

    if (bestProj && bestTarget) {
      this.debugData.pathProj.copy(bestProj);
      this.debugData.pathTarget.copy(bestTarget);
      this.debugData.hasPath = true;
      if (worldRecord > pathRadius) {
        const steer = this.seek(bestTarget);
        this.debugData.activeBehavior = 'PathFollowing';
        return steer;
      }
    }
    this.debugData.activeBehavior = 'PathFollowing';
    return new THREE.Vector3(0, 0, 0);
  }

  boundaries(halfSize) {
    const margin = 22;
    const steer = new THREE.Vector3(0, 0, 0);
    if (this.pos.x < -halfSize + margin) steer.x = this.maxForce * 2;
    else if (this.pos.x > halfSize - margin) steer.x = -this.maxForce * 2;
    if (this.pos.z < -halfSize + margin) steer.z = this.maxForce * 2;
    else if (this.pos.z > halfSize - margin) steer.z = -this.maxForce * 2;
    this.debugData.individualForces.bounds.copy(steer);
    return steer;
  }

  initDebugVisuals(scene, options = {}) {
    if (this._debugGroup) return;
    this._debugOptions = options;
    this._debugGroup = new THREE.Group();

    // 1. Velocity (Green), Desired Velocity (Cyan), Steering Force (Red)
    this._velArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 20, 0x2ecc71, 5, 3);
    this._desiredArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 20, 0x00d2d3, 5, 3);
    this._steerArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 20, 0xe74c3c, 5, 3);
    this._debugGroup.add(this._velArrow, this._desiredArrow, this._steerArrow);

    // 2. Collision Radius Ring (Gold)
    const ringGeo = new THREE.RingGeometry(Math.max(1, this.r - 0.8), this.r, 24);
    this._radiusRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xf1c40f, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
    );
    this._radiusRing.rotation.x = -Math.PI / 2;
    this._debugGroup.add(this._radiusRing);

    // 3. Perception, Separation & Slowing Rings (only on primary agents, not every tail segment)
    if (options.showPerception) {
      this._perceptionRing = new THREE.Mesh(
        new THREE.RingGeometry(0.985, 1.0, 48),
        new THREE.MeshBasicMaterial({ color: 0x3498db, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
      );
      this._perceptionRing.rotation.x = -Math.PI / 2;
      this._debugGroup.add(this._perceptionRing);

      this._separationRing = new THREE.Mesh(
        new THREE.RingGeometry(0.97, 1.0, 32),
        new THREE.MeshBasicMaterial({ color: 0xe67e22, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
      );
      this._separationRing.rotation.x = -Math.PI / 2;
      this._debugGroup.add(this._separationRing);
    }

    if (options.showSlowing) {
      this._slowingRing = new THREE.Mesh(
        new THREE.RingGeometry(0.98, 1.0, 40),
        new THREE.MeshBasicMaterial({ color: 0x00d2d3, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
      );
      this._slowingRing.rotation.x = -Math.PI / 2;
      this._debugGroup.add(this._slowingRing);
    }

    // 4. World-space debug overlay group (lines & markers not rotated/offset by local pos)
    this._debugWorldGroup = new THREE.Group();
    const makeLine = (color, opacity = 0.85) => {
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
      return new THREE.Line(geo, mat);
    };
    this._aheadLine = makeLine(0xff9f43, 0.9);
    this._obsLine = makeLine(0xff4757, 0.9);
    this._targetLine = makeLine(0x1abc9c, 0.45);
    this._predMarker = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xff4d94 })
    );
    this._projMarker = new THREE.Mesh(
      new THREE.SphereGeometry(3.8, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    this._wanderCircle = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1.0, 28),
      new THREE.MeshBasicMaterial({ color: 0x9b59b6, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    this._wanderCircle.rotation.x = -Math.PI / 2;

    this._debugWorldGroup.add(
      this._aheadLine,
      this._obsLine,
      this._targetLine,
      this._predMarker,
      this._projMarker,
      this._wanderCircle
    );
    this._debugWorldGroup.visible = Vehicle3D.debug;
    this._debugGroup.visible = Vehicle3D.debug;
    scene.add(this._debugGroup);
    scene.add(this._debugWorldGroup);
  }

  _setLinePoints(line, a, b) {
    const pos = line.geometry.attributes.position;
    pos.setXYZ(0, a.x, a.y + 1, a.z);
    pos.setXYZ(1, b.x, b.y + 1, b.z);
    pos.needsUpdate = true;
  }

  _updateDebugVisuals() {
    if (!this._debugGroup) return;
    this._debugGroup.visible = Vehicle3D.debug;
    if (this._debugWorldGroup) this._debugWorldGroup.visible = Vehicle3D.debug;
    if (!Vehicle3D.debug) return;

    this._debugGroup.position.copy(this.pos);
    const groundY = -this.pos.y + 0.8;
    if (this._radiusRing) this._radiusRing.position.y = groundY;

    if (this._perceptionRing) {
      this._perceptionRing.position.y = groundY;
      this._perceptionRing.scale.setScalar(Math.max(1, this.perceptionRadius));
    }
    if (this._separationRing) {
      this._separationRing.position.y = groundY;
      this._separationRing.scale.setScalar(Math.max(1, this.separationDistance));
    }
    if (this._slowingRing) {
      this._slowingRing.position.y = groundY;
      this._slowingRing.scale.setScalar(Math.max(1, this.rayonZoneDeFreinage));
    }

    const speed = this.vel.length();
    if (speed > 0.05) {
      this._velArrow.visible = true;
      this._velArrow.setDirection(this._diff.copy(this.vel).normalize());
      this._velArrow.setLength(Math.max(10, speed * 5.5), 5, 3);
    } else {
      this._velArrow.visible = false;
    }

    const desMag = this.debugData.desired.length();
    if (desMag > 0.05 && this._debugOptions && this._debugOptions.showPerception) {
      this._desiredArrow.visible = true;
      this._desiredArrow.setDirection(this._diff.copy(this.debugData.desired).normalize());
      this._desiredArrow.setLength(Math.max(10, desMag * 4.5), 5, 3);
    } else {
      this._desiredArrow.visible = false;
    }

    const forceMag = this._lastForce.length();
    if (forceMag > 0.005) {
      this._steerArrow.visible = true;
      this._steerArrow.setDirection(this._diff.copy(this._lastForce).normalize());
      this._steerArrow.setLength(Math.min(75, Math.max(8, forceMag * 55)), 5, 3);
    } else {
      this._steerArrow.visible = false;
    }

    if (this._debugWorldGroup) {
      const showExtras = Boolean(this._debugOptions && this._debugOptions.showPerception);
      this._aheadLine.visible = showExtras && this.debugData.hasAhead;
      if (this._aheadLine.visible) {
        this._setLinePoints(this._aheadLine, this.pos, this.debugData.ahead);
      }

      this._obsLine.visible = showExtras && this.debugData.obstaclesDetected > 0;
      if (this._obsLine.visible) {
        this._setLinePoints(this._obsLine, this.pos, this.debugData.closestObstaclePos);
      }

      this._targetLine.visible = showExtras && this.debugData.hasTarget;
      if (this._targetLine.visible) {
        this._setLinePoints(this._targetLine, this.pos, this.debugData.targetPos);
      }

      this._predMarker.visible = showExtras && this.debugData.hasPrediction;
      if (this._predMarker.visible) {
        this._predMarker.position.copy(this.debugData.predictedPos);
      }

      this._projMarker.visible = showExtras && this.debugData.hasPath;
      if (this._projMarker.visible) {
        this._projMarker.position.copy(this.debugData.pathProj);
      }

      this._wanderCircle.visible = showExtras && this.debugData.hasWander && this.debugData.activeBehavior === 'Wander';
      if (this._wanderCircle.visible) {
        this._wanderCircle.position.set(this.debugData.wanderCenter.x, 1.0, this.debugData.wanderCenter.z);
        this._wanderCircle.scale.setScalar(this.wanderRadius);
      }
    }
  }

  disposeDebug(scene) {
    if (scene) {
      if (this._debugGroup) scene.remove(this._debugGroup);
      if (this._debugWorldGroup) scene.remove(this._debugWorldGroup);
    }
    this._debugGroup = null;
    this._debugWorldGroup = null;
  }
}

export default Vehicle3D;
