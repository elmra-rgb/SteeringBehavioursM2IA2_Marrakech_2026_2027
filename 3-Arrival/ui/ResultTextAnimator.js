// ui/ResultTextAnimator.js – Animates text as Reynolds-arriving particles, then morphs cleanly into solid text

export class ResultTextAnimator {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rafId = null;
    this.particles = [];
    this.text = '';
    this.color = '#ffaa00';
    this.fontSize = 84;
    this.startTime = 0;
  }

  play(text, color = '#ffaa00') {
    this.stop();
    this.text = text;
    this.color = color;
    this.startTime = performance.now();

    const w = (this.canvas.width = Math.min(window.innerWidth * 0.92, 920));
    const h = (this.canvas.height = 170);
    this.fontSize = Math.max(42, Math.min(88, Math.floor(w / Math.max(6, text.length * 0.72))));

    // Sample points from offscreen solid text
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    octx.fillStyle = '#ffffff';
    octx.font = `900 ${this.fontSize}px Orbitron, sans-serif`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillText(text, w / 2, h / 2);

    const imgData = octx.getImageData(0, 0, w, h).data;
    this.particles = [];
    const step = 4; // Dense sampling for crisp letter formation

    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const alpha = imgData[(y * w + x) * 4 + 3];
        if (alpha > 140) {
          const angle = Math.random() * Math.PI * 2;
          const dist = 120 + Math.random() * 240;
          this.particles.push({
            x: x + Math.cos(angle) * dist,
            y: y + Math.sin(angle) * dist,
            vx: 0,
            vy: 0,
            tx: x,
            ty: y,
            maxSpeed: 12 + Math.random() * 6,
            maxForce: 0.9 + Math.random() * 0.5,
            r: 2.1,
          });
        }
      }
    }

    const loop = () => {
      this._render();
      this.rafId = requestAnimationFrame(loop);
    };
    loop();
  }

  _render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    const elapsed = (performance.now() - this.startTime) / 1000;
    // Phase 1 (0..1.45s): points arrive via Reynolds steering
    // Phase 2 (1.45..2.05s): solid text fades in while points fade out completely
    const solidAlpha = elapsed < 1.35 ? 0 : Math.min(1, (elapsed - 1.35) / 0.6);
    const pointsAlpha = 1 - solidAlpha;

    if (pointsAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = pointsAlpha;
      ctx.fillStyle = this.color;
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        // Reynolds arrive()
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const d = Math.hypot(dx, dy);
        let desiredSpeed = p.maxSpeed;
        if (d < 60) desiredSpeed = (d / 60) * p.maxSpeed;
        if (d > 0.2) {
          const desX = (dx / d) * desiredSpeed;
          const desY = (dy / d) * desiredSpeed;
          let sx = desX - p.vx;
          let sy = desY - p.vy;
          const sMag = Math.hypot(sx, sy);
          if (sMag > p.maxForce) {
            sx = (sx / sMag) * p.maxForce;
            sy = (sy / sMag) * p.maxForce;
          }
          p.vx += sx;
          p.vy += sy;
        } else {
          p.vx *= 0.5;
          p.vy *= 0.5;
        }
        p.x += p.vx;
        p.y += p.vy;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (solidAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = solidAlpha;
      ctx.font = `900 ${this.fontSize}px Orbitron, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 24;
      ctx.fillStyle = this.color;
      ctx.fillText(this.text, w / 2, h / 2);
      ctx.restore();
    }
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}

export default ResultTextAnimator;
