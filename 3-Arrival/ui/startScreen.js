// ui/startScreen.js – Handles the start overlay and launches the 3‑D game

import { gsap } from "gsap";
import { startGame } from "../main.js";
import { loadLevel } from "../ui/levels.js";

// Create overlay element
const overlay = document.createElement("div");
overlay.id = "start-overlay";
overlay.style.position = "fixed";
overlay.style.top = "0";
overlay.style.left = "0";
overlay.style.width = "100vw";
overlay.style.height = "100vh";
overlay.style.display = "flex";
overlay.style.alignItems = "center";
overlay.style.justifyContent = "center";
overlay.style.background = "rgba(10,10,10,0.92)";
overlay.style.zIndex = "200";

overlay.innerHTML = `
  <button id="btn-start-game" style="
    font-size: 2rem;
    padding: 1rem 2rem;
    background: #0066ff;
    color: #fff;
    border: none;
    border-radius: 8px;
    cursor: pointer;
    box-shadow: 0 0 15px rgba(0,102,255,0.6);
  ">▶ DÉMARRER LE JEU</button>
`;

document.body.appendChild(overlay);

// Fade‑in animation for the overlay
gsap.fromTo(
  "#start-overlay",
  { opacity: 0 },
  { opacity: 1, duration: 1.2, ease: "power2.out" }
);

// Click handler – dynamically import the Three.js game and start it
document.getElementById("btn-start-game").addEventListener("click", async () => {
  // Fade‑out overlay
  await gsap.to("#start-overlay", { opacity: 0, duration: 0.8, ease: "power2.in" }).promise();
  overlay.remove();
  // Import main module and launch
  const game = await import("./main.js");
  if (game && typeof game.startGame === "function") {
    game.startGame();
  }
});
