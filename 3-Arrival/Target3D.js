// Target3D.js – 3D holographic target beacon extending Vehicle3D (maxSpeed = 0)
import * as THREE from 'three';
import { Vehicle3D } from './Vehicle3D.js';

export class Target3D extends Vehicle3D {
  constructor(x, y, z, radius = 14) {
    super(x, y, z);
    this.r = radius;
    this.maxSpeed = 0;
    this.maxForce = 0;
  }

  createMesh() {
    const geometry = new THREE.TorusKnotGeometry(this.r * 0.5, 1.5, 48, 8);
    const material = new THREE.MeshStandardMaterial({
      color: 0x00f0ff,
      emissive: 0x0088ff,
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 0.85,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.copy(this.pos);
    return this.mesh;
  }
}

export default Target3D;
