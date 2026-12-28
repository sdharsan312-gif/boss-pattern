import { COLORS } from './config.js';
import { Bullet } from './entities.js';

export class PatternController {
  constructor() {
    this.reset();
  }

  reset() {
    this.spiralAngle = 0;
    this.ringTimer = 0.6;
    this.aimTimer = 1.0;
    this.spiralTimer = 0.2;
  }

  update(dt, boss, player, bullets) {
    this.ringTimer -= dt;
    this.aimTimer -= dt;
    this.spiralTimer -= dt;

    if (boss.phase === 1) {
      if (this.ringTimer <= 0) {
        this.ringTimer = 1.35;
        this.spawnRing(boss.x, boss.y, 12, 175, this.spiralAngle, COLORS.enemyBulletA, bullets);
        this.spiralAngle += 0.22;
      }
      if (this.aimTimer <= 0) {
        this.aimTimer = 1.1;
        this.spawnAimedFan(boss.x, boss.y, player.x, player.y, 3, 0.24, 240, COLORS.enemyBulletB, bullets);
      }
    } else if (boss.phase === 2) {
      if (this.spiralTimer <= 0) {
        this.spiralTimer = 0.14;
        this.spawnRing(boss.x, boss.y, 4, 200, this.spiralAngle, COLORS.enemyBulletC, bullets);
        this.spiralAngle += 0.28;
      }
      if (this.aimTimer <= 0) {
        this.aimTimer = 1.35;
        this.spawnAimedFan(boss.x, boss.y, player.x, player.y, 5, 0.2, 235, COLORS.enemyBulletB, bullets);
      }
    } else {
      if (this.spiralTimer <= 0) {
        this.spiralTimer = 0.11;
        this.spawnRing(boss.x, boss.y, 5, 215, this.spiralAngle, COLORS.enemyBulletA, bullets);
        this.spiralAngle -= 0.34;
      }
      if (this.ringTimer <= 0) {
        this.ringTimer = 1.5;
        this.spawnRing(boss.x, boss.y, 16, 155, -this.spiralAngle, COLORS.enemyBulletC, bullets);
      }
      if (this.aimTimer <= 0) {
        this.aimTimer = 1.05;
        this.spawnAimedFan(boss.x, boss.y, player.x, player.y, 3, 0.16, 275, COLORS.enemyBulletB, bullets);
      }
    }
  }

  spawnRing(x, y, count, speed, angleOffset, color, bullets) {
    const step = (Math.PI * 2) / count;
    for (let i = 0; i < count; i++) {
      const a = angleOffset + step * i;
      bullets.push(new Bullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, 6, color, false));
    }
  }

  spawnAimedFan(x, y, tx, ty, count, spread, speed, color, bullets) {
    const base = Math.atan2(ty - y, tx - x);
    const half = (count - 1) / 2;
    for (let i = 0; i < count; i++) {
      const a = base + (i - half) * spread;
      bullets.push(new Bullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, 6, color, false));
    }
  }
}
