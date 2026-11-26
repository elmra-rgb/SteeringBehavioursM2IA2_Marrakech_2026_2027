// ui/levelSelect.js – shows level selection after start button

import { gsap } from "gsap";
import { loadLevel } from "./levels.js";
import { startGame } from "../main.js";

export function showLevelSelect() {
  // Create overlay for level selection
  const overlay = document.createElement("div");
  overlay.id = "level-select-overlay";
  overlay.style.position = "fixed";
  overlay.style.top = "0";
  overlay.style.left = "0";
  overlay.style.width = "100vw";
  overlay.style.height = "100vh";
  overlay.style.display = "flex";
  overlay.style.flexDirection = "column";
  overlay.style.alignItems = "center";
  overlay.style.justifyContent = "center";
  overlay.style.background = "rgba(10,10,10,0.95)";
  overlay.style.zIndex = "200";

  overlay.innerHTML = `
    <h2 style="color:#fff; margin-bottom:1rem;">Choisissez un Niveau</h2>
    <div style="display:flex; gap:1rem;">
      <button class="lvl-btn" data-level="easy" style="padding:0.8rem 1.2rem; font-size:1.2rem;">Facile</button>
      <button class="lvl-btn" data-level="normal" style="padding:0.8rem 1.2rem; font-size:1.2rem;">Normal</button>
      <button class="lvl-btn" data-level="hard" style="padding:0.8rem 1.2rem; font-size:1.2rem;">Difficile</button>
    </div>
  `;
  document.body.appendChild(overlay);

  // Fade‑in the overlay
  gsap.fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.8, ease: "power2.out" });

  // Attach click listeners
  overlay.querySelectorAll('.lvl-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const level = btn.dataset.level;
      // Fade‑out the overlay then load level and start the game
      gsap.to(overlay, { opacity: 0, duration: 0.5, ease: "power2.in" }).then(() => {
        overlay.remove();
        loadLevel(level);
        // Small delay before starting to let level assets settle
        setTimeout(() => {
          startGame();
        }, 200);
      });
    });
  });
}

export default { showLevelSelect };
