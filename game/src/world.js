// World state: ship, asteroids, shards, bullets, particles, waves, score and combo.
import { GAME_CONFIG as CFG, GAME_COLORS as COLORS } from './config.js';
import { createSeededRandom, randomRange, makeRockOutline } from './random.js';

export function createWorld(seed = 20261201) {
  const random = createSeededRandom(seed);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: random() * CFG.width,
      y: random() * CFG.height,
      size: 0.6 + random() * 1.8,
      twinkle: random() * Math.PI * 2,
    });
  }
  return {
    seed,
    random,
    mode: 'title', // title | playing | paused | over
    time: 0,
    score: 0,
    best: 0,
    combo: 1,
    comboTimer: 0,
    lives: CFG.startLives,
    wave: 1,
    waveKills: 0,
    waveTarget: CFG.baseWaveKills,
    waveBannerTimer: 0,
    waveBannerText: '',
    ship: freshShip(),
    bullets: [],
    asteroids: [],
    shards: [],
    particles: [],
    stars,
    shardTimer: 0,
    bulletCooldown: 0,
    shake: 0,
    flashText: '',
    flashTimer: 0,
    overReason: '',
  };
}

export function freshShip() {
  return {
    x: CFG.width / 2,
    y: CFG.height / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: CFG.shipRadius,
    invuln: 0,
    thrusting: false,
  };
}

function wrapPosition(entity) {
  if (entity.x < -60) entity.x += CFG.width + 120;
  if (entity.x > CFG.width + 60) entity.x -= CFG.width + 120;
  if (entity.y < -60) entity.y += CFG.height + 120;
  if (entity.y > CFG.height + 60) entity.y -= CFG.height + 120;
}

function spawnAsteroid(world, edge, size) {
  const random = world.random;
  const waveSpeed = Math.min(
    CFG.maxAsteroidSpeed,
    CFG.baseAsteroidSpeed + (world.wave - 1) * CFG.asteroidSpeedPerWave,
  );
  const radius = size === 'large' ? randomRange(random, 34, 52) : randomRange(random, 16, 24);
  const angle = random() * Math.PI * 2;
  const speed = randomRange(random, waveSpeed * 0.6, waveSpeed);
  let x;
  let y;
  if (edge === 'left') { x = -50; y = random() * CFG.height; }
  else if (edge === 'right') { x = CFG.width + 50; y = random() * CFG.height; }
  else if (edge === 'top') { x = random() * CFG.width; y = -50; }
  else { x = random() * CFG.width; y = CFG.height + 50; }
  // Drift roughly toward the middle so new rocks cross the playfield.
  const towardCenter = Math.atan2(CFG.height / 2 - y, CFG.width / 2 - x);
  const drift = towardCenter + randomRange(random, -0.7, 0.7);
  return {
    x, y,
    vx: Math.cos(drift) * speed,
    vy: Math.sin(drift) * speed,
    radius,
    size,
    rotation: angle,
    spin: randomRange(random, -1.2, 1.2),
    outline: makeRockOutline(random, size === 'large' ? 11 : 8, radius),
    grazed: false,
    hue: size === 'large' ? COLORS.asteroidLarge : COLORS.asteroidSmall,
  };
}

export function spawnWaveAsteroids(world, count) {
  const edges = ['left', 'right', 'top', 'bottom'];
  for (let i = 0; i < count; i++) {
    world.asteroids.push(spawnAsteroid(world, edges[Math.floor(world.random() * edges.length)], 'large'));
  }
}

function spawnShard(world, x, y) {
  world.shards.push({
    x: x ?? randomRange(world.random, 60, CFG.width - 60),
    y: y ?? randomRange(world.random, 90, CFG.height - 60),
    vx: randomRange(world.random, -18, 18),
    vy: randomRange(world.random, -18, 18),
    phase: world.random() * Math.PI * 2,
    radius: CFG.shardRadius,
  });
}

export function startGame(world) {
  world.mode = 'playing';
  world.score = 0;
  world.combo = 1;
  world.comboTimer = 0;
  world.lives = CFG.startLives;
  world.wave = 1;
  world.waveKills = 0;
  world.waveTarget = CFG.baseWaveKills;
  world.ship = freshShip();
  world.bullets = [];
  world.asteroids = [];
  world.shards = [];
  world.particles = [];
  world.shardTimer = 0;
  world.bulletCooldown = 0;
  world.overReason = '';
  spawnWaveAsteroids(world, CFG.baseAsteroids);
  for (let i = 0; i < 3; i++) spawnShard(world);
  world.waveBannerText = 'WAVE 1 — HARVEST THE DRIFT';
  world.waveBannerTimer = 2.2;
}

function addScore(world, points, x, y, label) {
  world.score += points;
  if (world.score > world.best) world.best = world.score;
  if (x !== undefined) {
    world.flashText = label ? `+${points} ${label}` : `+${points}`;
    world.flashTimer = 0.9;
    spawnBurst(world, x, y, '#ffe066', 8);
  }
}

function spawnBurst(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = world.random() * Math.PI * 2;
    const speed = randomRange(world.random, 60, 260);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: randomRange(world.random, 0.3, 0.8),
      maxLife: 0.8,
      size: randomRange(world.random, 2, 5),
      color,
    });
  }
}

function fireBullet(world, sound) {
  const ship = world.ship;
  const noseX = ship.x + Math.cos(ship.angle) * (ship.radius + 6);
  const noseY = ship.y + Math.sin(ship.angle) * (ship.radius + 6);
  world.bullets.push({
    x: noseX,
    y: noseY,
    vx: Math.cos(ship.angle) * CFG.bulletSpeed + ship.vx * 0.4,
    vy: Math.sin(ship.angle) * CFG.bulletSpeed + ship.vy * 0.4,
    life: CFG.bulletLife,
    radius: CFG.bulletRadius,
  });
  world.bulletCooldown = CFG.bulletCooldown;
  sound.shoot();
  spawnBurst(world, noseX, noseY, '#fff3a0', 2);
}

function splitAsteroid(world, asteroid, sound) {
  spawnBurst(world, asteroid.x, asteroid.y, asteroid.hue, asteroid.size === 'large' ? 16 : 9);
  if (asteroid.size === 'large') {
    for (let i = 0; i < 2; i++) {
      const child = spawnAsteroid(world, 'left', 'small');
      child.x = asteroid.x + (i === 0 ? -14 : 14);
      child.y = asteroid.y + (i === 0 ? 10 : -10);
      child.vx = asteroid.vx * 1.4 + (i === 0 ? -70 : 70);
      child.vy = asteroid.vy * 1.4 + (i === 0 ? 60 : -60);
      world.asteroids.push(child);
    }
  }
  sound.explosion();
}

function loseLife(world, sound, reason) {
  const ship = world.ship;
  spawnBurst(world, ship.x, ship.y, COLORS.shipGlow, 26);
  spawnBurst(world, ship.x, ship.y, COLORS.shipFlame, 14);
  world.combo = 1;
  world.comboTimer = 0;
  world.lives -= 1;
  world.shake = 0.45;
  world.overReason = reason;
  sound.explosion();
  if (world.lives <= 0) {
    world.mode = 'over';
    sound.gameOver();
  } else {
    world.ship = freshShip();
    world.ship.invuln = CFG.respawnInvulnSeconds;
  }
}

function nextWave(world, sound) {
  world.wave += 1;
  world.waveKills = 0;
  world.waveTarget = CFG.baseWaveKills + (world.wave - 1) * CFG.killsPerWave;
  addScore(world, CFG.waveClearBonus);
  world.waveBannerText = `WAVE ${world.wave} — FASTER · DENSER`;
  world.waveBannerTimer = 2.4;
  spawnWaveAsteroids(world, CFG.baseAsteroids + (world.wave - 1) * CFG.asteroidsPerWave);
  for (let i = 0; i < 2; i++) spawnShard(world);
  sound.waveClear();
}

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function updateWorld(world, input, dt, sound) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  if (world.flashTimer > 0) world.flashTimer -= dt;
  if (world.waveBannerTimer > 0) world.waveBannerTimer -= dt;

  // Ambient drift on the title screen: rocks and shards float behind the menu.
  if (world.mode === 'title' || world.mode === 'over') {
    driftEntities(world, dt);
    updateParticles(world, dt);
    return;
  }
  if (world.mode !== 'playing') return;

  const ship = world.ship;
  if (ship.invuln > 0) ship.invuln -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 1;
  }
  world.bulletCooldown -= dt;

  // Steering: WASD / arrows move, the skiff aims at the mouse (or keeps its heading without one).
  let ax = 0;
  let ay = 0;
  if (input.isDown('a', 'arrowleft')) ax -= 1;
  if (input.isDown('d', 'arrowright')) ax += 1;
  if (input.isDown('w', 'arrowup')) ay -= 1;
  if (input.isDown('s', 'arrowdown')) ay += 1;
  if (ax !== 0 || ay !== 0) {
    const len = Math.hypot(ax, ay);
    ship.vx += (ax / len) * CFG.shipAccel * dt;
    ship.vy += (ay / len) * CFG.shipAccel * dt;
    ship.thrusting = true;
  } else {
    ship.thrusting = false;
  }
  if (input.mouseSeen) {
    const target = Math.atan2(input.mouseY - ship.y, input.mouseX - ship.x);
    let diff = target - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += diff * Math.min(1, dt * 14);
  }
  const drag = Math.pow(CFG.shipDrag, dt * 60);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CFG.shipMaxSpeed) {
    ship.vx = (ship.vx / speed) * CFG.shipMaxSpeed;
    ship.vy = (ship.vy / speed) * CFG.shipMaxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  wrapPosition(ship);
  if (ship.thrusting && world.random() < 0.6) {
    const backX = ship.x - Math.cos(ship.angle) * ship.radius;
    const backY = ship.y - Math.sin(ship.angle) * ship.radius;
    world.particles.push({
      x: backX, y: backY,
      vx: -Math.cos(ship.angle) * 90 + randomRange(world.random, -20, 20),
      vy: -Math.sin(ship.angle) * 90 + randomRange(world.random, -20, 20),
      life: 0.3, maxLife: 0.3, size: 3, color: COLORS.shipFlame,
    });
  }

  // Shooting: hold mouse or Space.
  if ((input.mouseDown || input.isDown(' ')) && world.bulletCooldown <= 0) {
    fireBullet(world, sound);
  }

  // Shards drift in on a timer so there is always something to chase.
  world.shardTimer -= dt;
  if (world.shardTimer <= 0 && world.shards.length < CFG.maxShards) {
    spawnShard(world);
    world.shardTimer = CFG.shardSpawnSeconds;
  }

  driftEntities(world, dt);
  updateParticles(world, dt);

  // Bullets vs asteroids.
  for (let bi = world.bullets.length - 1; bi >= 0; bi--) {
    const bullet = world.bullets[bi];
    bullet.life -= dt;
    if (bullet.life <= 0) {
      world.bullets.splice(bi, 1);
      continue;
    }
    let hit = false;
    for (let ai = world.asteroids.length - 1; ai >= 0; ai--) {
      const rock = world.asteroids[ai];
      if (distance(bullet.x, bullet.y, rock.x, rock.y) < bullet.radius + rock.radius) {
        world.asteroids.splice(ai, 1);
        world.bullets.splice(bi, 1);
        hit = true;
        world.waveKills += 1;
        addScore(world, CFG.asteroidScore, rock.x, rock.y, 'ROCK');
        splitAsteroid(world, rock, sound);
        if (world.random() < 0.45) spawnShard(world, rock.x, rock.y);
        break;
      }
    }
    if (hit) continue;
  }

  // Shards: collect for score and combo.
  for (let si = world.shards.length - 1; si >= 0; si--) {
    const shard = world.shards[si];
    if (distance(ship.x, ship.y, shard.x, shard.y) < ship.radius + shard.radius + 6) {
      world.shards.splice(si, 1);
      const points = CFG.shardScore * world.combo;
      addScore(world, points, shard.x, shard.y, world.combo > 1 ? `COMBO x${world.combo}` : 'SHARD');
      sound.pickup(world.combo);
      if (world.combo < CFG.comboMax) world.combo += 1;
      world.comboTimer = CFG.comboWindowSeconds;
    }
  }

  // Asteroids vs ship: crash, or a graze that pays for risk.
  for (let ai = world.asteroids.length - 1; ai >= 0; ai--) {
    const rock = world.asteroids[ai];
    const d = distance(ship.x, ship.y, rock.x, rock.y);
    if (d < ship.radius + rock.radius) {
      if (ship.invuln <= 0) {
        world.asteroids.splice(ai, 1);
        splitAsteroid(world, rock, sound);
        loseLife(world, sound, 'Hull crushed by a drifting rock.');
        return;
      }
    } else if (!rock.grazed && d < ship.radius + rock.radius + CFG.nearMissRange) {
      rock.grazed = true;
      addScore(world, CFG.nearMissScore, ship.x, ship.y - 30, 'NEAR MISS');
      sound.nearMiss();
    }
  }

  // Wave cleared when enough rocks are destroyed.
  if (world.waveKills >= world.waveTarget && world.mode === 'playing') {
    nextWave(world, sound);
  }
}

function driftEntities(world, dt) {
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rotation += rock.spin * dt;
    wrapPosition(rock);
  }
  for (const shard of world.shards) {
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    shard.phase += dt * 3;
    wrapPosition(shard);
  }
  for (const bullet of world.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    wrapPosition(bullet);
  }
}

function updateParticles(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
}
