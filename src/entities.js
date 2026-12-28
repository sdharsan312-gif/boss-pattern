import { ARENA_BOUNDS, BOSS_CONFIG, COLORS, GAME_HEIGHT, GAME_WIDTH, PLAYER_CONFIG } from './config.js';

export class Bullet {
  constructor(x, y, vx, vy, radius, color, fromPlayer = false, damage = 1) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.color = color;
    this.fromPlayer = fromPlayer;
    this.damage = damage;
    this.alive = true;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const margin = 40;
    if (
      this.x < -margin ||
      this.x > GAME_WIDTH + margin ||
      this.y < -margin ||
      this.y > GAME_HEIGHT + margin
    ) {
      this.alive = false;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = this.fromPlayer ? 8 : 10;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();

    if (!this.fromPlayer && this.radius >= 5) {
      ctx.fillStyle = '#ffffff';
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export class Particle {
  constructor(x, y, vx, vy, radius, color, life) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.alive = true;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.96;
    this.vy *= 0.96;
    this.life -= dt;
    if (this.life <= 0) {
      this.alive = false;
    }
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * alpha, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = GAME_WIDTH / 2;
    this.y = GAME_HEIGHT - 90;
    this.hp = PLAYER_CONFIG.maxHp;
    this.maxHp = PLAYER_CONFIG.maxHp;
    this.radius = PLAYER_CONFIG.radius;
    this.hitboxRadius = PLAYER_CONFIG.hitboxRadius;
    this.fireCooldown = 0;
    this.invulnTimer = 0;
    this.focused = false;
  }

  update(dt, input, bullets) {
    const move = input.getMoveVector();
    this.focused = input.isFocused();
    const speed = this.focused ? PLAYER_CONFIG.focusSpeed : PLAYER_CONFIG.speed;

    this.x += move.x * speed * dt;
    this.y += move.y * speed * dt;

    const pad = 16;
    this.x = Math.max(ARENA_BOUNDS.left + pad, Math.min(ARENA_BOUNDS.right - pad, this.x));
    this.y = Math.max(ARENA_BOUNDS.top + pad, Math.min(ARENA_BOUNDS.floorY - pad, this.y));

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    if (this.fireCooldown > 0) {
      this.fireCooldown -= dt;
    }

    if (input.isFiring() && this.fireCooldown <= 0) {
      this.fireCooldown = PLAYER_CONFIG.fireInterval;
      const speedY = -PLAYER_CONFIG.bulletSpeed;
      const offset = this.focused ? 7 : 12;
      bullets.push(
        new Bullet(
          this.x - offset,
          this.y - 14,
          0,
          speedY,
          4,
          COLORS.playerBullet,
          true,
          PLAYER_CONFIG.bulletDamage
        ),
        new Bullet(
          this.x + offset,
          this.y - 14,
          0,
          speedY,
          4,
          COLORS.playerBullet,
          true,
          PLAYER_CONFIG.bulletDamage
        )
      );
    }
  }

  takeDamage() {
    if (this.invulnTimer > 0) return false;
    this.hp = Math.max(0, this.hp - 1);
    this.invulnTimer = PLAYER_CONFIG.invulnDuration;
    return true;
  }

  draw(ctx) {
    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(this.x, this.y);

    // Ship triangle
    ctx.fillStyle = COLORS.player;
    ctx.shadowColor = COLORS.player;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(13, 13);
    ctx.lineTo(0, 7);
    ctx.lineTo(-13, 13);
    ctx.closePath();
    ctx.fill();

    // Inner hitbox indicator (clearer when focused)
    ctx.shadowBlur = 0;
    ctx.fillStyle = this.focused ? COLORS.playerCore : 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(0, 0, this.focused ? this.hitboxRadius : 3, 0, Math.PI * 2);
    ctx.fill();

    if (this.focused) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.hitboxRadius + 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

export class Boss {
  constructor() {
    this.reset();
  }

  reset() {
    this.name = BOSS_CONFIG.name;
    this.x = GAME_WIDTH / 2;
    this.y = BOSS_CONFIG.baseY;
    this.hp = BOSS_CONFIG.maxHp;
    this.maxHp = BOSS_CONFIG.maxHp;
    this.radius = BOSS_CONFIG.radius;
    this.phase = 1;
    this.time = 0;
    this.hitFlash = 0;
    this.patternTimer = 0;
  }

  getPhase() {
    const ratio = this.hp / this.maxHp;
    if (ratio <= 0.33) return 3;
    if (ratio <= 0.66) return 2;
    return 1;
  }

  update(dt) {
    this.time += dt;
    this.phase = this.getPhase();
    if (this.hitFlash > 0) {
      this.hitFlash = Math.max(0, this.hitFlash - dt);
    }

    const swaySpeed = 0.65 + (this.phase - 1) * 0.25;
    const swayAmp = 145 + (this.phase - 1) * 35;
    this.x = GAME_WIDTH / 2 + Math.sin(this.time * swaySpeed) * swayAmp;
    this.y = BOSS_CONFIG.baseY + Math.sin(this.time * 1.4) * 18;
  }

  takeDamage(amount) {
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 0.08;
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Rotating outer ring
    ctx.save();
    ctx.rotate(this.time * (0.6 + this.phase * 0.25));
    ctx.strokeStyle = COLORS.bossRing;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Hex hull
    const bodyColor = this.hitFlash > 0 ? '#ffffff' : COLORS.boss;
    ctx.fillStyle = bodyColor;
    ctx.shadowColor = COLORS.boss;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const px = Math.cos(a) * this.radius;
      const py = Math.sin(a) * this.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Glowing core
    ctx.shadowBlur = 12;
    ctx.shadowColor = COLORS.bossCore;
    ctx.fillStyle = COLORS.bossCore;
    ctx.beginPath();
    ctx.arc(0, 0, 12 + Math.sin(this.time * 6) * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

export function circlesCollide(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const sum = ar + br;
  return dx * dx + dy * dy <= sum * sum;
}
