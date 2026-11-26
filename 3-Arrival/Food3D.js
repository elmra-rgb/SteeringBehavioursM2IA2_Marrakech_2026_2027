// Food3D.js – Realistic 3D natural food items (Apples, Golden Fruits, Berries, Oranges) extending Vehicle3D
import * as THREE from 'three';
import { Vehicle3D } from './Vehicle3D.js';

export class Food3D extends Vehicle3D {
  constructor(x, y, z, type = 'plasma') {
    super(x, y, z);
    this.type = type; // 'plasma' (Red Apple), 'super' (Golden Apple), 'shield' (Blueberry), 'magnet' (Orange)
    this.maxSpeed = 0;
    this.maxForce = 0;
    this.phase = Math.random() * Math.PI * 2;

    const palette = {
      plasma: { color: 0xd62828, r: 8.5, pts: 100 },  // Crisp Red Apple
      super:  { color: 0xf4b942, r: 11.5, pts: 300 }, // Golden Fruit
      shield: { color: 0x2b6cb0, r: 9.0, pts: 150 },  // Wild Blueberry
      magnet: { color: 0xeb6b21, r: 9.5, pts: 150 },  // Ripe Orange
    };
    const cfg = palette[type] || palette.plasma;
    this.r = cfg.r;
    this.points = cfg.pts;
    this.colorHex = cfg.color;
  }

  createMesh() {
    const group = new THREE.Group();

    // Fruit body
    const fruitGeo = new THREE.SphereGeometry(this.r * 0.85, 16, 14);
    fruitGeo.scale(1.0, 0.92, 1.0);
    const fruitMat = new THREE.MeshStandardMaterial({
      color: this.colorHex,
      roughness: this.type === 'magnet' ? 0.65 : 0.28,
      metalness: this.type === 'super' ? 0.35 : 0.04,
    });
    const fruit = new THREE.Mesh(fruitGeo, fruitMat);
    fruit.castShadow = true;
    group.add(fruit);

    // Brown stem
    const stemGeo = new THREE.CylinderGeometry(0.6, 0.9, this.r * 0.55, 6);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.set(0, this.r * 0.88, 0);
    stem.rotation.z = 0.15;
    group.add(stem);

    // Fresh green leaf
    const leafGeo = new THREE.SphereGeometry(this.r * 0.34, 8, 6);
    leafGeo.scale(1.4, 0.22, 0.7);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x38a169, roughness: 0.6 });
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(this.r * 0.32, this.r * 0.95, 0);
    leaf.rotation.z = -0.35;
    group.add(leaf);

    this.mesh = group;
    this.mesh.position.copy(this.pos);
    return this.mesh;
  }

  animateOrb(time) {
    if (!this.mesh) return;
    const bob = Math.sin(time * 2.6 + this.phase) * 1.8;
    this.mesh.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    this.mesh.rotation.y = time * 1.1 + this.phase;
  }
}

export default Food3D;
