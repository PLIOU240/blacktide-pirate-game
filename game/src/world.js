// The world: one game state, one step function, and the rules that decide winning and losing.
// The captain sails, the wind wanders, frigates hunt, treasure waits by the islands, and the
// cargo in the hold trades against the speed of the ship.
import { WORLD, SHIP, ENEMY, WIND, PICKUP, HAZARD, GOAL } from './config.js';
import { makeRng, range, clamp, wrapAngle } from './random.js';
import { makeSea, onLand, hitRock } from './sea.js';
import { makeShip, stepShip, reloadTime } from './ship.js';
import { makeEnemies, spawnEnemy, stepEnemies } from './enemy.js';
import {
  makeCannonballs,
  fireBroadside,
  fireEnemyBall,
  stepCannonballs,
  ballHits,
} from './cannon.js';
import {
  makePickups,
  stepPickups,
  touchedPickup,
  dropPickup,
  KIND_COIN,
  KIND_CHEST,
  KIND_RUM,
  KIND_CRATE,
  KIND_PLANK,
  KIND_JETTISON,
} from './pickups.js';
import { KEYS, MOUSE, steerInput } from './input.js';
import { sfx } from './audio.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

export function makeWorld(seed) {
  const rng = makeRng(seed);
  const sea = makeSea(seed);
  const world = {
    seed,
    rng,
    sea,
    ship: makeShip(),
    enemies: makeEnemies(),
    balls: makeCannonballs(),
    pickups: makePickups(sea, seed),
    splashes: [],
    wind: { angle: range(rng, 0, Math.PI * 2), strength: 0.7 },
    screen: SCREEN_TITLE,
    paused: false,
    score: 0,
    time: 0,
    spawnTimer: 6, // first frigate sails in after 6 seconds
    message: '',
    messageTime: 0,
    flashSide: 0,
    flashTime: 0,
    sailHeld: false,
    events: [],
  };
  return world;
}

/** Start over with the same sea (same seed) but a fresh ship and crew. */
export function resetWorld(world) {
  const fresh = makeWorld(world.seed);
  Object.assign(world, fresh);
  world.screen = SCREEN_PLAY;
}

/** The camera follows the ship, clamped to the charted sea. */
export function cameraFor(world) {
  const { width, height } = { width: 1280, height: 800 };
  return {
    x: clamp(world.ship.x - width / 2, 0, WORLD.width - width),
    y: clamp(world.ship.y - height / 2, 0, WORLD.height - height),
  };
}

function showMessage(world, text, seconds) {
  world.message = text;
  world.messageTime = seconds;
}

function addScore(world, points) {
  world.score += points;
}

function applyPickup(world, item) {
  const ship = world.ship;
  if (item.kind === KIND_COIN) {
    ship.gold += PICKUP.coinGold;
    addScore(world, PICKUP.coinGold);
    showMessage(world, `+${PICKUP.coinGold} gold`, 1.2);
    sfx.coin();
  } else if (item.kind === KIND_CHEST) {
    ship.gold += PICKUP.chestGold;
    addScore(world, PICKUP.chestGold);
    showMessage(world, `Treasure chest! +${PICKUP.chestGold} gold`, 2);
    sfx.chest();
  } else if (item.kind === KIND_RUM) {
    ship.crew = Math.min(SHIP.maxCrew, ship.crew + PICKUP.rumCrew);
    showMessage(world, `Rum for the crew! +${PICKUP.rumCrew} crew`, 2);
    sfx.chest();
  } else if (item.kind === KIND_CRATE) {
    ship.balls += PICKUP.crateBalls;
    showMessage(world, `+${PICKUP.crateBalls} cannonballs`, 1.6);
    sfx.coin();
  } else if (item.kind === KIND_PLANK) {
    ship.hull = Math.min(SHIP.maxHull, ship.hull + PICKUP.plankHull);
    showMessage(world, `Repairs! +${PICKUP.plankHull} hull`, 1.6);
    sfx.coin();
  } else if (item.kind === KIND_JETTISON) {
    ship.gold += PICKUP.coinGold;
    addScore(world, PICKUP.coinGold);
    sfx.coin();
  }
}

/** One fixed step of the game. `input` is the live keyboard/mouse state. */
export function stepWorld(world, dt) {
  world.time += dt;
  if (world.messageTime > 0) world.messageTime -= dt;
  if (world.flashTime > 0) world.flashTime -= dt;

  // The wind wanders slowly, like weather.
  const wind = world.wind;
  wind.angle = wrapAngle(wind.angle + (world.rng() - 0.5) * WIND.wander * dt * 60 * 0.02);
  wind.strength = clamp(wind.strength + (world.rng() - 0.5) * 0.01, WIND.minStrength, WIND.maxStrength);

  if (world.screen === SCREEN_TITLE) {
    // The title sea drifts: the ship bobs at anchor, sails furled.
    world.ship.sail = 0;
    return;
  }
  if (world.paused || world.screen === SCREEN_WIN || world.screen === SCREEN_OVER) return;

  const ship = world.ship;

  // Steering and sails.
  const steer = steerInput();
  let sailDelta = 0;
  if (KEYS.up && !world.sailHeld) {
    sailDelta = 1;
    world.sailHeld = true;
  } else if (KEYS.down && !world.sailHeld) {
    sailDelta = -1;
    world.sailHeld = true;
  }
  if (!KEYS.up && !KEYS.down) world.sailHeld = false;
  stepShip(ship, wind, steer, sailDelta, dt);

  // Mouse click: fire a broadside toward the click's side of the ship.
  if (KEYS.firePressed || MOUSE.clicked) {
    tryFire(world);
  }

  // Jettison cargo: throw 50 gold overboard to lighten the ship.
  if (KEYS.jettisonPressed && ship.gold >= 50) {
    ship.gold -= 50;
    ship.jettisonFlash = 0.6;
    dropPickup(world.pickups, KIND_JETTISON, ship.x - Math.cos(ship.heading) * 130, ship.y - Math.sin(ship.heading) * 130);
    showMessage(world, 'Cargo overboard! The ship quickens.', 1.6);
  }

  // Land and rocks hurt.
  if (onLand(world.sea, ship.x, ship.y)) {
    ship.x -= Math.cos(ship.heading) * ship.speed * dt * 2;
    ship.y -= Math.sin(ship.heading) * ship.speed * dt * 2;
    ship.speed *= 0.4;
    if (ship.rockHitCooldown <= 0) {
      ship.hull -= 5;
      ship.rockHitCooldown = 1;
      showMessage(world, 'Grounded on the shore!', 1.4);
      sfx.hit();
    }
  }
  const rock = hitRock(world.sea, ship.x, ship.y, 14);
  if (rock && ship.rockHitCooldown <= 0) {
    ship.hull -= HAZARD.rockDamage;
    ship.rockHitCooldown = 1.2;
    ship.speed *= -0.3;
    showMessage(world, `Rocks! −${HAZARD.rockDamage} hull`, 1.6);
    sfx.hit();
    world.splashes.push({ x: ship.x, y: ship.y, age: 0, life: 0.6 });
  }

  // The whirlpool drags the ship around.
  const w = world.sea.whirlpool;
  const wDist = Math.hypot(ship.x - w.x, ship.y - w.y);
  if (wDist < HAZARD.whirlpoolRadius) {
    const pull = HAZARD.whirlpoolPull * (1 - wDist / HAZARD.whirlpoolRadius);
    const toward = Math.atan2(w.y - ship.y, w.x - ship.x);
    ship.x += Math.cos(toward) * pull * dt;
    ship.y += Math.sin(toward) * pull * dt;
    ship.heading = wrapAngle(ship.heading + dt * 0.8);
  }

  // Enemies arrive over time, up to four at once.
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0 && world.enemies.length < ENEMY.maxAlive) {
    spawnEnemy(world.enemies, ship, world.rng);
    world.spawnTimer = range(world.rng, 14, 22);
    showMessage(world, 'Enemy sail on the horizon!', 2.2);
  }
  stepEnemies(world.enemies, ship, world.balls, fireEnemyBall, dt, world.time);

  // Cannonballs fly, hit frigates, hit the captain, or splash.
  stepCannonballs(world.balls, dt);
  for (let i = world.balls.length - 1; i >= 0; i -= 1) {
    const ball = world.balls[i];
    let spent = false;
    if (ball.fromPlayer) {
      for (const enemy of world.enemies) {
        if (enemy.sinkTime > 0) continue;
        if (ballHits(ball, enemy.x, enemy.y, 26)) {
          enemy.hull -= 1;
          enemy.hitFlash = 0.35;
          spent = true;
          sfx.hit();
          if (enemy.hull <= 0) {
            enemy.sinkTime = 0.001;
            ship.sunk += 1;
            ship.gold += ENEMY.bounty;
            addScore(world, ENEMY.bounty * 2);
            showMessage(world, `Frigate sunk! +${ENEMY.bounty} gold bounty`, 2.4);
            sfx.sink();
            world.splashes.push({ x: enemy.x, y: enemy.y, age: 0, life: 1 });
          }
          break;
        }
      }
    } else if (ballHits(ball, ship.x, ship.y, 24)) {
      ship.hull -= 8;
      ship.crew = Math.max(0, ship.crew - 1);
      spent = true;
      sfx.hit();
      showMessage(world, 'Hit! −8 hull, a crewman lost', 1.6);
      world.splashes.push({ x: ship.x, y: ship.y, age: 0, life: 0.6 });
    }
    if (spent || ball.age > ball.life - 0.05) {
      if (!spent) world.splashes.push({ x: ball.x, y: ball.y, age: 0, life: 0.5 });
      world.balls.splice(i, 1);
    }
  }
  for (let i = world.splashes.length - 1; i >= 0; i -= 1) {
    world.splashes[i].age += dt;
    if (world.splashes[i].age > world.splashes[i].life) world.splashes.splice(i, 1);
  }

  // Pickups: sail over them to take them.
  stepPickups(world.pickups, ship, dt, world.time);
  const got = touchedPickup(world.pickups, ship);
  if (got) applyPickup(world, got);
  // Keep the sea stocked: a fresh coin drifts in now and then.
  if (world.pickups.length < 18 && world.rng() < 0.01) {
    const angle = world.rng() * Math.PI * 2;
    const dist = range(world.rng, 500, 900);
    dropPickup(world.pickups, KIND_COIN, ship.x + Math.cos(angle) * dist, ship.y + Math.sin(angle) * dist);
  }

  // Win: a hold full of gold. Lose: no hull, or no crew to sail her.
  if (ship.gold >= GOAL.goldToWin) {
    world.screen = SCREEN_WIN;
    addScore(world, Math.round(ship.hull));
    sfx.win();
  } else if (ship.hull <= 0 || ship.crew <= 0) {
    world.screen = SCREEN_OVER;
    sfx.splash();
  }
}

/** Fire a broadside if the guns are loaded and there is shot to fire. */
export function tryFire(world) {
  const ship = world.ship;
  if (ship.reload > 0) return false;
  if (ship.balls < SHIP.volleyCost) {
    showMessage(world, 'Out of cannonballs! Find a crate.', 1.6);
    return false;
  }
  ship.balls -= SHIP.volleyCost;
  ship.reload = reloadTime(ship);
  fireBroadside(world.balls, ship, world.time);
  // The arc flares on the side of the nearest enemy, or starboard by default.
  let side = 1;
  let best = Infinity;
  for (const enemy of world.enemies) {
    const d = Math.hypot(enemy.x - ship.x, enemy.y - ship.y);
    if (d < best) {
      best = d;
      const rel = wrapAngle(Math.atan2(enemy.y - ship.y, enemy.x - ship.x) - ship.heading);
      side = rel > 0 ? 1 : -1;
    }
  }
  world.flashSide = side;
  world.flashTime = 0.5;
  sfx.cannon();
  return true;
}
