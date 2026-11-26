// main.js – Complete 3D Three.js Game Engine for Cyber Snake 3D
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

import { Vehicle3D } from './Vehicle3D.js';
import { SnakeSegment3D } from './SnakeSegment3D.js';
import { SnakeBodyMesh3D } from './SnakeBodyMesh3D.js';
import { AISnake3D } from './AISnake3D.js';
import { Food3D } from './Food3D.js';
import { Obstacle3D } from './Obstacle3D.js';
import { EnemyDrone3D } from './EnemyDrone3D.js';
import { Particle3D } from './Particle3D.js';
import { Butterfly3D } from './Butterfly3D.js';

export const ARENA_HALF = 1800;

export const DEFAULT_SIM_PARAMS = {
  maxSpeed: 7.0,
  maxForce: 0.55,
  mass: 1.0,
  friction: 0.0,
  slowingRadius: 100,
  globalSpeedScale: 1.0,
  // Steering weights
  wSeek: 1.0,
  wFlee: 1.0,
  wPursue: 1.3,
  wEvade: 1.0,
  wArrive: 1.0,
  wWander: 1.0,
  wPath: 0.85,
  wAvoid: 2.1,
  wAlignment: 0.9,
  wCohesion: 0.7,
  wSeparation: 1.35,
  wLeader: 1.0,
  // Perception
  perceptionRadius: 190,
  obstacleDetectionDist: 95,
  separationDistance: 36,
  safeDistance: 40,
  fovDeg: 180,
  // Visuals
  effectsEnabled: true,
};

export const LEVEL_ORDER = ['lvl1', 'lvl2', 'lvl3', 'lvl4', 'lvl5'];

export const LEVEL_CONFIGS = {
  lvl1: {
    index: 1,
    label: 'NIVEAU 1 · PRAIRIE',
    orbsNeeded: 18,
    mines: 8,
    drones: 0,
    aiSnakes: 3,
    speed: 7.0,
    aiSpeed: 5.2,
    shields: 4,
    scoreMultiplier: 1.0,
  },
  lvl2: {
    index: 2,
    label: 'NIVEAU 2 · SENTINELLE',
    orbsNeeded: 25,
    mines: 14,
    drones: 2,
    aiSnakes: 5,
    speed: 8.0,
    aiSpeed: 6.0,
    shields: 3,
    scoreMultiplier: 1.3,
  },
  lvl3: {
    index: 3,
    label: 'NIVEAU 3 · TEMPÊTE',
    orbsNeeded: 35,
    mines: 20,
    drones: 3,
    aiSnakes: 6,
    speed: 9.0,
    aiSpeed: 6.8,
    shields: 3,
    scoreMultiplier: 1.7,
  },
  lvl4: {
    index: 4,
    label: 'NIVEAU 4 · FORTERESSE',
    orbsNeeded: 45,
    mines: 28,
    drones: 5,
    aiSnakes: 8,
    speed: 10.0,
    aiSpeed: 7.5,
    shields: 2,
    scoreMultiplier: 2.2,
  },
  lvl5: {
    index: 5,
    label: 'NIVEAU 5 · VORTEX FINAL',
    orbsNeeded: 60,
    mines: 36,
    drones: 7,
    aiSnakes: 10,
    speed: 11.2,
    aiSpeed: 8.4,
    shields: 2,
    scoreMultiplier: 3.0,
  },
};

export class CyberSnake3DEngine {
  constructor(callbacks = {}) {
    this.callbacks = callbacks; // { onOrbCollected, onHit, onFatalHit, onStamina }
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 6500);
    this.renderer = null;
    this.composer = null;
    this.bloomPass = null;
    this.controls = null;
    this.followCam = true;

    this.quality = 'medium';
    this.isPlaying = false;
    this.isPaused = false;
    this.clock = new THREE.Clock();

    // Entities (all Vehicle3D subclasses)
    this.segments = [];
    this.playerBodyMesh = null;
    this.aiSnakes = [];
    this.foods = [];
    this.obstacles = [];
    this.drones = [];
    this.particles = [];
    this.butterflies = [];
    this.waterTex = null;
    this._debugFrame = 0;

    // Player & input state
    this.mouseNDC = new THREE.Vector2(0, 0);
    this.inputMode = 'mouse'; // 'mouse' | 'keyboard'
    this.keys = new Set();
    this._camFwd = new THREE.Vector3();
    this._camRight = new THREE.Vector3();
    this._kbDir = new THREE.Vector3();
    this._worldUp = new THREE.Vector3(0, 1, 0);
    this._camDelta = new THREE.Vector3();
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.targetWorldPos = new THREE.Vector3(0, 8, 0);
    this.cursorRing = null;

    this.isBoosting = false;
    this.stamina = 100;
    this.magnetTimer = 0;
    this.invulnTimer = 0;
    this.screenShake = 0;

    // Camera chase state
    this.camPosTarget = new THREE.Vector3(0, 165, 195);
    this.camLookTarget = new THREE.Vector3(0, 0, 0);
    this.currentConfig = LEVEL_CONFIGS.lvl1;
    this.simParams = { ...DEFAULT_SIM_PARAMS };
    this.baseSpeed = this.simParams.maxSpeed;
    this.slowingRadius = this.simParams.slowingRadius;
    this.maxForce = this.simParams.maxForce;

    // Patrol path for Path Following (visible in Debug Mode [D])
    const pr = 780;
    this.patrolPath = [
      new THREE.Vector3(-pr, 16, -pr),
      new THREE.Vector3(pr, 16, -pr),
      new THREE.Vector3(pr, 16, pr),
      new THREE.Vector3(-pr, 16, pr),
    ];
    this.patrolLine = null;

    this._initRenderer();
    this._initEnvironment();
    this._bindEvents();
    this._spawnShowcaseDemo();
    this._animate();
  }

  _initRenderer() {
    const container = document.getElementById('game-canvas-container') || document.body;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Full 360° horizontal + overhead camera control, strictly locked ABOVE ground
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 220;
    this.controls.maxDistance = 2400;
    this.controls.minPolarAngle = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.465; // Never go below ground level
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
    this.renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    // Subtle post-processing (realistic exposure, no harsh neon bloom)
    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.16, // subtle realistic sheen
      0.25,
      0.75  // high threshold so only bright highlights catch light
    );
    this.composer.addPass(this.bloomPass);
  }

  _initEnvironment() {
    // Sunny, natural outdoor valley sky & atmosphere
    this.scene.background = new THREE.Color(0x74b9ff);
    this.scene.fog = new THREE.FogExp2(0xa3d5ff, 0.00014);

    // Bright outdoor daylight (warm sun + sky/grass hemisphere)
    const hemi = new THREE.HemisphereLight(0xe3f2fd, 0x3b6e42, 1.25);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfff5d6, 2.0);
    dirLight.position.set(600, 1100, 650);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 20;
    dirLight.shadow.camera.far = 4000;
    const d = ARENA_HALF + 120;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    this.scene.add(dirLight);

    // Procedural organic grass texture (natural meadow, no sci-fi grid)
    const gCanvas = document.createElement('canvas');
    gCanvas.width = 256;
    gCanvas.height = 256;
    const gCtx = gCanvas.getContext('2d');
    gCtx.fillStyle = '#3f8f4e';
    gCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      const g = 115 + Math.floor(Math.random() * 55);
      const r = 45 + Math.floor(Math.random() * 35);
      const b = 55 + Math.floor(Math.random() * 30);
      gCtx.fillStyle = `rgb(${r},${g},${b})`;
      gCtx.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 5, 3 + Math.random() * 5);
    }
    const grassTex = new THREE.CanvasTexture(gCanvas);
    grassTex.wrapS = THREE.RepeatWrapping;
    grassTex.wrapT = THREE.RepeatWrapping;
    grassTex.repeat.set(36, 36);

    // Vast seamless outer valley floor (prevents ever seeing void below)
    const outerGeo = new THREE.PlaneGeometry(14000, 14000);
    const outerMat = new THREE.MeshStandardMaterial({
      color: 0x337340,
      map: grassTex,
      roughness: 0.95,
      metalness: 0.0,
    });
    const outerGround = new THREE.Mesh(outerGeo, outerMat);
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.5;
    outerGround.receiveShadow = true;
    this.scene.add(outerGround);

    // Playable meadow arena floor
    const floorGeo = new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.9,
      metalness: 0.02,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Natural timber & stone boundary fence (touching it = fail)
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x8d5524,
      roughness: 0.85,
      metalness: 0.05,
    });
    const wallH = 26;
    const wallThick = 14;
    const walls = [
      { size: [ARENA_HALF * 2 + wallThick, wallH, wallThick], pos: [0, wallH / 2, -ARENA_HALF] },
      { size: [ARENA_HALF * 2 + wallThick, wallH, wallThick], pos: [0, wallH / 2, ARENA_HALF] },
      { size: [wallThick, wallH, ARENA_HALF * 2 + wallThick], pos: [-ARENA_HALF, wallH / 2, 0] },
      { size: [wallThick, wallH, ARENA_HALF * 2 + wallThick], pos: [ARENA_HALF, wallH / 2, 0] },
    ];
    walls.forEach(w => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...w.size), wallMat);
      m.position.set(...w.pos);
      m.castShadow = true;
      m.receiveShadow = true;
      this.scene.add(m);
    });

    // Corner stone watchtowers
    const pylonGeo = new THREE.CylinderGeometry(14, 18, 85, 8);
    const pylonMat = new THREE.MeshStandardMaterial({ color: 0x7f8c8d, roughness: 0.85 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const p = new THREE.Mesh(pylonGeo, pylonMat);
      p.position.set(sx * ARENA_HALF, 42, sz * ARENA_HALF);
      p.castShadow = true;
      this.scene.add(p);
    });

    // Stylized forest trees (varied pines, oaks, and bushes) around the valley
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x227a44, roughness: 0.82 });
    const oakMat = new THREE.MeshStandardMaterial({ color: 0x36964c, roughness: 0.78 });
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x2d8642, roughness: 0.85 });

    for (let i = 0; i < 85; i++) {
      const side = i % 4;
      const offset = (Math.random() - 0.5) * ARENA_HALF * 2.5;
      const distOut = ARENA_HALF + 55 + Math.random() * 520;
      const tx = side === 0 ? offset : side === 1 ? offset : side === 2 ? -distOut : distOut;
      const tz = side === 0 ? -distOut : side === 1 ? distOut : offset;
      const tree = new THREE.Group();
      const s = 0.8 + Math.random() * 0.75;
      const kind = i % 3;

      if (kind === 0) {
        // Multi-tiered Pine
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(4.5 * s, 7.5 * s, 36 * s, 6), trunkMat);
        trunk.position.y = 18 * s;
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(28 * s, 46 * s, 7), pineMat);
        c1.position.y = 44 * s;
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(21 * s, 38 * s, 7), pineMat);
        c2.position.y = 66 * s;
        tree.add(trunk, c1, c2);
      } else if (kind === 1) {
        // Broadleaf Oak
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(5.5 * s, 9 * s, 40 * s, 7), trunkMat);
        trunk.position.y = 20 * s;
        const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(26 * s, 1), oakMat);
        crown1.position.y = 54 * s;
        const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(18 * s, 1), oakMat);
        crown2.position.set(12 * s, 48 * s, 8 * s);
        tree.add(trunk, crown1, crown2);
      } else {
        // Low Meadow Shrub Cluster
        const b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(14 * s, 1), bushMat);
        b1.position.y = 10 * s;
        const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(10 * s, 1), oakMat);
        b2.position.set(9 * s, 7 * s, 5 * s);
        tree.add(b1, b2);
      }
      tree.position.set(tx, 0, tz);
      this.scene.add(tree);
    }

    // Scenic Valley Pond outside the north-east fence (animated shimmering water)
    const wCanvas = document.createElement('canvas');
    wCanvas.width = 128;
    wCanvas.height = 128;
    const wCtx = wCanvas.getContext('2d');
    wCtx.fillStyle = '#2980b9';
    wCtx.fillRect(0, 0, 128, 128);
    wCtx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    wCtx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      wCtx.beginPath();
      const rx = Math.random() * 128;
      const ry = Math.random() * 128;
      wCtx.arc(rx, ry, 6 + Math.random() * 14, 0, Math.PI * 1.4);
      wCtx.stroke();
    }
    this.waterTex = new THREE.CanvasTexture(wCanvas);
    this.waterTex.wrapS = THREE.RepeatWrapping;
    this.waterTex.wrapT = THREE.RepeatWrapping;
    this.waterTex.repeat.set(4, 4);

    const pond = new THREE.Mesh(
      new THREE.CircleGeometry(340, 32),
      new THREE.MeshStandardMaterial({
        map: this.waterTex,
        color: 0x3498db,
        roughness: 0.15,
        metalness: 0.25,
        transparent: true,
        opacity: 0.88,
      })
    );
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(ARENA_HALF + 420, 0.4, -ARENA_HALF + 280);
    this.scene.add(pond);

    // Instanced Wild Grass Tufts across the meadow
    const grassCount = 750;
    const tuftGeo = new THREE.ConeGeometry(2.2, 11, 4);
    tuftGeo.translate(0, 5.5, 0);
    const tuftMat = new THREE.MeshStandardMaterial({ color: 0x4ca658, roughness: 0.88 });
    const grassInst = new THREE.InstancedMesh(tuftGeo, tuftMat, grassCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < grassCount; i++) {
      dummy.position.set(
        (Math.random() - 0.5) * (ARENA_HALF * 1.92),
        0,
        (Math.random() - 0.5) * (ARENA_HALF * 1.92)
      );
      dummy.rotation.y = Math.random() * Math.PI;
      dummy.rotation.x = (Math.random() - 0.5) * 0.25;
      const sc = 0.7 + Math.random() * 0.9;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      grassInst.setMatrixAt(i, dummy.matrix);
    }
    this.scene.add(grassInst);

    // Instanced Wildflowers (white, yellow, poppy, lavender)
    const flowerCount = 220;
    const flowerGeo = new THREE.DodecahedronGeometry(2.1, 0);
    const flowerMat = new THREE.MeshStandardMaterial({ roughness: 0.65 });
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    const flowerColors = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xf1c40f),
      new THREE.Color(0xe74c3c),
      new THREE.Color(0x9b59b6),
    ];
    for (let i = 0; i < flowerCount; i++) {
      dummy.position.set(
        (Math.random() - 0.5) * (ARENA_HALF * 1.9),
        2.2,
        (Math.random() - 0.5) * (ARENA_HALF * 1.9)
      );
      dummy.rotation.set(0, Math.random() * Math.PI, 0);
      const sc = 0.65 + Math.random() * 0.75;
      dummy.scale.set(sc, sc * 0.6, sc);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(i, dummy.matrix);
      flowerInst.setColorAt(i, flowerColors[i % flowerColors.length]);
    }
    flowerInst.instanceColor.needsUpdate = true;
    this.scene.add(flowerInst);

    // Instanced Scattered Pebbles
    const pebbleCount = 160;
    const pebbleGeo = new THREE.DodecahedronGeometry(3.2, 0);
    const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x7f8c8d, roughness: 0.92 });
    const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
    for (let i = 0; i < pebbleCount; i++) {
      dummy.position.set(
        (Math.random() - 0.5) * (ARENA_HALF * 1.9),
        0.9,
        (Math.random() - 0.5) * (ARENA_HALF * 1.9)
      );
      dummy.rotation.set(Math.random(), Math.random(), Math.random());
      const sc = 0.6 + Math.random() * 1.1;
      dummy.scale.set(sc, sc * 0.45, sc * 0.85);
      dummy.updateMatrix();
      pebbleInst.setMatrixAt(i, dummy.matrix);
    }
    this.scene.add(pebbleInst);

    // Ambient Meadow Butterflies (Vehicle3D wildlife)
    const bColors = [0xf1c40f, 0xe67e22, 0x3498db, 0xffffff];
    for (let i = 0; i < 12; i++) {
      const bf = new Butterfly3D(
        (Math.random() - 0.5) * ARENA_HALF * 1.4,
        24 + Math.random() * 22,
        (Math.random() - 0.5) * ARENA_HALF * 1.4,
        bColors[i % bColors.length]
      );
      this.scene.add(bf.createMesh());
      bf.initDebugVisuals(this.scene, { showPerception: true });
      this.butterflies.push(bf);
    }

    // Debug Patrol Path LineLoop (for Reynolds Path Following visualization)
    const pathGeo = new THREE.BufferGeometry().setFromPoints(this.patrolPath);
    this.patrolLine = new THREE.LineLoop(
      pathGeo,
      new THREE.LineBasicMaterial({ color: 0xf1c40f, transparent: true, opacity: 0.5 })
    );
    this.patrolLine.position.y = 1.2;
    this.patrolLine.visible = Vehicle3D.debug;
    this.scene.add(this.patrolLine);

    // Distant mountain range silhouettes
    const mtnMat = new THREE.MeshStandardMaterial({ color: 0x5b7065, roughness: 0.95 });
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const dist = ARENA_HALF + 1100 + Math.random() * 500;
      const h = 380 + Math.random() * 340;
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(340 + Math.random() * 180, h, 6), mtnMat);
      mtn.position.set(Math.cos(ang) * dist, h / 2 - 5, Math.sin(ang) * dist);
      this.scene.add(mtn);
    }

    // Fluffy floating 3D clouds in the sky
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    for (let i = 0; i < 20; i++) {
      const cloud = new THREE.Group();
      for (let b = 0; b < 3; b++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(28 + Math.random() * 18, 10, 8), cloudMat);
        puff.position.set((b - 1) * 32, Math.random() * 8, (Math.random() - 0.5) * 18);
        cloud.add(puff);
      }
      cloud.position.set((Math.random() - 0.5) * 4400, 360 + Math.random() * 260, (Math.random() - 0.5) * 4400);
      this.scene.add(cloud);
    }

    // Subtle ground target ring
    const ringGeo = new THREE.RingGeometry(9, 13, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf1c40f,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    this.cursorRing = new THREE.Mesh(ringGeo, ringMat);
    this.cursorRing.rotation.x = -Math.PI / 2;
    this.cursorRing.position.y = 0.6;
    this.cursorRing.visible = false;
    this.scene.add(this.cursorRing);
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.composer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('mousemove', (e) => {
      this.inputMode = 'mouse';
      this.mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && this.isPlaying) {
        e.preventDefault();
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        this.keys.add(e.code);
        this.inputMode = 'keyboard';
      }
      if ((e.code === 'Space' || e.key === 'Shift') && this.isPlaying && !this.isPaused) {
        this.isBoosting = true;
      }
      if (e.key === 'd' || e.key === 'D') {
        this.setDebug(!Vehicle3D.debug);
      }
      if ((e.key === 'c' || e.key === 'C') && this.isPlaying) {
        this.followCam = !this.followCam;
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space' || e.key === 'Shift') this.isBoosting = false;
    });
  }

  setQuality(quality) {
    this.quality = quality;
    const maxPR = quality === 'high' ? 1.5 : quality === 'medium' ? 1.25 : 1.0;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxPR));
    if (this.bloomPass) {
      this.bloomPass.enabled = quality === 'high';
      this.bloomPass.strength = 0.16;
    }
    this.renderer.shadowMap.enabled = quality !== 'low';
  }

  setDebug(enabled) {
    Vehicle3D.debug = enabled;
    if (this.patrolLine) this.patrolLine.visible = enabled;
    if (this.callbacks.onDebugChange) this.callbacks.onDebugChange(enabled);
  }

  setSimParams(partial) {
    Object.assign(this.simParams, partial);
    this.baseSpeed = this.simParams.maxSpeed;
    this.slowingRadius = this.simParams.slowingRadius;
    this.maxForce = this.simParams.maxForce;
    this.segments.forEach((s, idx) => {
      s.maxSpeed = this.baseSpeed * (idx === 0 ? 1 : 1.1);
      s.maxForce = this.maxForce;
      s.mass = this.simParams.mass;
      s.friction = this.simParams.friction;
      s.rayonZoneDeFreinage = this.slowingRadius;
      s.perceptionRadius = this.simParams.perceptionRadius;
      s.obstacleDetectionDist = this.simParams.obstacleDetectionDist;
      s.separationDistance = this.simParams.separationDistance;
      s.safeDistance = this.simParams.safeDistance;
      s.fovAngle = (this.simParams.fovDeg * Math.PI) / 180;
    });
    if (this.bloomPass) {
      this.bloomPass.enabled = this.simParams.effectsEnabled && this.quality === 'high';
    }
  }

  resetSimParams() {
    this.setSimParams({ ...DEFAULT_SIM_PARAMS });
    return { ...this.simParams };
  }

  addAISnake() {
    const aiColors = [0x9c6644, 0x6b705c, 0xa44a3f, 0x3d405b, 0x7f5539, 0x588157];
    const pos = this._randomSafePos(300);
    const ai = new AISnake3D(pos.x, 10, pos.z, 8, this.currentConfig.aiSpeed || 6.0, aiColors[this.aiSnakes.length % aiColors.length]);
    ai.addToScene(this.scene);
    this.aiSnakes.push(ai);
  }

  removeAISnake() {
    if (this.aiSnakes.length === 0) return;
    const ai = this.aiSnakes.pop();
    ai.removeFromScene(this.scene);
  }

  addDrone() {
    const pos = this._randomSafePos(280);
    const drone = new EnemyDrone3D(pos.x, 11, pos.z, 4.5 + this.currentConfig.index * 0.45);
    this.scene.add(drone.createMesh());
    drone.initDebugVisuals(this.scene, { showPerception: true });
    this.drones.push(drone);
  }

  removeDrone() {
    if (this.drones.length === 0) return;
    const d = this.drones.pop();
    if (d.mesh) this.scene.remove(d.mesh);
    d.disposeDebug(this.scene);
  }

  setPhysicsSettings(speed, slowingRadius, maxForce = null) {
    this.setSimParams({
      maxSpeed: speed,
      slowingRadius,
      ...(maxForce !== null ? { maxForce } : {}),
    });
  }

  _clearEntities() {
    const removeAll = (arr) => {
      arr.forEach(item => {
        if (item.mesh) this.scene.remove(item.mesh);
        if (typeof item.disposeDebug === 'function') item.disposeDebug(this.scene);
      });
      arr.length = 0;
    };
    removeAll(this.segments);
    if (this.playerBodyMesh) {
      this.playerBodyMesh.dispose(this.scene);
      this.playerBodyMesh = null;
    }
    this.aiSnakes.forEach(ai => ai.removeFromScene(this.scene));
    this.aiSnakes.length = 0;
    removeAll(this.foods);
    removeAll(this.obstacles);
    removeAll(this.drones);
    removeAll(this.particles);
  }

  _spawnShowcaseDemo() {
    this._clearEntities();
    this.isPlaying = false;
    if (this.cursorRing) this.cursorRing.visible = false;
    if (this.controls) {
      this.controls.enabled = true;
      this.controls.target.set(0, 0, 0);
    }

    for (let i = 0; i < 10; i++) {
      const types = ['plasma', 'super', 'shield', 'magnet'];
      const f = new Food3D(
        (Math.random() - 0.5) * 900,
        10,
        (Math.random() - 0.5) * 900,
        types[i % types.length]
      );
      this.scene.add(f.createMesh());
      this.foods.push(f);
    }
    for (let i = 0; i < 3; i++) {
      const d = new EnemyDrone3D((Math.random() - 0.5) * 700, 11, (Math.random() - 0.5) * 700, 4.0);
      this.scene.add(d.createMesh());
      this.drones.push(d);
    }
    const aiColors = [0x8d5b4c, 0x5c6b3c];
    for (let i = 0; i < 2; i++) {
      const ai = new AISnake3D((Math.random() - 0.5) * 600, 10, (Math.random() - 0.5) * 600, 8, 5.5, aiColors[i]);
      ai.addToScene(this.scene);
      this.aiSnakes.push(ai);
    }
  }

  startLevel(levelKey, customSpeed = null, customRadius = null, customForce = null) {
    this._clearEntities();
    this.currentConfig = LEVEL_CONFIGS[levelKey] || LEVEL_CONFIGS.lvl1;
    this.baseSpeed = customSpeed || this.currentConfig.speed;
    if (customRadius) this.slowingRadius = customRadius;
    if (customForce) this.maxForce = customForce;
    this.simParams.maxSpeed = this.baseSpeed;
    this.simParams.slowingRadius = this.slowingRadius;
    this.simParams.maxForce = this.maxForce;

    this.stamina = 100;
    this.magnetTimer = 0;
    this.invulnTimer = 60;
    this.screenShake = 0;
    this.isPaused = false;
    this.isPlaying = true;
    if (this.cursorRing) this.cursorRing.visible = true;

    // Spawn natural Emerald Tree Python / Green Mamba Player Snake
    const initialLen = 7 + this.currentConfig.index;
    const palette = [0x2d7a3e, 0x358848, 0x286e37, 0x3e9652];
    for (let i = 0; i < initialLen; i++) {
      const taper = i > initialLen - 3 ? 0.72 : 1;
      const radius = Math.max(4.5, (11.5 - i * 0.38) * taper);
      const seg = new SnakeSegment3D(0, 10, i * 17, i, radius, palette[i % palette.length]);
      seg.maxSpeed = this.baseSpeed;
      seg.maxForce = this.maxForce;
      seg.mass = this.simParams.mass;
      seg.friction = this.simParams.friction;
      seg.rayonZoneDeFreinage = this.slowingRadius;
      seg.perceptionRadius = this.simParams.perceptionRadius;
      seg.obstacleDetectionDist = this.simParams.obstacleDetectionDist;
      seg.separationDistance = this.simParams.separationDistance;
      seg.safeDistance = this.simParams.safeDistance;
      seg.fovAngle = (this.simParams.fovDeg * Math.PI) / 180;
      this.scene.add(seg.createMesh());
      seg.initDebugVisuals(this.scene, i === 0 ? { showPerception: true, showSlowing: true } : {});
      this.segments.push(seg);
    }
    this.playerBodyMesh = new SnakeBodyMesh3D(0x2d7a3e);
    this.scene.add(this.playerBodyMesh.mesh);
    this.playerBodyMesh.update(this.segments);

    // Spawn Mines
    for (let i = 0; i < this.currentConfig.mines; i++) {
      const pos = this._randomSafePos(120);
      const obs = new Obstacle3D(pos.x, 12, pos.z, 15);
      this.scene.add(obs.createMesh());
      this.obstacles.push(obs);
    }

    // Spawn 55+ colorful orbs across the giant arena for constant action
    for (let i = 0; i < 6; i++) this._spawnOrb('super');
    for (let i = 0; i < 4; i++) this._spawnOrb('shield');
    if (this.currentConfig.index < 5) {
      for (let i = 0; i < 3; i++) this._spawnOrb('magnet');
    }
    for (let i = 0; i < 42; i++) this._spawnOrb('plasma');

    // Spawn 3D Enemy Sentinel Drones
    for (let i = 0; i < this.currentConfig.drones; i++) {
      const pos = this._randomSafePos(280);
      const spd = 3.8 + this.currentConfig.index * 0.55;
      const drone = new EnemyDrone3D(pos.x, 11, pos.z, spd);
      this.scene.add(drone.createMesh());
      drone.initDebugVisuals(this.scene, { showPerception: true });
      this.drones.push(drone);
    }

    // Spawn Natural Species Rival Snakes (Rattlesnake, Cobra, Boa, Mamba)
    const aiColors = [0x9c6644, 0x6b705c, 0xa44a3f, 0x3d405b, 0x7f5539, 0x588157, 0xbc6c25, 0x4a4e69, 0x8d5b4c, 0x6d597a];
    const aiCount = this.currentConfig.aiSnakes || 3;
    for (let i = 0; i < aiCount; i++) {
      const pos = this._randomSafePos(320);
      const aiLen = 7 + Math.min(5, this.currentConfig.index);
      const aiSpd = this.currentConfig.aiSpeed || 5.5;
      const ai = new AISnake3D(pos.x, 10, pos.z, aiLen, aiSpd, aiColors[i % aiColors.length]);
      ai.addToScene(this.scene);
      this.aiSnakes.push(ai);
    }

    // Reset OrbitControls target to player and gently zoom from overview to comfortable wide play view
    if (this.controls) {
      this.controls.target.set(0, 10, 0);
    }
    if (window.gsap) {
      window.gsap.killTweensOf(this.camera.position);
      this.camera.position.set(0, 960, 1040);
      window.gsap.to(this.camera.position, {
        x: 0,
        y: 620,
        z: 680,
        duration: 1.2,
        ease: 'power2.out',
      });
    } else {
      this.camera.position.set(0, 620, 680);
    }
  }

  _randomSafePos(minDistFromCenter = 60) {
    for (let tries = 0; tries < 25; tries++) {
      const x = (Math.random() - 0.5) * (ARENA_HALF * 1.7);
      const z = (Math.random() - 0.5) * (ARENA_HALF * 1.7);
      if (Math.hypot(x, z) > minDistFromCenter) {
        return new THREE.Vector3(x, 10, z);
      }
    }
    return new THREE.Vector3(90, 10, 90);
  }

  _spawnOrb(type = 'plasma') {
    const pos = this._randomSafePos(40);
    const orb = new Food3D(pos.x, 10, pos.z, type);
    this.scene.add(orb.createMesh());
    this.foods.push(orb);
  }

  _spawnBurst(pos, colorHex, count = 18) {
    if (!this.simParams.effectsEnabled) return;
    for (let i = 0; i < count; i++) {
      const p = new Particle3D(pos.x, pos.y, pos.z, colorHex, 4.5, 34);
      this.scene.add(p.createMesh());
      this.particles.push(p);
    }
  }

  _growSnake() {
    const tail = this.segments[this.segments.length - 1];
    const idx = this.segments.length;
    const palette = [0x2d7a3e, 0x358848, 0x286e37, 0x3e9652];
    const radius = Math.max(6.5, 11.5 - idx * 0.35);
    const seg = new SnakeSegment3D(tail.pos.x, 10, tail.pos.z, idx, radius, palette[idx % palette.length]);
    seg.maxSpeed = this.baseSpeed;
    seg.maxForce = this.maxForce;
    this.scene.add(seg.createMesh());
    seg.initDebugVisuals(this.scene);
    this.segments.push(seg);
  }

  stopToMenu() {
    this._spawnShowcaseDemo();
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const elapsed = this.clock.getElapsedTime();

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const alive = this.particles[i].step();
      if (!alive) {
        this.scene.remove(this.particles[i].mesh);
        this.particles.splice(i, 1);
      }
    }

    // Animate water pond ripples, ambient butterflies, orbs and rocks
    if (this.waterTex) {
      this.waterTex.offset.x = (elapsed * 0.015) % 1;
      this.waterTex.offset.y = (elapsed * 0.01) % 1;
    }
    for (let i = 0; i < this.butterflies.length; i++) {
      this.butterflies[i].behave(ARENA_HALF, elapsed, this.butterflies, this.simParams);
    }
    this.foods.forEach(f => f.animateOrb(elapsed));
    this.obstacles.forEach(o => o.animateMine(elapsed));

    if (!this.isPlaying) {
      // Smooth wide orbital camera for Main Menu / Level Select
      const angle = elapsed * 0.12;
      this.camera.position.set(Math.cos(angle) * 680, 360, Math.sin(angle) * 680);
      this.camera.lookAt(0, 0, 0);
      this.drones.forEach(d => d.behave({ pos: new THREE.Vector3(), vel: new THREE.Vector3() }, this.obstacles, ARENA_HALF, elapsed, this.drones, this.patrolPath, this.simParams));
      this.aiSnakes.forEach(ai => ai.behave(this.foods, this.obstacles, ARENA_HALF, this.aiSnakes, this.simParams));
      this.composer.render();
      return;
    }

    if (this.isPaused) {
      if (this.controls) this.controls.update();
      this.composer.render();
      return;
    }

    if (this.inputMode === 'keyboard' && this.segments[0]) {
      const head = this.segments[0];
      // Camera-relative horizontal directions for intuitive 3D keyboard steering
      this.camera.getWorldDirection(this._camFwd);
      this._camFwd.y = 0;
      if (this._camFwd.lengthSq() < 0.0001) this._camFwd.set(0, 0, -1);
      this._camFwd.normalize();
      this._camRight.crossVectors(this._camFwd, this._worldUp).normalize();

      this._kbDir.set(0, 0, 0);
      if (this.keys.has('ArrowUp')) this._kbDir.add(this._camFwd);
      if (this.keys.has('ArrowDown')) this._kbDir.sub(this._camFwd);
      if (this.keys.has('ArrowRight')) this._kbDir.add(this._camRight);
      if (this.keys.has('ArrowLeft')) this._kbDir.sub(this._camRight);

      if (this._kbDir.lengthSq() > 0.001) {
        this._kbDir.normalize();
      } else if (head.vel.lengthSq() > 0.01) {
        // Keep gliding straight ahead when keys are released
        this._kbDir.copy(head.vel).normalize();
      } else {
        this._kbDir.copy(this._camFwd);
      }

      this.targetWorldPos.set(
        head.pos.x + this._kbDir.x * 220,
        10,
        head.pos.z + this._kbDir.z * 220
      );
      if (this.cursorRing) {
        this.cursorRing.position.set(this.targetWorldPos.x, 0.6, this.targetWorldPos.z);
        this.cursorRing.rotation.z = elapsed * 2;
      }
    } else {
      // Raycast mouse onto arena plane
      this.raycaster.setFromCamera(this.mouseNDC, this.camera);
      const hitPoint = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.groundPlane, hitPoint)) {
        this.targetWorldPos.set(hitPoint.x, 10, hitPoint.z);
        if (this.cursorRing) {
          this.cursorRing.position.set(hitPoint.x, 0.6, hitPoint.z);
          this.cursorRing.rotation.z = elapsed * 2;
        }
      }
    }

    // Turbo stamina logic (faster recharge during high combo / frenzy)
    const boostingNow = this.isBoosting && this.stamina > 2;
    if (boostingNow) {
      this.stamina = Math.max(0, this.stamina - 0.8);
    } else {
      this.stamina = Math.min(100, this.stamina + (this.frenzyActive ? 0.85 : 0.45));
    }
    if (this.callbacks.onStamina) this.callbacks.onStamina(this.stamina);

    const activeSpeed = (boostingNow ? this.baseSpeed * 1.6 : this.baseSpeed) * this.simParams.globalSpeedScale;
    const head = this.segments[0];

    if (head) {
      const prevHeadPos = head.pos.clone();

      // Real Snake (Slither-style): continuously glides forward and steers toward cursor/keyboard
      head.maxSpeed = activeSpeed;
      const seekForce = head.seek(this.targetWorldPos).multiplyScalar(this.simParams.wSeek);
      // Continuous obstacle look-ahead detection for debug telemetry
      const avoidForce = head.avoidObstacles(this.obstacles, this.simParams.obstacleDetectionDist).multiplyScalar(this.simParams.wAvoid);
      head.debugData.individualForces.primary.copy(seekForce);
      head.debugData.individualForces.avoid.copy(avoidForce);
      head.debugData.activeBehavior = head.debugData.obstaclesDetected > 0 ? 'Seek + Avoid' : 'Seek';

      let perceivedCount = 0;
      for (let i = 0; i < this.aiSnakes.length; i++) {
        if (head._isPerceived(this.aiSnakes[i], this.simParams.perceptionRadius) > 0) perceivedCount++;
      }
      for (let i = 0; i < this.drones.length; i++) {
        if (head._isPerceived(this.drones[i], this.simParams.perceptionRadius) > 0) perceivedCount++;
      }
      head.debugData.neighborsDetected = perceivedCount;

      head.applyForce(seekForce);
      head.update();
      head.pos.y = 10;
      head.updateVisuals(boostingNow);

      // Fatal collision: touching scene boundaries
      if (
        Math.abs(head.pos.x) >= ARENA_HALF - head.r ||
        Math.abs(head.pos.z) >= ARENA_HALF - head.r
      ) {
        this._triggerFatalHit(head.pos);
        this.composer.render();
        return;
      }

      // Following segments arrive at predecessor with anatomical spine constraint
      for (let i = 1; i < this.segments.length; i++) {
        const seg = this.segments[i];
        const prev = this.segments[i - 1];
        seg.maxSpeed = activeSpeed * 1.18;
        seg.maxForce = Math.max(this.maxForce, activeSpeed * 0.25);
        const followForce = seg.arrive(prev.pos, 12, 24).multiplyScalar(this.simParams.wArrive);
        seg.applyForce(followForce);
        seg.update();

        // Prevent spaghetti stretching at high speed while preserving smooth Reynolds arrive()
        const dx = seg.pos.x - prev.pos.x;
        const dz = seg.pos.z - prev.pos.z;
        const distSq = dx * dx + dz * dz;
        const maxSegDist = 17;
        if (distSq > maxSegDist * maxSegDist) {
          const inv = maxSegDist / Math.sqrt(distSq);
          seg.pos.x = prev.pos.x + dx * inv;
          seg.pos.z = prev.pos.z + dz * inv;
        }

        seg.pos.y = 10;
        seg.updateVisuals(boostingNow);
      }
      if (this.playerBodyMesh) this.playerBodyMesh.update(this.segments);

      // Turbo speed wake / golden trail particles
      if (boostingNow && this.simParams.effectsEnabled && this._debugFrame % 3 === 0) {
        const tail = this.segments[this.segments.length - 1];
        if (tail) {
          const p = new Particle3D(tail.pos.x, 6, tail.pos.z, 0xf1c40f, 1.8, 18);
          this.scene.add(p.createMesh());
          this.particles.push(p);
        }
      }

      // Magnet pull & orb collection
      if (this.magnetTimer > 0) {
        this.magnetTimer--;
        if (this.callbacks.onMagnetTick && this._debugFrame % 10 === 0) {
          this.callbacks.onMagnetTick(Math.ceil(this.magnetTimer / 60));
        }
        if (this.magnetTimer === 0 && this.callbacks.onMagnetTick) {
          this.callbacks.onMagnetTick(0);
        }
      }
      const magnetRadius = this.magnetTimer > 0 ? 220 : 54;

      // Edge danger warning
      const edgeDist = ARENA_HALF - Math.max(Math.abs(head.pos.x), Math.abs(head.pos.z));
      if (this.callbacks.onEdgeDanger) {
        this.callbacks.onEdgeDanger(edgeDist < 130);
      }

      for (let i = this.foods.length - 1; i >= 0; i--) {
        const f = this.foods[i];
        const dist = head.pos.distanceTo(f.pos);
        if (dist < magnetRadius) {
          const pullSpeed = this.magnetTimer > 0 ? 6.2 : 3.4;
          const pull = new THREE.Vector3().subVectors(head.pos, f.pos).normalize().multiplyScalar(pullSpeed);
          f.pos.add(pull);
        }
        if (dist < head.r + f.r + 5) {
          this._spawnBurst(f.pos, f.colorHex, 20);
          this.scene.remove(f.mesh);
          this.foods.splice(i, 1);

          // Digestion wave
          this.segments.forEach((s, idx) => setTimeout(() => s.triggerDigestion(), idx * 35));
          this._growSnake();
          if (f.type === 'super') this._growSnake();
          if (f.type === 'magnet') {
            this.magnetTimer = 540;
            if (this.callbacks.onMagnetTick) this.callbacks.onMagnetTick(9);
          }

          // Respawn next orb
          const r = Math.random();
          const nextType = r < 0.14 ? 'shield' : r < 0.28 ? 'magnet' : r < 0.48 ? 'super' : 'plasma';
          this._spawnOrb(nextType);

          if (this.callbacks.onOrbCollected) this.callbacks.onOrbCollected(f);
        }
      }

      // Invulnerability blink
      if (this.invulnTimer > 0) {
        this.invulnTimer--;
        const vis = Math.floor(this.invulnTimer / 4) % 2 === 0;
        this.segments.forEach(s => { if (s.mesh) s.mesh.visible = vis; });
        if (this.playerBodyMesh) this.playerBodyMesh.mesh.visible = vis;
      } else {
        this.segments.forEach(s => { if (s.mesh) s.mesh.visible = true; });
        if (this.playerBodyMesh) this.playerBodyMesh.mesh.visible = true;
      }

      // Mine collisions
      if (this.invulnTimer === 0) {
        for (let i = 0; i < this.obstacles.length; i++) {
          const obs = this.obstacles[i];
          if (head.pos.distanceTo(obs.pos) < head.r + obs.r) {
            this._triggerHit(obs.pos);
            break;
          }
        }
      }

      // AI Rival Snakes: eat orbs, grow, die if they hit player's body, and fatal if player hits them
      this.simParams._drones = this.drones;
      for (let i = this.aiSnakes.length - 1; i >= 0; i--) {
        const ai = this.aiSnakes[i];
        ai.behave(this.foods, this.obstacles, ARENA_HALF, this.aiSnakes, this.simParams);

        const aiHead = ai.segments[0];
        if (aiHead) {
          // AI eats orbs
          for (let j = this.foods.length - 1; j >= 0; j--) {
            const f = this.foods[j];
            if (aiHead.pos.distanceTo(f.pos) < aiHead.r + f.r + 4) {
              this.scene.remove(f.mesh);
              this.foods.splice(j, 1);
              ai.fitness += 100;
              ai.grow(this.scene);
              this._spawnOrb('plasma');
              break;
            }
          }

          // Slither-style elimination: if AI head hits player's body (segments 1+), AI explodes into loot orbs!
          let hitPlayerBody = false;
          for (let s = 1; s < this.segments.length; s++) {
            const pSeg = this.segments[s];
            if (aiHead.pos.distanceTo(pSeg.pos) < aiHead.r + pSeg.r) {
              hitPlayerBody = true;
              break;
            }
          }
          if (hitPlayerBody) {
            this.screenShake = Math.max(this.screenShake, 8);
            this._spawnBurst(aiHead.pos, 0xf1c40f, 35);
            // Drop golden loot orbs along the AI snake's body
            for (let k = 0; k < ai.segments.length; k += 2) {
              const drop = new Food3D(ai.segments[k].pos.x, 10, ai.segments[k].pos.z, 'super');
              this.scene.add(drop.createMesh());
              this.foods.push(drop);
            }
            ai.removeFromScene(this.scene);
            this.aiSnakes.splice(i, 1);
            // Genetic Algorithm: evolve next rival from the fittest surviving AI snake
            let bestBrain = null;
            let bestFit = -1;
            this.aiSnakes.forEach((other) => {
              if (other.fitness > bestFit) {
                bestFit = other.fitness;
                bestBrain = other.brain;
              }
            });
            const childBrain = bestBrain ? bestBrain.clone() : null;
            if (childBrain) childBrain.mutate(0.15);

            const rPos = this._randomSafePos(450);
            const newAi = new AISnake3D(rPos.x, 10, rPos.z, 8, 6.0, ai.colorHex, childBrain);
            newAi.addToScene(this.scene);
            this.aiSnakes.push(newAi);

            if (this.callbacks.onElimination) this.callbacks.onElimination();
            continue;
          }
        }

        if (ai.checkHeadCollision(head)) {
          this._triggerFatalHit(head.pos);
          this.composer.render();
          return;
        }
      }

      // Drone AI + collisions
      for (let i = 0; i < this.drones.length; i++) {
        const drone = this.drones[i];
        drone.behave(head, this.obstacles, ARENA_HALF, elapsed, this.drones, this.patrolPath, this.simParams);
        if (this.invulnTimer === 0 && head.pos.distanceTo(drone.pos) < head.r + drone.r) {
          this._triggerHit(drone.pos);
        }
      }

      // Full 360° user-controlled OrbitControls (strictly above ground)
      if (this.controls) {
        if (this.followCam) {
          this._camDelta.subVectors(head.pos, prevHeadPos);
          this.controls.target.add(this._camDelta);
          this.camera.position.add(this._camDelta);
        }
        this.controls.update();
        if (this.camera.position.y < 24) this.camera.position.y = 24;
      }
      if (this.screenShake > 0.1) {
        this.camera.position.x += (Math.random() - 0.5) * this.screenShake;
        this.camera.position.y += (Math.random() - 0.5) * this.screenShake;
        this.screenShake *= 0.88;
      }

      this._debugFrame++;
      if (Vehicle3D.debug && this.callbacks.onDebugTelemetry && this._debugFrame % 2 === 0) {
        this.callbacks.onDebugTelemetry({
          speed: head.vel.length(),
          maxSpeed: head.maxSpeed,
          acc: head._lastAcc.length(),
          force: head._lastForce.length(),
          maxForce: head.maxForce,
          behavior: head.debugData.activeBehavior,
          neighbors: head.debugData.neighborsDetected,
          obstacles: head.debugData.obstaclesDetected,
          targetDist: head.debugData.targetDist,
          slowingRadius: this.slowingRadius,
          x: head.pos.x,
          z: head.pos.z,
          aiCount: this.aiSnakes.length,
          droneCount: this.drones.length,
          rockCount: this.obstacles.length,
          fPrimary: head.debugData.individualForces.primary.length(),
          fAvoid: head.debugData.individualForces.avoid.length(),
        });
      }
    }

    this.composer.render();
  }

  _triggerHit(pos) {
    this.invulnTimer = 90;
    this.screenShake = 14;
    this._spawnBurst(pos, 0xc92a2a, 28);
    if (this.callbacks.onHit) this.callbacks.onHit();
  }

  _triggerFatalHit(pos) {
    this.screenShake = 24;
    this._spawnBurst(pos, 0xc92a2a, 45);
    if (this.callbacks.onFatalHit) this.callbacks.onFatalHit();
  }
}

export default CyberSnake3DEngine;
