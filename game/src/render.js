// Gobble Dash — every picture is drawn in code: the autumn farm, the garden, the
// kitchen, the turkey, the farmer, the obstacles, the particles and the HUD.
// No image files, no network, just the canvas.

import { VIEW_W, VIEW_H, GROUND_Y, zoneAt } from './config.js';

// ---------------------------------------------------------------- particles

export class Particles {
  constructor() {
    this.list = [];
  }

  spawn(kind, x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      this.list.push({
        kind,
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 160,
        vy: kind === 'steam' ? -60 - Math.random() * 60 : -40 - Math.random() * 120,
        t: 0,
        life: kind === 'feather' ? 1.1 : 0.7,
        s: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 8,
      });
    }
  }

  dust(x, y) {
    this.list.push({ kind: 'dust', x, y, vx: -30 - Math.random() * 40, vy: -20 - Math.random() * 30, t: 0, life: 0.5, s: 4 + Math.random() * 4, rot: 0, vr: 0 });
  }

  update(dt) {
    for (const p of this.list) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.kind === 'feather' ? 60 * dt : 0;
      p.rot += p.vr * dt;
    }
    this.list = this.list.filter((p) => p.t < p.life);
  }

  draw(ctx, camX) {
    for (const p of this.list) {
      const a = 1 - p.t / p.life;
      const sx = p.x - camX;
      if (sx < -30 || sx > VIEW_W + 30) continue;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(sx, p.y);
      ctx.rotate(p.rot);
      if (p.kind === 'feather') {
        ctx.fillStyle = '#8a5a2b';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.s, p.s * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'sparkle') {
        ctx.fillStyle = '#ffd94a';
        ctx.beginPath();
        ctx.arc(0, 0, p.s * 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'steam') {
        ctx.fillStyle = '#e8e0d0';
        ctx.beginPath();
        ctx.arc(0, 0, p.s * (1 + p.t), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'water') {
        ctx.fillStyle = '#6ab8e8';
        ctx.beginPath();
        ctx.arc(0, 0, p.s * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#c9a86a';
        ctx.beginPath();
        ctx.arc(0, 0, p.s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

// ---------------------------------------------------------------- helpers

function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function heart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 6);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#e83a3a';
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- renderer

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  draw(game) {
    const { ctx } = this;
    const camX = game.cameraX;
    const zone = zoneAt(game.turkey.metres);
    const t = game.time;
    this.drawSky(ctx, zone, camX, t);
    this.drawGround(ctx, zone, camX);
    const win = game.world.inWindow(camX - 80, camX + VIEW_W + 80);
    // Decor behind the actors.
    for (const d of win.decor) this.drawDecor(ctx, d, camX, zone);
    // Obstacles behind the turkey, except hiding places (drawn after, so the
    // turkey can duck behind a haystack).
    for (const ob of win.obstacles) {
      if (!ob.hide) this.drawObstacle(ctx, ob, game, camX);
    }
    for (const c of game.world.cleavers) this.drawCleaver(ctx, c, camX);
    for (const tg of game.world.telegraphs) this.drawTelegraph(ctx, tg, camX);
    for (const cob of win.corn) this.drawCorn(ctx, cob, camX, t);
    this.drawFarmer(ctx, game.farmer, camX, t);
    this.drawTurkey(ctx, game.turkey, camX, t);
    for (const ob of win.obstacles) {
      if (ob.hide) this.drawObstacle(ctx, ob, game, camX);
    }
    game.particles.draw(ctx, camX);
    this.drawHud(ctx, game, zone);
    if (game.chased) this.drawChaseVignette(ctx, t);
    if (game.banner) this.drawBanner(ctx, game.banner);
    if (game.zoneToast) this.drawToast(ctx, game.zoneToast);
  }

  // ------------------------------------------------------------ background

  drawSky(ctx, zone, camX, t) {
    const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    g.addColorStop(0, zone.skyTop);
    g.addColorStop(1, zone.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
    if (zone.name === 'Kitchen') {
      this.drawKitchenWall(ctx, camX, t);
      return;
    }
    // Sun.
    const sunX = 1050 - (camX * 0.05) % 1400;
    const sunY = 120;
    ctx.fillStyle = zone.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,220,140,0.25)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 70, 0, Math.PI * 2);
    ctx.fill();
    // Clouds drift slowly.
    ctx.fillStyle = 'rgba(255,244,220,0.85)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 430 + t * 12 - camX * 0.12) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + (i % 3) * 55;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 45, cy + 8, 50, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Far silhouettes: barn, windmill, trees, hedges.
    ctx.fillStyle = zone.far;
    const farX = -((camX * 0.25) % 900);
    for (let i = -1; i < 3; i++) {
      const bx = farX + i * 900;
      if (zone.name === 'Farmyard') {
        // Barn.
        ctx.fillRect(bx + 80, GROUND_Y - 150, 150, 150);
        ctx.beginPath();
        ctx.moveTo(bx + 60, GROUND_Y - 150);
        ctx.lineTo(bx + 155, GROUND_Y - 210);
        ctx.lineTo(bx + 250, GROUND_Y - 150);
        ctx.closePath();
        ctx.fill();
        // Windmill.
        ctx.fillRect(bx + 420, GROUND_Y - 190, 16, 190);
        ctx.save();
        ctx.translate(bx + 428, GROUND_Y - 190);
        ctx.rotate(t * 0.4);
        for (let b = 0; b < 4; b++) {
          ctx.rotate(Math.PI / 2);
          ctx.fillRect(0, -58, 7, 58);
        }
        ctx.restore();
      }
      // Trees.
      for (let k = 0; k < 4; k++) {
        const tx = bx + 300 + k * 130;
        ctx.fillRect(tx, GROUND_Y - 90, 12, 90);
        ctx.beginPath();
        ctx.arc(tx + 6, GROUND_Y - 120, 42, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawKitchenWall(ctx, camX, t) {
    // Warm wall, a window on the dusk, hanging pans, and the great oven.
    ctx.fillStyle = '#7a4030';
    ctx.fillRect(0, 0, VIEW_W, GROUND_Y);
    ctx.fillStyle = '#8a4a38';
    for (let x = -((camX * 0.3) % 120); x < VIEW_W; x += 120) {
      ctx.fillRect(x, 0, 4, GROUND_Y);
    }
    // Window.
    ctx.fillStyle = '#2e4a7a';
    roundRect(ctx, 120, 90, 260, 200, 10);
    ctx.fill();
    ctx.fillStyle = '#f2a35e';
    ctx.beginPath();
    ctx.arc(300, 140, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a2e22';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(250, 90);
    ctx.lineTo(250, 290);
    ctx.moveTo(120, 190);
    ctx.lineTo(380, 190);
    ctx.stroke();
    // Hanging pans.
    ctx.strokeStyle = '#3a2a22';
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const px = 560 + i * 130;
      ctx.beginPath();
      ctx.arc(px, 90 + (i % 2) * 26, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(px, 60 + (i % 2) * 26);
      ctx.lineTo(px, 30);
      ctx.stroke();
    }
    // A long sideboard against the wall, with covered platters (the threat!),
    // and a shelf of jars above it — the kitchen's middle band, filled.
    ctx.fillStyle = '#5f3d28';
    ctx.fillRect(0, GROUND_Y - 150, VIEW_W, 80);
    ctx.fillStyle = '#7a4e30';
    ctx.fillRect(0, GROUND_Y - 150, VIEW_W, 10);
    const boardOff = -((camX * 0.5) % 420);
    for (let x = boardOff; x < VIEW_W + 100; x += 420) {
      ctx.fillStyle = '#c9c9c9';
      ctx.beginPath();
      ctx.arc(x + 120, GROUND_Y - 150, 42, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x + 70, GROUND_Y - 152, 100, 6);
    }
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(0, 330, VIEW_W, 12);
    const shelfOff = -((camX * 0.3) % 180);
    for (let x = shelfOff; x < VIEW_W + 60; x += 180) {
      ctx.fillStyle = ['#c96a2e', '#7fc46a', '#e8b64c'][Math.floor(x / 180) % 3];
      roundRect(ctx, x, 292, 34, 38, 6);
      ctx.fill();
    }
    const ox = 950 - ((camX * 0.5) % 1600);
    ctx.fillStyle = '#4a2e22';
    ctx.fillRect(ox, GROUND_Y - 230, 220, 230);
    const glow = 0.5 + Math.sin(t * 3) * 0.2;
    ctx.fillStyle = `rgba(255,120,30,${glow})`;
    roundRect(ctx, ox + 40, GROUND_Y - 150, 140, 110, 12);
    ctx.fill();
    ctx.fillStyle = '#2a1a12';
    ctx.fillRect(ox + 55, GROUND_Y - 135, 110, 80);
    ctx.fillStyle = `rgba(255,180,60,${0.6 + glow * 0.3})`;
    ctx.beginPath();
    ctx.moveTo(ox + 70, GROUND_Y - 60);
    ctx.quadraticCurveTo(ox + 90, GROUND_Y - 120, ox + 110, GROUND_Y - 60);
    ctx.quadraticCurveTo(ox + 130, GROUND_Y - 110, ox + 150, GROUND_Y - 60);
    ctx.closePath();
    ctx.fill();
  }

  drawGround(ctx, zone, camX) {
    ctx.fillStyle = zone.ground;
    ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    ctx.fillStyle = zone.groundDark;
    ctx.fillRect(0, GROUND_Y, VIEW_W, 8);
    if (zone.name === 'Kitchen') {
      // Checkered tiles.
      for (let x = -((camX) % 80); x < VIEW_W; x += 80) {
        ctx.fillStyle = (Math.floor((x + camX) / 80) % 2 === 0) ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.06)';
        ctx.fillRect(x, GROUND_Y + 8, 80, 92);
      }
      return;
    }
    // Dirt speckles and grass tufts, stable per world column.
    for (let x = -((camX) % 46); x < VIEW_W; x += 46) {
      const wx = Math.floor((x + camX) / 46);
      const h = hash01(wx);
      if (h < 0.4) {
        ctx.fillStyle = zone.groundDark;
        ctx.beginPath();
        ctx.ellipse(x + h * 40, GROUND_Y + 30 + h * 50, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (h > 0.55) {
        ctx.strokeStyle = zone.grass;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 20, GROUND_Y + 2);
        ctx.lineTo(x + 16, GROUND_Y - 10);
        ctx.moveTo(x + 24, GROUND_Y + 2);
        ctx.lineTo(x + 26, GROUND_Y - 12);
        ctx.stroke();
      }
    }
  }

  // ------------------------------------------------------------ decor & props

  drawDecor(ctx, d, camX, zone) {
    const sx = d.x - camX;
    ctx.save();
    ctx.translate(sx, GROUND_Y);
    ctx.scale(d.s, d.s);
    if (d.kind === 'pumpkin') {
      ctx.fillStyle = '#d96a1e';
      ctx.beginPath();
      ctx.ellipse(0, -16, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b85414';
      ctx.beginPath();
      ctx.ellipse(-8, -16, 8, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(8, -16, 8, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4d7a44';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(4, -40);
      ctx.stroke();
    } else if (d.kind === 'bush') {
      ctx.fillStyle = zone.name === 'Garden' ? '#5a8a4a' : '#6b7a3a';
      ctx.beginPath();
      ctx.arc(-14, -14, 18, 0, Math.PI * 2);
      ctx.arc(10, -18, 22, 0, Math.PI * 2);
      ctx.arc(24, -10, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.kind === 'mushroom') {
      ctx.fillStyle = '#e8e0d0';
      ctx.fillRect(-4, -18, 8, 18);
      ctx.fillStyle = '#c93a2e';
      ctx.beginPath();
      ctx.arc(0, -18, 14, Math.PI, 0);
      ctx.fill();
    } else if (d.kind === 'scarecrow') {
      ctx.strokeStyle = '#5a3a22';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -90);
      ctx.moveTo(-34, -70);
      ctx.lineTo(34, -70);
      ctx.stroke();
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath();
      ctx.arc(0, -102, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a6a3a';
      ctx.beginPath();
      ctx.ellipse(0, -116, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a5a8a';
      ctx.fillRect(-24, -88, 48, 44);
    } else if (d.kind === 'tree') {
      ctx.fillStyle = '#5a3a22';
      ctx.fillRect(-8, -150, 16, 150);
      ctx.fillStyle = zone.name === 'Kitchen' ? '#4d6a35' : '#b85414';
      ctx.beginPath();
      ctx.arc(0, -180, 52, 0, Math.PI * 2);
      ctx.arc(-38, -150, 34, 0, Math.PI * 2);
      ctx.arc(38, -150, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawObstacle(ctx, ob, game, camX) {
    const sx = ob.x - camX;
    const top = GROUND_Y - ob.h;
    ctx.save();
    switch (ob.kind) {
      case 'fence': {
        ctx.fillStyle = '#8a6a42';
        ctx.fillRect(sx, top, 6, ob.h);
        ctx.fillRect(sx + 20, top, 6, ob.h);
        ctx.fillRect(sx - 8, top + 12, 42, 8);
        ctx.fillRect(sx - 8, top + 44, 42, 8);
        break;
      }
      case 'haybale': {
        ctx.fillStyle = '#d8a83c';
        ctx.beginPath();
        ctx.ellipse(sx + 46, GROUND_Y - 30, 48, 32, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a87e28';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(sx + 46, GROUND_Y - 30, 34, 22, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case 'haystack': {
        ctx.fillStyle = '#e0b84a';
        ctx.beginPath();
        ctx.moveTo(sx, GROUND_Y);
        ctx.quadraticCurveTo(sx + 20, top - 20, sx + 66, top);
        ctx.quadraticCurveTo(sx + 112, top - 20, sx + 132, GROUND_Y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#b8902e';
        ctx.lineWidth = 3;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.moveTo(sx + 20 + i * 22, GROUND_Y - 8);
          ctx.quadraticCurveTo(sx + 26 + i * 22, top + 30, sx + 34 + i * 22, top + 6);
          ctx.stroke();
        }
        break;
      }
      case 'barrel': {
        ctx.fillStyle = '#7a4a22';
        roundRect(ctx, sx, top, ob.w, ob.h, 8);
        ctx.fill();
        ctx.fillStyle = '#5a3416';
        ctx.fillRect(sx, top + 22, ob.w, 7);
        ctx.fillRect(sx, top + 58, ob.w, 7);
        ctx.fillStyle = '#9a6a32';
        ctx.beginPath();
        ctx.ellipse(sx + ob.w / 2, top + 4, ob.w / 2 - 4, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'hedge': {
        ctx.fillStyle = '#4d7a35';
        roundRect(ctx, sx, top, ob.w, ob.h, 14);
        ctx.fill();
        ctx.fillStyle = '#5f9045';
        ctx.beginPath();
        ctx.arc(sx + 16, top + 14, 12, 0, Math.PI * 2);
        ctx.arc(sx + 44, top + 10, 14, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'pot': {
        ctx.fillStyle = '#3a3a3a';
        roundRect(ctx, sx, top + 10, ob.w, ob.h - 10, 8);
        ctx.fill();
        ctx.fillStyle = '#c96a2e';
        ctx.beginPath();
        ctx.ellipse(sx + ob.w / 2, top + 12, ob.w / 2, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'sprinkler': {
        const on = game.world.sprinklerOn(ob);
        ctx.fillStyle = '#4a4a4a';
        ctx.fillRect(sx + 10, GROUND_Y - 60, 10, 60);
        ctx.beginPath();
        ctx.arc(sx + 15, GROUND_Y - 62, 9, 0, Math.PI * 2);
        ctx.fill();
        if (on) {
          ctx.strokeStyle = 'rgba(120,190,240,0.85)';
          ctx.lineWidth = 5;
          for (let a = -0.5; a <= 0.5; a += 0.25) {
            ctx.beginPath();
            ctx.moveTo(sx + 15, GROUND_Y - 62);
            ctx.quadraticCurveTo(sx + 15 + a * 160, GROUND_Y - 150, sx + 15 + a * 260, GROUND_Y - 6);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(120,190,240,0.7)';
          for (let i = 0; i < 6; i++) {
            const px = sx + 15 + (Math.sin(game.time * 6 + i * 1.7) * 0.5 + 0.5) * 130;
            ctx.beginPath();
            ctx.arc(px, GROUND_Y - 30 - ((i * 37) % 80), 3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.font = 'bold 13px Trebuchet MS, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('…', sx + 15, GROUND_Y - 80);
        }
        break;
      }
      case 'vent': {
        const on = game.world.ventOn(ob);
        ctx.fillStyle = '#2e2e2e';
        ctx.fillRect(sx, GROUND_Y - 8, ob.w, 10);
        ctx.fillStyle = '#555';
        for (let i = 0; i < 4; i++) ctx.fillRect(sx + 8 + i * 14, GROUND_Y - 6, 6, 6);
        if (on) {
          const g = ctx.createLinearGradient(0, GROUND_Y - 120, 0, GROUND_Y);
          g.addColorStop(0, 'rgba(255,120,30,0)');
          g.addColorStop(1, 'rgba(255,120,30,0.55)');
          ctx.fillStyle = g;
          ctx.fillRect(sx - 4, GROUND_Y - 120, ob.w + 8, 120);
          ctx.fillStyle = '#ff8a3c';
          ctx.font = 'bold 20px Trebuchet MS, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('~', sx + 32, GROUND_Y - 100 + Math.sin(game.time * 8) * 4);
        }
        break;
      }
      case 'trap': {
        const snapped = ob.state === 'snapped' || ob.state === 'snapping';
        ctx.fillStyle = '#3a3a3a';
        ctx.beginPath();
        ctx.ellipse(sx + 32, GROUND_Y - 4, 32, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c9c9c9';
        ctx.lineWidth = 4;
        if (snapped) {
          ctx.beginPath();
          ctx.moveTo(sx + 4, GROUND_Y - 6);
          ctx.lineTo(sx + 32, GROUND_Y - 26);
          ctx.lineTo(sx + 60, GROUND_Y - 6);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(sx + 4, GROUND_Y - 6);
          ctx.lineTo(sx + 32, GROUND_Y - 10);
          ctx.lineTo(sx + 60, GROUND_Y - 6);
          ctx.stroke();
          ctx.fillStyle = '#e8b64c';
          ctx.beginPath();
          ctx.arc(sx + 32, GROUND_Y - 12, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      default:
        break;
    }
    ctx.restore();
  }

  drawTelegraph(ctx, tg, camX) {
    const sx = tg.x - camX;
    const a = 0.35 + 0.35 * Math.sin(tg.t * 30);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#e83a3a';
    ctx.beginPath();
    ctx.ellipse(sx, GROUND_Y + 4, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 22px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', sx, GROUND_Y - 60);
    ctx.restore();
  }

  drawCleaver(ctx, c, camX) {
    if (c.state === 'gone') return;
    const sx = c.x - camX;
    ctx.save();
    ctx.translate(sx, c.y);
    ctx.rotate(c.state === 'falling' ? 0.25 : 0.05);
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-3, -58, 6, 34);
    ctx.fillStyle = '#d8dde2';
    ctx.beginPath();
    ctx.moveTo(-16, -26);
    ctx.lineTo(16, -26);
    ctx.lineTo(10, 26);
    ctx.quadraticCurveTo(0, 34, -12, 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a929a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(-8, -20);
    ctx.lineTo(2, -20);
    ctx.lineTo(-4, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawCorn(ctx, cob, camX, t) {
    const sx = cob.x - camX;
    const y = cob.y + Math.sin(t * 3 + cob.bob) * 5;
    ctx.save();
    ctx.translate(sx, y);
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c98f2e';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 5, -14);
      ctx.lineTo(i * 5, 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#5f9045';
    ctx.beginPath();
    ctx.moveTo(-8, 10);
    ctx.quadraticCurveTo(-18, 26, -22, 34);
    ctx.quadraticCurveTo(-10, 30, -4, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ------------------------------------------------------------ the turkey

  drawTurkey(ctx, turkey, camX, t) {
    if (turkey.hidden) {
      // Only the tail feathers poke out of the haystack.
      const sx = turkey.x - camX;
      ctx.save();
      ctx.translate(sx, GROUND_Y - 96);
      for (let i = -1; i <= 1; i++) {
        ctx.fillStyle = ['#c96a2e', '#e8a33c', '#a34d1f'][i + 1];
        ctx.beginPath();
        ctx.ellipse(i * 12, -8, 8, 16, i * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }
    const sx = turkey.x - camX;
    const sy = turkey.y;
    const flash = turkey.invuln > 0 && Math.floor(t * 14) % 2 === 0;
    ctx.save();
    if (flash) ctx.globalAlpha = 0.35;
    ctx.translate(sx, sy);
    const running = turkey.onGround && !turkey.dead;
    const legSwing = running ? Math.sin(turkey.runCycle * 6) * 10 : 0;
    const sliding = turkey.sliding > 0;
    const dead = turkey.dead;
    // Legs.
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -16);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(8, -16);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Tail fan (behind).
    const fan = sliding ? 0.35 : 1;
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = ['#a34d1f', '#c96a2e', '#e8a33c', '#c96a2e', '#a34d1f'][i + 2];
      ctx.save();
      ctx.translate(-22, -34);
      ctx.rotate(i * 0.42 * fan - 0.5);
      ctx.beginPath();
      ctx.ellipse(0, -20, 10, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.save();
    if (sliding) ctx.scale(1.25, 0.62);
    if (dead) ctx.rotate(0.5);
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -30, 32, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(2, -28, 18, 13, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Wing.
    const flap = turkey.onGround ? Math.sin(turkey.runCycle * 6) * 0.15 : -0.7;
    ctx.save();
    ctx.translate(-2, -32);
    ctx.rotate(flap);
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 10, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Neck and head.
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(20, -44);
    ctx.quadraticCurveTo(28, -56, 26, -64);
    ctx.stroke();
    ctx.fillStyle = '#7a9bb5';
    ctx.beginPath();
    ctx.arc(27, -68, 11, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#e8a33c';
    ctx.beginPath();
    ctx.moveTo(36, -70);
    ctx.lineTo(48, -66);
    ctx.lineTo(36, -62);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = '#d93a2b';
    ctx.beginPath();
    ctx.ellipse(34, -58, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(30, -70, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(31, -71, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ------------------------------------------------------------ the farmer

  drawFarmer(ctx, farmer, camX, t) {
    const sx = farmer.x - camX;
    const sy = farmer.y;
    if (sx < -120 || sx > VIEW_W + 120) return;
    ctx.save();
    // Vision cone: pale yellow patrolling, red while chasing.
    const chasing = farmer.state === 'chase' || farmer.state === 'spot';
    if (farmer.state === 'patrol' || farmer.state === 'search' || chasing) {
      ctx.fillStyle = chasing ? 'rgba(232,58,58,0.16)' : 'rgba(255,220,100,0.10)';
      ctx.beginPath();
      ctx.moveTo(sx + 10, sy - 110);
      ctx.lineTo(sx + 560, sy - 190);
      ctx.lineTo(sx + 560, sy - 30);
      ctx.closePath();
      ctx.fill();
    }
    ctx.translate(sx, sy);
    const swing = Math.sin(farmer.runCycle * 2) * (farmer.state === 'chase' ? 12 : 6);
    // Legs (overalls).
    ctx.strokeStyle = '#3a5a8a';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(-6 + swing, 0);
    ctx.moveTo(8, -52);
    ctx.lineTo(8 - swing, 0);
    ctx.stroke();
    // Body: red shirt, blue overalls.
    ctx.fillStyle = '#c93a2e';
    roundRect(ctx, -20, -108, 44, 58, 10);
    ctx.fill();
    ctx.fillStyle = '#3a5a8a';
    ctx.fillRect(-18, -72, 40, 22);
    ctx.fillStyle = '#e8b64c';
    ctx.fillRect(-4, -72, 6, 8);
    ctx.fillRect(12, -72, 6, 8);
    // Arm + pitchfork.
    ctx.strokeStyle = '#e8b88a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(16, -96);
    ctx.lineTo(38, -70);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(38, -118);
    ctx.lineTo(48, -30);
    ctx.stroke();
    ctx.strokeStyle = '#c9c9c9';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(48 + i * 7, -30);
      ctx.lineTo(48 + i * 7, -52);
      ctx.stroke();
    }
    // Head, beard, straw hat.
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(6, -124, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8d8d8';
    ctx.beginPath();
    ctx.arc(8, -114, 10, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#e8c96a';
    ctx.beginPath();
    ctx.ellipse(6, -134, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(6, -138, 13, 9, 0, Math.PI, 0);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(12, -126, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // "!" when he spots you, "?" while he searches.
    if (farmer.spotFlash > 0 || farmer.state === 'search') {
      const mark = farmer.state === 'search' ? '?' : '!';
      ctx.save();
      ctx.font = 'bold 44px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      const bounce = Math.sin(t * 10) * 4;
      ctx.fillStyle = farmer.state === 'search' ? '#ffd94a' : '#ff4a3a';
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 6;
      ctx.strokeText(mark, sx + 6, sy - 168 + bounce);
      ctx.fillText(mark, sx + 6, sy - 168 + bounce);
      ctx.restore();
    }
  }

  // ------------------------------------------------------------ HUD & banners

  drawHud(ctx, game, zone) {
    const turkey = game.turkey;
    ctx.save();
    ctx.textBaseline = 'alphabetic';
    // Score, top left.
    ctx.fillStyle = 'rgba(20,12,8,0.45)';
    roundRect(ctx, 18, 14, 250, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SCORE', 34, 36);
    ctx.font = 'bold 30px Trebuchet MS, sans-serif';
    ctx.fillText(String(game.score).padStart(5, '0'), 34, 66);
    // Corn count.
    ctx.font = 'bold 18px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffd94a';
    ctx.fillText(`🌽 ${game.corn}`, 196, 62);
    // Distance + zone, top centre, with a progress bar to the woods.
    const progress = Math.min(1, turkey.metres / 1200);
    ctx.fillStyle = 'rgba(20,12,8,0.45)';
    roundRect(ctx, VIEW_W / 2 - 190, 14, 380, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${turkey.metres} m  ·  ${zone.name.toUpperCase()}`, VIEW_W / 2, 44);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, VIEW_W / 2 - 160, 56, 320, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#7fc46a';
    roundRect(ctx, VIEW_W / 2 - 160, 56, 320 * progress, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillText('🌲 WOODS', VIEW_W / 2 + 176, 66);
    // Hearts, top right.
    ctx.fillStyle = 'rgba(20,12,8,0.45)';
    roundRect(ctx, VIEW_W - 168, 14, 150, 64, 12);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      heart(ctx, VIEW_W - 138 + i * 44, 48, 1.5, i < turkey.hearts);
    }
    // Stamina, bottom left.
    ctx.fillStyle = 'rgba(20,12,8,0.45)';
    roundRect(ctx, 18, VIEW_H - 52, 250, 36, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STAMINA', 30, VIEW_H - 28);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 104, VIEW_H - 40, 150, 12, 6);
    ctx.fill();
    const sc = turkey.stamina / 100;
    ctx.fillStyle = sc > 0.35 ? '#7fc46a' : '#ff8a3c';
    roundRect(ctx, 104, VIEW_H - 40, 150 * sc, 12, 6);
    ctx.fill();
    // Breath bar while hiding.
    if (turkey.hidden) {
      ctx.fillStyle = 'rgba(20,12,8,0.55)';
      roundRect(ctx, VIEW_W / 2 - 150, VIEW_H - 110, 300, 44, 12);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOLD YOUR BREATH…', VIEW_W / 2, VIEW_H - 84);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      roundRect(ctx, VIEW_W / 2 - 130, VIEW_H - 76, 260, 10, 5);
      ctx.fill();
      ctx.fillStyle = '#6ab8e8';
      roundRect(ctx, VIEW_W / 2 - 130, VIEW_H - 76, 260 * (turkey.breath / 100), 10, 5);
      ctx.fill();
    }
    // Controls hint, bottom right, early in the run.
    if (game.time < 14 && game.state === 'playing') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '15px Trebuchet MS, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('Space jump · ↓ slide / hide · Shift sprint · P pause', VIEW_W - 20, VIEW_H - 24);
    }
    ctx.restore();
  }

  drawChaseVignette(ctx, t) {
    const pulse = 0.14 + 0.08 * Math.sin(t * 9);
    const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.75);
    g.addColorStop(0, 'rgba(232,58,58,0)');
    g.addColorStop(1, `rgba(232,58,58,${pulse})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  drawBanner(ctx, banner) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px Trebuchet MS, sans-serif';
    ctx.fillStyle = 'rgba(232,58,58,0.95)';
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 8;
    const y = 190 + Math.sin(Date.now() / 90) * 3;
    ctx.strokeText(banner, VIEW_W / 2, y);
    ctx.fillText(banner, VIEW_W / 2, y);
    ctx.restore();
  }

  drawToast(ctx, toast) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,12,8,0.6)';
    const w = 640;
    roundRect(ctx, VIEW_W / 2 - w / 2, 96, w, 44, 12);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 19px Trebuchet MS, sans-serif';
    ctx.fillText(toast, VIEW_W / 2, 125);
    ctx.restore();
  }
}
