import { ARENA_BOUNDS, GAME_HEIGHT, GAME_WIDTH } from './config.js';

export class Arena {
  constructor() {
    this.time = 0;
    this.motes = this._createMotes(42);
    this.stars = this._createStars(50);
    this.platforms = [
      { x: 115, y: 420, w: 145, h: 18 },
      { x: GAME_WIDTH - 260, y: 420, w: 145, h: 18 },
      { x: 325, y: 345, w: 150, h: 16 },
    ];
    this.braziers = [
      { x: ARENA_BOUNDS.left + 32, y: ARENA_BOUNDS.floorY - 68 },
      { x: ARENA_BOUNDS.right - 32, y: ARENA_BOUNDS.floorY - 68 },
    ];
  }

  _createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * GAME_WIDTH,
        y: Math.random() * 290,
        size: 1 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        speed: 0.8 + Math.random() * 1.6,
      });
    }
    return stars;
  }

  _createMotes(count) {
    const motes = [];
    for (let i = 0; i < count; i++) {
      motes.push({
        x: ARENA_BOUNDS.left + Math.random() * (ARENA_BOUNDS.right - ARENA_BOUNDS.left),
        y: 80 + Math.random() * (ARENA_BOUNDS.floorY - 90),
        r: 1.2 + Math.random() * 2.2,
        vy: -(8 + Math.random() * 18),
        sway: Math.random() * Math.PI * 2,
        color: i % 3 === 0 ? 'rgba(255, 198, 108, 0.55)' : 'rgba(130, 220, 255, 0.45)',
      });
    }
    return motes;
  }

  update(dt, active) {
    this.time += dt;
    const speedMult = active ? 1 : 0.45;
    for (const m of this.motes) {
      m.y += m.vy * dt * speedMult;
      m.x += Math.sin(this.time * 0.9 + m.sway) * 10 * dt;
      if (m.y < 30) {
        m.y = ARENA_BOUNDS.floorY - 6;
        m.x = ARENA_BOUNDS.left + Math.random() * (ARENA_BOUNDS.right - ARENA_BOUNDS.left);
      }
    }
  }

  drawBackground(ctx) {
    // 1. Twilight fantasy sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, ARENA_BOUNDS.floorY);
    sky.addColorStop(0, '#0a0f24');
    sky.addColorStop(0.45, '#191d42');
    sky.addColorStop(0.78, '#2d234a');
    sky.addColorStop(1, '#3b243f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 2. Twinkling stars
    for (const s of this.stars) {
      const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(this.time * s.speed + s.phase));
      ctx.fillStyle = `rgba(235, 242, 255, ${alpha.toFixed(3)})`;
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }

    // 3. Crescent moon with soft halo
    const moonX = GAME_WIDTH / 2;
    const moonY = 128;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 175);
    moonGlow.addColorStop(0, 'rgba(214, 228, 255, 0.34)');
    moonGlow.addColorStop(0.45, 'rgba(138, 152, 255, 0.12)');
    moonGlow.addColorStop(1, 'rgba(138, 152, 255, 0)');
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 175, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e7eeff';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#181c3e';
    ctx.beginPath();
    ctx.arc(moonX + 16, moonY - 10, 38, 0, Math.PI * 2);
    ctx.fill();

    // 4. Distant mountain silhouettes
    ctx.fillStyle = '#151833';
    ctx.beginPath();
    ctx.moveTo(0, ARENA_BOUNDS.floorY);
    ctx.lineTo(0, 365);
    ctx.lineTo(95, 290);
    ctx.lineTo(185, 345);
    ctx.lineTo(295, 250);
    ctx.lineTo(400, 320);
    ctx.lineTo(520, 240);
    ctx.lineTo(635, 330);
    ctx.lineTo(725, 275);
    ctx.lineTo(800, 355);
    ctx.lineTo(800, ARENA_BOUNDS.floorY);
    ctx.closePath();
    ctx.fill();

    // 5. Ruined cathedral arches in mid-ground
    this._drawRuins(ctx);

    // 6. Atmospheric ground mist
    const mist = ctx.createLinearGradient(0, ARENA_BOUNDS.floorY - 110, 0, ARENA_BOUNDS.floorY);
    mist.addColorStop(0, 'rgba(135, 110, 190, 0)');
    mist.addColorStop(1, 'rgba(135, 110, 190, 0.22)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, ARENA_BOUNDS.floorY - 110, GAME_WIDTH, 110);

    // 7. Soft moonlight shafts
    ctx.save();
    const beamGrad = ctx.createLinearGradient(moonX, 0, moonX, ARENA_BOUNDS.floorY);
    beamGrad.addColorStop(0, 'rgba(200, 220, 255, 0.08)');
    beamGrad.addColorStop(1, 'rgba(200, 220, 255, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(moonX - 70, 0);
    ctx.lineTo(moonX + 70, 0);
    ctx.lineTo(moonX + 240, ARENA_BOUNDS.floorY);
    ctx.lineTo(moonX - 240, ARENA_BOUNDS.floorY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawRuins(ctx) {
    ctx.fillStyle = '#1b1d36';
    // Distant side spires
    const spires = [
      { x: 110, w: 34, h: 175 },
      { x: 215, w: 28, h: 140 },
      { x: 557, w: 28, h: 148 },
      { x: 656, w: 36, h: 185 },
    ];
    for (const sp of spires) {
      const top = ARENA_BOUNDS.floorY - sp.h;
      ctx.fillRect(sp.x, top, sp.w, sp.h);
      ctx.beginPath();
      ctx.moveTo(sp.x - 4, top);
      ctx.lineTo(sp.x + sp.w / 2, top - 28);
      ctx.lineTo(sp.x + sp.w + 4, top);
      ctx.closePath();
      ctx.fill();
    }

    // Center broken arch
    ctx.strokeStyle = '#232544';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(GAME_WIDTH / 2, ARENA_BOUNDS.floorY - 40, 150, Math.PI, Math.PI * 2);
    ctx.stroke();

    // Inner rune ring behind boss
    ctx.save();
    ctx.translate(GAME_WIDTH / 2, 165);
    ctx.rotate(this.time * 0.08);
    ctx.strokeStyle = 'rgba(130, 175, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, 105, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawGroundAndPlatforms(ctx) {
    // Elevated stone platforms
    for (const p of this.platforms) {
      // Soft underglow
      const glow = ctx.createRadialGradient(p.x + p.w / 2, p.y + p.h, 8, p.x + p.w / 2, p.y + p.h, p.w * 0.55);
      glow.addColorStop(0, 'rgba(92, 180, 255, 0.16)');
      glow.addColorStop(1, 'rgba(92, 180, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(p.x - 20, p.y, p.w + 40, 38);

      // Stone slab
      const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      grad.addColorStop(0, '#444b72');
      grad.addColorStop(0.35, '#2b304d');
      grad.addColorStop(1, '#1a1d32');
      ctx.fillStyle = grad;
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Highlight bevel
      ctx.fillStyle = 'rgba(165, 200, 255, 0.35)';
      ctx.fillRect(p.x + 2, p.y, p.w - 4, 2);

      // Subtle glowing rune ticks
      ctx.fillStyle = 'rgba(103, 248, 255, 0.45)';
      ctx.fillRect(p.x + p.w * 0.25, p.y + 7, 14, 2);
      ctx.fillRect(p.x + p.w * 0.65, p.y + 7, 14, 2);
    }

    // Main arena ground floor
    const floorY = ARENA_BOUNDS.floorY;
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, GAME_HEIGHT);
    floorGrad.addColorStop(0, '#363b5e');
    floorGrad.addColorStop(0.18, '#232640');
    floorGrad.addColorStop(1, '#0e1020');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, GAME_WIDTH, GAME_HEIGHT - floorY);

    // Top carved stone lip
    ctx.fillStyle = 'rgba(180, 205, 255, 0.32)';
    ctx.fillRect(ARENA_BOUNDS.left, floorY, ARENA_BOUNDS.right - ARENA_BOUNDS.left, 2);

    // Floor stone blocks & rune seam
    ctx.strokeStyle = 'rgba(10, 12, 24, 0.55)';
    ctx.lineWidth = 2;
    for (let x = 40; x < GAME_WIDTH; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, floorY + 2);
      ctx.lineTo(x, GAME_HEIGHT);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(103, 248, 255, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ARENA_BOUNDS.left + 12, floorY + 18);
    ctx.lineTo(ARENA_BOUNDS.right - 12, floorY + 18);
    ctx.stroke();
  }

  drawBoundariesAndLighting(ctx) {
    // Left and right carved stone boundary pillars
    const pillarW = ARENA_BOUNDS.left;
    const drawPillar = (x) => {
      const g = ctx.createLinearGradient(x, 0, x + pillarW, 0);
      g.addColorStop(0, '#121528');
      g.addColorStop(0.5, '#2b304f');
      g.addColorStop(1, '#121528');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, pillarW, GAME_HEIGHT);

      // Ward rune strip along inner boundary
      const isLeft = x === 0;
      const edgeX = isLeft ? pillarW - 2 : x;
      ctx.fillStyle = 'rgba(116, 175, 255, 0.38)';
      ctx.fillRect(edgeX, 0, 2, ARENA_BOUNDS.floorY);
    };

    drawPillar(0);
    drawPillar(ARENA_BOUNDS.right);

    // Flickering braziers on both sides
    for (let i = 0; i < this.braziers.length; i++) {
      const b = this.braziers[i];
      const flicker = 0.85 + Math.sin(this.time * 9 + i * 2.3) * 0.12 + Math.cos(this.time * 15 + i) * 0.06;

      // Pedestal
      ctx.fillStyle = '#242942';
      ctx.fillRect(b.x - 9, b.y, 18, ARENA_BOUNDS.floorY - b.y);
      ctx.fillStyle = '#3b4266';
      ctx.fillRect(b.x - 14, b.y - 6, 28, 8);

      // Warm radial light pool
      const light = ctx.createRadialGradient(b.x, b.y - 14, 4, b.x, b.y - 14, 125 * flicker);
      light.addColorStop(0, 'rgba(255, 195, 95, 0.42)');
      light.addColorStop(0.4, 'rgba(255, 120, 55, 0.15)');
      light.addColorStop(1, 'rgba(255, 95, 45, 0)');
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.arc(b.x, b.y - 14, 125 * flicker, 0, Math.PI * 2);
      ctx.fill();

      // Flame core
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y - 15, 6 * flicker, 11 * flicker, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5cf';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y - 12, 3 * flicker, 5.5 * flicker, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating dust / ember motes
    for (const m of this.motes) {
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Top ornate framing lip
    ctx.fillStyle = '#121528';
    ctx.fillRect(0, 0, GAME_WIDTH, 10);
    ctx.fillStyle = 'rgba(130, 175, 255, 0.25)';
    ctx.fillRect(ARENA_BOUNDS.left, 10, ARENA_BOUNDS.right - ARENA_BOUNDS.left, 1.5);

    // Cinematic edge vignette
    const vignette = ctx.createRadialGradient(
      GAME_WIDTH / 2,
      GAME_HEIGHT * 0.46,
      GAME_HEIGHT * 0.38,
      GAME_WIDTH / 2,
      GAME_HEIGHT * 0.5,
      GAME_WIDTH * 0.68
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(5, 6, 14, 0.52)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }
}
