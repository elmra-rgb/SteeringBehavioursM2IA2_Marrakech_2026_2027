// Butterfly3D.js – Ambient meadow butterfly extending Vehicle3D using Reynolds wander
import * as THREE from 'three';
import { Vehicle3D } from './Vehicle3D.js';

export class Butterfly3D extends Vehicle3D {
  constructor(x, y, z, colorHex = 0xf1c40f) {
    super(x, y, z);
    this.maxSpeed = 2.6;
    this.maxForce = 0.14;
    this.r = 4;
    this.colorHex = colorHex;
    this.phase = Math.random() * Math.PI * 2;
    this.baseY = y;
    this.leftWing = null;
    this.rightWing = null;
    this._lookTarget = new THREE.Vector3();
  }

  createMesh() {
    const group = new THREE.Group();
    const wingMat = new THREE.MeshStandardMaterial({
      color: this.colorHex,
      roughness: 0.45,
      side: THREE.DoubleSide,
    });
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.35, 3.2, 6), bodyMat);
    body.rotation.x = Math.PI / 2;
    group.add(body);

    const wingGeo = new THREE.CircleGeometry(2.6, 8);
    this.leftWing = new THREE.Group();
    const lwMesh = new THREE.Mesh(wingGeo, wingMat);
    lwMesh.rotation.x = -Math.PI / 2;
    lwMesh.scale.set(1.2, 0.85, 1);
    lwMesh.position.x = -2.0;
    this.leftWing.add(lwMesh);

    this.rightWing = new THREE.Group();
    const rwMesh = new THREE.Mesh(wingGeo, wingMat);
    rwMesh.rotation.x = -Math.PI / 2;
    rwMesh.scale.set(1.2, 0.85, 1);
    rwMesh.position.x = 2.0;
    this.rightWing.add(rwMesh);

    group.add(this.leftWing, this.rightWing);
    this.mesh = group;
    this.mesh.position.copy(this.pos);
    return this.mesh;
  }

  behave(arenaHalf, time, otherButterflies = [], simParams = null) {
    const wSep = simParams ? simParams.wSeparation : 1.2;
    const wAli = simParams ? simParams.wAlignment : 0.9;
    const wCoh = simParams ? simParams.wCohesion : 0.7;
    const wWan = simParams ? simParams.wWander : 1.0;

    const flockSteer = otherButterflies.length > 1
      ? this.flock(otherButterflies, wSep, wAli, wCoh).multiplyScalar(0.55)
      : new THREE.Vector3();
    const steer = this.wander().multiplyScalar(wWan);
    const bounds = this.boundaries(arenaHalf - 60).multiplyScalar(1.5);
    this.applyForce(steer);
    this.applyForce(flockSteer);
    this.applyForce(bounds);
    this.update();

    const hoverY = this.baseY + Math.sin(time * 3.8 + this.phase) * 5.5;
    this.pos.y = hoverY;
    if (this.mesh) {
      this.mesh.position.copy(this.pos);
      if (this.vel.lengthSq() > 0.005) {
        this._lookTarget.set(this.pos.x + this.vel.x, hoverY, this.pos.z + this.vel.z);
        this.mesh.lookAt(this._lookTarget);
      }
      const flap = Math.sin(time * 16 + this.phase) * 0.85;
      if (this.leftWing) this.leftWing.rotation.z = -flap;
      if (this.rightWing) this.rightWing.rotation.z = flap;
    }
  }
}

export default Butterfly3D;
