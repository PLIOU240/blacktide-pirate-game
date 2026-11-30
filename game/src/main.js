// Blacktide — Captain of the Coral Sea: bootstrap, the fixed-step loop, and screen changes.
// The game is a top-down pirate sailing game: wind, sails, cargo, crew, cannon broadsides,
// navy frigates, treasure, rocks and one whirlpool, on a charted sea.
import { VIEW, STEP } from './config.js';
import { makeWorld, stepWorld, resetWorld, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN, SCREEN_OVER } from './world.js';
import { drawFrame } from './render.js';
import { attachInput, endStepInput, KEYS, MOUSE } from './input.js';
import { stageShot } from './shots.js';
import { unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
}

function seedFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed'));
  return Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 20261130;
}

const world = makeWorld(seedFromQuery());
window.__blacktide = world; // exposed for headless playtests; the game never reads it back
attachInput(canvas);
fitCanvas();
window.addEventListener('resize', fitCanvas);

// Screenshot mode: ?shot=cover|battle|treasure|end stages a real played scene, then flags ready.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  const staged = stageShot(shotName, world);
  world.screen = staged.screen;
  drawFrame(ctx, world);
  window.__shotReady = true;
  window.__shotScreen = staged.screen;
} else {
  window.__shotReady = false;
  window.__shotScreen = SCREEN_TITLE;
}

let last = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    handleScreens();
    if (!shotName) stepWorld(world, STEP);
    endStepInput();
  }
  drawFrame(ctx, world);
  announce();
}

/** Title / pause / restart keys, read once per step. */
function handleScreens() {
  if (world.screen === SCREEN_TITLE) {
    if (KEYS.startPressed) {
      unlockAudio();
      world.screen = SCREEN_PLAY;
    }
    return;
  }
  if (KEYS.pausePressed && world.screen === SCREEN_PLAY) {
    world.paused = !world.paused;
  }
  if (KEYS.restartPressed && (world.screen === SCREEN_WIN || world.screen === SCREEN_OVER)) {
    unlockAudio();
    resetWorld(world);
  }
  if (MOUSE.clicked) unlockAudio();
}

/** Keep the screen-reader status line in step with the game. */
let lastAnnounced = '';
function announce() {
  const ship = world.ship;
  const text =
    world.screen === SCREEN_TITLE
      ? 'Blacktide title screen. Press Enter to set sail.'
      : world.screen === SCREEN_PLAY
        ? `Sailing. Gold ${ship.gold}, hull ${Math.max(0, Math.ceil(ship.hull))}, crew ${ship.crew}, score ${world.score}.`
        : world.screen === SCREEN_WIN
          ? `Pirate Legend! Final score ${world.score}.`
          : `Game over. Final score ${world.score}. Press R to sail again.`;
  if (text !== lastAnnounced) {
    lastAnnounced = text;
    statusEl.textContent = text;
  }
}

requestAnimationFrame(frame);
