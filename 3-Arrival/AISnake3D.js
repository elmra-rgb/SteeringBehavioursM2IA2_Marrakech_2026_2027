// AISnake3D.js – Autonomous rival 3D snake with Reynolds Steering + Neural Network brain
import * as THREE from 'three';
import { Vehicle3D } from './Vehicle3D.js';
import { SnakeSegment3D } from './SnakeSegment3D.js';
import { SnakeBodyMesh3D } from './SnakeBodyMesh3D.js';
import { NeuralNet } from './NeuralNet.js';

export class AISnake3D extends Vehicle3D {
  constructor(x, y, z, length = 7, speed = 5.8, colorHex = 0x9e2a2b, brain = null) {
    super(x, y, z);
    this.maxSpeed = speed;
    this.maxForce = 0.35;
    this.r = 11;
    this.colorHex = colorHex;
    this.segments = [];
    this.bodyMesh = new SnakeBodyMesh3D(this.colorHex);
    this.brain = brain ? brain.clone() : new NeuralNet(5, 6, 2);
    this.fitness = 0;

    // Head is index 0
    const head = new SnakeSegment3D(x, y, z, 0, 11, colorHex);
    head.maxSpeed = speed;
    head.maxForce = 0.4;
    this.segments.push(head);

    for (let i = 1; i < length; i++) {
      const taper = i > length - 3 ? 0.68 : 1;
      const rad = Math.max(4.5, (11 - i * 0.45) * taper);
      const seg = new SnakeSegment3D(x, y, z + i * 16, i, rad, colorHex);
      seg.maxSpeed = speed * 1.1;
      seg.maxForce = 0.5;
      this.segments.push(seg);
    }
  }

  addToScene(scene) {
    this.segments.forEach((seg, idx) => {
      scene.add(seg.createMesh());
      seg.initDebugVisuals(scene, idx === 0 ? { showPerception: true } : {});
    });
    scene.add(this.bodyMesh.mesh);
    this.bodyMesh.update(this.segments);
    // Tint AI head armor to distinguish from player
    if (this.segments[0] && this.segments[0].bodyMesh) {
      this.segments[0].bodyMesh.material.color.setHex(this.colorHex);
    }
  }

  removeFromScene(scene) {
    if (this.bodyMesh) this.bodyMesh.dispose(scene);
    this.segments.forEach((seg) => {
      if (seg.mesh) scene.remove(seg.mesh);
      seg.disposeDebug(scene);
    });
  }

  behave(foods, obstacles, arenaHalf, otherSnakes = [], simParams = null) {
    const head = this.segments[0];
    if (!head) return;

    const pRadius = simParams ? simParams.perceptionRadius : 280;
    const obsDist = simParams ? simParams.obstacleDetectionDist : 95;
    const sepDist = simParams ? simParams.separationDistance : 42;
    const wSeek = simParams ? simParams.wSeek : 1.0;
    const wWander = simParams ? simParams.wWander : 1.0;
    const wAvoid = simParams ? simParams.wAvoid : 2.2;
    const wSep = simParams ? simParams.wSeparation : 1.4;
    const wArrive = simParams ? simParams.wArrive : 1.0;

    head.perceptionRadius = pRadius;
    head.obstacleDetectionDist = obsDist;
    head.separationDistance = sepDist;
    if (simParams) {
      head.mass = simParams.mass;
      head.friction = simParams.friction;
      head.fovAngle = (simParams.fovDeg * Math.PI) / 180;
      head.maxForce = simParams.maxForce * 0.75;
    }

    // Find closest food within perceptionRadius, otherwise wander
    let closestFood = null;
    let minDist = Math.max(180, pRadius * 1.4);
    for (let i = 0; i < foods.length; i++) {
      const d = head.pos.distanceTo(foods[i].pos);
      if (d < minDist) {
        minDist = d;
        closestFood = foods[i];
      }
    }

    const primary = closestFood
      ? head.seek(closestFood.pos).multiplyScalar(wSeek)
      : head.wander().multiplyScalar(wWander);
    const avoid = head.avoidObstacles(obstacles, obsDist).multiplyScalar(wAvoid);
    const sep = head.separation(otherSnakes, sepDist).multiplyScalar(wSep);
    const bounds = head.boundaries(arenaHalf).multiplyScalar(2.4);

    // Flee from nearby hornets if within perceptionRadius
    const wFlee = simParams ? simParams.wFlee : 1.0;
    let fleeSteer = null;
    if (simParams && simParams._drones && wFlee > 0.05) {
      for (let d = 0; d < simParams._drones.length; d++) {
        const dr = simParams._drones[d];
        if (head.pos.distanceTo(dr.pos) < pRadius) {
          fleeSteer = head.flee(dr.pos).multiplyScalar(wFlee * 1.4);
          break;
        }
      }
    }

    // Neural Network steering modulation (inputs: food dx, food dz, wall proximity, speed, bias)
    const fdx = closestFood ? (closestFood.pos.x - head.pos.x) / 300 : 0;
    const fdz = closestFood ? (closestFood.pos.z - head.pos.z) / 300 : 0;
    const wallProx = Math.max(Math.abs(head.pos.x), Math.abs(head.pos.z)) / arenaHalf;
    const [nnTurn, nnBoost] = this.brain.predict([fdx, fdz, wallProx, head.vel.length() / this.maxSpeed, 1]);

    const nnSteer = new THREE.Vector3(-head.vel.z, 0, head.vel.x).normalize().multiplyScalar(nnTurn * this.maxForce * 0.35);
    const speedScale = simParams ? simParams.globalSpeedScale : 1.0;
    head.maxSpeed = this.maxSpeed * speedScale * (0.9 + (nnBoost + 1) * 0.12);

    head.debugData.individualForces.primary.copy(primary);
    head.debugData.individualForces.avoid.copy(avoid);
    head.debugData.individualForces.separation.copy(sep);
    head.debugData.neighborsDetected = otherSnakes.length > 0 ? Math.max(0, otherSnakes.filter(o => o !== this && head.pos.distanceTo(o.pos) < pRadius).length) : 0;

    head.applyForce(primary);
    if (fleeSteer) head.applyForce(fleeSteer);
    head.applyForce(nnSteer);
    head.applyForce(avoid);
    head.applyForce(sep);
    head.applyForce(bounds);
    head.update();
    head.pos.y = 10;
    head.updateVisuals(false);
    this.fitness += 0.02; // Survival fitness reward

    // Sync base Vehicle3D pos/vel with head
    this.pos.copy(head.pos);
    this.vel.copy(head.vel);

    for (let i = 1; i < this.segments.length; i++) {
      const seg = this.segments[i];
      const prev = this.segments[i - 1];
      seg.maxSpeed = head.maxSpeed * 1.18;
      seg.maxForce = Math.max(0.5, head.maxSpeed * 0.25);
      seg.applyForce(seg.arrive(prev.pos, 12, 24).multiplyScalar(wArrive));
      seg.update();

      // Prevent spaghetti stretching at high speed
      const dx = seg.pos.x - prev.pos.x;
      const dz = seg.pos.z - prev.pos.z;
      const distSq = dx * dx + dz * dz;
      const maxSegDist = 16;
      if (distSq > maxSegDist * maxSegDist) {
        const inv = maxSegDist / Math.sqrt(distSq);
        seg.pos.x = prev.pos.x + dx * inv;
        seg.pos.z = prev.pos.z + dz * inv;
      }

      seg.pos.y = 10;
      seg.updateVisuals(false);
    }
    if (this.bodyMesh) this.bodyMesh.update(this.segments);
  }

  grow(scene) {
    const tail = this.segments[this.segments.length - 1];
    if (!tail) return;
    const idx = this.segments.length;
    const rad = Math.max(6.5, 11 - idx * 0.35);
    const seg = new SnakeSegment3D(tail.pos.x, 10, tail.pos.z, idx, rad, this.colorHex);
    seg.maxSpeed = this.maxSpeed * 1.1;
    seg.maxForce = 0.5;
    scene.add(seg.createMesh());
    seg.initDebugVisuals(scene);
    this.segments.push(seg);
  }

  checkHeadCollision(playerHead) {
    for (let i = 0; i < this.segments.length; i++) {
      const seg = this.segments[i];
      if (playerHead.pos.distanceTo(seg.pos) < playerHead.r + seg.r) {
        return true;
      }
    }
    return false;
  }
}

export default AISnake3D;
