// ui/hud.js – updates HUD elements and debug toggle for the 3‑D game

import { vehicles } from "../main.js";
import { Vehicle3D } from "../Vehicle3D.js";

// Simple game state placeholders (you can replace with real logic later)
let score = 0;
let combo = 1;
let shields = 3; // number of shields left
let orbsCollected = 0;
let stamina = 1.0; // 0‑1 range

function updateHUD() {
  const scoreEl = document.getElementById("hud-score");
  const comboEl = document.getElementById("hud-combo");
  const shieldsEl = document.getElementById("hud-shields");
  const orbsEl = document.getElementById("hud-orbs");
  const staminaBar = document.getElementById("hud-stamina-bar");

  if (scoreEl) scoreEl.textContent = score;
  if (comboEl) comboEl.textContent = `x${combo}`;
  if (shieldsEl) shieldsEl.textContent = "⬢ ".repeat(shields) + "⬡".repeat(4 - shields);
  if (orbsEl) orbsEl.textContent = `${orbsCollected} / 16`;
  if (staminaBar) staminaBar.style.width = `${stamina * 100}%`;
}

// Hook into the main animation loop – we expose a function that the game can call
export function onGameTick() {
  // Example: increase score when player reaches a target (placeholder logic)
  if (vehicles.length > 0 && targets && targets.length > 0) {
    const player = vehicles[0];
    const target = targets[0];
    const dist = player.pos.distanceTo(target.pos);
    if (dist < player.r + target.r) {
      score += 100 * combo;
      combo = Math.min(combo + 1, 5);
      // remove reached target (simple demo)
      const idx = targets.indexOf(target);
      if (idx !== -1) {
        scene.remove(target.mesh);
        targets.splice(idx, 1);
      }
    } else {
      combo = 1;
    }
  }
  updateHUD();
}

// Debug toggle – sync UI checkbox with Vehicle3D.debug
const debugCheckbox = document.getElementById("toggle-debug");
if (debugCheckbox) {
  debugCheckbox.addEventListener("change", (e) => {
    Vehicle3D.debug = e.target.checked;
  });
}

// Export for potential external use
export { updateHUD };
