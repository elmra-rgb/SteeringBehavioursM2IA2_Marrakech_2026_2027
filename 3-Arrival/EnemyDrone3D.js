// EnemyDrone3D.js – Realistic 3D Giant Deadly Hornet Predator extending Vehicle3D
import * as THREE from 'three';
import { Vehicle3D } from './Vehicle3D.js';

export class EnemyDrone3D extends Vehicle3D {
  constructor(x, y, z, speed = 4.5) {
    super(x, y, z);
    this.r = 13;
    this.maxSpeed = speed;
    this.maxForce = 0.24;
    this.detectionRadius = 175;
    this.isChasing = false;
    this.phase = Math.random() * Math.PI * 2;

    this.wings = [];
    this._lookTarget = new THREE.Vector3();
  }

  createMesh() {
    const group = new THREE.Group();

    const chitinDark = new THREE.MeshStandardMaterial({ color: 0x24170e, roughness: 0.45, metalness: 0.15 });
    const amberBand = new THREE.MeshStandardMaterial({ color: 0xd98218, roughness: 0.4, metalness: 0.1 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x7a1212, roughness: 0.2, metalness: 0.2 });

    // Thorax (central body)
    const thorax = new THREE.Mesh(new THREE.SphereGeometry(this.r * 0.48, 12, 10), chitinDark);
    thorax.scale.set(0.95, 0.85, 1.2);
    thorax.castShadow = true;
    group.add(thorax);

    // Head + compound eyes + mandibles
    const head = new THREE.Mesh(new THREE.SphereGeometry(this.r * 0.36, 12, 10), chitinDark);
    head.position.set(0, -1, this.r * 0.68);
    head.castShadow = true;
    group.add(head);

    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(this.r * 0.16, 8, 8), eyeMat);
      eye.scale.set(0.8, 1.2, 1.1);
      eye.position.set(side * this.r * 0.28, 0.5, this.r * 0.8);
      group.add(eye);
    });

    // Striped abdomen (alternating dark chitin & amber-gold rings)
    const abdGroup = new THREE.Group();
    const bands = [
      { z: -this.r * 0.65, r: this.r * 0.48, mat: amberBand },
      { z: -this.r * 0.98, r: this.r * 0.52, mat: chitinDark },
      { z: -this.r * 1.32, r: this.r * 0.44, mat: amberBand },
      { z: -this.r * 1.62, r: this.r * 0.32, mat: chitinDark },
    ];
    bands.forEach((b) => {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(b.r, 12, 10), b.mat);
      seg.scale.set(1.0, 0.9, 1.15);
      seg.position.set(0, -1.5, b.z);
      seg.castShadow = true;
      abdGroup.add(seg);
    });

    // Sharp venomous stinger
    const stinger = new THREE.Mesh(
      new THREE.ConeGeometry(this.r * 0.12, this.r * 0.65, 6),
      new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.25, metalness: 0.5 })
    );
    stinger.rotation.x = -Math.PI / 2;
    stinger.position.set(0, -1.8, -this.r * 2.05);
    abdGroup.add(stinger);
    group.add(abdGroup);

    // 4 Translucent Insect Wings (rapidly animated)
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0xeaf2f8,
      transparent: true,
      opacity: 0.52,
      roughness: 0.2,
      side: THREE.DoubleSide,
    });
    this.wings = [];
    [
      { side: -1, z: 2, scale: 1.0 },
      { side: 1, z: 2, scale: 1.0 },
      { side: -1, z: -4, scale: 0.78 },
      { side: 1, z: -4, scale: 0.78 },
    ].forEach((w) => {
      const pivot = new THREE.Group();
      pivot.position.set(w.side * this.r * 0.25, this.r * 0.35, w.z);
      const blade = new THREE.Mesh(
        new THREE.CircleGeometry(this.r * 1.15 * w.scale, 12),
        wingMat
      );
      blade.scale.set(1.5, 0.45, 1);
      blade.rotation.x = -Math.PI / 2;
      blade.position.x = w.side * this.r * 1.1 * w.scale;
      pivot.add(blade);
      pivot.userData.side = w.side;
      group.add(pivot);
      this.wings.push(pivot);
    });

    // 6 Jointed Legs
    const legGeo = new THREE.CylinderGeometry(0.45, 0.3, this.r * 0.85, 5);
    [-1, 1].forEach((side) => {
      [-4, 0, 4].forEach((lz) => {
        const leg = new THREE.Mesh(legGeo, chitinDark);
        leg.position.set(side * this.r * 0.45, -this.r * 0.42, lz);
        leg.rotation.z = side * 0.55;
        group.add(leg);
      });
    });

    this.mesh = group;
    this.mesh.position.set(this.pos.x, 16, this.pos.z);
    return this.mesh;
  }

  behave(playerHead, obstacles, arenaHalfSize, time, otherDrones = [], patrolPath = null, simParams = null) {
    if (simParams) {
      this.perceptionRadius = simParams.perceptionRadius;
      this.detectionRadius = simParams.perceptionRadius;
      this.obstacleDetectionDist = simParams.obstacleDetectionDist;
      this.separationDistance = simParams.separationDistance;
      this.mass = simParams.mass;
      this.friction = simParams.friction;
      this.fovAngle = (simParams.fovDeg * Math.PI) / 180;
    }

    const dist = this.pos.distanceTo(playerHead.pos);
    this.isChasing = dist < this.detectionRadius;

    const wPursue = simParams ? simParams.wPursue : 1.3;
    const wWander = simParams ? simParams.wWander : 1.0;
    const wPath = simParams ? simParams.wPath : 0.85;
    const wAvoid = simParams ? simParams.wAvoid : 2.0;
    const wSep = simParams ? simParams.wSeparation : 1.3;

    let steer;
    if (this.isChasing) {
      steer = this.pursue(playerHead).multiplyScalar(wPursue);
    } else if (patrolPath && patrolPath.length >= 2 && wPath > 0.05) {
      const pathSteer = this.followPath(patrolPath, 65).multiplyScalar(wPath);
      const wandSteer = this.wander().multiplyScalar(wWander * 0.45);
      steer = pathSteer.add(wandSteer);
      this.debugData.activeBehavior = 'Path + Wander';
    } else {
      steer = this.wander().multiplyScalar(wWander);
    }

    const avoid = this.avoidObstacles(obstacles, this.obstacleDetectionDist).multiplyScalar(wAvoid);
    const sep = this.separation(otherDrones, this.separationDistance).multiplyScalar(wSep);
    const bounds = this.boundaries(arenaHalfSize).multiplyScalar(1.8);

    this.debugData.individualForces.primary.copy(steer);
    this.debugData.individualForces.avoid.copy(avoid);
    this.debugData.individualForces.separation.copy(sep);

    this.applyForce(steer);
    this.applyForce(avoid);
    this.applyForce(sep);
    this.applyForce(bounds);
    this.update();

    if (this.mesh) {
      const hover = 16 + Math.sin(time * 5.5 + this.phase) * 2.2;
      this.mesh.position.set(this.pos.x, hover, this.pos.z);
      if (this.vel.lengthSq() > 0.01) {
        this._lookTarget.set(this.pos.x + this.vel.x, hover, this.pos.z + this.vel.z);
        this.mesh.lookAt(this._lookTarget);
      }
      // Rapid insect wingbeat
      const flap = Math.sin(time * 48 + this.phase) * 0.55;
      for (let i = 0; i < this.wings.length; i++) {
        const w = this.wings[i];
        w.rotation.z = w.userData.side * (0.2 + flap);
      }
    }
  }
}

export default EnemyDrone3D;
