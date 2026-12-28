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
    this.width = PLAYER_CONFIG.width;
    this.height = PLAYER_CONFIG.height;
    this.x = GAME_WIDTH / 2;
    this.y = ARENA_BOUNDS.floorY - this.height / 2;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = true;
    this.hp = PLAYER_CONFIG.maxHp;
    this.maxHp = PLAYER_CONFIG.maxHp;
    this.radius = PLAYER_CONFIG.radius;
    this.hitboxRadius = PLAYER_CONFIG.hitboxRadius;
    this.fireCooldown = 0;
    this.attackTimer = 0;
    this.invulnTimer = 0;
    this.focused = false;
    this.animState = 'idle'; // idle | run | jump | attack
    this.animTime = 0;
  }

  update(dt, input, bullets, platforms = []) {
    this.animTime += dt;
    const axis = input.getHorizontalAxis();
    this.focused = input.isFocused();
    const targetSpeed = (this.focused ? PLAYER_CONFIG.focusSpeed : PLAYER_CONFIG.speed) * axis;

    // Smooth horizontal acceleration & ground/air friction
    const accel = this.grounded ? 2600 : 1700;
    if (axis !== 0) {
      this.facing = axis;
      if (this.vx < targetSpeed) this.vx = Math.min(targetSpeed, this.vx + accel * dt);
      else if (this.vx > targetSpeed) this.vx = Math.max(targetSpeed, this.vx - accel * dt);
    } else {
      const friction = this.grounded ? 2400 : 600;
      if (this.vx > 0) this.vx = Math.max(0, this.vx - friction * dt);
      else if (this.vx < 0) this.vx = Math.min(0, this.vx + friction * dt);
    }

    // Jump
    if (input.isJumping() && this.grounded) {
      this.vy = PLAYER_CONFIG.jumpVelocity;
      this.grounded = false;
    }

    // Gravity
    this.vy = Math.min(PLAYER_CONFIG.maxFallSpeed, this.vy + PLAYER_CONFIG.gravity * dt);

    const prevBottom = this.y + this.height / 2;

    // Integrate position
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Horizontal arena boundaries
    const halfW = this.width / 2;
    if (this.x - halfW < ARENA_BOUNDS.left) {
      this.x = ARENA_BOUNDS.left + halfW;
      this.vx = 0;
    } else if (this.x + halfW > ARENA_BOUNDS.right) {
      this.x = ARENA_BOUNDS.right - halfW;
      this.vx = 0;
    }

    // Ground & one-way platform detection
    const halfH = this.height / 2;
    const newBottom = this.y + halfH;
    this.grounded = false;

    if (this.vy >= 0) {
      for (const p of platforms) {
        const withinX = this.x + halfW * 0.65 > p.x && this.x - halfW * 0.65 < p.x + p.w;
        if (withinX && prevBottom <= p.y + 8 && newBottom >= p.y) {
          this.y = p.y - halfH;
          this.vy = 0;
          this.grounded = true;
          break;
        }
      }
    }

    if (this.y + halfH >= ARENA_BOUNDS.floorY) {
      this.y = ARENA_BOUNDS.floorY - halfH;
      this.vy = 0;
      this.grounded = true;
    }

    // Top arena boundary
    if (this.y - halfH < ARENA_BOUNDS.top) {
      this.y = ARENA_BOUNDS.top + halfH;
      if (this.vy < 0) this.vy = 0;
    }

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    if (this.fireCooldown > 0) {
      this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    }

    if (this.attackTimer > 0) {
      this.attackTimer = Math.max(0, this.attackTimer - dt);
    }

    // Attack (J key / click) fires an upward/diagonal arcane slash bolt toward the boss area
    if (input.isAttacking() && this.fireCooldown <= 0) {
      this.fireCooldown = PLAYER_CONFIG.fireInterval;
      this.attackTimer = PLAYER_CONFIG.attackDuration;
      bullets.push(
        new Bullet(
          this.x + this.facing * 12,
          this.y - 16,
          this.facing * 40,
          -PLAYER_CONFIG.bulletSpeed,
          6,
          COLORS.playerBullet,
          true,
          PLAYER_CONFIG.bulletDamage
        )
      );
    }

    // Determine animation state
    if (this.attackTimer > 0) {
      this.animState = 'attack';
    } else if (!this.grounded) {
      this.animState = 'jump';
    } else if (Math.abs(this.vx) > 20) {
      this.animState = 'run';
    } else {
      this.animState = 'idle';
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

    const t = this.animTime;
    const isRun = this.animState === 'run';
    const isJump = this.animState === 'jump';
    const isAttack = this.animState === 'attack';

    const bob = isRun
      ? Math.abs(Math.sin(t * 14)) * -3
      : isJump
        ? -2
        : Math.sin(t * 3.5) * 1.5;

    const legSwing = isRun ? Math.sin(t * 14) * 7 : isJump ? 5 : 0;
    const cloakSway = isRun ? -10 - Math.sin(t * 12) * 4 : -4 - Math.sin(t * 2.8) * 2;
    const attackProg = isAttack ? 1 - this.attackTimer / PLAYER_CONFIG.attackDuration : 0;

    ctx.save();
    ctx.translate(this.x, this.y + bob);

    // Ground contact shadow when grounded
    if (this.grounded) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.beginPath();
      ctx.ellipse(0, this.height / 2 - bob + 1, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.scale(this.facing, 1);

    // Flowing cloak
    ctx.fillStyle = '#1f5e6e';
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.quadraticCurveTo(cloakSway - 6, 4, cloakSway - 2, 16);
    ctx.lineTo(2, 10);
    ctx.closePath();
    ctx.fill();

    // Legs
    ctx.strokeStyle = '#1d2738';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, 8);
    ctx.lineTo(-3 - legSwing, 19);
    ctx.moveTo(3, 8);
    ctx.lineTo(3 + legSwing, 19);
    ctx.stroke();

    // Torso armor
    ctx.fillStyle = COLORS.player;
    ctx.shadowColor = COLORS.player;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.roundRect(-8, -8, 16, 18, 4);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Chest emblem
    ctx.fillStyle = '#0c262b';
    ctx.fillRect(-3, -4, 6, 7);

    // Head / Helmet
    ctx.fillStyle = '#d8f6ff';
    ctx.beginPath();
    ctx.arc(0, -14, 8, 0, Math.PI * 2);
    ctx.fill();

    // Visor glow
    ctx.fillStyle = '#0a1424';
    ctx.fillRect(-1, -16, 8, 4);
    ctx.fillStyle = COLORS.player;
    ctx.fillRect(2, -15, 4, 2);

    // Sword & Attack Slash
    ctx.save();
    ctx.translate(6, 0);
    const swordAngle = isAttack
      ? -1.6 + attackProg * 2.5
      : isRun
        ? 0.4 + Math.sin(t * 14) * 0.15
        : -0.35;
    ctx.rotate(swordAngle);

    // Blade
    ctx.fillStyle = '#e8fbff';
    ctx.fillRect(2, -2, 22, 4);
    ctx.fillStyle = '#67f8ff';
    ctx.fillRect(4, -1, 18, 2);
    // Guard
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(0, -5, 4, 10);
    ctx.restore();

    if (isAttack) {
      const alpha = Math.max(0, 1 - attackProg);
      ctx.save();
      ctx.strokeStyle = `rgba(103, 248, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 6 * alpha;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(6, 0, 28, -1.7 + attackProg * 0.6, 0.7);
      ctx.stroke();
      ctx.restore();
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
