// ui/levels.js – defines preset level configurations and a loader for the 3‑D game

import { Vehicle3D } from "../Vehicle3D.js";
import { Obstacle3D } from "../Obstacle3D.js";
import { Food3D } from "../Food3D.js";
import { Target3D } from "../Target3D.js";
import { scene, obstacles, foods, targets, vehicles } from "../main.js";

// Helper to clear current entities from the scene and arrays
function clearCurrent() {
  obstacles.forEach(o => scene.remove(o.mesh));
  foods.forEach(f => scene.remove(f.mesh));
  targets.forEach(t => scene.remove(t.mesh));
  vehicles.forEach(v => {
    if (v.mesh) scene.remove(v.mesh);
  });
  obstacles.length = 0;
  foods.length = 0;
  targets.length = 0;
  vehicles.length = 0;
}

// Preset level definitions – each returns arrays of instantiated objects
const levels = {
  easy: () => {
    // Sparse obstacles, few foods, two targets
    const obs = [new Obstacle3D(-30, 0, -30, 12), new Obstacle3D(20, 0, 5, 10)];
    const fds = [new Food3D(0, 0, -20, 8, 100), new Food3D(12, 0, 8, 9, 150)];
    const tgs = [new Target3D(30, 0, 30, 14), new Target3D(-20, 0, 25, 14)];
    return { obs, fds, tgs };
  },
  normal: () => {
    // Moderate density
    const obs = [];
    for (let i = 0; i < 5; i++) {
      obs.push(new Obstacle3D((Math.random() - 0.5) * 80, 0, (Math.random() - 0.5) * 80, 12));
    }
    const fds = [];
    for (let i = 0; i < 8; i++) {
      fds.push(new Food3D((Math.random() - 0.5) * 70, 0, (Math.random() - 0.5) * 70, 9, 100));
    }
    const tgs = [];
    for (let i = 0; i < 4; i++) {
      tgs.push(new Target3D((Math.random() - 0.5) * 60, 0, (Math.random() - 0.5) * 60, 14));
    }
    return { obs, fds, tgs };
  },
  hard: () => {
    // Dense obstacles and many targets
    const obs = [];
    for (let i = 0; i < 10; i++) {
      obs.push(new Obstacle3D((Math.random() - 0.5) * 100, 0, (Math.random() - 0.5) * 100, 14));
    }
    const fds = [];
    for (let i = 0; i < 12; i++) {
      fds.push(new Food3D((Math.random() - 0.5) * 80, 0, (Math.random() - 0.5) * 80, 8, 150));
    }
    const tgs = [];
    for (let i = 0; i < 6; i++) {
      tgs.push(new Target3D((Math.random() - 0.5) * 70, 0, (Math.random() - 0.5) * 70, 14));
    }
    return { obs, fds, tgs };
  }
};

// Public loader – call with a level key ("easy", "normal", "hard")
export function loadLevel(levelKey) {
  if (!levels[levelKey]) {
    console.warn(`Level "${levelKey}" not defined – falling back to "easy"`);
    levelKey = "easy";
  }
  clearCurrent();
  const { obs, fds, tgs } = levels[levelKey]();
  obs.forEach(o => {
    obstacles.push(o);
    scene.add(o.createMesh());
  });
  fds.forEach(f => {
    foods.push(f);
    scene.add(f.createMesh());
  });
  tgs.forEach(t => {
    targets.push(t);
    scene.add(t.createMesh());
  });
  // Add a simple player vehicle (you can customize per level if needed)
  const player = new Vehicle3D(0, 0, 0);
  player.maxSpeed = 8;
  player.maxForce = 0.35;
  player.createMesh = function() {
    const geo = new THREE.SphereGeometry(this.r, 16, 16);
    const mat = new THREE.MeshStandardMaterial({ color: 0x0066ff });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.copy(this.pos);
    return this.mesh;
  };
  scene.add(player.createMesh());
  vehicles.push(player);
}

// Expose a global helper for quick testing from console/UI
if (typeof window !== "undefined") {
  window.loadLevel = loadLevel;
}
