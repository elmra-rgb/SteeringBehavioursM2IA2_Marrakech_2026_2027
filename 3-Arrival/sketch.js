// ====================================================================
// sketch.js — 3-Arrival : CYBER SNAKE ARCADE & REYNOLDS STEERING SUITE
// Modes de Pilotage Dynamiques :
// - Touche "s" : Mode SNAKE (avec évitement d'obstacles)
// - Touche "n" : Mode NORMAL (suivre la souris avec évitement d'obstacles)
// - Touche "l" : Mode LEADER FOLLOWING (Transparent 47 : point arrière,
//                dégagement en cas de demi-tour, séparation, évitement d'obstacles)
// - Touche "e" : ENNEMI BOSS (véhicules stoppent et tirent des missiles
//                qui seek l'ennemi et évitent les obstacles)
// ====================================================================

// ---- Configuration des Niveaux de Difficulté -----------------------
const DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: 'FACILE',
    sublabel: 'Détente // Sans aucun drone de détection',
    drones: 0,
    mines: 2,
    speed: 7.0,
    boostSpeed: 12.5,
    shields: 4,
    targetOrbs: 12,
    scoreMultiplier: 1.0,
    themeColor: '#00ffcc',
    arenaStroke: [0, 255, 204]
  },
  normal: {
    id: 'normal',
    label: 'NORMAL',
    sublabel: 'Équilibré // 2 drones sentinelles',
    drones: 2,
    mines: 5,
    speed: 8.5,
    boostSpeed: 14.5,
    shields: 3,
    targetOrbs: 16,
    scoreMultiplier: 1.3,
    themeColor: '#ffbb00',
    arenaStroke: [255, 187, 0]
  },
  hard: {
    id: 'hard',
    label: 'DIFFICILE',
    sublabel: 'Intense // 4 drones rapides & 8 mines',
    drones: 4,
    mines: 8,
    speed: 10.0,
    boostSpeed: 17.0,
    shields: 2,
    targetOrbs: 20,
    scoreMultiplier: 2.0,
    themeColor: '#ff0055',
    arenaStroke: [255, 0, 85]
  }
};

// ---- Variables Globales du Jeu -------------------------------------
let font;
let currentMode = 'game'; // 'game', 'duo', 'snake_demo', 'formation', 'text', 'grid'
let gameState = 'PLAYING'; // 'PLAYING', 'GAME_OVER', 'VICTORY', 'PAUSED'
let currentDifficulty = 'normal'; // 'easy', 'normal', 'hard'

// Mode de formation dynamique : 'snake' (touche S), 'normal' (touche N), 'leader' (touche L)
let fleetBehavior = 'snake'; // 'snake', 'normal', 'leader'

// Combat & Boss (touche E)
let currentBoss = null;
let missiles = [];
let fireCooldown = 0;

// Entités du jeu Snake
let snakeSegments = [];
let foods = [];
let obstacles = [];
let enemyDrones = [];
let explosionParticles = [];
let boostSparks = [];
let textParticles = [];

// Statistiques & Progression
let score = 0;
let highScore = 0;
let combo = 1;
let comboTimer = 0;
let shields = 3;
let maxShields = 4;
let orbsCollected = 0;
let invulnerableTimer = 0;
let screenShake = 0;
let screenFlash = 0;

// Système de Boost Turbo & Endurance
let stamina = 100;
let maxStamina = 100;
let isBoosting = false;
let magnetBoostTimer = 0;

// Cible souris
let mouseTarget;

// Variables pour les modes pédagogiques de démonstration
let vehicles = [];
let targets = [];
let leaderVehicle = null;
let formationEscorts = [];
let formationTargets = [];
let gridState = {
  allArrived: false,
  timerStarted: false,
  dispersed: false,
  countdown: 0,
  timerEndTime: 0,
  tolerance: 9
};

// Éléments d'arrière-plan optimisés
let stars = [];
let cosmicDust = [];

// Configuration générale
let CONFIG = {
  d: 32,
  slowingRadius: 110,
  soundEnabled: true,
  targetDisplay: 'normal',
  currentText: 'M2 IA2'
};

// Synthétiseur Audio Web Audio API
let audioCtx = null;

// ====================================================================
// P5.JS PRELOAD & SETUP
// ====================================================================

function preload() {
  font = loadFont('./assets/inconsolata.otf');
}

function setup() {
  const canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent(document.body);
  colorMode(RGB, 255);

  highScore = parseInt(localStorage.getItem('cybersnake_highscore') || '0', 10);
  mouseTarget = new Target(width / 2, height / 2, 16);

  initCosmicBackground();
  setupUIEventListeners();
  setMode('game');
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  initCosmicBackground();
  if (gameState === 'PLAYING') {
    resetCurrentMode();
  }
}

// ====================================================================
// GESTIONNAIRE DE COMPORTEMENTS (SNAKE, NORMAL, LEADER)
// ====================================================================

function setFleetBehavior(newBehavior) {
  fleetBehavior = newBehavior;

  // Mise à jour visuelle des boutons de formation
  document.querySelectorAll('.form-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.form === newBehavior);
  });

  const banner = document.getElementById('behavior-banner');
  if (banner) {
    const titles = {
      snake: 'MODE SNAKE [S] // SUIVI EN ANNEAUX CONTINUS',
      normal: 'MODE NORMAL [N] // FLOTTE ESSAIM SÉPARÉE',
      leader: 'MODE LEADER [L] // TRANSPARENT 47 DE REYNOLDS'
    };
    banner.textContent = titles[newBehavior] || newBehavior;
  }

  playGameSound('switch');
}

// ====================================================================
// SÉLECTION DE LA DIFFICULTÉ PAR L'UTILISATEUR
// ====================================================================

function setDifficulty(diffKey) {
  if (!DIFFICULTIES[diffKey]) return;
  currentDifficulty = diffKey;

  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.diff === diffKey);
  });

  if (currentMode === 'game') {
    startNewSnakeGame();
  }
}

// ====================================================================
// GESTIONNAIRE DE MODES & CYCLES DE VIE
// ====================================================================

function setMode(newMode) {
  currentMode = newMode;
  vehicles = [];
  targets = [];
  formationEscorts = [];
  formationTargets = [];
  leaderVehicle = null;
  textParticles = [];
  explosionParticles = [];
  boostSparks = [];
  missiles = [];
  // Réinitialisation de l'orientation forcée des vaisseaux
  for (let seg of snakeSegments) {
    seg.facingAngle = undefined;
  }

  currentBoss = null;

  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === newMode);
  });

  const arcadeHud = document.getElementById('unified-top-bar');
  if (arcadeHud) {
    arcadeHud.style.display = (newMode === 'game') ? 'flex' : 'none';
  }

  if (newMode === 'game') {
    startNewSnakeGame();
  } else {
    gameState = 'PLAYING';
    switch (newMode) {
      case 'duo': initModeDuo(); break;
      case 'snake_demo': initModeSnakeDemo(); break;
      case 'formation': initModeFormation(); break;
      case 'text': initModeText(CONFIG.currentText); break;
      case 'grid': initModeGrid(); break;
    }
  }
}

function resetCurrentMode() {
  setMode(currentMode);
}

// ====================================================================
// INITIALISATION DE LA PARTIE CYBER SNAKE
// ====================================================================

function startNewSnakeGame() {
  gameState = 'PLAYING';
  showRejouerOverlay(false); // Cacher le bouton HTML rejouer
  const diff = DIFFICULTIES[currentDifficulty];

  score = 0;
  combo = 1;
  comboTimer = 0;
  shields = diff.shields;
  maxShields = diff.shields;
  orbsCollected = 0;
  invulnerableTimer = 0;
  screenShake = 0;
  screenFlash = 0;
  stamina = maxStamina;
  isBoosting = false;
  magnetBoostTimer = 0;
  missiles = [];
  // Réinitialisation de l'orientation forcée des vaisseaux
  for (let seg of snakeSegments) {
    seg.facingAngle = undefined;
  }

  currentBoss = null;
  fireCooldown = 0;

  snakeSegments = [];
  foods = [];
  obstacles = [];
  enemyDrones = [];
  explosionParticles = [];
  boostSparks = [];
  textParticles = [];

  // Création du Serpent / Vaisseaux
  const startX = width * 0.45;
  const startY = height * 0.5;
  const initialLength = (currentDifficulty === 'easy') ? 7 : (currentDifficulty === 'normal' ? 9 : 11);

  for (let i = 0; i < initialLength; i++) {
    const isHead = (i === 0);
    const isTail = (i === initialLength - 1);
    const radius = isHead ? 23 : (isTail ? 12 : map(i, 1, initialLength, 19, 13));
    const inter = map(i, 0, initialLength, 0, 1);
    const col = lerpColor(color(diff.themeColor), color(170, 40, 255), inter);

    const seg = new SnakeVehicle(startX - i * CONFIG.d, startY, radius, isHead, isTail, col);
    seg.maxSpeed = isHead ? diff.speed : diff.speed * 1.6;
    seg.maxForce = isHead ? CONFIG.maxForce : CONFIG.maxForce * 2.2;
    snakeSegments.push(seg);
  }

  // Orbes Énergétiques
  spawnFoodOrb('super');
  spawnFoodOrb('shield');
  if (currentDifficulty !== 'hard') spawnFoodOrb('magnet');
  for (let i = 0; i < 5; i++) {
    spawnFoodOrb('plasma');
  }

  // Mines
  for (let i = 0; i < diff.mines; i++) {
    spawnObstacleMine();
  }

  // Drones de Détection (0 en FACILE)
  for (let i = 0; i < diff.drones; i++) {
    const drone = new EnemyDrone(random(120, width - 120), random(120, height - 120));
    if (currentDifficulty === 'hard') drone.maxSpeed *= 1.35;
    enemyDrones.push(drone);
  }

  updateGameHUD();
  playGameSound('start');
}

function spawnFoodOrb(type = 'plasma') {
  const margin = 80;
  let x, y, tooClose;
  let attempts = 0;

  do {
    x = random(margin, width - margin);
    y = random(margin, height - margin);
    tooClose = false;

    if (snakeSegments.length > 0) {
      if (dist(x, y, snakeSegments[0].pos.x, snakeSegments[0].pos.y) < 140) {
        tooClose = true;
      }
    }
    attempts++;
  } while (tooClose && attempts < 30);

  const value = (type === 'super') ? 300 : (type === 'plasma' ? 100 : 150);
  foods.push(new Food(x, y, value, type));
}

function spawnObstacleMine() {
  const margin = 100;
  let x, y, tooClose;
  let attempts = 0;

  do {
    x = random(margin, width - margin);
    y = random(margin, height - margin);
    tooClose = false;

    if (snakeSegments.length > 0) {
      if (dist(x, y, snakeSegments[0].pos.x, snakeSegments[0].pos.y) < 200) {
        tooClose = true;
      }
    }
    attempts++;
  } while (tooClose && attempts < 30);

  obstacles.push(new Obstacle(x, y, random(20, 26)));
}

// ====================================================================
// APPARITION DE L'ENNEMI BOSS (TOUCHE "E")
// ====================================================================

function spawnEnemyBoss() {
  if (currentBoss && !currentBoss.isDead) return;

  const spawnX = random(width * 0.25, width * 0.75);
  const spawnY = random(height * 0.25, height * 0.75);

  currentBoss = new EnemyBoss(spawnX, spawnY, 100);
  screenShake = 22;
  screenFlash = 80;
  createParticleBurst(spawnX, spawnY, '#ff0055', 60);
  playGameSound('boss_spawn');
}

// ====================================================================
// BOUCLE PRINCIPALE DRAW (60 FPS OPTIMISÉ)
// ====================================================================

function draw() {
  push();
  if (screenShake > 0) {
    translate(random(-screenShake, screenShake), random(-screenShake, screenShake));
    screenShake *= 0.88;
    if (screenShake < 0.4) screenShake = 0;
  }

  // 1. Fond spatial & Arène néon
  background(4, 7, 15);
  drawCosmicBackground();
  drawCyberArena();

  // 2. Flash d'écran d'impact
  if (screenFlash > 0) {
    fill(255, 0, 70, screenFlash);
    noStroke();
    rect(0, 0, width, height);
    screenFlash *= 0.85;
  }

  // 3. Cible souris
  mouseTarget.pos.set(mouseX, mouseY);
  mouseTarget.update();

  // 4. Déroulement du mode
  if (currentMode === 'game') {
    drawArcadeGame();
  } else {
    drawEducationalModes();
  }

  pop();

  updateHUDTelemetry();
}

// ====================================================================
// DÉROULEMENT DU JEU ARCADE : MODES S, N, L & COMBAT ENNEMI E
// ====================================================================

function drawArcadeGame() {
  updateExplosions();
  updateBoostSparks();
  updateMissiles();

  if (gameState === 'PLAYING') {
    updatePlayingState();
  } else if (gameState === 'GAME_OVER' || gameState === 'VICTORY') {
    updateTextPointsEndingState();
  } else if (gameState === 'PAUSED') {
    drawPauseOverlay();
  }

  updateGameHUD();
}

function updatePlayingState() {
  const head = snakeSegments[0];
  const diff = DIFFICULTIES[currentDifficulty];
  const isCombatActive = (currentBoss !== null && !currentBoss.isDead);

  // 1. Décomptes des timers
  if (invulnerableTimer > 0) invulnerableTimer--;
  if (comboTimer > 0) comboTimer--; else combo = 1;
  if (magnetBoostTimer > 0) magnetBoostTimer--;

  // 2. Boost Turbo (désactivé si en combat pour viser)
  const isInputBoost = !isCombatActive && (mouseIsPressed || keyIsDown(32) || keyIsDown(16));
  if (isInputBoost && stamina > 5) {
    isBoosting = true;
    stamina = max(0, stamina - 0.75);
    head.maxSpeed = diff.boostSpeed;
    emitTurboSparks();
  } else {
    isBoosting = false;
    stamina = min(maxStamina, stamina + 0.35);
    head.maxSpeed = diff.speed;
  }

  mouseTarget.show();

  // =========================================================================
  // GESTION DU COMBAT CONTRE L'ENNEMI BOSS (TOUCHE E)
  // "Les véhicules s'arrêtent tous et lui tirent dessus avec des missiles...
  // Dès que l'ennemi est mort, les véhicules repartent."
  // =========================================================================
  if (isCombatActive) {
    // A. Mise à jour et rendu du Boss
    currentBoss.updateBoss(width, height);
    currentBoss.show();

    // B. Tous les véhicules s'arrêtent et pivotent face à l'ennemi
    for (let seg of snakeSegments) {
      seg.vel.mult(0.88); // Freinage immédiat
      // Orientation face au boss
      const toBoss = p5.Vector.sub(currentBoss.pos, seg.pos);
      seg.facingAngle = toBoss.heading();
      seg.update();
      seg.show(false, false);
    }

    // C. Tir de missiles échelonné ("missiles qui sont aussi des véhicules")
    fireCooldown--;
    if (fireCooldown <= 0) {
      fireCooldown = 22; // Cadence de tir
      // Les 3 premiers vaisseaux tirent des missiles
      const shooters = min(3, snakeSegments.length);
      for (let i = 0; i < shooters; i++) {
        const seg = snakeSegments[i];
        const m = new Missile(seg.pos.x, seg.pos.y, currentBoss, obstacles);
        missiles.push(m);
      }
      playGameSound('missile_launch');
    }

    // D. Alerte visuelle de combat
    push();
    textAlign(CENTER, CENTER);
    fill(255, 0, 70, 220 + sin(frameCount * 0.1) * 35);
    textSize(14);
    text("⚠️ ENNEMI ENGAGÉ ! BARRAGE DE MISSILES EN COURS", width / 2, 85);
    pop();

    return; // En combat, le déplacement classique est suspendu
  }

  // =========================================================================
  // DÉPLACEMENT DES VÉHICULES SELON LE MODE CHOISI (S, N, L)
  // =========================================================================

  if (fleetBehavior === 'snake') {
    // -----------------------------------------------------------------------
    // MODE "S" : SNAKE (Tout en évitant toujours les obstacles)
    // -----------------------------------------------------------------------
    // Tête arrive sur la souris + évitement d'obstacles
    const steerHead = head.arrive(mouseTarget.pos, 0, CONFIG.slowingRadius);
    const avoidHead = head.avoidObstacles(obstacles).mult(2.4);
    head.applyForce(steerHead);
    head.applyForce(avoidHead);
    head.update();

    // Chaque anneau suit l'anneau précédent + évitement d'obstacles
    for (let i = 1; i < snakeSegments.length; i++) {
      const prev = snakeSegments[i - 1];
      const curr = snakeSegments[i];
      curr.maxSpeed = isBoosting ? diff.boostSpeed * 1.5 : diff.speed * 1.5;

      const steer = curr.arrive(prev.pos, CONFIG.d, CONFIG.slowingRadius);
      const avoid = curr.avoidObstacles(obstacles).mult(2.0);
      curr.applyForce(steer);
      curr.applyForce(avoid);
      curr.update();
    }

    // Liaison continue du corps du serpent
    for (let i = snakeSegments.length - 1; i > 0; i--) {
      SnakeVehicle.renderConnection(snakeSegments[i], snakeSegments[i - 1], snakeSegments[i].color, isBoosting);
    }

  } else if (fleetBehavior === 'normal') {
    // -----------------------------------------------------------------------
    // MODE "N" : NORMAL (Suivre la souris en évitant les obstacles + séparation)
    // -----------------------------------------------------------------------
    for (let i = 0; i < snakeSegments.length; i++) {
      const v = snakeSegments[i];
      v.maxSpeed = isBoosting ? diff.boostSpeed : diff.speed;

      const steer = v.arrive(mouseTarget.pos, 0, CONFIG.slowingRadius);
      const avoid = v.avoidObstacles(obstacles).mult(2.8);
      const sep = v.separation(snakeSegments).mult(1.6);

      v.applyForce(steer);
      v.applyForce(avoid);
      v.applyForce(sep);
      v.update();
    }

  } else if (fleetBehavior === 'leader') {
    // -----------------------------------------------------------------------
    // MODE "L" : LEADER FOLLOWING (Transparent 47 de Reynolds)
    // Le 1er vaisseau est le leader et suit la souris.
    // Les autres suivent le leader (point derrière lui, dégagement si demi-tour,
    // séparation entre suiveurs et tous évitent les obstacles).
    // -----------------------------------------------------------------------
    // 1. Leader (snakeSegments[0]) suit la souris + évite les obstacles
    const steerLeader = head.arrive(mouseTarget.pos, 0, CONFIG.slowingRadius);
    const avoidLeader = head.avoidObstacles(obstacles).mult(2.6);
    head.applyForce(steerLeader);
    head.applyForce(avoidLeader);
    head.update();

    // 2. Les suiveurs exécutent le Leader Following du transparent 47
    for (let i = 1; i < snakeSegments.length; i++) {
      const follower = snakeSegments[i];
      follower.maxSpeed = isBoosting ? diff.boostSpeed * 1.3 : diff.speed * 1.3;

      // Transparent 47 : Point d'offset derrière + fuite si dans le cône frontal + séparation
      const leaderForce = follower.leaderFollowing(head, snakeSegments, 75, 60, 50);
      // Tous évitent les obstacles
      const avoidForce = follower.avoidObstacles(obstacles).mult(2.6);

      follower.applyForce(leaderForce);
      follower.applyForce(avoidForce);
      follower.update();
    }

    // Lignes tactiques de formation
    push();
    stroke(0, 240, 255, 60);
    strokeWeight(1);
    drawingContext.setLineDash([4, 6]);
    for (let i = 1; i < snakeSegments.length; i++) {
      line(head.pos.x, head.pos.y, snakeSegments[i].pos.x, snakeSegments[i].pos.y);
    }
    drawingContext.setLineDash([]);
    pop();
  }

  // Vérification de nourriture et aspiration magnétique
  let isNearFood = false;
  const currentMagnetRadius = (magnetBoostTimer > 0) ? 280 : 150;

  for (let f of foods) {
    if (dist(head.pos.x, head.pos.y, f.pos.x, f.pos.y) < currentMagnetRadius) {
      isNearFood = true;
      f.gravitateTowards(head.pos, isBoosting ? 1.6 : 1.1);

      push();
      stroke(f.type === 'super' ? 255 : 0, 240, 255, 90);
      strokeWeight(1.2);
      drawingContext.setLineDash([4, 6]);
      line(head.pos.x, head.pos.y, f.pos.x, f.pos.y);
      drawingContext.setLineDash([]);
      pop();
    }
  }

  // Rendu des vaisseaux
  for (let i = snakeSegments.length - 1; i >= 0; i--) {
    if (invulnerableTimer > 0 && frameCount % 6 < 3) continue;
    snakeSegments[i].show(isBoosting, isNearFood);
  }

  // Drones Sentinelles
  for (let drone of enemyDrones) {
    drone.patrolArena(width, height);
    drone.show();

    if (invulnerableTimer === 0 && head.checkCollision(drone)) {
      handlePlayerDamage(drone.pos.x, drone.pos.y);
      break;
    }
  }

  // Obstacles / Mines
  for (let obs of obstacles) {
    obs.update();
    obs.show();

    if (invulnerableTimer === 0 && head.checkCollision(obs)) {
      handlePlayerDamage(obs.pos.x, obs.pos.y);
      break;
    }
  }

  // Collecte des Orbes
  for (let i = foods.length - 1; i >= 0; i--) {
    const f = foods[i];
    f.update();
    f.show();

    if (head.checkCollision(f)) {
      handleFoodCollection(f, i);
    }
  }

  // Murs laser d'arène
  const m = 20;
  if (head.pos.x < m || head.pos.x > width - m || head.pos.y < m || head.pos.y > height - m) {
    if (invulnerableTimer === 0) {
      handlePlayerDamage(head.pos.x, head.pos.y);
    }
  }

  drawTacticalEdgePointers();
}

// ====================================================================
// GESTION DES MISSILES GUIDÉS (SEEK + ÉVITEMENT D'OBSTACLES)
// ====================================================================

function updateMissiles() {
  for (let i = missiles.length - 1; i >= 0; i--) {
    const m = missiles[i];
    m.updateBehavior();
    m.show();

    // Collision Missile vs Ennemi Boss
    if (currentBoss && !currentBoss.isDead) {
      const d = p5.Vector.dist(m.pos, currentBoss.pos);
      if (d < currentBoss.r + m.r) {
        currentBoss.takeDamage(20);
        createParticleBurst(m.pos.x, m.pos.y, '#ff9900', 18);
        playGameSound('hit');
        missiles.splice(i, 1);

        // Mort du Boss !
        if (currentBoss.isDead) {
          handleBossDefeated();
        }
        continue;
      }
    }

    if (m.life <= 0) {
      createParticleBurst(m.pos.x, m.pos.y, '#ff6600', 8);
      missiles.splice(i, 1);
    }
  }
}

function handleBossDefeated() {
  score += 1500;
  shields = min(maxShields, shields + 1);
  screenShake = 30;
  screenFlash = 120;

  // Cataclysme de particules lors de la destruction du Boss
  createParticleBurst(currentBoss.pos.x, currentBoss.pos.y, '#ff0055', 80);
  createParticleBurst(currentBoss.pos.x, currentBoss.pos.y, '#ffd700', 60);
  playGameSound('victory');

  // Spawn de super orbes en récompense !
  for (let k = 0; k < 3; k++) {
    spawnFoodOrb('super');
  }

  // Réinitialisation de l'orientation forcée des vaisseaux
  for (let seg of snakeSegments) {
    seg.facingAngle = undefined;
  }

  currentBoss = null;
}

// ====================================================================
// GESTION DES COLLECTES
// ====================================================================

function handleFoodCollection(foodItem, index) {
  foods.splice(index, 1);
  orbsCollected++;

  combo = min(combo + 1, 5);
  comboTimer = 200;

  if (foodItem.type === 'shield') {
    shields = min(maxShields, shields + 1);
    playGameSound('shield_up');
  } else if (foodItem.type === 'magnet') {
    magnetBoostTimer = 600;
    playGameSound('collect');
  } else {
    playGameSound('collect');
  }

  const diff = DIFFICULTIES[currentDifficulty];
  const pointsEarned = Math.round(foodItem.value * combo * diff.scoreMultiplier);
  score += pointsEarned;
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('cybersnake_highscore', highScore);
  }
  // Sync to new UI
  if (typeof window.Game !== 'undefined') {
    window.Game.score = score;
    window.Game.bestScore = highScore;
    window.Game.combo = combo;
    window.Game.orbsCollected = orbsCollected;
    window.Game.shields = shields;
    window.Game.updateHUD();
  }

  snakeSegments.forEach((seg, idx) => {
    setTimeout(() => { seg.triggerDigestion(); }, idx * 35);
  });

  growSnake();
  if (foodItem.type === 'super') growSnake();

  createParticleBurst(foodItem.pos.x, foodItem.pos.y, foodItem.type === 'super' ? '#ffd700' : '#00ffcc', 28);

  const randType = random();
  if (randType < 0.15) spawnFoodOrb('shield');
  else if (randType < 0.30) spawnFoodOrb('magnet');
  else if (randType < 0.50) spawnFoodOrb('super');
  else spawnFoodOrb('plasma');

  if (orbsCollected >= diff.targetOrbs) {
    triggerVictory();
  }
}

function growSnake() {
  const tailIdx = snakeSegments.length - 1;
  const lastTail = snakeSegments[tailIdx];
  lastTail.isTail = false;

  const count = snakeSegments.length + 1;
  const radius = max(11, 20 - count * 0.15);
  const inter = map(count, 0, 40, 0, 1);
  const diff = DIFFICULTIES[currentDifficulty];
  const col = lerpColor(color(diff.themeColor), color(170, 40, 255), inter);

  const newTail = new SnakeVehicle(lastTail.pos.x - 10, lastTail.pos.y - 10, radius, false, true, col);
  snakeSegments.push(newTail);
}

function handlePlayerDamage(impactX, impactY) {
  shields--;
  screenShake = 20;
  screenFlash = 90;
  invulnerableTimer = 90;
  createParticleBurst(impactX, impactY, '#ff0055', 45);

  if (shields <= 0) {
    triggerGameOver("BOUCLIERS ÉPUISÉS // COQUE DÉTRUITE");
  } else {
    playGameSound('hit');
  }
}

// ====================================================================
// ANIMATIONS TEXT TO POINTS ULTRA-NETTES
// ====================================================================

function triggerGameOver(reason = "DÉFAITE DU VAISSEAU") {
  gameState = 'GAME_OVER';
  screenShake = 28;
  screenFlash = 140;
  playGameSound('gameover');

  for (let seg of snakeSegments) {
    createParticleBurst(seg.pos.x, seg.pos.y, seg.color, 12);
  }

  createClearTextToPoints("GAME OVER", '#ff0055');
  // If the new game3D UI is loaded, hand off the result screen
  if (typeof window.Game !== 'undefined' && typeof window.Game.gameOver === 'function') {
    setTimeout(() => window.Game.gameOver(), 600);
  } else {
    setTimeout(() => showRejouerOverlay(true), 400);
  }
}

function triggerVictory() {
  gameState = 'VICTORY';
  playGameSound('victory');

  for (let i = 0; i < 6; i++) {
    setTimeout(() => {
      createParticleBurst(random(width * 0.2, width * 0.8), random(height * 0.2, height * 0.8), '#ffd700', 40);
    }, i * 180);
  }

  createClearTextToPoints("VICTOIRE !", '#00f0ff');
  // If the new game3D UI is loaded, hand off the result screen
  if (typeof window.Game !== 'undefined' && typeof window.Game.victory === 'function') {
    setTimeout(() => window.Game.victory(), 600);
  } else {
    setTimeout(() => showRejouerOverlay(true), 400);
  }
}

function createClearTextToPoints(mainText, mainColor) {
  textParticles = [];

  const fontSize = min(width * 0.14, 135);
  const bounds = font.textBounds(mainText, 0, 0, fontSize);

  const startX = width / 2 - bounds.w / 2;
  const startY = height * 0.38;

  const pts = font.textToPoints(mainText, startX, startY, fontSize, {
    sampleFactor: 0.13,
    simplifyThreshold: 0
  });

  for (let pt of pts) {
    const spawnX = width / 2 + random(-width * 0.3, width * 0.3);
    const spawnY = height / 2 + random(-height * 0.3, height * 0.3);
    textParticles.push(new TextParticle(spawnX, spawnY, pt.x, pt.y, mainColor, 4.0));
  }
}

function updateTextPointsEndingState() {
  push();
  fill(3, 6, 14, 220);
  noStroke();
  rect(0, 0, width, height);
  pop();

  const mouseV = createVector(mouseX, mouseY);

  for (let tp of textParticles) {
    tp.updateBehavior(mouseV);
    tp.show();
  }

  push();
  textAlign(CENTER, CENTER);
  rectMode(CENTER);

  const panelY = height * 0.58;
  fill(8, 16, 32, 230);
  stroke(0, 240, 255, 120);
  strokeWeight(1.5);
  rect(width / 2, panelY, min(width * 0.8, 520), 85, 10);

  noStroke();
  fill(210, 230, 255);
  textSize(15);
  text(`SCORE FINAL : ${score}   |   RECORD : ${highScore}`, width / 2, panelY - 14);

  fill(0, 255, 204);
  textSize(13);
  const diffLabel = DIFFICULTIES[currentDifficulty].label;
  text(`DIFFICULTÉ : ${diffLabel}   |   ORBES RÉCOLTÉS : ${orbsCollected}`, width / 2, panelY + 16);

  pop();
  // Note : showRejouerOverlay(true) est appelé via setTimeout dans triggerGameOver / triggerVictory
}

function drawPauseOverlay() {
  push();
  fill(0, 0, 0, 180);
  rect(0, 0, width, height);
  textAlign(CENTER, CENTER);
  textSize(36);
  fill(0, 240, 255);
  text("PAUSE", width / 2, height / 2);
  textSize(16);
  fill(255);
  text("Appuyez sur [P] pour reprendre la partie", width / 2, height / 2 + 50);
  pop();
}

// ====================================================================
// PARTICULES D'ÉCHAPPEMENT & EXPLOSIONS
// ====================================================================

function emitTurboSparks() {
  if (snakeSegments.length === 0) return;
  const tail = snakeSegments[snakeSegments.length - 1];
  for (let i = 0; i < 3; i++) {
    boostSparks.push({
      x: tail.pos.x + random(-6, 6),
      y: tail.pos.y + random(-6, 6),
      vx: -tail.vel.x * 0.6 + random(-1.5, 1.5),
      vy: -tail.vel.y * 0.6 + random(-1.5, 1.5),
      size: random(4, 9),
      col: random() < 0.5 ? color(255, 200, 0) : color(0, 240, 255),
      life: 255
    });
  }
}

function updateBoostSparks() {
  for (let i = boostSparks.length - 1; i >= 0; i--) {
    const s = boostSparks[i];
    s.x += s.vx;
    s.y += s.vy;
    s.life -= 18;

    if (s.life <= 0) {
      boostSparks.splice(i, 1);
      continue;
    }

    push();
    noStroke();
    s.col.setAlpha(s.life);
    fill(s.col);
    circle(s.x, s.y, s.size * (s.life / 255));
    pop();
  }
}

function createParticleBurst(x, y, col, count = 20) {
  for (let i = 0; i < count; i++) {
    const angle = random(TWO_PI);
    const speed = random(2, 9);
    explosionParticles.push({
      x: x,
      y: y,
      vx: cos(angle) * speed,
      vy: sin(angle) * speed,
      size: random(3, 8),
      col: color(col),
      life: 255,
      decay: random(7, 18)
    });
  }
}

function updateExplosions() {
  for (let i = explosionParticles.length - 1; i >= 0; i--) {
    const p = explosionParticles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= p.decay;

    if (p.life <= 0) {
      explosionParticles.splice(i, 1);
      continue;
    }

    push();
    noStroke();
    p.col.setAlpha(p.life);
    fill(p.col);
    circle(p.x, p.y, p.size * (p.life / 255));
    pop();
  }
}

function drawTacticalEdgePointers() {
  if (snakeSegments.length === 0) return;
  const headPos = snakeSegments[0].pos;

  for (let f of foods) {
    if (f.type === 'super' || f.type === 'shield' || f.type === 'magnet') {
      const d = dist(headPos.x, headPos.y, f.pos.x, f.pos.y);
      if (d > 350) {
        const angle = atan2(f.pos.y - headPos.y, f.pos.x - headPos.x);
        const edgeX = constrain(headPos.x + cos(angle) * 180, 40, width - 40);
        const edgeY = constrain(headPos.y + sin(angle) * 180, 80, height - 40);

        push();
        translate(edgeX, edgeY);
        rotate(angle);
        noStroke();
        fill(f.type === 'super' ? '#ffd700' : (f.type === 'shield' ? '#00f0ff' : '#ff00cc'));
        triangle(12, 0, -6, -5, -6, 5);
        pop();
      }
    }
  }
}

// ====================================================================
// DÉCOR & ARÈNE SPATIALE SELON LA DIFFICULTÉ
// ====================================================================

function initCosmicBackground() {
  stars = [];
  cosmicDust = [];

  const starCount = floor(map(width * height, 400000, 2000000, 80, 200));
  for (let i = 0; i < starCount; i++) {
    stars.push({
      x: random(width),
      y: random(height),
      size: random(1, 2.6),
      brightness: random(120, 255),
      twinkleSpeed: random(0.02, 0.05),
      phase: random(TWO_PI)
    });
  }

  for (let i = 0; i < 30; i++) {
    cosmicDust.push({
      x: random(width),
      y: random(height),
      vx: random(-0.25, 0.25),
      vy: random(-0.2, 0.2),
      size: random(25, 75),
      alpha: random(8, 22)
    });
  }
}

function drawCosmicBackground() {
  push();
  noStroke();

  for (let s of stars) {
    s.phase += s.twinkleSpeed;
    const b = s.brightness * (0.6 + 0.4 * sin(s.phase));
    fill(210, 230, 255, b);
    circle(s.x, s.y, s.size);
  }

  for (let d of cosmicDust) {
    d.x += d.vx;
    d.y += d.vy;
    if (d.x < 0) d.x = width;
    if (d.x > width) d.x = 0;
    if (d.y < 0) d.y = height;
    if (d.y > height) d.y = 0;

    fill(0, 180, 255, d.alpha);
    circle(d.x, d.y, d.size);
  }
  pop();
}

function drawCyberArena() {
  push();

  stroke(0, 240, 255, 10);
  strokeWeight(1);
  const gridSize = 70;
  for (let x = 20; x < width - 20; x += gridSize) {
    line(x, 70, x, height - 20);
  }
  for (let y = 70; y < height - 20; y += gridSize) {
    line(20, y, width - 20, y);
  }

  const diff = DIFFICULTIES[currentDifficulty];
  noFill();
  stroke(diff.arenaStroke[0], diff.arenaStroke[1], diff.arenaStroke[2], 140);
  strokeWeight(2.2);
  rect(16, 68, width - 32, height - 86, 14);

  stroke(255, 0, 128, 200);
  strokeWeight(3.5);
  const cLen = 30;
  line(16, 68, 16 + cLen, 68);
  line(16, 68, 16, 68 + cLen);
  line(width - 16, 68, width - 16 - cLen, 68);
  line(width - 16, 68, width - 16, 16 + cLen);
  line(16, height - 18, 16 + cLen, height - 18);
  line(16, height - 18, 16, height - 18 - cLen);
  line(width - 16, height - 18, width - 16 - cLen, height - 18);
  line(width - 16, height - 18, width - 16 - cLen, height - 18);

  pop();
}

// ====================================================================
// AUDIO WEB AUDIO API
// ====================================================================

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) audioCtx = new AudioContextClass();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function playGameSound(type) {
  if (!CONFIG.soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === 'collect') {
      osc.type = 'sine';
      const pentatonic = [440, 493.88, 554.37, 659.25, 739.99, 880];
      const freq = pentatonic[min(combo - 1, pentatonic.length - 1)];
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t + 0.14);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.14);
    } else if (type === 'missile_launch') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(800, t);
      osc.frequency.exponentialRampToValueAtTime(200, t + 0.18);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    } else if (type === 'boss_spawn') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(90, t);
      osc.frequency.exponentialRampToValueAtTime(260, t + 0.6);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    } else if (type === 'switch') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(780, t + 0.1);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    } else if (type === 'shield_up') {
      [330, 440, 660].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, t + idx * 0.08);
        g.gain.setValueAtTime(0.1, t + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.3);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t + idx * 0.08);
        o.stop(t + idx * 0.08 + 0.3);
      });
    } else if (type === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(35, t + 0.28);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.28);
    } else if (type === 'gameover') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(25, t + 0.9);
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.9);
    } else if (type === 'victory') {
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, t + idx * 0.12);
        g.gain.setValueAtTime(0.12, t + idx * 0.12);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.12 + 0.4);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t + idx * 0.12);
        o.stop(t + idx * 0.12 + 0.4);
      });
    } else if (type === 'start') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(330, t);
      osc.frequency.exponentialRampToValueAtTime(660, t + 0.2);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    }
  } catch (e) {}
}

// ====================================================================
// SYNCHRONISATION DU HUD DU JEU
// ====================================================================

function updateGameHUD() {
  const diff = DIFFICULTIES[currentDifficulty];

  const elScore = document.getElementById('hud-score');
  const elHighScore = document.getElementById('hud-highscore');
  const elCombo = document.getElementById('hud-combo');
  const elShields = document.getElementById('hud-shields');
  const elOrbs = document.getElementById('hud-orbs');
  const elStamina = document.getElementById('hud-stamina-bar');

  if (elScore) elScore.textContent = score;
  if (elHighScore) elHighScore.textContent = highScore;
  if (elCombo) {
    elCombo.textContent = `x${combo}`;
    elCombo.style.color = (combo > 1) ? '#ffcc00' : '#00f0ff';
  }
  if (elShields) {
    let shieldStr = '';
    for (let i = 0; i < maxShields; i++) {
      shieldStr += (i < shields) ? '⬢ ' : '⬡ ';
    }
    elShields.textContent = shieldStr;
  }
  if (elOrbs) {
    elOrbs.textContent = `${orbsCollected} / ${diff.targetOrbs}`;
  }
  if (elStamina) {
    elStamina.style.width = `${stamina}%`;
    elStamina.style.background = isBoosting ? '#ff007f' : '#00f0ff';
  }
}

// ====================================================================
// MODES PÉDAGOGIQUES COMPLÉMENTAIRES
// ====================================================================

function drawEducationalModes() {
  mouseTarget.show();

  switch (currentMode) {
    case 'duo': drawModeDuo(); break;
    case 'snake_demo': drawModeSnakeDemo(); break;
    case 'formation': drawModeFormation(); break;
    case 'text': drawModeText(); break;
    case 'grid': drawModeGrid(); break;
  }
}

function initModeDuo() {
  const v1 = new Spaceship(width * 0.3, height * 0.5, '#00f0ff', 20);
  const v2 = new Spaceship(width * 0.2, height * 0.5, '#ff007f', 18);
  vehicles.push(v1, v2);
}

function drawModeDuo() {
  if (vehicles.length < 2) return;
  const leader = vehicles[0];
  const follower = vehicles[1];

  const forceLeader = leader.arrive(mouseTarget.pos, 0, CONFIG.slowingRadius);
  leader.applyForce(forceLeader);
  leader.update();
  leader.show();

  const forceFollower = follower.arrive(leader.pos, CONFIG.d, CONFIG.slowingRadius);
  follower.applyForce(forceFollower);
  follower.update();
  follower.show();

  push();
  stroke(255, 0, 128, 120);
  strokeWeight(1.5);
  drawingContext.setLineDash([6, 6]);
  line(leader.pos.x, leader.pos.y, follower.pos.x, follower.pos.y);
  drawingContext.setLineDash([]);
  pop();
}

function initModeSnakeDemo() {
  const count = 22;
  const startX = width * 0.5;
  const startY = height * 0.5;
  for (let i = 0; i < count; i++) {
    const isHead = (i === 0);
    const isTail = (i === count - 1);
    const radius = isHead ? 22 : map(i, 1, count, 18, 10);
    const inter = map(i, 0, count, 0, 1);
    const col = lerpColor(color(0, 255, 204), color(160, 32, 240), inter);
    const seg = new SnakeVehicle(startX - i * CONFIG.d, startY, radius, isHead, isTail, col);
    vehicles.push(seg);
  }
}

function drawModeSnakeDemo() {
  if (vehicles.length === 0) return;
  const head = vehicles[0];

  const forceHead = head.arrive(mouseTarget.pos, 0, CONFIG.slowingRadius);
  head.applyForce(forceHead);
  head.update();

  for (let i = 1; i < vehicles.length; i++) {
    const prev = vehicles[i - 1];
    const curr = vehicles[i];
    const force = curr.arrive(prev.pos, CONFIG.d, CONFIG.slowingRadius);
    curr.applyForce(force);
    curr.update();
  }

  for (let i = vehicles.length - 1; i > 0; i--) {
    SnakeVehicle.renderConnection(vehicles[i], vehicles[i - 1], vehicles[i].color, false);
  }
  for (let i = vehicles.length - 1; i >= 0; i--) {
    vehicles[i].show(false, false);
  }
}

function initModeFormation() {
  leaderVehicle = new Spaceship(width * 0.5, height * 0.5, '#ffd700', 24);
  const vOffsets = [
    { x: -70, y: -60, color: '#00f0ff' },
    { x: -140, y: -120, color: '#00f0ff' },
    { x: -70, y: 60, color: '#00f0ff' },
    { x: -140, y: 120, color: '#00f0ff' },
    { x: -180, y: 0, color: '#ff007f' }
  ];

  for (let off of vOffsets) {
    const targetSlot = new Target(width * 0.5, height * 0.5, 10, off.color);
    targetSlot.localOffset = createVector(off.x, off.y);
    formationTargets.push(targetSlot);

    const escort = new Spaceship(random(width), random(height), off.color, 16);
    formationEscorts.push(escort);
  }
}

function drawModeFormation() {
  if (!leaderVehicle) return;

  const forceLeader = leaderVehicle.arrive(mouseTarget.pos, 0, CONFIG.slowingRadius);
  leaderVehicle.applyForce(forceLeader);
  leaderVehicle.update();
  leaderVehicle.show();

  const leaderAngle = leaderVehicle.vel.mag() > 0.1 ? leaderVehicle.vel.heading() : 0;

  for (let i = 0; i < formationTargets.length; i++) {
    const t = formationTargets[i];
    const escort = formationEscorts[i];

    const rotatedOffset = createVector(
      t.localOffset.x * cos(leaderAngle) - t.localOffset.y * sin(leaderAngle),
      t.localOffset.x * sin(leaderAngle) + t.localOffset.y * cos(leaderAngle)
    );

    t.pos.set(leaderVehicle.pos.x + rotatedOffset.x, leaderVehicle.pos.y + rotatedOffset.y);
    t.show();

    const forceEscort = escort.arrive(t.pos, 0, CONFIG.slowingRadius * 0.7);
    escort.applyForce(forceEscort);
    escort.update();
    escort.show();
  }
}

function initModeText(str = 'M2 IA2') {
  CONFIG.currentText = str;
  vehicles = [];

  const fontSize = min(width * 0.18, 180);
  const bounds = font.textBounds(str, 0, 0, fontSize);
  const startX = width / 2 - bounds.w / 2;
  const startY = height / 2 + bounds.h / 3;

  const pts = font.textToPoints(str, startX, startY, fontSize, { sampleFactor: 0.045 });

  for (let i = 0; i < pts.length; i++) {
    const pt = pts[i];
    const v = new Vehicle(random(width), random(height));
    v.r = 7;
    v.assignedTarget = createVector(pt.x, pt.y);
    const hueVal = map(i, 0, pts.length, 160, 320);
    v.customColor = color(`hsl(${floor(hueVal)}, 100%, 60%)`);
    vehicles.push(v);
  }
}

function drawModeText() {
  const mouseV = createVector(mouseX, mouseY);
  for (let v of vehicles) {
    let force = v.arrive(v.assignedTarget, 0, 70);
    const dMouse = p5.Vector.dist(v.pos, mouseV);
    if (dMouse < 90) {
      const fleeForce = v.flee(mouseV);
      fleeForce.mult(map(dMouse, 0, 90, 3.5, 0));
      force.add(fleeForce);
    }
    v.applyForce(force);
    v.update();

    push();
    noStroke();
    const col = v.customColor || color(0, 240, 255);
    col.setAlpha(60);
    fill(col);
    circle(v.pos.x, v.pos.y, v.r * 2.6);
    col.setAlpha(240);
    fill(col);
    circle(v.pos.x, v.pos.y, v.r * 1.5);
    pop();
  }
}

function initModeGrid() {
  vehicles = [];
  targets = [];
  gridState.allArrived = false;
  gridState.timerStarted = false;
  gridState.dispersed = false;

  const rows = 4;
  const cols = 5;
  const spacingX = min(width * 0.14, 130);
  const spacingY = min(height * 0.14, 110);
  const startX = width / 2 - ((cols - 1) * spacingX) / 2;
  const startY = height / 2 - ((rows - 1) * spacingY) / 2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = startX + c * spacingX;
      const ty = startY + r * spacingY;
      const t = new Target(tx, ty, 14, '#00f0ff');
      targets.push(t);
    }
  }

  for (let i = 0; i < 20; i++) {
    const v = new Spaceship(random(width), random(height), '#00ffcc', 16);
    vehicles.push(v);
  }
}

function drawModeGrid() {
  targets.forEach(t => {
    t.displayMode = CONFIG.targetDisplay;
    t.update();
    t.show();
  });

  let arrivedCount = 0;
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    const t = targets[i];
    if (!t) continue;
    const steer = v.arrive(t.pos, 0, CONFIG.slowingRadius);
    v.applyForce(steer);
    v.update();
    v.show();

    if (p5.Vector.dist(v.pos, t.pos) <= gridState.tolerance) {
      arrivedCount++;
    }
  }

  const total = targets.length;
  if (!gridState.dispersed) {
    if (arrivedCount === total && !gridState.timerStarted) {
      gridState.allArrived = true;
      gridState.timerStarted = true;
      gridState.timerEndTime = millis() + 2000;
      setTimeout(() => {
        gridState.dispersed = true;
        gridState.timerStarted = false;
        targets.forEach(tgt => tgt.setDispersalSpeed(random(9, 15)));
      }, 2000);
    }
  }
}

// ====================================================================
// INTERACTIONS CLAVIER & COMMANDES S, N, L, E
// ====================================================================

function keyPressed() {
  if (key === ' ' || keyCode === 32) {
    if (gameState === 'GAME_OVER' || gameState === 'VICTORY') {
      restartGame(); // masque l'overlay HTML et relance
    }
  } else if (key === 's' || key === 'S') {
    // Touche "s" : mode SNAKE (évitant les obstacles)
    setFleetBehavior('snake');
  } else if (key === 'n' || key === 'N') {
    // Touche "n" : mode NORMAL (suivre la souris en évitant les obstacles)
    setFleetBehavior('normal');
  } else if (key === 'l' || key === 'L') {
    // Touche "l" : mode LEADER FOLLOWING (transparent 47)
    setFleetBehavior('leader');
  } else if (key === 'e' || key === 'E') {
    // Touche "e" : apparition de l'ENNEMI BOSS et tir de missiles
    spawnEnemyBoss();
  } else if (key === 'p' || key === 'P') {
    if (currentMode === 'game') {
      gameState = (gameState === 'PAUSED') ? 'PLAYING' : 'PAUSED';
    }
  } else if (key === 'd' || key === 'D') {
    Vehicle.debug = !Vehicle.debug;
    const debugCb = document.getElementById('toggle-debug');
    if (debugCb) debugCb.checked = Vehicle.debug;
  } else if (key === 'h' || key === 'H') {
    toggleControlPanel();
  } else if (key === 'r' || key === 'R') {
    resetCurrentMode();
  } else if (key === 'm' || key === 'M') {
    CONFIG.soundEnabled = !CONFIG.soundEnabled;
    const soundCb = document.getElementById('toggle-sound');
    if (soundCb) soundCb.checked = CONFIG.soundEnabled;
  } else if (key === '0' || key === 'g' || key === 'G') {
    setMode('game');
  } else if (key === '1') {
    setMode('duo');
  } else if (key === '2') {
    setMode('snake_demo');
  } else if (key === '3') {
    setMode('formation');
  } else if (key === '4') {
    setMode('text');
  } else if (key === '5') {
    setMode('grid');
  }
}

// ====================================================================
// HELPERS OVERLAY REJOUER (HTML natif)
// ====================================================================

function showRejouerOverlay(visible) {
  const overlay = document.getElementById('overlay-rejouer');
  if (overlay) overlay.style.display = visible ? 'block' : 'none';
}

// Appelé uniquement par le bouton HTML ▶ REJOUER
function restartGame() {
  showRejouerOverlay(false);
  startNewSnakeGame();
}

function mousePressed() {
  getAudioContext();
  // Le clic sur la page ne relance PAS le jeu — seul le bouton REJOUER le fait
}

// ====================================================================
// INTÉGRATION DOM & ÉCOUTEURS
// ====================================================================

function setupUIEventListeners() {
  // Sélection des modes
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      setMode(e.target.dataset.mode);
    });
  });

  // Sélection de la difficulté
  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      setDifficulty(e.target.dataset.diff);
    });
  });

  // Sélection des comportements de flotte (S, N, L)
  document.querySelectorAll('.form-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      setFleetBehavior(e.target.dataset.form);
    });
  });

  // Boutons Boss (E)
  document.querySelectorAll('.boss-spawn-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      spawnEnemyBoss();
    });
  });

  const sliderD = document.getElementById('slider-d');
  const valD = document.getElementById('val-d');
  if (sliderD) {
    sliderD.addEventListener('input', (e) => {
      CONFIG.d = parseFloat(e.target.value);
      if (valD) valD.textContent = `${CONFIG.d} px`;
    });
  }

  const sliderRadius = document.getElementById('slider-radius');
  const valRadius = document.getElementById('val-radius');
  if (sliderRadius) {
    sliderRadius.addEventListener('input', (e) => {
      CONFIG.slowingRadius = parseFloat(e.target.value);
      if (valRadius) valRadius.textContent = `${CONFIG.slowingRadius} px`;
    });
  }

  const checkDebug = document.getElementById('toggle-debug');
  if (checkDebug) {
    checkDebug.addEventListener('change', (e) => {
      Vehicle.debug = e.target.checked;
    });
  }

  const checkSound = document.getElementById('toggle-sound');
  if (checkSound) {
    checkSound.addEventListener('change', (e) => {
      CONFIG.soundEnabled = e.target.checked;
    });
  }

  const btnReset = document.getElementById('btn-reset');
  if (btnReset) {
    btnReset.addEventListener('click', () => {
      resetCurrentMode();
    });
  }

  const btnToggleHud = document.getElementById('btn-toggle-hud');
  if (btnToggleHud) {
    btnToggleHud.addEventListener('click', toggleControlPanel);
  }

  const btnDrawer = document.getElementById('btn-drawer-open');
  if (btnDrawer) {
    btnDrawer.addEventListener('click', toggleControlPanel);
  }
}

function toggleControlPanel() {
  const panel = document.getElementById('controlPanel');
  if (panel) {
    panel.classList.toggle('collapsed');
  }
}

function updateHUDTelemetry() {
  const fpsEl = document.getElementById('stat-fps');
  const countEl = document.getElementById('stat-count');

  if (fpsEl && frameCount % 10 === 0) {
    fpsEl.textContent = Math.round(frameRate());
  }

  if (countEl) {
    let total = snakeSegments.length + foods.length + obstacles.length + enemyDrones.length + missiles.length + (currentBoss ? 1 : 0) + textParticles.length;
    countEl.textContent = total;
  }
}


// ════════════════════════════════════════════════════
// BRIDGE: game3D.js ↔ sketch.js (new UI ↔ old engine)
// ════════════════════════════════════════════════════

/**
 * Called by game3D.js when the user picks a level & clicks START.
 * Maps the level key to the existing difficulty system and launches
 * the snake game.
 */
window.reloadLevel = function(levelKey) {
  const map = { easy: 'easy', normal: 'normal', hard: 'hard' };
  const diff = map[levelKey] || 'normal';
  if (typeof setDifficulty === 'function') setDifficulty(diff);
  if (typeof setMode === 'function') setMode('game');
};

/**
 * Pause / resume hook for the UI.
 */
window.pauseGame = function(doPause) {
  if (typeof gameState !== 'undefined') {
    gameState = doPause ? 'PAUSED' : 'PLAYING';
  }
};

/**
 * Override the internal game‑over trigger so the new UI takes over.
 */
const _origGameOver = window.triggerGameOver;
window.triggerGameOver = function() {
  if (typeof window.Game !== 'undefined') {
    window.Game.shields = 0;
    window.Game.gameOver();
  } else if (_origGameOver) {
    _origGameOver();
  }
};

/**
 * Override the internal victory trigger so the new UI takes over.
 */
const _origVictory = window.triggerVictory;
window.triggerVictory = function() {
  if (typeof window.Game !== 'undefined') {
    window.Game.victory();
  } else if (_origVictory) {
    _origVictory();
  }
};
