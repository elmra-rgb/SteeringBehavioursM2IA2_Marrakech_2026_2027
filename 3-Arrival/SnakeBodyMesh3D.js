// SnakeBodyMesh3D.js – Seamless continuous 3D reptile body mesh driven by Reynolds SnakeSegment3D spine
import * as THREE from 'three';
import { getScaleBumpTexture } from './SnakeSegment3D.js';

let _dorsalTexCache = new Map();
function getSnakeSkinTexture(colorHex) {
  if (_dorsalTexCache.has(colorHex)) return _dorsalTexCache.get(colorHex);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');

  const base = new THREE.Color(colorHex);
  const belly = base.clone().lerp(new THREE.Color(0xd9d2b6), 0.55);
  const dark = base.clone().multiplyScalar(0.45);

  // Base body color
  ctx.fillStyle = `#${base.getHexString()}`;
  ctx.fillRect(0, 0, 256, 128);

  // Lighter ventral belly band (v near 0.5 or edges depending on radial angle)
  ctx.fillStyle = `#${belly.getHexString()}`;
  ctx.fillRect(0, 48, 256, 32);

  // Natural dorsal diamond / saddle markings along the spine
  ctx.fillStyle = `#${dark.getHexString()}`;
  for (let x = 0; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x + 16, 0);
    ctx.lineTo(x + 28, 18);
    ctx.lineTo(x + 16, 34);
    ctx.lineTo(x + 4, 18);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + 16, 128);
    ctx.lineTo(x + 28, 110);
    ctx.lineTo(x + 16, 94);
    ctx.lineTo(x + 4, 110);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 1);
  _dorsalTexCache.set(colorHex, tex);
  return tex;
}

export class SnakeBodyMesh3D {
  constructor(colorHex = 0x2d7a3e) {
    this.rings = 40;
    this.radial = 12;
    this.colorHex = colorHex;

    const vertCount = (this.rings + 1) * (this.radial + 1);
    this.positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = [];

    for (let i = 0; i <= this.rings; i++) {
      const u = i / this.rings;
      for (let j = 0; j <= this.radial; j++) {
        const v = j / this.radial;
        const idx = i * (this.radial + 1) + j;
        uvs[idx * 2] = u;
        uvs[idx * 2 + 1] = v;
      }
    }

    for (let i = 0; i < this.rings; i++) {
      for (let j = 0; j < this.radial; j++) {
        const a = i * (this.radial + 1) + j;
        const b = (i + 1) * (this.radial + 1) + j;
        const c = (i + 1) * (this.radial + 1) + (j + 1);
        const d = i * (this.radial + 1) + (j + 1);
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    this.geometry.setIndex(indices);

    const material = new THREE.MeshStandardMaterial({
      map: getSnakeSkinTexture(colorHex),
      bumpMap: getScaleBumpTexture(),
      bumpScale: 0.7,
      roughness: 0.44,
      metalness: 0.06,
    });

    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;

    // Reusable scratch vectors (zero GC in render loop)
    this._pts = [];
    this._curve = null;
    this._pt = new THREE.Vector3();
    this._tan = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
    this._side = new THREE.Vector3();
    this._binorm = new THREE.Vector3();
  }

  update(segments) {
    if (!segments || segments.length < 2) return;

    this._pts.length = 0;
    for (let i = 0; i < segments.length; i++) {
      this._pts.push(segments[i].pos);
    }

    if (!this._curve) {
      this._curve = new THREE.CatmullRomCurve3(this._pts, false, 'centripetal', 0.5);
    } else {
      this._curve.points = this._pts;
    }

    const baseR = segments[0].r || 11;
    const posAttr = this.geometry.attributes.position;

    for (let i = 0; i <= this.rings; i++) {
      const t = i / this.rings;
      this._curve.getPoint(t, this._pt);
      this._curve.getTangent(t, this._tan).normalize();

      this._side.crossVectors(this._tan, this._up);
      if (this._side.lengthSq() < 0.0001) this._side.set(1, 0, 0);
      else this._side.normalize();
      this._binorm.crossVectors(this._side, this._tan).normalize();

      // Organic snake profile: thick muscular mid-body, smooth neck, pointed tail tip
      let profile;
      if (t < 0.08) {
        profile = 0.86 + (t / 0.08) * 0.14;
      } else if (t < 0.65) {
        profile = 1.0 - ((t - 0.08) / 0.57) * 0.16;
      } else {
        const tailT = (t - 0.65) / 0.35;
        profile = 0.84 * (1 - tailT * 0.88);
      }

      // Digestion wave bulge mapped from nearest segment
      const segIdx = Math.min(segments.length - 1, Math.floor(t * (segments.length - 1)));
      const pulse = segments[segIdx].digestionPulse || 0;
      const rX = Math.max(1.0, baseR * profile * (1 + pulse * 0.32));
      const rY = rX * 0.78; // slightly flattened belly

      for (let j = 0; j <= this.radial; j++) {
        const ang = (j / this.radial) * Math.PI * 2;
        const cosA = Math.cos(ang);
        const sinA = Math.sin(ang);

        const vx = this._pt.x + this._side.x * cosA * rX + this._binorm.x * sinA * rY;
        const vy = this._pt.y + this._side.y * cosA * rX + this._binorm.y * sinA * rY;
        const vz = this._pt.z + this._side.z * cosA * rX + this._binorm.z * sinA * rY;

        const idx = (i * (this.radial + 1) + j) * 3;
        this.positions[idx] = vx;
        this.positions[idx + 1] = vy;
        this.positions[idx + 2] = vz;
      }
    }

    posAttr.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }

  dispose(scene) {
    if (this.mesh && scene) scene.remove(this.mesh);
    this.geometry.dispose();
  }
}

export default SnakeBodyMesh3D;
