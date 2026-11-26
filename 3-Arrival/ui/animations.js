// ui/animations.js – camera fly‑in, starfield background, and basic UI fades

import { gsap } from "gsap";
import * as THREE from "three";

/**
 * Animate the camera from a distant start point to its target position.
 * @param {THREE.PerspectiveCamera} camera – the game camera
 */
export function flyInCamera(camera) {
  // Store original target position
  const targetPos = camera.position.clone();
  // Start far away
  camera.position.set(targetPos.x, targetPos.y + 30, targetPos.z + 60);
  // Look at origin initially
  camera.lookAt(0, 0, 0);
  // Animate to the desired position
  gsap.to(camera.position, {
    x: targetPos.x,
    y: targetPos.y,
    z: targetPos.z,
    duration: 2.5,
    ease: "power3.out",
    onUpdate: () => {
      camera.lookAt(0, 0, 0);
    }
  });
}

/**
 * Add a simple starfield using THREE.Points for a space ambience.
 * @param {THREE.Scene} scene – the Three.js scene to populate
 */
export function initStarfield(scene) {
  const starCount = 500;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 400; // x
    positions[i * 3 + 1] = (Math.random() - 0.5) * 400; // y
    positions[i * 3 + 2] = (Math.random() - 0.5) * 400; // z
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color: 0xffffff, size: 0.8 });
  const stars = new THREE.Points(geometry, material);
  scene.add(stars);
}

/**
 * Fade‑in the top‑deck HUD (expects an element with id "unified-top-bar").
 */
export function fadeInHUD() {
  const hud = document.getElementById('unified-top-bar');
  if (hud) {
    gsap.fromTo(hud, { opacity: 0 }, { opacity: 1, duration: 1.0, ease: 'power2.out' });
  }
}

export default { flyInCamera, initStarfield, fadeInHUD };
