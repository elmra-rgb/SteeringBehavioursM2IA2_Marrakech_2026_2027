// game3D.js – Complete Game Engine for Cyber Snake 3D
// Handles: screen state machine, starfield, p5 integration, score, HUD, win/lose logic.
// Architecture: p5.js does the 2D rendering (existing steering engine preserved).
//               This file owns the UI state machine on top of it.

'use strict';

/* ═══════════════════════════════════════════
   GAME STATE MACHINE
═══════════════════════════════════════════ */
const GS = {
  MAIN_MENU:    'main_menu',
  SETTINGS:     'settings',
  LEVEL_SELECT: 'level_select',
  TRANSITION:   'transition',
  PLAYING:      'playing',
  PAUSE:        'pause',
  RESULT:       'result',
};

const Game = {
  state: GS.MAIN_MENU,
  score: 0,
  bestScore: parseInt(localStorage.getItem('cs3d_best') || '0', 10),
  combo: 1,
  maxCombo: 1,
  shields: 3,
  orbsCollected: 0,
  orbsNeeded: 6,
  stamina: 100,
  staminaMax: 100,
  level: 'easy',
  paused: false,
  settings: {
    musicVol: 70,
    sfxVol: 80,
    quality: 'medium',
    debug: false,
    speed: 7,
    slowingRadius: 100,
  },

  // Level configurations (mirror of sketch.js levels)
  levels: {
    easy:   { label:'INITIATION', orbsNeeded:6,  mines:2,  drones:0, speed:7,    shields:4, scoreMultiplier:1.0 },
    normal: { label:'PATROUILLE', orbsNeeded:10, mines:5,  drones:2, speed:8.5,  shields:3, scoreMultiplier:1.5 },
    hard:   { label:'VORTEX',     orbsNeeded:16, mines:9,  drones:4, speed:10.5, shields:2, scoreMultiplier:2.5 },
  },

  comboTimer: null,

  addScore(pts) {
    const gained = Math.round(pts * this.combo * this.levels[this.level].scoreMultiplier);
    this.score += gained;
    this.updateHUD();
    this.showComboPopup(gained);
    // Update best score
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem('cs3d_best', this.bestScore);
    }
    // Increment combo
    this.combo = Math.min(this.combo + 1, 5);
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    clearTimeout(this.comboTimer);
    this.comboTimer = setTimeout(() => { this.combo = 1; this.updateHUD(); }, 3000);
    this.updateHUD();
  },

  orbCollected() {
    this.orbsCollected++;
    this.addScore(100);
    this.updateHUD();
    if (this.orbsCollected >= this.orbsNeeded) {
      setTimeout(() => this.victory(), 500);
    }
  },

  hit() {
    this.shields--;
    this.updateHUD();
    // Screen flash red
    screenFlash('#ff3366', 0.5);
    if (this.shields <= 0) {
      setTimeout(() => this.gameOver(), 600);
    }
  },

  victory() {
    this.setState(GS.RESULT, 'victory');
  },

  gameOver() {
    this.setState(GS.RESULT, 'gameover');
  },

  updateHUD() {
    el('hud-score').textContent = this.score.toLocaleString();
    el('hud-best').textContent  = this.bestScore.toLocaleString();
    el('hud-combo').textContent = `x${this.combo}`;
    el('hud-orbs').textContent  = `${this.orbsCollected} / ${this.orbsNeeded}`;
    el('hud-level').textContent = this.levels[this.level]?.label || '';
    // Shields
    const shieldsEl = el('hud-shields');
    if (shieldsEl) {
      const max = 4;
      shieldsEl.innerHTML = '';
      for (let i = 0; i < max; i++) {
        const s = document.createElement('span');
        s.className = 'shield-icon ' + (i < this.shields ? 'active' : 'dead');
        s.textContent = i < this.shields ? '⬢' : '⬡';
        shieldsEl.appendChild(s);
      }
    }
    // Stamina
    const sfill = el('stamina-fill');
    if (sfill) {
      const pct = this.stamina / this.staminaMax * 100;
      sfill.style.width = pct + '%';
      sfill.className = 'stamina-fill' + (pct < 25 ? ' low' : '');
    }
  },

  setState(newState, extra) {
    this.state = newState;
    ScreenManager.show(newState, extra);
  },

  reset() {
    const cfg = this.levels[this.level];
    this.score = 0;
    this.combo = 1;
    this.maxCombo = 1;
    this.shields = cfg.shields;
    this.orbsCollected = 0;
    this.orbsNeeded = cfg.orbsNeeded;
    this.stamina = 100;
    this.updateHUD();
    // Tell sketch to reload level if available
    if (typeof window.reloadLevel === 'function') window.reloadLevel(this.level);
    if (typeof window.Vehicle !== 'undefined') window.Vehicle.debug = this.settings.debug;
  },
};

/* ═══════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════ */
function el(id) { return document.getElementById(id); }

function screenFlash(color = '#fff', alpha = 0.6) {
  const f = document.createElement('div');
  Object.assign(f.style, {
    position: 'fixed', top: 0, left: 0,
    width: '100vw', height: '100vh',
    background: color, opacity: alpha,
    zIndex: 9999, pointerEvents: 'none',
  });
  document.body.appendChild(f);
  gsap.to(f, { opacity: 0, duration: 0.5, onComplete: () => f.remove() });
}

function showComboPopup(pts) {
  const pop = document.createElement('div');
  pop.className = 'combo-popup';
  pop.textContent = `+${pts.toLocaleString()}`;
  pop.style.left = (40 + Math.random() * 20) + '%';
  pop.style.top  = (40 + Math.random() * 20) + '%';
  document.body.appendChild(pop);
  setTimeout(() => pop.remove(), 1300);
}

/* ═══════════════════════════════════════════
   STARFIELD (canvas background)
═══════════════════════════════════════════ */
(function initStarfield() {
  const canvas = el('bg-stars');
  const ctx = canvas.getContext('2d');
  const stars = [];
  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  resize(); window.addEventListener('resize', resize);
  for (let i = 0; i < 320; i++) {
    stars.push({
      x: Math.random(), y: Math.random(),
      r: Math.random() * 1.4,
      a: Math.random(), da: (Math.random() - 0.5) * 0.008,
    });
  }
  function drawStars() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    stars.forEach(s => {
      s.a = Math.max(0.05, Math.min(1, s.a + s.da));
      if (s.a <= 0.05 || s.a >= 1) s.da *= -1;
      ctx.beginPath();
      ctx.arc(s.x * canvas.width, s.y * canvas.height, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${s.a})`;
      ctx.fill();
    });
    requestAnimationFrame(drawStars);
  }
  drawStars();
})();

/* ═══════════════════════════════════════════
   SCREEN MANAGER
═══════════════════════════════════════════ */
const ScreenManager = {
  screens: {},

  register(id, el) { this.screens[id] = el; },

  show(state, extra) {
    // Hide all
    Object.values(this.screens).forEach(s => s.classList.remove('active'));
    el('hud').classList.remove('visible');
    el('hud-stamina').classList.remove('visible');

    switch (state) {
      case GS.MAIN_MENU:    this.screens.main.classList.add('active');    break;
      case GS.SETTINGS:     this.screens.settings.classList.add('active'); break;
      case GS.LEVEL_SELECT: this.screens.levels.classList.add('active');  break;
      case GS.PAUSE:        this.screens.pause.classList.add('active');    break;
      case GS.PLAYING:
        el('hud').classList.add('visible');
        el('hud-stamina').classList.add('visible');
        this.showLevelFlash(Game.levels[Game.level]?.label);
        break;
      case GS.RESULT:
        this.screens.result.classList.add('active');
        this.populateResult(extra);
        break;
    }
  },

  showLevelFlash(label) {
    const flash = el('level-flash');
    flash.textContent = label || '';
    gsap.fromTo(flash,
      { opacity: 0, scale: 0.6 },
      { opacity: 1, scale: 1.1, duration: 0.5, ease: 'power3.out',
        onComplete: () => gsap.to(flash, { opacity: 0, delay: 1.4, duration: 0.6 }) }
    );
  },

  populateResult(type) {
    const isVictory = type === 'victory';
    const title = el('result-title');
    title.textContent = isVictory ? 'VICTOIRE !' : 'GAME OVER';
    title.className = 'result-title ' + (isVictory ? 'victory' : 'game-over');
    // Animate counter
    const target = Game.score;
    let cur = 0;
    const dur = Math.min(2000, target / 2);
    const step = target / (dur / 16);
    const intv = setInterval(() => {
      cur = Math.min(cur + step, target);
      el('res-score').textContent = Math.round(cur).toLocaleString();
      if (cur >= target) clearInterval(intv);
    }, 16);
    el('res-best').textContent  = Game.bestScore.toLocaleString();
    el('res-level').textContent = Game.levels[Game.level]?.label || '-';
    el('res-combo').textContent = `x${Game.maxCombo}`;
    // Flash effect
    screenFlash(isVictory ? '#ffaa00' : '#ff3366', 0.4);
    // Sound cue
    playResultSound(isVictory);
  },
};

/* ═══════════════════════════════════════════
   SOUND ENGINE (Web Audio API – zero deps)
═══════════════════════════════════════════ */
const AudioCtx = window.AudioContext || window.webkitAudioContext
  ? new (window.AudioContext || window.webkitAudioContext)()
  : null;

function playTone(freq, type, duration, vol = 0.3, delay = 0) {
  if (!AudioCtx) return;
  const osc = AudioCtx.createOscillator();
  const gain = AudioCtx.createGain();
  osc.type = type; osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, AudioCtx.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(0.0001, AudioCtx.currentTime + delay + duration);
  osc.connect(gain); gain.connect(AudioCtx.destination);
  osc.start(AudioCtx.currentTime + delay);
  osc.stop(AudioCtx.currentTime + delay + duration + 0.05);
}

function playCollectSound() {
  playTone(880, 'sine', 0.15, 0.3);
  playTone(1320, 'sine', 0.12, 0.2, 0.08);
}

function playHitSound() {
  playTone(140, 'sawtooth', 0.5, 0.5);
  playTone(80, 'triangle', 0.6, 0.4, 0.1);
}

function playResultSound(victory) {
  if (victory) {
    [523, 659, 784, 1047].forEach((f, i) => playTone(f, 'sine', 0.4, 0.25, i * 0.18));
  } else {
    [440, 350, 220, 110].forEach((f, i) => playTone(f, 'sawtooth', 0.5, 0.35, i * 0.2));
  }
}

/* ═══════════════════════════════════════════
   CINEMATIC TRANSITION
═══════════════════════════════════════════ */
function runTransition(label, onMidpoint) {
  return new Promise(resolve => {
    el('trans-label').textContent = label;
    const fill = el('trans-fill');
    fill.style.width = '0%';
    // Show transition screen
    const tScreen = el('screen-transition');
    tScreen.classList.add('active');
    // Animate progress bar
    setTimeout(() => { fill.style.width = '100%'; }, 50);
    // Midpoint callback at 60%
    setTimeout(() => { if (onMidpoint) onMidpoint(); }, 900);
    // Complete after 1.6s
    setTimeout(() => {
      tScreen.classList.remove('active');
      resolve();
    }, 1700);
  });
}

/* ═══════════════════════════════════════════
   BUTTON WIRING
═══════════════════════════════════════════ */
window.addEventListener('DOMContentLoaded', () => {
  // Register screens
  ScreenManager.register('main',     el('screen-main'));
  ScreenManager.register('settings', el('screen-settings'));
  ScreenManager.register('levels',   el('screen-levels'));
  ScreenManager.register('pause',    el('screen-pause'));
  ScreenManager.register('result',   el('screen-result'));

  // Show main menu
  Game.setState(GS.MAIN_MENU);

  // ── MAIN MENU ──
  el('btn-play').onclick = () => {
    Game.setState(GS.LEVEL_SELECT);
  };
  el('btn-settings').onclick = () => {
    Game.setState(GS.SETTINGS);
  };
  el('btn-scores').onclick = () => {
    alert(`🏆 Meilleur Score : ${Game.bestScore.toLocaleString()}\n\nContinue à jouer pour battre le record !`);
  };

  // ── SETTINGS ──
  ['music','sfx','speed','radius'].forEach(id => {
    const inp = el('set-' + id);
    const valEl = el('val-' + id);
    if (inp && valEl) {
      inp.oninput = () => {
        valEl.textContent = inp.value;
        if (id === 'speed') Game.settings.speed = parseFloat(inp.value);
        if (id === 'radius') Game.settings.slowingRadius = parseFloat(inp.value);
      };
    }
  });
  // Segmented buttons (quality / debug)
  document.querySelectorAll('.seg-group').forEach(grp => {
    grp.querySelectorAll('.seg-btn').forEach(btn => {
      btn.onclick = () => {
        grp.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const key = grp.id === 'seg-quality' ? 'quality' : 'debug';
        Game.settings[key] = grp.id === 'seg-debug' ? btn.dataset.val === 'on' : btn.dataset.val;
        if (typeof window.Vehicle !== 'undefined') window.Vehicle.debug = Game.settings.debug;
      };
    });
  });
  el('btn-settings-back').onclick = () => Game.setState(GS.MAIN_MENU);
  el('btn-settings-save').onclick = () => {
    localStorage.setItem('cs3d_settings', JSON.stringify(Game.settings));
    Game.setState(GS.MAIN_MENU);
  };

  // ── LEVEL SELECT ──
  let selectedLevel = 'easy';
  document.querySelectorAll('.level-card').forEach(card => {
    card.onclick = () => {
      document.querySelectorAll('.level-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedLevel = card.dataset.level;
    };
  });
  // Default selection
  document.querySelector('.level-card[data-level="easy"]').classList.add('selected');

  el('btn-levels-back').onclick = () => Game.setState(GS.MAIN_MENU);

  el('btn-levels-start').onclick = async () => {
    Game.level = selectedLevel;
    // Cinematic transition then start
    await runTransition('INITIALISATION DU SECTEUR...', () => {
      Game.reset();
    });
    Game.setState(GS.PLAYING);
  };

  // ── PAUSE ──
  el('btn-pause-hud').onclick = () => {
    if (typeof window.pauseGame === 'function') window.pauseGame(true);
    Game.setState(GS.PAUSE);
  };
  el('btn-resume').onclick = () => {
    if (typeof window.pauseGame === 'function') window.pauseGame(false);
    Game.setState(GS.PLAYING);
  };
  el('btn-restart-pause').onclick = async () => {
    await runTransition('REDÉMARRAGE...', () => { Game.reset(); });
    Game.setState(GS.PLAYING);
  };
  el('btn-menu-pause').onclick = async () => {
    if (typeof window.pauseGame === 'function') window.pauseGame(true);
    await runTransition('RETOUR AU MENU...', () => {});
    Game.setState(GS.MAIN_MENU);
  };

  // ── RESULT ──
  el('btn-result-restart').onclick = async () => {
    await runTransition('REDÉMARRAGE...', () => { Game.reset(); });
    Game.setState(GS.PLAYING);
  };
  el('btn-result-menu').onclick = async () => {
    await runTransition('RETOUR AU MENU...', () => {});
    Game.setState(GS.MAIN_MENU);
  };

  // ── KEYBOARD shortcuts ──
  window.addEventListener('keydown', e => {
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      if (Game.state === GS.PLAYING) {
        if (typeof window.pauseGame === 'function') window.pauseGame(true);
        Game.setState(GS.PAUSE);
      } else if (Game.state === GS.PAUSE) {
        if (typeof window.pauseGame === 'function') window.pauseGame(false);
        Game.setState(GS.PLAYING);
      }
    }
  });

  // Load saved settings
  try {
    const saved = JSON.parse(localStorage.getItem('cs3d_settings') || '{}');
    Object.assign(Game.settings, saved);
  } catch(e) {}

  // Expose API for sketch.js to call
  window.Game = Game;
  window.GS   = GS;
  window.playCollectSound = playCollectSound;
  window.playHitSound     = playHitSound;
  window.screenFlash      = screenFlash;

  // HUD initial update
  Game.updateHUD();
});
