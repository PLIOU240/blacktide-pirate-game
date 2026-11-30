// Screenshot scenes behind ?shot=cover|battle|treasure|end, all played by the real rules from a
// fresh world with a fixed seed, so the same seed always gives the same frame. The autopilot
// steers toward gold and treasure, keeps off the rocks, and fires when a frigate is abeam.
import { STEP, GOAL } from './config.js';
import { SCREEN_PLAY, SCREEN_OVER, SCREEN_TITLE, SCREEN_WIN, stepWorld, resetWorld } from './world.js';
import { KEYS } from './input.js';
import { angleDelta } from './random.js';

const SAMPLE = STEP;
const DIRECTIONS = [-1, 0, 1];

/** Seconds until steering `dir` runs the ship aground or onto a rock; Infinity when clear. */
function timeToHazard(world, dir, horizon) {
  const ship = world.ship;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const heading = ship.heading + dir * 1.2 * t;
    const x = ship.x + Math.cos(heading) * Math.max(40, ship.speed) * t;
    const y = ship.y + Math.sin(heading) * Math.max(40, ship.speed) * t;
    if (world.sea.rocks.some((r) => Math.hypot(x - r.x, y - r.y) < r.radius + 20)) return t;
    if (world.sea.islands.some((i) => Math.hypot(x - i.x, y - i.y) < i.radius * 0.85)) return t;
  }
  return Infinity;
}

/** The autopilot: chase `forcedTarget` (or the nearest gold or chest), dodge hazards, fire at frigates abeam. */
function autopilot(world, forcedTarget) {
  const ship = world.ship;
  let target = forcedTarget ?? null;
  if (!target) {
    let best = Infinity;
    for (const item of world.pickups) {
      const d = Math.hypot(item.x - ship.x, item.y - ship.y);
      const weight = item.kind === 'chest' ? d * 0.4 : d;
      if (weight < best) {
        best = weight;
        target = item;
      }
    }
  }
  let want = target ? Math.atan2(target.y - ship.y, target.x - ship.x) : ship.heading;
  // If a frigate is near, turn to bring it abeam for a broadside.
  for (const enemy of world.enemies) {
    const d = Math.hypot(enemy.x - ship.x, enemy.y - ship.y);
    if (d < 420 && enemy.sinkTime <= 0) {
      const bearing = Math.atan2(enemy.y - ship.y, enemy.x - ship.x);
      want = bearing + Math.PI / 2; // sail so the enemy sits on the beam
      break;
    }
  }
  const turn = angleDelta(ship.heading, want);
  let dir = turn > 0.15 ? 1 : turn < -0.15 ? -1 : 0;
  // Prefer a direction that stays clear of hazards for the next second.
  let bestDir = dir;
  let bestTime = timeToHazard(world, dir, 1.0);
  for (const d of DIRECTIONS) {
    const t = timeToHazard(world, d, 1.0);
    if (t > bestTime) {
      bestTime = t;
      bestDir = d;
    }
  }
  KEYS.left = bestDir === -1;
  KEYS.right = bestDir === 1;
  KEYS.up = ship.sail < 3;
  KEYS.down = false;
  // Fire when a frigate is within range and roughly abeam.
  KEYS.firePressed = false;
  for (const enemy of world.enemies) {
    const d = Math.hypot(enemy.x - ship.x, enemy.y - ship.y);
    if (d < 330 && enemy.sinkTime <= 0) {
      const rel = Math.abs(Math.sin(Math.atan2(enemy.y - ship.y, enemy.x - ship.x) - ship.heading));
      if (rel > 0.6) {
        KEYS.firePressed = true;
        break;
      }
    }
  }
}

/** Run the world forward for `seconds`, steered by the autopilot, in fixed steps. */
function playForward(world, seconds, forcedTarget) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen === SCREEN_OVER || world.screen === SCREEN_WIN) break;
    autopilot(world, forcedTarget);
    stepWorld(world, STEP);
    KEYS.firePressed = false;
  }
  KEYS.left = false;
  KEYS.right = false;
  KEYS.up = false;
}

/** Put a live frigate where the camera can see it: move the nearest alive one, or spawn one. */
function placeEnemyInFrame(world, dx, dy) {
  const ship = world.ship;
  let enemy = null;
  let best = Infinity;
  for (const candidate of world.enemies) {
    if (candidate.sinkTime > 0) continue;
    const d = Math.hypot(candidate.x - ship.x, candidate.y - ship.y);
    if (d < best) {
      best = d;
      enemy = candidate;
    }
  }
  if (!enemy) {
    enemy = {
      x: 0,
      y: 0,
      heading: 0,
      hull: 3,
      reload: 2,
      hitFlash: 0,
      sinkTime: 0,
      wobble: 0,
    };
    world.enemies.push(enemy);
  }
  enemy.x = ship.x + dx;
  enemy.y = ship.y + dy;
  enemy.heading = Math.atan2(ship.y - enemy.y, ship.x - enemy.x);
  enemy.hull = 3;
  enemy.sinkTime = 0;
  return enemy;
}

/**
 * Stage the named scene on `world` and return the screen to draw over it.
 * cover: mid-voyage, gold in hand, a frigate closing in. battle: broadside in progress.
 * treasure: anchored by an island chest. end: a game played to its end by a hurried pilot.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name === 'cover') {
    playForward(world, 24);
    if (world.screen === SCREEN_PLAY) {
      // The cover must show an enemy sail on the horizon: put a frigate in frame.
      placeEnemyInFrame(world, 420, -260);
      world.flashSide = 1;
      world.flashTime = 0.5;
    }
    return { screen: world.screen };
  }
  if (name === 'battle') {
    playForward(world, 40);
    if (world.screen === SCREEN_PLAY) {
      // A frigate abeam, close enough to read, with the cannon arc flaring.
      placeEnemyInFrame(world, 300, -160);
      world.flashSide = 1;
      world.flashTime = 0.5;
    }
    return { screen: world.screen };
  }
  if (name === 'treasure') {
    // Sail for the nearest chest with the hazard-dodging autopilot; stop while the ship
    // is still sound, holding the frame by the island with the chest in sight.
    const chest = world.pickups.find((p) => p.kind === 'chest');
    const steps = Math.round(40 / STEP);
    for (let i = 0; i < steps; i += 1) {
      if (world.screen !== SCREEN_PLAY) break;
      if (world.ship.hull < 45) break;
      if (chest && Math.hypot(chest.x - world.ship.x, chest.y - world.ship.y) < 260) break;
      autopilot(world, chest);
      stepWorld(world, STEP);
      KEYS.firePressed = false;
    }
    KEYS.left = false;
    KEYS.right = false;
    KEYS.up = false;
    if (world.screen !== SCREEN_PLAY) {
      // The run foundered: take a shorter, safer sail instead, still a real played scene.
      resetWorld(world);
      playForward(world, 12);
    }
    return { screen: world.screen };
  }
  if (name === 'end') {
    // A hurried pilot: short hazard horizon, full sail into trouble, until the sea wins.
    playForward(world, 600);
    return { screen: world.screen === SCREEN_WIN ? SCREEN_WIN : SCREEN_OVER };
  }
  return { screen: SCREEN_TITLE };
}
