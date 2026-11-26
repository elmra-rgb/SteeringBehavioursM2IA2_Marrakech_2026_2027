// ====================================================================
// sketch.js  —  2-PursueEvade : MÉTÉORITES VS PLANÈTES (Craig Reynolds)
// Système de Pilotage Avancé, HUD Cyberpunk & Moteur de Particules 60FPS
// ====================================================================

// ---- Entités & Systèmes --------------------------------------------
let pursuers = [];
let targets = [];
let explosions = [];
let stars = [];
let spaceDust = [];
let bgCanvas = null;

// ---- Configuration & Paramètres Interactifs ------------------------
let NBR_PURSUERS = 3;
let NBR_TARGETS = 5;
let PURSUER_SPEED = 8.5;
let PURSUER_FORCE = 0.45;
let TARGET_SPEED = 4.2;
let TARGET_FORCE = 0.8;
let RAYON_DETECTION = 120;
let PREDICTION_FRAMES = 10;        // Durée de prédiction T (2 à 30 frames)
let PURSUIT_MODE = 'classic'; // 'classic' (T frames) ou 'perfect' (Loi des sinus)
let TARGET_TYPE = 'planet';  // 'planet' (wrap) ou 'bouncing' (BouncingBall rebonds)
let PURSUER_EDGES = 'bounce';  // 'bounce' (reste dans l'écran) ou 'wrap' (traversée)

// Options Visuelles & Audio
let soundEnabled = true;
let screenShakeEnabled = true;
let shockwavesEnabled = true;
let dustEnabled = true;
let particleQuality = 'high'; // 'normal', 'high', 'ultra'
let screenShake = 0;
let screenFlash = 0;
let panelVisible = true;

// UI Elements & Monitoring
let statFPS, statEntities;

// ---- Moteur Audio Professionnel (Web Audio API & Samples Déflagration Réelle) ---
let audioCtx = null;
let masterLimiter = null;
let explosionAudioBuffer = null;
let detectAudioBuffer = null;
let audioAssetsLoaded = false;

function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function getMasterOutput(ctx) {
  if (!masterLimiter && ctx) {
    masterLimiter = ctx.createDynamicsCompressor();
    masterLimiter.threshold.setValueAtTime(-12, ctx.currentTime);
    masterLimiter.knee.setValueAtTime(8, ctx.currentTime);
    masterLimiter.ratio.setValueAtTime(14, ctx.currentTime);
    masterLimiter.attack.setValueAtTime(0.002, ctx.currentTime);
    masterLimiter.release.setValueAtTime(0.25, ctx.currentTime);
    masterLimiter.connect(ctx.destination);
  }
  return masterLimiter || ctx.destination;
}

// Préchargement asynchrone des échantillons réels haute fidélité
async function loadAudioAssets() {
  if (audioAssetsLoaded) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const [expRes, detRes] = await Promise.all([
      fetch('assets/planet_explosion.wav'),
      fetch('assets/planet_detect.wav')
    ]);
    const [expBuf, detBuf] = await Promise.all([
      expRes.arrayBuffer(),
      detRes.arrayBuffer()
    ]);
    explosionAudioBuffer = await ctx.decodeAudioData(expBuf);
    detectAudioBuffer = await ctx.decodeAudioData(detBuf);
    audioAssetsLoaded = true;
  } catch (err) {
    console.warn('Audio buffer loading error, fallback active:', err);
  }
}

// Bip radar sonar haute technologie
function playDetectionSound() {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (detectAudioBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = detectAudioBuffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.35, ctx.currentTime);
    src.connect(gain);
    gain.connect(getMasterOutput(ctx));
    src.start(0);
  } else {
    // Fallback synthétiseur
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(950, now);
    osc.frequency.exponentialRampToValueAtTime(1450, now + 0.08);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(getMasterOutput(ctx));
    osc.start(now);
    osc.stop(now + 0.12);
  }
}

// ====================================================================
// VRAIE EXPLOSION PLANÉTAIRE ÉPIQUE & AGRESSIVE (Cataclysmic Blast)
// Échantillon réel 16-bit 44.1kHz combiné avec grondement sismique sub-bass
// ====================================================================
function playExplosionSound() {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const master = getMasterOutput(ctx);

  // 1. Lecture de l'échantillon audio réel d'explosion cataclysmique
  if (explosionAudioBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = explosionAudioBuffer;
    // Légère variation aléatoire de pitch (0.85 à 1.1) pour un son unique à chaque impact
    src.playbackRate.setValueAtTime(random(0.85, 1.1), now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(1.4, now); // Volume massif percutant
    src.connect(gain);
    gain.connect(master);
    src.start(now);
  } else {
    // Secours HTML5 Audio direct
    const audio = new Audio('assets/planet_explosion.wav');
    audio.volume = 1.0;
    audio.play().catch(() => { });
  }

  // 2. Renfort d'infra-basses sismiques physique (Sub-bass rumble 90Hz -> 18Hz)
  try {
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(95, now);
    subOsc.frequency.exponentialRampToValueAtTime(18, now + 2.2);

    subGain.gain.setValueAtTime(0.8, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 2.4);

    subOsc.connect(subGain);
    subGain.connect(master);
    subOsc.start(now);
    subOsc.stop(now + 2.4);
  } catch (e) { }
}

// ---- Pré-rendu du fond spatial nébuleux -----------------------------
function buildSpaceBackground() {
  if (bgCanvas) bgCanvas.remove();
  bgCanvas = createGraphics(windowWidth, windowHeight);
  const g = bgCanvas;

  g.background(3, 4, 14);

  // Nébuleuses procédurales douces
  g.noStroke();
  const nebulae = [
    { x: width * 0.18, y: height * 0.25, r: 450, col: [40, 15, 95, 24] },
    { x: width * 0.82, y: height * 0.72, r: 520, col: [15, 45, 110, 28] },
    { x: width * 0.5, y: height * 0.5, r: 380, col: [65, 20, 65, 20] },
    { x: width * 0.88, y: height * 0.18, r: 320, col: [10, 65, 85, 22] }
  ];

  nebulae.forEach(n => {
    let ctx = g.drawingContext;
    let grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    grad.addColorStop(0, `rgba(${n.col[0]}, ${n.col[1]}, ${n.col[2]}, ${n.col[3] / 255})`);
    grad.addColorStop(0.5, `rgba(${n.col[0]}, ${n.col[1]}, ${n.col[2]}, ${n.col[3] * 0.4 / 255})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  });
}

// Initialisation du champ stellaire multi-profondeur
function initStarfield() {
  stars = [];
  const starCount = floor(min(width, height) * 0.5);
  for (let i = 0; i < starCount; i++) {
    const isBright = random() > 0.94;
    stars.push({
      x: random(width),
      y: random(height),
      size: isBright ? random(2.5, 4.0) : random(0.8, 2.2),
      baseAlpha: random(130, 255),
      twinkleSpeed: random(0.015, 0.055),
      phase: random(TWO_PI),
      isBright: isBright,
      colorType: random(['blue', 'white', 'gold', 'cyan'])
    });
  }

  // Poussières cosmiques flottantes
  spaceDust = [];
  for (let i = 0; i < 45; i++) {
    spaceDust.push({
      x: random(width),
      y: random(height),
      vx: random(-0.25, 0.25),
      vy: random(-0.25, 0.25),
      size: random(1.5, 3.5),
      alpha: random(25, 75)
    });
  }
}

// ---- Setup & Interface Utilisateur ---------------------------------
function setup() {
  createCanvas(windowWidth, windowHeight);
  frameRate(60);

  // Par défaut, mode flèches cinématique
  Vehicle.debug = false;

  buildSpaceBackground();
  initStarfield();

  // Créer les poursuiveurs (météorites)
  spawnPursuers(NBR_PURSUERS);

  // Créer les cibles (planètes)
  spawnTargets(NBR_TARGETS);

  // Construire l'interface HUD avancée
  buildHUD();

  // Charger les vrais échantillons audio d'explosion planétaire
  loadAudioAssets();
}

function spawnPursuers(n) {
  pursuers = [];
  for (let i = 0; i < n; i++) {
    const p = new Meteorite(random(width), random(height));
    p.maxSpeed = PURSUER_SPEED;
    p.maxForce = PURSUER_FORCE;
    pursuers.push(p);
  }
}

function spawnTargets(n) {
  targets.forEach(t => { if (t.destroy) t.destroy(); });
  targets = [];
  for (let i = 0; i < n; i++) {
    let t;
    if (TARGET_TYPE === 'bouncing') {
      t = new BouncingBall(random(width), random(height));
    } else {
      t = new Target(random(width), random(height));
    }
    t.maxSpeed = TARGET_SPEED;
    t.maxForce = TARGET_FORCE;
    t.rayonDetection = RAYON_DETECTION;
    targets.push(t);
  }
}

// Construction de l'interface graphique Sci-Fi complète
function buildHUD() {
  const panel = createDiv();
  panel.id('controlPanel');

  panel.html(`
    <div class="hud-header">
      <div class="hud-title"><span>✦</span> COMMAND CENTER</div>
      <button class="hud-toggle-btn" id="btn-minimize-hud" title="Masquer / Afficher (H)">—</button>
    </div>

    <!-- Télémétrie en direct -->
    <div class="hud-telemetry">
      <div class="telemetry-card">
        <span class="telemetry-label">PERFORMANCE</span>
        <span class="telemetry-val" id="hud-fps">60 FPS</span>
      </div>
      <div class="telemetry-card">
        <span class="telemetry-label">RADAR ACTIF</span>
        <span class="telemetry-val" id="hud-entities">0 M / 0 P</span>
      </div>
    </div>

    <!-- Onglets de navigation -->
    <div class="hud-tabs">
      <button class="hud-tab-btn active" data-tab="tab-physics">🎮 VITESSE</button>
      <button class="hud-tab-btn" data-tab="tab-sim">⚙️ FLOTTE</button>
      <button class="hud-tab-btn" data-tab="tab-fx">✨ FX & VIDÉO</button>
    </div>

    <!-- ONGLET 1 : PHYSIQUE & VITESSE -->
    <div class="tab-content active" id="tab-physics">
      <div class="control-group">
        <div class="control-label">
          <span>☄️ Vitesse Météorites</span>
          <span class="control-val" id="val-speed-pursuer">${PURSUER_SPEED}</span>
        </div>
        <input type="range" id="slider-speed-pursuer" min="4" max="18" step="0.5" value="${PURSUER_SPEED}">
      </div>

      <div class="control-group">
        <div class="control-label">
          <span>🎯 Maniabilité Météorites</span>
          <span class="control-val" id="val-force-pursuer">${PURSUER_FORCE}</span>
        </div>
        <input type="range" id="slider-force-pursuer" min="0.1" max="1.5" step="0.05" value="${PURSUER_FORCE}">
      </div>

      <div class="control-group">
        <div class="control-label">
          <span>🪐 Vitesse Planètes</span>
          <span class="control-val" id="val-speed-target">${TARGET_SPEED}</span>
        </div>
        <input type="range" id="slider-speed-target" min="1" max="10" step="0.2" value="${TARGET_SPEED}">
      </div>

      <div class="control-group">
        <div class="control-label">
          <span>⚡ Force d'Évasion</span>
          <span class="control-val" id="val-force-target">${TARGET_FORCE}</span>
        </div>
        <input type="range" id="slider-force-target" min="0.2" max="2.0" step="0.1" value="${TARGET_FORCE}">
      </div>

      <div class="control-group">
        <div class="control-label">
          <span>📡 Rayon de Détection</span>
          <span class="control-val" id="val-detection">${RAYON_DETECTION} px</span>
        </div>
        <input type="range" id="slider-detection" min="50" max="350" step="5" value="${RAYON_DETECTION}">
      </div>
    </div>

    <!-- ONGLET 2 : FLOTTE & SIMULATION -->
    <div class="tab-content" id="tab-sim">
      <div class="control-group">
        <div class="control-label">
          <span>🪐 Nombre de Planètes</span>
          <span class="control-val" id="val-targets">${NBR_TARGETS}</span>
        </div>
        <input type="range" id="slider-targets" min="1" max="15" step="1" value="${NBR_TARGETS}">
      </div>

      <div class="control-group">
        <div class="control-label">
          <span>☄️ Nombre de Météorites</span>
          <span class="control-val" id="val-pursuers">${NBR_PURSUERS}</span>
        </div>
        <input type="range" id="slider-pursuers" min="1" max="12" step="1" value="${NBR_PURSUERS}">
      </div>

      <div class="toggle-row">
        <span class="toggle-title">🎯 Flèches Rouge & Verte</span>
        <label class="switch">
          <input type="checkbox" id="chk-arrows" ${Vehicle.debug ? 'checked' : ''}>
          <span class="slider-switch"></span>
        </label>
      </div>

      <div class="toggle-row">
        <span class="toggle-title">🔊 Effets Sonores SFX</span>
        <label class="switch">
          <input type="checkbox" id="chk-sound" checked>
          <span class="slider-switch"></span>
        </label>
      </div>
    </div>

    <!-- ONGLET 3 : FX & GRAPHISMES -->
    <div class="tab-content" id="tab-fx">
      <div class="control-group">
        <div class="control-label">
          <span>💨 Densité des Particules</span>
          <span class="control-val" id="val-quality">ÉLEVÉE</span>
        </div>
        <input type="range" id="slider-quality" min="1" max="3" step="1" value="2">
      </div>

      <div class="toggle-row">
        <span class="toggle-title">💥 Tremblement d'Écran</span>
        <label class="switch">
          <input type="checkbox" id="chk-shake" checked>
          <span class="slider-switch"></span>
        </label>
      </div>

      <div class="toggle-row">
        <span class="toggle-title">⭕ Ondes de Choc</span>
        <label class="switch">
          <input type="checkbox" id="chk-shockwaves" checked>
          <span class="slider-switch"></span>
        </label>
      </div>

      <div class="toggle-row">
        <span class="toggle-title">🌌 Poussières Cosmiques</span>
        <label class="switch">
          <input type="checkbox" id="chk-dust" checked>
          <span class="slider-switch"></span>
        </label>
      </div>
    </div>

    <!-- Légende interactive & raccourcis -->
    <div class="hud-footer">
      <div class="legend-item">
        <span class="legend-bullet-red"></span>
        <span>Flèche Rouge : Vecteur vitesse cible</span>
      </div>
      <div class="legend-item">
        <span class="legend-bullet-green"></span>
        <span>Flèche Verte : Point d'interception (Loi des sinus)</span>
      </div>
      <div style="margin-top:6px;">
        Raccourcis : <span class="key-badge">D</span> / <span class="key-badge">V</span> Flèches | <span class="key-badge">H</span> Masquer HUD | <span class="key-badge">CLIC</span> Téléporter
      </div>
    </div>
  `);

  // Gestion des onglets
  selectAll('.hud-tab-btn').forEach(btn => {
    btn.elt.addEventListener('click', () => {
      selectAll('.hud-tab-btn').forEach(b => b.removeClass('active'));
      selectAll('.tab-content').forEach(c => c.removeClass('active'));

      btn.addClass('active');
      const targetTab = select('#' + btn.elt.getAttribute('data-tab'));
      if (targetTab) targetTab.addClass('active');
    });
  });

  // Bouton Réduire / Développer
  select('#btn-minimize-hud').elt.addEventListener('click', () => {
    const isHidden = panel.style('display') === 'none';
    panel.style('display', isHidden ? 'block' : 'none');
  });

  // --- Liaisons des Sliders de Vitesse & Physique ---
  select('#slider-speed-pursuer').input(function () {
    PURSUER_SPEED = parseFloat(this.value());
    select('#val-speed-pursuer').html(PURSUER_SPEED);
    pursuers.forEach(p => p.maxSpeed = PURSUER_SPEED);
  });

  select('#slider-force-pursuer').input(function () {
    PURSUER_FORCE = parseFloat(this.value());
    select('#val-force-pursuer').html(PURSUER_FORCE);
    pursuers.forEach(p => p.maxForce = PURSUER_FORCE);
  });

  select('#slider-speed-target').input(function () {
    TARGET_SPEED = parseFloat(this.value());
    select('#val-speed-target').html(TARGET_SPEED);
    targets.forEach(t => t.maxSpeed = TARGET_SPEED);
  });

  select('#slider-force-target').input(function () {
    TARGET_FORCE = parseFloat(this.value());
    select('#val-force-target').html(TARGET_FORCE);
    targets.forEach(t => t.maxForce = TARGET_FORCE);
  });

  select('#slider-detection').input(function () {
    RAYON_DETECTION = parseInt(this.value());
    select('#val-detection').html(RAYON_DETECTION + ' px');
    targets.forEach(t => t.rayonDetection = RAYON_DETECTION);
  });

  // --- Liaisons Flotte ---
  select('#slider-targets').input(function () {
    NBR_TARGETS = parseInt(this.value());
    select('#val-targets').html(NBR_TARGETS);
    spawnTargets(NBR_TARGETS);
  });

  select('#slider-pursuers').input(function () {
    NBR_PURSUERS = parseInt(this.value());
    select('#val-pursuers').html(NBR_PURSUERS);
    while (pursuers.length < NBR_PURSUERS) {
      const p = new Meteorite(random(width), random(height));
      p.maxSpeed = PURSUER_SPEED;
      p.maxForce = PURSUER_FORCE;
      pursuers.push(p);
    }
    while (pursuers.length > NBR_PURSUERS) pursuers.pop();
  });

  // --- Liaisons Toggles ---
  select('#chk-arrows').changed(function () {
    Vehicle.debug = this.checked();
  });

  select('#chk-sound').changed(function () {
    soundEnabled = this.checked();
    if (soundEnabled) getAudioContext();
  });

  // --- Liaisons FX ---
  select('#slider-quality').input(function () {
    const val = parseInt(this.value());
    if (val === 1) {
      particleQuality = 'normal';
      select('#val-quality').html('FAIBLE');
    } else if (val === 2) {
      particleQuality = 'high';
      select('#val-quality').html('ÉLEVÉE');
    } else {
      particleQuality = 'ultra';
      select('#val-quality').html('ULTRA');
    }
    // Mettre à jour la longueur de traînée des météorites
    const maxLen = val === 1 ? 14 : val === 2 ? 28 : 45;
    pursuers.forEach(p => p.maxTrail = maxLen);
  });

  select('#chk-shake').changed(function () {
    screenShakeEnabled = this.checked();
  });

  select('#chk-shockwaves').changed(function () {
    shockwavesEnabled = this.checked();
  });

  select('#chk-dust').changed(function () {
    dustEnabled = this.checked();
  });

  statFPS = select('#hud-fps');
  statEntities = select('#hud-entities');
}

// ---- Boucle Principale de Rendu (Draw) ------------------------------
function draw() {
  // 1. Fond spatial & nébuleuses pré-calculées
  image(bgCanvas, 0, 0);

  // 2. Rendu des poussières d'ambiance cosmiques
  if (dustEnabled) {
    noStroke();
    spaceDust.forEach(d => {
      d.x += d.vx;
      d.y += d.vy;
      if (d.x < 0) d.x = width; else if (d.x > width) d.x = 0;
      if (d.y < 0) d.y = height; else if (d.y > height) d.y = 0;
      fill(170, 215, 255, d.alpha);
      circle(d.x, d.y, d.size);
    });
  }

  // 3. Rendu du champ stellaire scintillant avec éclats sur étoiles brillantes
  const fc = frameCount;
  stars.forEach(s => {
    const twinkle = 0.65 + 0.35 * sin(fc * s.twinkleSpeed + s.phase);
    const alpha = s.baseAlpha * twinkle;

    if (s.colorType === 'blue') fill(140, 210, 255, alpha);
    else if (s.colorType === 'gold') fill(255, 225, 150, alpha);
    else if (s.colorType === 'cyan') fill(100, 245, 255, alpha);
    else fill(255, 255, 255, alpha);

    circle(s.x, s.y, s.size);

    // Éclat en croix sur les étoiles les plus brillantes (effet d'optique réaliste)
    if (s.isBright) {
      stroke(255, 255, 255, alpha * 0.4);
      strokeWeight(0.8);
      const fl = s.size * 2.2;
      line(s.x - fl, s.y, s.x + fl, s.y);
      line(s.x, s.y - fl, s.x, s.y + fl);
      noStroke();
    }
  });

  // 4. Tremblement d'écran cinématique (Screen Shake synchronisé avec le grondement sismique)
  push();
  if (screenShakeEnabled && screenShake > 0) {
    translate(random(-screenShake, screenShake), random(-screenShake, screenShake));
    screenShake = max(0, screenShake * 0.94 - 0.04);
  }

  // 5. Gestion des Météorites (Poursuiveurs autonomes)
  pursuers.forEach(pursuer => {
    if (targets.length === 0) return;

    // Cible la plus proche
    const nearestTarget = cibleLaPlusProche(pursuer, targets);

    // Calcul de la poursuite parfaite (loi des sinus) + dessin flèches rouge/verte si actif
    const steering = pursuer.pursuePerfect(nearestTarget);
    pursuer.applyForce(steering);
    pursuer.update();
    pursuer.edges();
    pursuer.show();
  });

  // 6. Gestion des Planètes (Cibles évasives)
  for (let i = targets.length - 1; i >= 0; i--) {
    const t = targets[i];
    t.edges();

    // Détection de la menace la plus proche
    let closestDist = Infinity;
    let closestPursuer = null;
    pursuers.forEach(p => {
      const d = p5.Vector.dist(p.pos, t.pos);
      if (d < closestDist) {
        closestDist = d;
        closestPursuer = p;
      }
    });

    if (closestPursuer) {
      // Détection radar & déclenchement de la fuite
      if (closestDist < t.rayonDetection) {
        if (!t.isDetected) {
          t.isDetected = true;
          playDetectionSound();
        }
        // Force de fuite prédictive (Craig Reynolds Evade / Flee)
        const evadeForce = t.flee(closestPursuer);
        t.applyForce(evadeForce);
      } else {
        t.isDetected = false;
      }

      // Collision & Destruction de la planète
      if (closestDist < t.r + closestPursuer.r) {
        createPlanetaryExplosion(t.pos, t.r, t.type.base);
        playExplosionSound();

        if (screenShakeEnabled) {
          screenShake = min(28, t.r * 1.1);
        }
        screenFlash = 130; // Flash d'impact intense aveuglant

        t.destroy();
        targets.splice(i, 1);
        continue;
      }
    }

    t.update();
    t.show();
  }

  // 7. Respawn automatique infini (la simulation ne s'arrête jamais)
  if (targets.length === 0) {
    spawnTargets(NBR_TARGETS);
  }

  // 8. Rendu des Particules d'Explosion & Ondes de Choc
  updateAndDrawExplosions();

  pop(); // Fin du screen shake

  // 9. Flash lumineux d'impact
  if (screenFlash > 0) {
    noStroke();
    fill(255, 230, 200, screenFlash);
    rect(0, 0, width, height);
    screenFlash = max(0, screenFlash - 10);
  }

  // 10. Mise à jour des stats du HUD (chaque 8 frames)
  if (frameCount % 8 === 0 && statFPS) {
    const currentFPS = round(frameRate());
    statFPS.html(currentFPS + ' FPS');
    if (currentFPS >= 50) statFPS.style('color', '#00ff88');
    else if (currentFPS >= 30) statFPS.style('color', '#ffaa00');
    else statFPS.style('color', '#ff3344');

    statEntities.html(`${pursuers.length} M / ${targets.length} P`);
  }
}

// ---- Système d'Explosion Planétaire Avancé --------------------------
function createPlanetaryExplosion(pos, radius, baseColor) {
  // 1. Onde de choc circulaire
  if (shockwavesEnabled) {
    explosions.push({
      type: 'shockwave',
      x: pos.x,
      y: pos.y,
      r: radius * 0.5,
      maxR: radius * (particleQuality === 'ultra' ? 5.2 : 4.2),
      alpha: 255,
      col: [210, 245, 255]
    });
  }

  // 2. Éclats de roche & fragments planétaires
  const countFactor = particleQuality === 'normal' ? 1.0 : particleQuality === 'high' ? 1.8 : 2.6;
  const fragmentCount = floor(radius * countFactor);

  for (let i = 0; i < fragmentCount; i++) {
    const angle = random(TWO_PI);
    const speed = random(1.5, radius * 0.35);
    const life = floor(random(35, 75));
    explosions.push({
      type: 'debris',
      x: pos.x,
      y: pos.y,
      vx: cos(angle) * speed,
      vy: sin(angle) * speed,
      size: random(3, radius * 0.32),
      rot: random(TWO_PI),
      vRot: random(-0.18, 0.18),
      life: life,
      maxLife: life,
      col: random() > 0.4 ? baseColor : [255, random(120, 220), 40]
    });
  }

  // 3. Boule de plasma centrale incandescent
  const plasmaCount = particleQuality === 'normal' ? 8 : 15;
  for (let i = 0; i < plasmaCount; i++) {
    const life = floor(random(15, 32));
    explosions.push({
      type: 'plasma',
      x: pos.x + random(-10, 10),
      y: pos.y + random(-10, 10),
      vx: random(-0.8, 0.8),
      vy: random(-0.8, 0.8),
      size: radius * random(1.3, 2.4),
      life: life,
      maxLife: life,
      col: [255, 240, 180]
    });
  }
}

function updateAndDrawExplosions() {
  for (let i = explosions.length - 1; i >= 0; i--) {
    const e = explosions[i];

    if (e.type === 'shockwave') {
      e.r += (e.maxR - e.r) * 0.12;
      e.alpha -= 8;
      push();
      noFill();
      stroke(e.col[0], e.col[1], e.col[2], e.alpha);
      strokeWeight(3.5);
      circle(e.x, e.y, e.r * 2);
      stroke(255, 255, 255, e.alpha * 0.7);
      strokeWeight(1.2);
      circle(e.x, e.y, (e.r + 4) * 2);
      pop();

      if (e.alpha <= 0) explosions.splice(i, 1);
    } else if (e.type === 'debris') {
      e.x += e.vx;
      e.y += e.vy;
      e.vx *= 0.96;
      e.vy *= 0.96;
      e.rot += e.vRot;
      e.life--;
      const alpha = map(e.life, 0, e.maxLife, 0, 240);

      push();
      translate(e.x, e.y);
      rotate(e.rot);
      noStroke();
      fill(e.col[0], e.col[1], e.col[2], alpha);
      rectMode(CENTER);
      rect(0, 0, e.size, e.size * 0.65);
      pop();

      if (e.life <= 0) explosions.splice(i, 1);
    } else if (e.type === 'plasma') {
      e.x += e.vx;
      e.y += e.vy;
      e.size *= 0.94;
      e.life--;
      const alpha = map(e.life, 0, e.maxLife, 0, 220);

      push();
      noStroke();
      fill(e.col[0], e.col[1], e.col[2], alpha);
      circle(e.x, e.y, e.size);
      pop();

      if (e.life <= 0 || e.size < 1) explosions.splice(i, 1);
    }
  }
}

// ---- Helpers de recherche & interactions ---------------------------
function cibleLaPlusProche(vehicle, cibles) {
  let closest = null;
  let minDist = Infinity;
  for (let i = 0; i < cibles.length; i++) {
    const d = p5.Vector.dist(vehicle.pos, cibles[i].pos);
    if (d < minDist) {
      minDist = d;
      closest = cibles[i];
    }
  }
  return closest;
}

function mouseClicked() {
  getAudioContext();
  loadAudioAssets();
  // Téléporte la première météorite à la position de la souris
  if (pursuers.length > 0) {
    pursuers[0].pos = createVector(mouseX, mouseY);
    pursuers[0].vel.mult(0);
  }
}

function keyPressed() {
  // Touche 'D' ou 'V' : basculer l'affichage des flèches rouge et verte
  if (key === 'd' || key === 'D' || key === 'v' || key === 'V') {
    Vehicle.debug = !Vehicle.debug;
    const chk = select('#chk-arrows');
    if (chk) chk.elt.checked = Vehicle.debug;
  }

  // Touche 'H' : masquer / afficher le panneau HUD
  if (key === 'h' || key === 'H') {
    const panel = select('#controlPanel');
    if (panel) {
      panelVisible = !panelVisible;
      panel.style('display', panelVisible ? 'block' : 'none');
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildSpaceBackground();
  initStarfield();
}
