// ui/GameUI.js – Full Game State Machine, 5-Level Progression, Score, Settings, Victory & Game Over
import { CyberSnake3DEngine, LEVEL_CONFIGS, LEVEL_ORDER } from '../main.js';
import { AudioEngine3D } from '../AudioEngine3D.js';
import { ResultTextAnimator } from './ResultTextAnimator.js';

const GS = {
  MAIN_MENU: 'main',
  SETTINGS: 'settings',
  SCORES: 'scores',
  LEVEL_SELECT: 'levels',
  PLAYING: 'playing',
  PAUSE: 'pause',
  RESULT: 'result',
};

const el = (id) => document.getElementById(id);

class GameUIController {
  constructor() {
    this.state = GS.MAIN_MENU;
    this.selectedLevel = 'lvl1';
    this.score = 0;
    this.combo = 1;
    this.maxCombo = 1;
    this.shields = 4;
    this.orbsCollected = 0;
    this.orbsNeeded = 6;
    this.comboTimer = null;

    this.maxUnlocked = Math.max(1, parseInt(localStorage.getItem('cs3d_unlocked') || '1', 10));
    this.bestScore = parseInt(localStorage.getItem('cs3d_best') || '0', 10);
    this.leaderboard = JSON.parse(localStorage.getItem('cs3d_board') || '[]');
    this.settings = {
      musicVol: 70,
      sfxVol: 80,
      quality: 'medium',
      debug: false,
      speed: 7,
      maxForce: 0.55,
      slowingRadius: 100,
    };
    try {
      Object.assign(this.settings, JSON.parse(localStorage.getItem('cs3d_settings') || '{}'));
    } catch (_) { }
    // Toujours démarrer avec le mode Debug désactivé avant l'appui sur [D]
    this.settings.debug = false;

    this.audio = new AudioEngine3D();
    this.audio.setVolumes(this.settings.musicVol, this.settings.sfxVol);

    this.resultAnimator = new ResultTextAnimator(el('result-text-canvas'));

    this.engine = new CyberSnake3DEngine({
      onOrbCollected: (orb) => this.handleOrbCollected(orb),
      onHit: () => this.handlePlayerHit(),
      onFatalHit: () => this.handleFatalHit(),
      onElimination: () => this.handleElimination(),
      onStamina: (pct) => this.updateStaminaBar(pct),
      onDebugChange: (enabled) => this._syncDebugState(enabled),
      onDebugTelemetry: (t) => this._updateDebugHUD(t),
      onMagnetTick: (sec) => this._updateMagnetBadge(sec),
      onEdgeDanger: (danger) => this._updateEdgeDanger(danger),
    });
    this.engine.setQuality(this.settings.quality);
    this.engine.setPhysicsSettings(this.settings.speed, this.settings.slowingRadius, this.settings.maxForce);
    this.engine.setDebug(this.settings.debug);

    this.screens = {
      main: el('screen-main'),
      settings: el('screen-settings'),
      scores: el('screen-scores'),
      levels: el('screen-levels'),
      pause: el('screen-pause'),
      result: el('screen-result'),
    };

    this._syncSettingsUI();
    this._refreshLevelCards();
    this._bindEvents();
    this.showScreen(GS.MAIN_MENU);
    this.updateHUD();
  }

  _refreshLevelCards() {
    const banner = el('campaign-progress-text');
    if (banner) {
      banner.textContent = `AVANCEMENT CAMPAGNE : ${this.maxUnlocked} / ${LEVEL_ORDER.length} NIVEAUX DÉBLOQUÉS`;
    }
    document.querySelectorAll('.level-card').forEach((card) => {
      const cfg = LEVEL_CONFIGS[card.dataset.level];
      const locked = cfg && cfg.index > this.maxUnlocked;
      card.classList.toggle('locked', locked);
      card.classList.toggle('selected', card.dataset.level === this.selectedLevel);
    });
  }

  showScreen(newState, extra = null) {
    this.state = newState;
    if (newState !== GS.RESULT) {
      this.resultAnimator.stop();
    }
    Object.values(this.screens).forEach((s) => s && s.classList.remove('active'));
    el('hud').classList.remove('visible');
    el('hud-stamina').classList.remove('visible');
    if (el('hud-debug')) el('hud-debug').classList.remove('visible');
    if (el('hud-control-panel')) el('hud-control-panel').classList.remove('visible');

    if (newState === GS.PLAYING) {
      el('hud').classList.add('visible');
      el('hud-stamina').classList.add('visible');
      if (this.settings.debug) {
        if (el('hud-debug')) el('hud-debug').classList.add('visible');
        if (el('hud-control-panel')) {
          el('hud-control-panel').classList.add('visible');
          el('hud-control-panel').classList.remove('collapsed');
        }
      }
      this._flashLevelBanner(LEVEL_CONFIGS[this.selectedLevel].label);
    } else if (newState === GS.LEVEL_SELECT) {
      this._refreshLevelCards();
      this.screens.levels.classList.add('active');
    } else if (newState === GS.SCORES) {
      this._renderLeaderboard();
      this.screens.scores.classList.add('active');
    } else if (newState === GS.RESULT) {
      this._populateResult(extra === 'victory');
      this.screens.result.classList.add('active');
    } else if (this.screens[newState]) {
      this.screens[newState].classList.add('active');
    }
    this._focusDefaultButton(newState);
  }

  _getNavItems(state) {
    if (state === GS.MAIN_MENU) {
      return [el('btn-play'), el('btn-settings'), el('btn-scores')].filter(Boolean);
    }
    if (state === GS.PAUSE) {
      return [el('btn-resume'), el('btn-restart-pause'), el('btn-menu-pause')].filter(Boolean);
    }
    if (state === GS.RESULT) {
      return [el('btn-next-level'), el('btn-result-restart'), el('btn-result-menu')]
        .filter((b) => b && b.style.display !== 'none');
    }
    if (state === GS.SCORES) {
      return [el('btn-scores-back')].filter(Boolean);
    }
    if (state === GS.LEVEL_SELECT) {
      return [el('btn-levels-start'), el('btn-levels-back')].filter(Boolean);
    }
    if (state === GS.SETTINGS) {
      return [
        el('set-music'), el('set-sfx'), el('seg-quality'), el('seg-debug'),
        el('set-speed'), el('set-force'), el('set-radius'),
        el('btn-settings-save'), el('btn-settings-back'),
      ].filter(Boolean);
    }
    return [];
  }

  _focusDefaultButton(state) {
    document.querySelectorAll('.kb-focus').forEach((n) => n.classList.remove('kb-focus'));
    const items = this._getNavItems(state);
    this._navIndex = 0;
    if (items.length > 0) {
      items[0].classList.add('kb-focus');
      if (typeof items[0].focus === 'function') items[0].focus({ preventScroll: true });
    }
  }

  _moveMenuFocus(delta) {
    const items = this._getNavItems(this.state);
    if (items.length === 0) return;
    document.querySelectorAll('.kb-focus').forEach((n) => n.classList.remove('kb-focus'));
    this._navIndex = ((this._navIndex || 0) + delta + items.length) % items.length;
    const target = items[this._navIndex];
    target.classList.add('kb-focus');
    if (typeof target.focus === 'function') target.focus({ preventScroll: true });
    this.audio.playClick();
  }

  _activateMenuFocus() {
    const items = this._getNavItems(this.state);
    if (items.length === 0) return;
    const target = items[this._navIndex || 0];
    if (!target) return;
    if (target.tagName === 'BUTTON') {
      target.click();
    } else if (this.state === GS.SETTINGS) {
      const saveBtn = el('btn-settings-save');
      if (saveBtn) saveBtn.click();
    }
  }

  _flashLevelBanner(text) {
    const flash = el('level-flash');
    if (!flash || !window.gsap) return;
    flash.textContent = text;
    window.gsap.fromTo(
      flash,
      { opacity: 0, scale: 0.7 },
      {
        opacity: 1,
        scale: 1.08,
        duration: 0.45,
        ease: 'power3.out',
        onComplete: () => window.gsap.to(flash, { opacity: 0, delay: 1.1, duration: 0.5 }),
      }
    );
  }

  async _runCinematicTransition(label, onMidpoint) {
    this.audio.playTransition();
    el('trans-label').textContent = label;
    const fill = el('trans-fill');
    fill.style.width = '0%';
    el('screen-transition').classList.add('active');

    await new Promise((r) => setTimeout(r, 40));
    fill.style.width = '100%';
    await new Promise((r) => setTimeout(r, 650));
    if (onMidpoint) onMidpoint();
    await new Promise((r) => setTimeout(r, 650));
    el('screen-transition').classList.remove('active');
  }

  async launchSelectedLevel(keepScore = false) {
    const cfg = LEVEL_CONFIGS[this.selectedLevel] || LEVEL_CONFIGS.lvl1;
    if (!keepScore) {
      this.score = 0;
      this.maxCombo = 1;
    }
    this.combo = 1;
    this.shields = cfg.shields;
    this.orbsCollected = 0;
    this.orbsNeeded = cfg.orbsNeeded;
    this.killStreak = 0;
    this._edgeWarnShown = false;
    this._updateMagnetBadge(0);

    await this._runCinematicTransition(`${cfg.label}...`, () => {
      this.engine.startLevel(
        this.selectedLevel,
        null,
        this.settings.slowingRadius,
        this.settings.maxForce
      );
      this._syncControlSliders();
      this.updateHUD();
    });
    this.showScreen(GS.PLAYING);
  }

  handleOrbCollected(orb) {
    if (this.state !== GS.PLAYING) return;
    const cfg = LEVEL_CONFIGS[this.selectedLevel];

    if (orb.type === 'shield') {
      this.shields = Math.min(4, this.shields + 1);
      this.audio.playShieldUp();
      this._showEventBanner('🛡 BOUCLIER RESTAURÉ !');
    } else if (orb.type === 'magnet') {
      this.audio.playShieldUp();
      this._showEventBanner('🧲 AIMANT ACTIF (9s) !');
    } else if (orb.type === 'super') {
      this.audio.playCollect(this.combo + 1);
      this._showEventBanner('🍎 SUPER FRUIT (+2 FRUITS) !');
    } else {
      this.audio.playCollect(this.combo);
    }

    const fruitValue = orb.type === 'super' ? 2 : 1;
    this.orbsCollected = Math.min(this.orbsNeeded, this.orbsCollected + fruitValue);
    const gained = Math.round(orb.points * this.combo * cfg.scoreMultiplier);
    this.score += gained;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem('cs3d_best', String(this.bestScore));
    }

    this._showScorePopup(gained);
    const prevCombo = this.combo;
    this.combo = Math.min(8, this.combo + 1);
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.engine.frenzyActive = this.combo >= 5;

    if (prevCombo < 5 && this.combo >= 5) {
      this._showEventBanner('🔥 MODE FRÉNÉSIE ! TURBO RECHARGE x2');
    }
    const frenzyBadge = el('hud-frenzy-badge');
    if (frenzyBadge) frenzyBadge.style.display = this.combo >= 5 ? 'inline-block' : 'none';

    clearTimeout(this.comboTimer);
    this.comboTimer = setTimeout(() => {
      this.combo = 1;
      this.engine.frenzyActive = false;
      if (frenzyBadge) frenzyBadge.style.display = 'none';
      this.updateHUD();
    }, 3800);

    this.updateHUD();

    if (this.orbsCollected >= this.orbsNeeded) {
      this._finishGame(true);
    }
  }

  handlePlayerHit() {
    if (this.state !== GS.PLAYING) return;
    this.shields--;
    this.combo = 1;
    this.audio.playHit();
    this._screenFlash('#ff3366', 0.45);
    this.updateHUD();

    if (this.shields <= 0) {
      this._finishGame(false);
    }
  }

  handleFatalHit() {
    if (this.state !== GS.PLAYING) return;
    this.shields = 0;
    this.combo = 1;
    this.audio.playHit();
    this._screenFlash('#ff3366', 0.6);
    this.updateHUD();
    this._finishGame(false);
  }

  handleElimination() {
    if (this.state !== GS.PLAYING) return;
    this.audio.playElimination();
    this.killStreak = (this.killStreak || 0) + 1;
    const bonus = 500 * this.killStreak;
    this.score += bonus;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      localStorage.setItem('cs3d_best', String(this.bestScore));
    }
    const label = this.killStreak >= 3
      ? `💀 TRIPLE ÉLIMINATION +${bonus} !`
      : this.killStreak === 2
        ? `⚡ DOUBLE ÉLIMINATION +${bonus} !`
        : `⚡ ÉLIMINATION +${bonus} !`;
    this._showScorePopup(label);
    this._showEventBanner(label);
    this.updateHUD();
  }

  _updateMagnetBadge(sec) {
    const badge = el('hud-magnet-badge');
    const secEl = el('hud-magnet-sec');
    if (!badge) return;
    if (sec > 0) {
      badge.style.display = 'inline-block';
      if (secEl) secEl.textContent = `${sec}s`;
    } else {
      badge.style.display = 'none';
    }
  }

  _updateEdgeDanger(danger) {
    if (danger && !this._edgeWarnShown) {
      this._edgeWarnShown = true;
      this._showEventBanner('⚠️ ATTENTION : PROCHE DU BORD !');
    } else if (!danger) {
      this._edgeWarnShown = false;
    }
  }

  _showEventBanner(text) {
    const banner = el('hud-event-banner');
    if (!banner) return;
    banner.textContent = text;
    banner.classList.add('show');
    clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => banner.classList.remove('show'), 2100);
  }

  _finishGame(isVictory) {
    this.engine.isPaused = true;
    const cfg = LEVEL_CONFIGS[this.selectedLevel];

    if (isVictory) {
      this.audio.playVictory();
      this.score += 500 * cfg.index;
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        localStorage.setItem('cs3d_best', String(this.bestScore));
      }
      if (cfg.index >= this.maxUnlocked && cfg.index < LEVEL_ORDER.length) {
        this.maxUnlocked = cfg.index + 1;
        localStorage.setItem('cs3d_unlocked', String(this.maxUnlocked));
      }
    } else {
      this.audio.playGameOver();
    }

    this.leaderboard.push({
      score: this.score,
      level: cfg.label,
      result: isVictory ? 'VICTOIRE' : 'GAME OVER',
    });
    this.leaderboard.sort((a, b) => b.score - a.score);
    this.leaderboard = this.leaderboard.slice(0, 5);
    localStorage.setItem('cs3d_board', JSON.stringify(this.leaderboard));

    setTimeout(() => {
      this.showScreen(GS.RESULT, isVictory ? 'victory' : 'gameover');
    }, 450);
  }

  _populateResult(isVictory) {
    const cfg = LEVEL_CONFIGS[this.selectedLevel];
    const hasNext = isVictory && cfg.index < LEVEL_ORDER.length;

    const nextBtn = el('btn-next-level');
    if (nextBtn) nextBtn.style.display = hasNext ? 'inline-block' : 'none';

    const labelText = isVictory
      ? (hasNext ? `NIVEAU ${cfg.index} RÉUSSI !` : 'VICTOIRE !')
      : 'GAME OVER';
    const color = isVictory ? '#f1c40f' : '#e74c3c';

    // Animate in points first, then morph into solid crisp text
    this.resultAnimator.play(labelText, color);

    el('res-score').textContent = this.score.toLocaleString();
    el('res-best').textContent = this.bestScore.toLocaleString();
    el('res-level').textContent = `${cfg.index} / ${LEVEL_ORDER.length}`;
    el('res-combo').textContent = `x${this.maxCombo}`;
    this._screenFlash(color, 0.3);
  }

  _renderLeaderboard() {
    const list = el('scores-list');
    if (!list) return;
    if (this.leaderboard.length === 0) {
      list.innerHTML = '<div style="text-align:center;opacity:0.6;padding:1rem;">Aucun score enregistré. Lancez une partie !</div>';
      return;
    }
    list.innerHTML = this.leaderboard
      .map((entry, idx) => `
        <div class="setting-row" style="margin-bottom:0.6rem;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:0.4rem;">
          <span class="setting-label">#${idx + 1} · ${entry.level}</span>
          <span style="color:${entry.result === 'VICTOIRE' ? '#2ecc71' : '#e74c3c'};font-size:0.8rem;font-weight:700;">${entry.result}</span>
          <span class="setting-val">${entry.score.toLocaleString()}</span>
        </div>
      `).join('');
  }

  updateHUD() {
    const cfg = LEVEL_CONFIGS[this.selectedLevel] || LEVEL_CONFIGS.lvl1;
    el('hud-score').textContent = this.score.toLocaleString();
    el('hud-best').textContent = this.bestScore.toLocaleString();
    el('hud-combo').textContent = `x${this.combo}`;
    el('hud-orbs').textContent = `${this.orbsCollected} / ${this.orbsNeeded}`;
    el('hud-level').textContent = `${cfg.index} / ${LEVEL_ORDER.length}`;

    const progFill = el('hud-progress-fill');
    if (progFill) {
      const pct = Math.min(100, (this.orbsCollected / Math.max(1, this.orbsNeeded)) * 100);
      progFill.style.width = `${pct}%`;
    }

    const shieldsEl = el('hud-shields');
    if (shieldsEl) {
      shieldsEl.innerHTML = '';
      for (let i = 0; i < 4; i++) {
        const s = document.createElement('span');
        s.className = 'shield-icon ' + (i < this.shields ? 'active' : 'dead');
        s.textContent = i < this.shields ? '⬢' : '⬡';
        shieldsEl.appendChild(s);
      }
    }
  }

  updateStaminaBar(pct) {
    const bar = el('stamina-fill');
    if (!bar) return;
    bar.style.width = `${pct}%`;
    bar.className = 'stamina-fill' + (pct < 25 ? ' low' : '');
  }

  _showScorePopup(pts) {
    const pop = document.createElement('div');
    pop.className = 'combo-popup';
    pop.textContent = typeof pts === 'number' ? `+${pts.toLocaleString()}` : pts;
    pop.style.left = (42 + Math.random() * 16) + '%';
    pop.style.top = (36 + Math.random() * 16) + '%';
    document.body.appendChild(pop);
    setTimeout(() => pop.remove(), 1150);
  }

  _screenFlash(color, alpha) {
    const f = document.createElement('div');
    Object.assign(f.style, {
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      background: color, opacity: alpha, zIndex: 9999, pointerEvents: 'none',
    });
    document.body.appendChild(f);
    if (window.gsap) window.gsap.to(f, { opacity: 0, duration: 0.45, onComplete: () => f.remove() });
    else setTimeout(() => f.remove(), 350);
  }

  _syncDebugState(enabled) {
    this.settings.debug = enabled;
    const show = enabled && this.state === GS.PLAYING;
    const dbgHud = el('hud-debug');
    if (dbgHud) dbgHud.classList.toggle('visible', show);
    if (el('ctrl-debug')) el('ctrl-debug').classList.toggle('active', enabled);
    document.querySelectorAll('#seg-debug .seg-btn').forEach(b => {
      b.classList.toggle('active', (b.dataset.val === 'on') === enabled);
    });

    // Afficher/masquer le panneau de contrôle en même temps que le mode Debug [D]
    const ctrlPanel = el('hud-control-panel');
    if (ctrlPanel) {
      ctrlPanel.classList.toggle('visible', show);
      ctrlPanel.classList.toggle('collapsed', !show);
    }
  }

  _syncControlSliders() {
    const params = this.engine.simParams;
    if (!params) return;
    document.querySelectorAll('#ctrl-body input[data-param]').forEach((inp) => {
      const p = inp.dataset.param;
      if (params[p] !== undefined) {
        inp.value = params[p];
        const valSpan = inp.parentElement.querySelector('.ctrl-val');
        if (valSpan) valSpan.textContent = params[p];
      }
    });
  }

  _updateDebugHUD(t) {
    if (!t) return;
    if (el('dbg-behavior')) el('dbg-behavior').textContent = t.behavior || 'Seek';
    if (el('dbg-pos')) el('dbg-pos').textContent = `${Math.round(t.x)}, ${Math.round(t.z)}`;
    if (el('dbg-vel')) el('dbg-vel').textContent = `${t.speed.toFixed(2)} / ${t.maxSpeed.toFixed(1)}`;
    if (el('dbg-acc')) el('dbg-acc').textContent = (t.acc || 0).toFixed(3);
    if (el('dbg-force-val')) el('dbg-force-val').textContent = `${t.force.toFixed(2)} / ${t.maxForce.toFixed(2)}`;
    if (el('dbg-target-dist')) el('dbg-target-dist').textContent = `${Math.round(t.targetDist || 0)} u`;
    if (el('dbg-env-det')) el('dbg-env-det').textContent = `${t.neighbors || 0} / ${t.obstacles || 0}`;
    if (el('dbg-forces-detail')) el('dbg-forces-detail').textContent = `${(t.fPrimary || 0).toFixed(2)} / ${(t.fAvoid || 0).toFixed(2)}`;
    if (el('dbg-ent')) el('dbg-ent').textContent = `${t.aiCount} IA · ${t.droneCount} Frelons`;
  }

  _syncSettingsUI() {
    el('set-music').value = this.settings.musicVol;
    el('val-music').textContent = this.settings.musicVol;
    el('set-sfx').value = this.settings.sfxVol;
    el('val-sfx').textContent = this.settings.sfxVol;
    el('set-speed').value = this.settings.speed;
    el('val-speed').textContent = this.settings.speed;
    if (el('set-force')) {
      el('set-force').value = this.settings.maxForce;
      el('val-force').textContent = this.settings.maxForce;
    }
    el('set-radius').value = this.settings.slowingRadius;
    el('val-radius').textContent = this.settings.slowingRadius;

    document.querySelectorAll('#seg-quality .seg-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.val === this.settings.quality);
    });
    this._syncDebugState(this.settings.debug);
  }

  _bindEvents() {
    el('btn-play').onclick = () => { this.audio.playClick(); this.showScreen(GS.LEVEL_SELECT); };
    el('btn-settings').onclick = () => { this.audio.playClick(); this.showScreen(GS.SETTINGS); };
    el('btn-scores').onclick = () => { this.audio.playClick(); this.showScreen(GS.SCORES); };
    el('btn-scores-back').onclick = () => { this.audio.playClick(); this.showScreen(GS.MAIN_MENU); };

    ['music', 'sfx', 'speed', 'force', 'radius'].forEach((k) => {
      const inp = el('set-' + k);
      const val = el('val-' + k);
      if (!inp) return;
      inp.oninput = () => {
        val.textContent = inp.value;
        if (k === 'music') this.settings.musicVol = Number(inp.value);
        if (k === 'sfx') this.settings.sfxVol = Number(inp.value);
        if (k === 'speed') this.settings.speed = Number(inp.value);
        if (k === 'force') this.settings.maxForce = Number(inp.value);
        if (k === 'radius') this.settings.slowingRadius = Number(inp.value);
        this.audio.setVolumes(this.settings.musicVol, this.settings.sfxVol);
        this.engine.setPhysicsSettings(this.settings.speed, this.settings.slowingRadius, this.settings.maxForce);
      };
    });

    // Interactive Control Panel bindings (real-time parameters & simulation controls)
    const ctrlPanel = el('hud-control-panel');
    if (el('ctrl-toggle-btn') && ctrlPanel) {
      el('ctrl-toggle-btn').onclick = () => {
        this.audio.playClick();
        ctrlPanel.classList.toggle('collapsed');
      };
    }

    document.querySelectorAll('#ctrl-body input[data-param]').forEach((inp) => {
      const valSpan = inp.parentElement.querySelector('.ctrl-val');
      inp.oninput = () => {
        const param = inp.dataset.param;
        const val = Number(inp.value);
        if (valSpan) valSpan.textContent = val;
        this.engine.setSimParams({ [param]: val });
        if (param === 'maxSpeed') {
          this.settings.speed = val;
          if (el('set-speed')) el('set-speed').value = val;
          if (el('val-speed')) el('val-speed').textContent = val;
        } else if (param === 'maxForce') {
          this.settings.maxForce = val;
          if (el('set-force')) el('set-force').value = val;
          if (el('val-force')) el('val-force').textContent = val;
        } else if (param === 'slowingRadius') {
          this.settings.slowingRadius = val;
          if (el('set-radius')) el('set-radius').value = val;
          if (el('val-radius')) el('val-radius').textContent = val;
        }
      };
    });

    if (el('ctrl-play-pause')) {
      el('ctrl-play-pause').onclick = () => {
        this.audio.playClick();
        this.engine.isPaused = !this.engine.isPaused;
        el('ctrl-play-pause').textContent = this.engine.isPaused ? '▶' : '⏸';
      };
    }
    if (el('ctrl-restart')) {
      el('ctrl-restart').onclick = () => { this.audio.playClick(); this.launchSelectedLevel(false); };
    }
    if (el('ctrl-debug')) {
      el('ctrl-debug').onclick = () => {
        this.audio.playClick();
        this.engine.setDebug(!this.settings.debug);
      };
    }
    if (el('ctrl-effects')) {
      el('ctrl-effects').onclick = () => {
        this.audio.playClick();
        const next = !this.engine.simParams.effectsEnabled;
        this.engine.setSimParams({ effectsEnabled: next });
        el('ctrl-effects').classList.toggle('active', next);
      };
    }
    if (el('ctrl-reset')) {
      el('ctrl-reset').onclick = () => {
        this.audio.playClick();
        const defaults = this.engine.resetSimParams();
        document.querySelectorAll('#ctrl-body input[data-param]').forEach((inp) => {
          const p = inp.dataset.param;
          if (defaults[p] !== undefined) {
            inp.value = defaults[p];
            const valSpan = inp.parentElement.querySelector('.ctrl-val');
            if (valSpan) valSpan.textContent = defaults[p];
          }
        });
      };
    }
    if (el('ctrl-add-ai')) el('ctrl-add-ai').onclick = () => { this.audio.playClick(); this.engine.addAISnake(); };
    if (el('ctrl-rem-ai')) el('ctrl-rem-ai').onclick = () => { this.audio.playClick(); this.engine.removeAISnake(); };
    if (el('ctrl-add-drone')) el('ctrl-add-drone').onclick = () => { this.audio.playClick(); this.engine.addDrone(); };
    if (el('ctrl-rem-drone')) el('ctrl-rem-drone').onclick = () => { this.audio.playClick(); this.engine.removeDrone(); };

    document.querySelectorAll('.seg-group').forEach((grp) => {
      grp.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.onclick = () => {
          this.audio.playClick();
          grp.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          if (grp.id === 'seg-quality') {
            this.settings.quality = btn.dataset.val;
            this.engine.setQuality(this.settings.quality);
          } else {
            this.settings.debug = btn.dataset.val === 'on';
            this.engine.setDebug(this.settings.debug);
          }
        };
      });
    });

    el('btn-settings-back').onclick = () => { this.audio.playClick(); this.showScreen(GS.MAIN_MENU); };
    el('btn-settings-save').onclick = () => {
      this.audio.playClick();
      localStorage.setItem('cs3d_settings', JSON.stringify(this.settings));
      this.showScreen(GS.MAIN_MENU);
    };

    document.querySelectorAll('.level-card').forEach((card) => {
      card.onclick = () => {
        const cfg = LEVEL_CONFIGS[card.dataset.level];
        if (cfg && cfg.index > this.maxUnlocked) return;
        this.audio.playClick();
        this.selectedLevel = card.dataset.level;
        this._refreshLevelCards();
      };
    });
    el('btn-levels-back').onclick = () => { this.audio.playClick(); this.showScreen(GS.MAIN_MENU); };
    el('btn-levels-start').onclick = () => { this.audio.playClick(); this.launchSelectedLevel(false); };

    el('btn-pause-hud').onclick = () => {
      this.audio.playClick();
      this.engine.isPaused = true;
      this.showScreen(GS.PAUSE);
    };
    el('btn-resume').onclick = () => {
      this.audio.playClick();
      this.engine.isPaused = false;
      this.showScreen(GS.PLAYING);
    };
    el('btn-restart-pause').onclick = () => { this.audio.playClick(); this.launchSelectedLevel(false); };
    el('btn-menu-pause').onclick = async () => {
      this.audio.playClick();
      await this._runCinematicTransition('RETOUR AU MENU...', () => this.engine.stopToMenu());
      this.showScreen(GS.MAIN_MENU);
    };

    el('btn-next-level').onclick = () => {
      this.audio.playClick();
      const idx = LEVEL_ORDER.indexOf(this.selectedLevel);
      if (idx >= 0 && idx + 1 < LEVEL_ORDER.length) {
        this.selectedLevel = LEVEL_ORDER[idx + 1];
        this.launchSelectedLevel(true);
      }
    };
    el('btn-result-restart').onclick = () => { this.audio.playClick(); this.launchSelectedLevel(false); };
    el('btn-result-menu').onclick = async () => {
      this.audio.playClick();
      await this._runCinematicTransition('RETOUR AU MENU...', () => this.engine.stopToMenu());
      this.showScreen(GS.MAIN_MENU);
    };

    window.addEventListener('keydown', (e) => {
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (this.state === GS.PLAYING) {
          this.engine.isPaused = true;
          this.showScreen(GS.PAUSE);
          return;
        } else if (this.state === GS.PAUSE) {
          this.engine.isPaused = false;
          this.showScreen(GS.PLAYING);
          return;
        } else if (this.state === GS.SETTINGS || this.state === GS.SCORES || this.state === GS.LEVEL_SELECT) {
          this.audio.playClick();
          this.showScreen(GS.MAIN_MENU);
          return;
        }
      }

      // Navigation clavier complète dans les menus (sans souris)
      if (this.state === GS.PLAYING) return;

      if (e.code === 'ArrowDown') {
        e.preventDefault();
        this._moveMenuFocus(1);
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        this._moveMenuFocus(-1);
      } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        const dir = e.code === 'ArrowRight' ? 1 : -1;
        if (this.state === GS.LEVEL_SELECT) {
          e.preventDefault();
          const unlocked = LEVEL_ORDER.filter((k) => LEVEL_CONFIGS[k].index <= this.maxUnlocked);
          const idx = Math.max(0, unlocked.indexOf(this.selectedLevel));
          this.selectedLevel = unlocked[(idx + dir + unlocked.length) % unlocked.length];
          this._refreshLevelCards();
          this.audio.playClick();
        } else if (this.state === GS.RESULT) {
          e.preventDefault();
          this._moveMenuFocus(dir);
        } else if (this.state === GS.SETTINGS) {
          const items = this._getNavItems(GS.SETTINGS);
          const active = items[this._navIndex || 0];
          if (active && active.tagName === 'INPUT') {
            e.preventDefault();
            const step = Number(active.step) || 1;
            const min = Number(active.min);
            const max = Number(active.max);
            active.value = Math.min(max, Math.max(min, Number(active.value) + dir * step));
            active.dispatchEvent(new Event('input'));
          } else if (active && active.classList.contains('seg-group')) {
            e.preventDefault();
            const btns = Array.from(active.querySelectorAll('.seg-btn'));
            const cur = btns.findIndex((b) => b.classList.contains('active'));
            const next = btns[(cur + dir + btns.length) % btns.length];
            if (next) next.click();
          }
        }
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        this._activateMenuFocus();
      } else if (e.code === 'Backspace' && (this.state === GS.SETTINGS || this.state === GS.SCORES || this.state === GS.LEVEL_SELECT)) {
        e.preventDefault();
        this.audio.playClick();
        this.showScreen(GS.MAIN_MENU);
      }
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new GameUIController();
});
