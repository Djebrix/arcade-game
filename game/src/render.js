// Renderer: every pixel of LUMEN DRIFT is drawn here — ship, rocks, shards, HUD and screens.
import { GAME_CONFIG as CFG, GAME_COLORS as COLORS, GAME_TEXT as TEXT } from './config.js';

function drawRockShape(ctx, rock) {
  ctx.beginPath();
  const outline = rock.outline.outline;
  for (let i = 0; i < outline.length; i++) {
    const angle = (i / outline.length) * Math.PI * 2;
    const r = rock.radius * outline[i];
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawShip(ctx, world) {
  const ship = world.ship;
  const blink = ship.invuln > 0 && Math.floor(world.time * 12) % 2 === 0;
  if (blink) return;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    ctx.beginPath();
    ctx.moveTo(-ship.radius * 0.7, 7);
    ctx.lineTo(-ship.radius - 14 - Math.random() * 8, 0);
    ctx.lineTo(-ship.radius * 0.7, -7);
    ctx.closePath();
    ctx.fillStyle = COLORS.shipFlame;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(ship.radius + 8, 0);
  ctx.lineTo(-ship.radius * 0.75, 13);
  ctx.lineTo(-ship.radius * 0.35, 0);
  ctx.lineTo(-ship.radius * 0.75, -13);
  ctx.closePath();
  ctx.fillStyle = COLORS.shipHull;
  ctx.shadowColor = COLORS.shipGlow;
  ctx.shadowBlur = 18;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(2, 0, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, shard, time) {
  const pulse = 1 + Math.sin(shard.phase + time * 2) * 0.15;
  const r = shard.radius * pulse;
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.phase * 0.4);
  ctx.shadowColor = COLORS.shardGlow;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.62, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.62, 0);
  ctx.closePath();
  ctx.fillStyle = COLORS.shardCore;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.45);
  ctx.lineTo(r * 0.28, 0);
  ctx.lineTo(0, r * 0.45);
  ctx.lineTo(-r * 0.28, 0);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

function drawBullet(ctx, bullet) {
  ctx.save();
  ctx.shadowColor = COLORS.bullet;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(bullet.x, bullet.y, bullet.radius, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.bullet;
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  const pad = 22;
  ctx.save();
  ctx.fillStyle = COLORS.hudPanel;
  ctx.fillRect(0, 0, CFG.width, 64);
  ctx.fillStyle = COLORS.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 34px "Segoe UI", Verdana, sans-serif';
  ctx.fillText(`SCORE ${world.score.toLocaleString('en-US')}`, CFG.width / 2, 26);
  ctx.font = '600 15px "Segoe UI", Verdana, sans-serif';
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText(`BEST ${Math.max(world.best, world.score).toLocaleString('en-US')}`, CFG.width / 2, 50);

  // Wave number, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.accent;
  ctx.font = '700 26px "Segoe UI", Verdana, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, pad, 26);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '600 14px "Segoe UI", Verdana, sans-serif';
  const kills = Math.min(world.waveKills, world.waveTarget);
  ctx.fillText(`ROCKS DOWN ${kills}/${world.waveTarget}`, pad, 50);

  // Lives as hull pips, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 15px "Segoe UI", Verdana, sans-serif';
  ctx.fillText('HULL', CFG.width - pad - 3 * 34, 26);
  for (let i = 0; i < CFG.startLives; i++) {
    const cx = CFG.width - pad - i * 34 - 12;
    ctx.beginPath();
    ctx.moveTo(cx + 12, 20);
    ctx.lineTo(cx - 9, 30);
    ctx.lineTo(cx - 4, 20);
    ctx.lineTo(cx - 9, 10);
    ctx.closePath();
    ctx.fillStyle = i < world.lives ? COLORS.shipGlow : 'rgba(120, 140, 170, 0.35)';
    ctx.fill();
  }
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '600 14px "Segoe UI", Verdana, sans-serif';
  ctx.fillText(world.combo > 1 ? `COMBO x${world.combo}` : 'COMBO x1', CFG.width - pad, 50);
  ctx.restore();

  // Combo timer bar under the top bar.
  if (world.combo > 1 && world.comboTimer > 0) {
    const w = 180;
    const frac = world.comboTimer / 3;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 224, 102, 0.25)';
    ctx.fillRect(CFG.width - pad - w, 70, w, 6);
    ctx.fillStyle = COLORS.shardCore;
    ctx.fillRect(CFG.width - pad - w, 70, w * frac, 6);
    ctx.restore();
  }

  // Floating score popup.
  if (world.flashTimer > 0 && world.flashText) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.flashTimer / 0.4);
    ctx.textAlign = 'center';
    ctx.font = '700 24px "Segoe UI", Verdana, sans-serif';
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(world.flashText, CFG.width / 2, 108);
    ctx.restore();
  }

  // Wave banner.
  if (world.waveBannerTimer > 0 && world.waveBannerText) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.waveBannerTimer);
    ctx.textAlign = 'center';
    ctx.font = '800 40px "Segoe UI", Verdana, sans-serif';
    ctx.fillStyle = COLORS.accent;
    ctx.shadowColor = COLORS.shardGlow;
    ctx.shadowBlur = 18;
    ctx.fillText(world.waveBannerText, CFG.width / 2, CFG.height / 2 - 120);
    ctx.restore();
  }
}

function centerText(ctx, text, y, font, color, glow) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font;
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 24;
  }
  ctx.fillStyle = color;
  ctx.fillText(text, CFG.width / 2, y);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 8, 20, 0.55)';
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  ctx.restore();
  centerText(ctx, TEXT.title, 250, '800 96px "Segoe UI", Verdana, sans-serif', COLORS.shipGlow, COLORS.shipGlow);
  centerText(ctx, TEXT.subtitle.toUpperCase(), 322, '600 22px "Segoe UI", Verdana, sans-serif', COLORS.text, null);
  const pulse = 0.65 + Math.sin(world.time * 3) * 0.35;
  ctx.save();
  ctx.globalAlpha = pulse;
  centerText(ctx, TEXT.startPrompt, 430, '700 30px "Segoe UI", Verdana, sans-serif', COLORS.accent, null);
  ctx.restore();
  centerText(ctx, TEXT.controlsLine, 500, '600 18px "Segoe UI", Verdana, sans-serif', COLORS.textDim, null);
  centerText(ctx, 'COLLECT SHARDS · CHAIN THE COMBO · GRAZE ROCKS FOR +15 · SHOOT THEM FOR +25', 540, '600 18px "Segoe UI", Verdana, sans-serif', COLORS.textDim, null);
  centerText(ctx, 'SURVIVE THE DRIFT — 3 HULLS, NO SECOND CHANCES', 590, '700 18px "Segoe UI", Verdana, sans-serif', COLORS.danger, null);
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 8, 20, 0.6)';
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  ctx.restore();
  centerText(ctx, TEXT.paused, 360, '800 72px "Segoe UI", Verdana, sans-serif', COLORS.text, null);
  centerText(ctx, 'PRESS P TO RESUME · R TO RESTART', 450, '600 22px "Segoe UI", Verdana, sans-serif', COLORS.textDim, null);
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 10, 0.62)';
  ctx.fillRect(0, 0, CFG.width, CFG.height);
  ctx.restore();
  centerText(ctx, TEXT.gameOver, 280, '800 88px "Segoe UI", Verdana, sans-serif', COLORS.danger, COLORS.danger);
  centerText(ctx, `${TEXT.finalScore}: ${world.score.toLocaleString('en-US')}`, 390, '700 44px "Segoe UI", Verdana, sans-serif', COLORS.accent, null);
  centerText(ctx, `WAVE REACHED: ${world.wave}   ·   BEST: ${Math.max(world.best, world.score).toLocaleString('en-US')}`, 450, '600 22px "Segoe UI", Verdana, sans-serif', COLORS.text, null);
  if (world.overReason) {
    centerText(ctx, world.overReason, 500, '600 20px "Segoe UI", Verdana, sans-serif', COLORS.textDim, null);
  }
  const pulse = 0.65 + Math.sin(world.time * 3) * 0.35;
  ctx.save();
  ctx.globalAlpha = pulse;
  centerText(ctx, 'PRESS R TO FLY AGAIN · ENTER TO RESTART', 580, '700 26px "Segoe UI", Verdana, sans-serif', COLORS.accent, null);
  ctx.restore();
}

export function renderWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const mag = world.shake * 14;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(-30, -30, CFG.width + 60, CFG.height + 60);

  // Starfield.
  for (const star of world.stars) {
    const tw = 0.5 + 0.5 * Math.sin(world.time * 2 + star.twinkle);
    ctx.globalAlpha = 0.35 + 0.6 * tw;
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  // Nebula blobs for depth.
  ctx.save();
  ctx.globalAlpha = 0.10;
  ctx.fillStyle = '#1b3a6b';
  ctx.beginPath(); ctx.arc(220, 180, 180, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5b2a6b';
  ctx.beginPath(); ctx.arc(1050, 620, 210, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0b4a5a';
  ctx.beginPath(); ctx.arc(980, 150, 140, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  for (const shard of world.shards) drawShard(ctx, shard, world.time);
  for (const rock of world.asteroids) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rotation);
    drawRockShape(ctx, rock);
    ctx.fillStyle = rock.hue;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = COLORS.asteroidEdge;
    ctx.stroke();
    ctx.restore();
    // Inner crater dots so rocks read as solid bodies, not flat blobs.
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath(); ctx.arc(rock.x - rock.radius * 0.3, rock.y - rock.radius * 0.2, rock.radius * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(rock.x + rock.radius * 0.35, rock.y + rock.radius * 0.3, rock.radius * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const bullet of world.bullets) drawBullet(ctx, bullet);
  drawParticles(ctx, world);

  if (world.mode !== 'title') drawShip(ctx, world);
  if (world.mode === 'title') {
    // A parked skiff under the title so the hero shot shows the ship.
    const parked = { ...world.ship, x: CFG.width / 2, y: 660, angle: -Math.PI / 2, thrusting: false, invuln: 0 };
    const real = world.ship;
    world.ship = parked;
    drawShip(ctx, world);
    world.ship = real;
  }
  ctx.restore();

  drawHud(ctx, world);
  if (world.mode === 'title') drawTitle(ctx, world);
  if (world.mode === 'paused') drawPaused(ctx);
  if (world.mode === 'over') drawGameOver(ctx, world);
}
