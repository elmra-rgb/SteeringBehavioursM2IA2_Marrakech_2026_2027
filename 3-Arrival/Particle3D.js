// Particle3D.js – 3D explosion & thruster particles extending Vehicle3D
import * as THREE from 'three';
import { Vehicle3D } from './Vehicle3D.js';

export class Particle3D extends Vehicle3D {
  constructor(x, y, z, colorHex = 0x00f0ff, speed = 4, life = 40) {
    super(x, y, z);
    this.r = 2.2;
    this.maxSpeed = speed * 2;
    this.maxForce = 0.2;
    this.life = life;
    this.maxLife = life;
    this.colorHex = colorHex;

    // Random 3D burst velocity
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const mag = (0.4 + Math.random() * 0.8) * speed;
    this.vel.set(
      Math.sin(phi) * Math.cos(theta) * mag,
      Math.abs(Math.cos(phi)) * mag * 0.8 + 0.5,
      Math.sin(phi) * Math.sin(theta) * mag
    );
  }

  createMesh() {
    const geo = new THREE.BoxGeometry(this.r, this.r, this.r);
    const mat = new THREE.MeshBasicMaterial({
      color: this.colorHex,
      transparent: true,
      opacity: 1,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.copy(this.pos);
    return this.mesh;
  }

  step() {
    this.vel.multiplyScalar(0.95);
    this.update();
    this.life--;
    if (this.mesh) {
      const ratio = Math.max(0, this.life / this.maxLife);
      this.mesh.material.opacity = ratio;
      this.mesh.scale.setScalar(ratio);
      this.mesh.rotation.x += 0.1;
      this.mesh.rotation.y += 0.12;
    }
    return this.life > 0;
  }
}

export default Particle3D;
