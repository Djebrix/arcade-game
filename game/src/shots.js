// Screenshot presets: deterministic starting states reached by ?shot=title|play|wave|over&seed=N.
// Each preset is built with a seeded RNG and rendered by the same render code as live play,
// so a shot is identical every time it is taken.
import { GAME_CONFIG as CFG } from './config.js';
import { createWorld, startGame } from './world.js';
import { createSeededRandom, randomRange } from './random.js';

function placeField(world, random, rockCount, shardCount, bulletCount) {
  const edges = ['left', 'right', 'top', 'bottom'];
  for (let i = 0; i < rockCount; i++) {
    const size = random() < 0.55 ? 'large' : 'small';
    const radius = size === 'large' ? randomRange(random, 36, 52) : randomRange(random, 16, 24);
    const edge = edges[Math.floor(random() * edges.length)];
    let x;
    let y;
    if (edge === 'left') { x = randomRange(random, 60, 320); y = randomRange(random, 120, CFG.height - 80); }
    else if (edge === 'right') { x = randomRange(random, CFG.width - 320, CFG.width - 60); y = randomRange(random, 120, CFG.height - 80); }
    else if (edge === 'top') { x = randomRange(random, 80, CFG.width - 80); y = randomRange(random, 110, 300); }
    else { x = randomRange(random, 80, CFG.width - 80); y = randomRange(random, CFG.height - 300, CFG.height - 80); }
    const points = size === 'large' ? 11 : 8;
    const outline = [];
    for (let p = 0; p < points; p++) outline.push(0.72 + random() * 0.45);
    world.asteroids.push({
      x, y,
      vx: randomRange(random, -60, 60),
      vy: randomRange(random, -60, 60),
      radius, size,
      rotation: random() * Math.PI * 2,
      spin: randomRange(random, -1, 1),
      outline: { points, radius, outline },
      grazed: false,
      hue: size === 'large' ? '#ff6b4a' : '#ff9e5e',
    });
  }
  for (let i = 0; i < shardCount; i++) {
    world.shards.push({
      x: randomRange(random, 120, CFG.width - 120),
      y: randomRange(random, 140, CFG.height - 120),
      vx: randomRange(random, -15, 15),
      vy: randomRange(random, -15, 15),
      phase: random() * Math.PI * 2,
      radius: CFG.shardRadius,
    });
  }
  for (let i = 0; i < bulletCount; i++) {
    const angle = randomRange(random, -0.9, -2.2);
    world.bullets.push({
      x: world.ship.x + Math.cos(angle) * (140 + i * 90),
      y: world.ship.y + Math.sin(angle) * (140 + i * 90),
      vx: Math.cos(angle) * CFG.bulletSpeed,
      vy: Math.sin(angle) * CFG.bulletSpeed,
      life: 0.7,
      radius: CFG.bulletRadius,
    });
  }
}

function buildTitleShot(seed) {
  const world = createWorld(seed);
  const random = createSeededRandom(seed + 7);
  world.mode = 'title';
  world.time = 1.4;
  world.score = 0;
  world.best = 0;
  world.wave = 1;
  world.lives = CFG.startLives;
  placeField(world, random, 7, 5, 0);
  return world;
}

function buildPlayShot(seed) {
  const world = createWorld(seed);
  startGame(world);
  const random = createSeededRandom(seed + 11);
  world.time = 6.5;
  world.score = 1250;
  world.best = 1250;
  world.combo = 3;
  world.comboTimer = 2.1;
  world.wave = 1;
  world.waveKills = 4;
  world.ship.x = CFG.width / 2 - 60;
  world.ship.y = CFG.height / 2 + 40;
  world.ship.angle = -0.7;
  world.asteroids = [];
  world.shards = [];
  world.bullets = [];
  placeField(world, random, 8, 6, 3);
  world.flashText = '+30 COMBO x3';
  world.flashTimer = 0.8;
  return world;
}

function buildWaveShot(seed) {
  const world = createWorld(seed);
  startGame(world);
  const random = createSeededRandom(seed + 23);
  world.time = 42;
  world.score = 8420;
  world.best = 8420;
  world.combo = 6;
  world.comboTimer = 2.6;
  world.wave = 5;
  world.waveTarget = CFG.baseWaveKills + 4 * CFG.killsPerWave;
  world.waveKills = 15;
  world.lives = 2;
  world.ship.x = CFG.width / 2 + 120;
  world.ship.y = CFG.height / 2 - 60;
  world.ship.angle = -2.4;
  world.asteroids = [];
  world.shards = [];
  world.bullets = [];
  placeField(world, random, 16, 7, 4);
  world.waveBannerText = 'WAVE 5 — FASTER · DENSER';
  world.waveBannerTimer = 1.6;
  return world;
}

function buildOverShot(seed) {
  const world = createWorld(seed);
  startGame(world);
  const random = createSeededRandom(seed + 31);
  world.time = 58;
  world.score = 12750;
  world.best = 12750;
  world.wave = 4;
  world.lives = 0;
  world.mode = 'over';
  world.overReason = 'Hull crushed by a drifting rock.';
  world.asteroids = [];
  world.shards = [];
  world.bullets = [];
  placeField(world, random, 6, 3, 0);
  return world;
}

export const SHOT_BUILDERS = {
  title: buildTitleShot,
  play: buildPlayShot,
  wave: buildWaveShot,
  over: buildOverShot,
};

// Returns a shot world for a URLSearchParams, or null when no ?shot= preset was requested.
export function worldForShot(params) {
  const shot = params.get('shot');
  if (!shot || !Object.hasOwn(SHOT_BUILDERS, shot)) return null;
  const seed = Number.parseInt(params.get('seed') ?? '20261201', 10) || 20261201;
  return SHOT_BUILDERS[shot](seed);
}
