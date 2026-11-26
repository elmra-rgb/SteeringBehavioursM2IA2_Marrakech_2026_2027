// Obstacle3D.js – Realistic 3D natural rocks & mossy boulders extending Vehicle3D (maxSpeed = 0)
import * as THREE from 'three';
import { Vehicle3D } from './Vehicle3D.js';

let _stoneBumpTex = null;
function getStoneBumpTexture() {
  if (_stoneBumpTex) return _stoneBumpTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 650; i++) {
    const shade = Math.floor(60 + Math.random() * 160);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 6, 2 + Math.random() * 6);
  }
  _stoneBumpTex = new THREE.CanvasTexture(canvas);
  _stoneBumpTex.wrapS = THREE.RepeatWrapping;
  _stoneBumpTex.wrapT = THREE.RepeatWrapping;
  return _stoneBumpTex;
}

export class Obstacle3D extends Vehicle3D {
  constructor(x, y, z, radius = 16) {
    super(x, y, z);
    this.r = radius;
    this.maxSpeed = 0;
    this.maxForce = 0;
    this.rotY = Math.random() * Math.PI * 2;
  }

  createMesh() {
    const group = new THREE.Group();
    const bumpTex = getStoneBumpTexture();

    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x6e7378,
      bumpMap: bumpTex,
      bumpScale: 1.4,
      roughness: 0.92,
      metalness: 0.05,
    });

    // Main jagged boulder
    const mainGeo = new THREE.DodecahedronGeometry(this.r * 0.92, 1);
    const posAttr = mainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const vz = posAttr.getZ(i);
      const noise = 0.84 + ((Math.sin(vx * 0.7 + vy * 1.1) + 1) * 0.14);
      posAttr.setXYZ(i, vx * noise, vy * noise * 0.82, vz * noise);
    }
    mainGeo.computeVertexNormals();

    const mainRock = new THREE.Mesh(mainGeo, rockMat);
    mainRock.castShadow = true;
    mainRock.receiveShadow = true;
    group.add(mainRock);

    // Secondary smaller rocks clustered at the base
    const subMat = new THREE.MeshStandardMaterial({
      color: 0x575b60,
      bumpMap: bumpTex,
      bumpScale: 1.0,
      roughness: 0.94,
    });
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + this.rotY;
      const sub = new THREE.Mesh(new THREE.DodecahedronGeometry(this.r * 0.38, 0), subMat);
      sub.position.set(Math.cos(ang) * this.r * 0.72, -this.r * 0.45, Math.sin(ang) * this.r * 0.72);
      sub.rotation.set(Math.random(), Math.random(), Math.random());
      sub.castShadow = true;
      sub.receiveShadow = true;
      group.add(sub);
    }

    // Subtle moss patch on top
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x3b6e3c, roughness: 0.95 });
    const moss = new THREE.Mesh(new THREE.SphereGeometry(this.r * 0.45, 8, 6), mossMat);
    moss.scale.set(1.2, 0.25, 1.0);
    moss.position.set(this.r * 0.12, this.r * 0.56, 0);
    group.add(moss);

    group.rotation.y = this.rotY;
    this.mesh = group;
    this.mesh.position.set(this.pos.x, this.r * 0.52, this.pos.z);
    return this.mesh;
  }

  animateMine() {
    // Natural rocks remain stationary
  }
}

export default Obstacle3D;
