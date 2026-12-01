// Main loop: boot, frame timing, mode transitions, and the deterministic screenshot path.
import { GAME_CONFIG as CFG } from './config.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { createWorld, startGame, updateWorld } from './world.js';
import { renderWorld } from './render.js';
import { worldForShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const sound = createSoundBank();
const params = new URLSearchParams(window.location.search);

let world = createWorld(20261201);
let best = 0;
try {
  best = Number.parseInt(window.localStorage.getItem('lumen-drift-best') ?? '0', 10) || 0;
} catch {
  best = 0;
}
world.best = best;

const shotWorld = worldForShot(params);
if (shotWorld) {
  // Deterministic screenshot mode: render the preset once, do not advance the simulation.
  world = shotWorld;
  renderWorld(ctx, world);
  window.__lumen = { world, input, mode: 'shot' };
  window.__lumenReady = true;
} else {
  // Title screen ambience: a few rocks and shards drifting behind the menu.
  startGame(world);
  world.mode = 'title';
  world.asteroids = world.asteroids.slice(0, 6);
  world.shards = world.shards.slice(0, 4);
  world.score = 0;
  world.wave = 1;
  world.lives = CFG.startLives;

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;

    // Mode keys, checked before the simulation step so they answer in the same frame.
    if (input.consumePressed('Enter')) {
      sound.unlock();
      if (world.mode === 'title' || world.mode === 'over') {
        startGame(world);
        sound.launch();
      }
    }
    if (input.consumePressed('p') || input.consumePressed('P')) {
      if (world.mode === 'playing') world.mode = 'paused';
      else if (world.mode === 'paused') world.mode = 'playing';
    }
    if (input.consumePressed('r') || input.consumePressed('R')) {
      if (world.mode !== 'title') {
        startGame(world);
        sound.launch();
      }
    }
    if (input.consumePressed('m') || input.consumePressed('M')) sound.toggle();
    if (input.justPressed.has(' ') || input.mouseDown) sound.unlock();

    updateWorld(world, input, dt, sound);
    renderWorld(ctx, world);
    input.endFrame();

    if (world.mode === 'over' && world.score > best) {
      best = world.score;
      try {
        window.localStorage.setItem('lumen-drift-best', String(best));
      } catch {
        // Storage may be unavailable; the in-memory best still shows.
      }
    }
    window.__lumen = { world, input, sound };
    window.__lumenReady = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
