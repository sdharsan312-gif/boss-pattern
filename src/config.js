export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 600;

export const ARENA_BOUNDS = {
  left: 34,
  right: GAME_WIDTH - 34,
  top: 18,
  floorY: GAME_HEIGHT - 56,
};

export const COLORS = {
  bg: '#05070e',
  grid: 'rgba(84, 128, 255, 0.08)',
  player: '#3df5c5',
  playerCore: '#ffffff',
  playerBullet: '#67f8ff',
  boss: '#ff4f7a',
  bossCore: '#ffd166',
  bossRing: 'rgba(255, 79, 122, 0.35)',
  enemyBulletA: '#ff4f7a',
  enemyBulletB: '#ffb84d',
  enemyBulletC: '#b388ff',
};

export const PLAYER_CONFIG = {
  maxHp: 5,
  speed: 310,
  focusSpeed: 175,
  gravity: 1380,
  jumpVelocity: -575,
  maxFallSpeed: 760,
  width: 28,
  height: 44,
  radius: 16,
  hitboxRadius: 10,
  fireInterval: 0.24,
  attackDuration: 0.2,
  bulletSpeed: 640,
  bulletDamage: 24,
  invulnDuration: 1.4,
};

export const BOSS_CONFIG = {
  name: 'SENTINEL-01',
  maxHp: 1800,
  radius: 34,
  baseY: 135,
};
