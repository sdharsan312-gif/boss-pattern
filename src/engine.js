import { COLORS, GAME_HEIGHT, GAME_WIDTH } from './config.js';
import { Boss, circlesCollide, Particle, Player } from './entities.js';
import { InputHandler } from './input.js';
import { PatternController } from './patterns.js';

export class GameEngine {
  constructor(canvas, uiCallbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ui = uiCallbacks;

    this.input = new InputHandler(canvas);
    this.input.onPauseToggle = () => this.togglePause();
    this.input.onRestart = () => {
      if (this.state === 'playing' || this.state === 'gameover' || this.state === 'victory') {
        this.start();
      }
    };

    this.player = new Player();
    this.boss = new Boss();
    this.patterns = new PatternController();

    this.bullets = [];
    this.particles = [];
    this.stars = this._createStars(55);

    this.state = 'menu'; // menu | playing | paused | gameover | victory
    this.score = 0;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.rafId = null;
    this.lastTime = 0;

    this._configureCanvas();
    this._onResize = () => this._configureCanvas();
    window.addEventListener('resize', this._onResize);

    this._syncUI();
  }

  _configureCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = GAME_WIDTH * dpr;
    this.canvas.height = GAME_HEIGHT * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * GAME_WIDTH,
        y: Math.random() * GAME_HEIGHT,
        size: 1 + Math.random() * 1.8,
        speed: 18 + Math.random() * 48,
        alpha: 0.25 + Math.random() * 0.55,
      });
    }
    return stars;
  }

  startLoop() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  start() {
    this.player.reset();
    this.boss.reset();
    this.patterns.reset();
    this.bullets = [];
    this.particles = [];
    this.score = 0;
    this.shakeTime = 0;
    this.state = 'playing';
    this._syncUI();
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this._syncUI();
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this._syncUI();
    }
  }

  _spawnBurst(x, y, color, count, speed = 150) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.3 + Math.random() * 0.9);
      this.particles.push(
        new Particle(
          x,
          y,
          Math.cos(a) * spd,
          Math.sin(a) * spd,
          2 + Math.random() * 3,
          color,
          0.35 + Math.random() * 0.35
        )
      );
    }
  }

  _addShake(intensity, duration) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  update(dt) {
    // Always drift background stars softly
    for (const star of this.stars) {
      star.y += star.speed * dt * (this.state === 'playing' ? 1 : 0.35);
      if (star.y > GAME_HEIGHT) {
        star.y = -4;
        star.x = Math.random() * GAME_WIDTH;
      }
    }

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeIntensity = 0;
    }

    if (this.state !== 'playing') {
      // Let particles finish fading out
      for (const p of this.particles) p.update(dt);
      this.particles = this.particles.filter((p) => p.alive);
      return;
    }

    this.player.update(dt, this.input, this.bullets);
    this.boss.update(dt);
    this.patterns.update(dt, this.boss, this.player, this.bullets);

    // Update bullets & check collisions
    for (const b of this.bullets) {
      b.update(dt);
      if (!b.alive) continue;

      if (b.fromPlayer) {
        if (circlesCollide(b.x, b.y, b.radius, this.boss.x, this.boss.y, this.boss.radius)) {
          b.alive = false;
          this.boss.takeDamage(b.damage);
          this.score += 10;
          this._spawnBurst(b.x, b.y, COLORS.playerBullet, 4, 110);

          if (this.boss.hp <= 0) {
            this.score += 1000;
            this._spawnBurst(this.boss.x, this.boss.y, COLORS.boss, 42, 290);
            this._spawnBurst(this.boss.x, this.boss.y, COLORS.bossCore, 28, 220);
            this._addShake(12, 0.55);
            this.bullets = [];
            this.state = 'victory';
            this._syncUI();
            return;
          }
        }
      } else if (
        circlesCollide(b.x, b.y, b.radius * 0.85, this.player.x, this.player.y, this.player.hitboxRadius)
      ) {
        b.alive = false;
        if (this.player.takeDamage()) {
          this._spawnBurst(this.player.x, this.player.y, COLORS.danger || COLORS.boss, 18, 190);
          this._addShake(8, 0.28);

          if (this.player.hp <= 0) {
            this._spawnBurst(this.player.x, this.player.y, COLORS.player, 34, 240);
            this.state = 'gameover';
            this._syncUI();
            return;
          }
        }
      }
    }

    this.bullets = this.bullets.filter((b) => b.alive);

    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => p.alive);

    this._syncUI();
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    if (this.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    // Background
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Subtle tactical grid
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    const step = 40;
    ctx.beginPath();
    for (let x = step; x < GAME_WIDTH; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, GAME_HEIGHT);
    }
    for (let y = step; y < GAME_HEIGHT; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(GAME_WIDTH, y);
    }
    ctx.stroke();

    // Stars
    for (const star of this.stars) {
      ctx.fillStyle = `rgba(210, 228, 255, ${star.alpha})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }

    // Entities
    for (const p of this.particles) p.draw(ctx);
    for (const b of this.bullets) b.draw(ctx);

    if (this.boss.hp > 0) {
      this.boss.draw(ctx);
    }
    if (this.player.hp > 0) {
      this.player.draw(ctx);
    }

    ctx.restore();
  }

  _syncUI() {
    this.ui.onUpdate?.({
      state: this.state,
      score: this.score,
      playerHp: this.player.hp,
      playerMaxHp: this.player.maxHp,
      bossName: this.boss.name,
      bossHp: this.boss.hp,
      bossMaxHp: this.boss.maxHp,
      bossPhase: this.boss.phase,
    });
  }

  destroy() {
    this.stopLoop();
    this.input.destroy();
    window.removeEventListener('resize', this._onResize);
  }
}
