// SnakeSegment3D.js – Realistic 3D biological snake head, scaled body & forked tongue extending Vehicle3D
import * as THREE from 'three';
import { Vehicle3D } from './Vehicle3D.js';

// Shared procedural reptile scale bump & pattern textures (generated once)
let _scaleBumpTex = null;
export function getScaleBumpTexture() {
  if (_scaleBumpTex) return _scaleBumpTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#555';
  ctx.fillRect(0, 0, size, size);

  const step = 16;
  for (let y = 0; y < size + step; y += step / 2) {
    const offset = ((y / (step / 2)) % 2) * (step / 2);
    for (let x = -step; x < size + step; x += step) {
      const cx = x + offset;
      const grad = ctx.createRadialGradient(cx, y, 1, cx, y, step * 0.65);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.7, '#999999');
      grad.addColorStop(1, '#222222');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, y, step * 0.48, step * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  _scaleBumpTex = new THREE.CanvasTexture(canvas);
  _scaleBumpTex.wrapS = THREE.RepeatWrapping;
  _scaleBumpTex.wrapT = THREE.RepeatWrapping;
  _scaleBumpTex.repeat.set(2, 2);
  return _scaleBumpTex;
}

export class SnakeSegment3D extends Vehicle3D {
  constructor(x, y, z, index = 0, radius = 11, colorHex = 0x2d7a3e) {
    super(x, y, z);
    this.index = index;
    this.isHead = index === 0;
    this.r = radius;
    this.colorHex = colorHex;
    this.maxSpeed = 8.5;
    this.maxForce = 0.55;
    this.rayonZoneDeFreinage = 90;

    this.digestionPulse = 0;
    this.tongueGroup = null;
    this.bodyMesh = null;
    this.slitherPhase = index * 0.55;
    this._lookTarget = new THREE.Vector3();
  }

  createMesh() {
    const group = new THREE.Group();
    const bumpTex = getScaleBumpTexture();

    const skinMat = new THREE.MeshStandardMaterial({
      color: this.colorHex,
      bumpMap: bumpTex,
      bumpScale: 0.65,
      roughness: 0.48,
      metalness: 0.08,
    });

    if (this.isHead) {
      // Sculpted organic triangular viper/python cranium (vertex-deformed for seamless realism)
      const skullGeo = new THREE.SphereGeometry(this.r, 24, 18);
      const posAttr = skullGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        let x = posAttr.getX(i);
        let y = posAttr.getY(i);
        let z = posAttr.getZ(i);

        // Normalize longitudinal coordinate t in [-1, 1]
        const nz = z / this.r;
        // Triangular head width: wider jaw muscles at back (-0.35), tapered snout in front (+1.0)
        const widthProfile = nz > 0
          ? 1.28 - nz * 0.62
          : 1.28 + nz * 0.34;
        // Flattened reptile profile with raised brow ridges above eyes
        const heightProfile = nz > 0.25 ? 0.56 - (nz - 0.25) * 0.2 : 0.62;
        const browBoost = (y > 0 && Math.abs(x) > this.r * 0.35 && nz > 0.05 && nz < 0.55) ? 1.18 : 1.0;

        x *= widthProfile;
        y *= heightProfile * browBoost;
        z *= 1.72; // elongated head
        posAttr.setXYZ(i, x, y, z);
      }
      skullGeo.computeVertexNormals();

      this.bodyMesh = new THREE.Mesh(skullGeo, skinMat);
      this.bodyMesh.castShadow = true;
      this.bodyMesh.position.z = this.r * 0.35;
      group.add(this.bodyMesh);

      // Tapered cream/olive lower jaw matching snout contour
      const jawMat = new THREE.MeshStandardMaterial({
        color: 0xd9d2b6,
        roughness: 0.58,
        metalness: 0.02,
      });
      const jawGeo = new THREE.SphereGeometry(this.r * 0.88, 18, 12);
      const jPos = jawGeo.attributes.position;
      for (let i = 0; i < jPos.count; i++) {
        let x = jPos.getX(i);
        let y = jPos.getY(i);
        let z = jPos.getZ(i);
        const nz = z / (this.r * 0.88);
        const w = nz > 0 ? 1.15 - nz * 0.55 : 1.15 + nz * 0.25;
        jPos.setXYZ(i, x * w, y * 0.26, z * 1.62);
      }
      jawGeo.computeVertexNormals();
      const jaw = new THREE.Mesh(jawGeo, jawMat);
      jaw.position.set(0, -this.r * 0.26, this.r * 0.38);
      group.add(jaw);

      // Nostrils at tip of snout
      const nostrilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
      const nostrilGeo = new THREE.SphereGeometry(this.r * 0.065, 8, 6);
      [-1, 1].forEach((side) => {
        const nos = new THREE.Mesh(nostrilGeo, nostrilMat);
        nos.position.set(side * this.r * 0.24, this.r * 0.12, this.r * 1.78);
        group.add(nos);
      });

      // Reptilian amber eyes recessed under supraorbital brow ridges with vertical slit pupils
      const irisGeo = new THREE.SphereGeometry(this.r * 0.21, 14, 12);
      const irisMat = new THREE.MeshStandardMaterial({
        color: 0xe6a817,
        roughness: 0.08,
        metalness: 0.15,
      });
      const pupilGeo = new THREE.BoxGeometry(this.r * 0.06, this.r * 0.3, this.r * 0.15);
      const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050505 });

      [-1, 1].forEach((side) => {
        const eyeGroup = new THREE.Group();
        const iris = new THREE.Mesh(irisGeo, irisMat);
        const pupil = new THREE.Mesh(pupilGeo, pupilMat);
        pupil.position.set(side * this.r * 0.11, 0, this.r * 0.07);
        eyeGroup.add(iris, pupil);
        eyeGroup.position.set(side * this.r * 0.72, this.r * 0.22, this.r * 0.72);
        group.add(eyeGroup);
      });

      // Forked crimson snake tongue emerging from snout notch
      this.tongueGroup = new THREE.Group();
      const tongueMat = new THREE.MeshStandardMaterial({ color: 0xb8293d, roughness: 0.28 });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, this.r * 0.95, 6), tongueMat);
      stem.rotation.x = Math.PI / 2;
      stem.position.z = this.r * 0.45;
      const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, this.r * 0.48, 5), tongueMat);
      forkL.rotation.x = Math.PI / 2;
      forkL.rotation.z = 0.44;
      forkL.position.set(this.r * 0.15, -0.3, this.r * 1.05);
      const forkR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, this.r * 0.48, 5), tongueMat);
      forkR.rotation.x = Math.PI / 2;
      forkR.rotation.z = -0.44;
      forkR.position.set(-this.r * 0.15, -0.3, this.r * 1.05);
      this.tongueGroup.add(stem, forkL, forkR);
      this.tongueGroup.position.set(0, -this.r * 0.12, this.r * 1.88);
      group.add(this.tongueGroup);
    } else {
      // Body segments act as Reynolds Vehicle3D spine nodes; rendered seamlessly by SnakeBodyMesh3D
      this.bodyMesh = null;
    }

    this.mesh = group;
    this.mesh.position.copy(this.pos);
    return this.mesh;
  }

  triggerDigestion() {
    this.digestionPulse = 1.0;
  }

  updateVisuals(isBoosting = false) {
    if (!this.mesh) return;
    this.mesh.position.copy(this.pos);

    if (this.vel.lengthSq() > 0.01) {
      this._lookTarget.copy(this.pos).add(this.vel);
      this.mesh.lookAt(this._lookTarget);
    }

    if (this.digestionPulse > 0) {
      this.digestionPulse = Math.max(0, this.digestionPulse - 0.045);
      const s = 1 + this.digestionPulse * 0.32;
      this.mesh.scale.set(s, s, s);
    } else {
      this.mesh.scale.set(1, 1, 1);
    }

    // Natural periodic snake tongue flick
    if (this.tongueGroup) {
      const t = performance.now() * 0.005;
      const cycle = Math.sin(t * 0.8);
      if (cycle > 0.25 || isBoosting) {
        this.tongueGroup.visible = true;
        const flick = 0.6 + Math.abs(Math.sin(t * 6)) * 0.55;
        this.tongueGroup.scale.set(1, 1, flick);
      } else {
        this.tongueGroup.visible = false;
      }
    }
  }
}

export default SnakeSegment3D;
