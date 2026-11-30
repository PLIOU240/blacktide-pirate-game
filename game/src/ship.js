// The captain's ship: wind-aware sailing, sail levels, cargo weight and the hull itself.
// Speed comes from the wind: running before it is fast, beating into it is slow, and a heavy
// hold of gold drags the ship down — cargo trades against speed, crew against reload.
import { SHIP, WIND, WORLD, COLORS } from './config.js';
import { clamp, wrapAngle } from './random.js';

export function makeShip() {
  return {
    x: WORLD.width / 2,
    y: WORLD.height / 2,
    heading: -Math.PI / 2, // pointing north, up the chart
    speed: 0,
    sail: 2, // 0 furled .. 3 full sail
    hull: SHIP.maxHull,
    crew: SHIP.startCrew,
    gold: 0,
    balls: SHIP.startBalls,
    reload: 0, // seconds until the guns can fire again
    rockHitCooldown: 0,
    sunk: 0, // enemy ships sunk
    jettisonFlash: 0,
  };
}

/** How much the wind helps or hinders, from the angle between heading and wind. */
export function windFactor(heading, windAngle) {
  // 0 = running before the wind (tailwind), PI = dead into it (headwind).
  const off = Math.abs(wrapAngle(heading - windAngle));
  const t = off / Math.PI; // 0 tailwind .. 1 headwind
  return WIND.tailwindFactor + (WIND.headwindFactor - WIND.tailwindFactor) * t;
}

/** Cargo slows the ship: up to 25% slower with a full hold. */
export function cargoFactor(gold) {
  return 1 - Math.min(0.25, gold / 2000);
}

export function shipSpeed(ship, wind) {
  const sailShare = ship.sail / SHIP.maxSail;
  return SHIP.baseSpeed * sailShare * windFactor(ship.heading, wind.angle) * wind.strength * cargoFactor(ship.gold);
}

/** Advance the ship one step. `steer` is -1, 0 or 1; `sailDelta` is -1, 0 or 1. */
export function stepShip(ship, wind, steer, sailDelta, dt) {
  if (sailDelta !== 0) {
    ship.sail = clamp(ship.sail + sailDelta, 0, SHIP.maxSail);
  }
  const targetSpeed = shipSpeed(ship, wind);
  // Ease toward the target speed so the helm answers at once but the hull has weight.
  ship.speed += (targetSpeed - ship.speed) * Math.min(1, dt * 2.2);
  const turnAuthority = 0.25 + 0.75 * Math.min(1, Math.abs(ship.speed) / 120);
  ship.heading = wrapAngle(ship.heading + steer * SHIP.turnRate * turnAuthority * dt);
  ship.x += Math.cos(ship.heading) * ship.speed * dt;
  ship.y += Math.sin(ship.heading) * ship.speed * dt;
  // The charted sea has edges: bounce softly off them.
  if (ship.x < 40) { ship.x = 40; ship.heading = wrapAngle(Math.PI - ship.heading); }
  if (ship.x > WORLD.width - 40) { ship.x = WORLD.width - 40; ship.heading = wrapAngle(Math.PI - ship.heading); }
  if (ship.y < 40) { ship.y = 40; ship.heading = wrapAngle(-ship.heading); }
  if (ship.y > WORLD.height - 40) { ship.y = WORLD.height - 40; ship.heading = wrapAngle(-ship.heading); }
  if (ship.reload > 0) ship.reload -= dt;
  if (ship.rockHitCooldown > 0) ship.rockHitCooldown -= dt;
  if (ship.jettisonFlash > 0) ship.jettisonFlash -= dt;
}

/** Reload time for the next broadside: more crew works the guns faster. */
export function reloadTime(ship) {
  const crewShare = clamp(ship.crew / SHIP.maxCrew, 0.25, 1);
  return SHIP.reloadSeconds / crewShare;
}

/** Draw the ship at screen position (sx, sy), heading in radians. */
export function drawShip(ctx, ship, sx, sy, time) {
  const heel = Math.sin(time * 1.4) * 0.02; // gentle swell roll
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.heading + Math.PI / 2 + heel);
  // Wake: white foam trailing behind the stern.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-9, 34);
  ctx.lineTo(-16, 34 + Math.min(46, Math.abs(ship.speed) * 0.24));
  ctx.moveTo(9, 34);
  ctx.lineTo(16, 34 + Math.min(46, Math.abs(ship.speed) * 0.24));
  ctx.stroke();
  // Hull: a pointed wooden hull with a gold trim line.
  ctx.fillStyle = COLORS.hull;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.quadraticCurveTo(15, -14, 13, 22);
  ctx.quadraticCurveTo(12, 34, 0, 36);
  ctx.quadraticCurveTo(-12, 34, -13, 22);
  ctx.quadraticCurveTo(-15, -14, 0, -34);
  ctx.fill();
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-12, 24);
  ctx.quadraticCurveTo(0, 30, 12, 24);
  ctx.stroke();
  // Deck planks.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  for (let y = -22; y <= 24; y += 8) {
    ctx.beginPath();
    ctx.moveTo(-10, y);
    ctx.lineTo(10, y);
    ctx.stroke();
  }
  // Stern castle and bow.
  ctx.fillStyle = COLORS.hullDark;
  ctx.fillRect(-10, 22, 20, 10);
  ctx.fillStyle = COLORS.hullDark;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(4, -26);
  ctx.lineTo(-4, -26);
  ctx.closePath();
  ctx.fill();
  // Masts and sails: billowing white canvas, fuller with more sail.
  const sailScale = 0.45 + (ship.sail / SHIP.maxSail) * 0.55;
  ctx.fillStyle = COLORS.sailWhite;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.quadraticCurveTo(13 * sailScale, -12, 11 * sailScale, 6);
  ctx.quadraticCurveTo(0, 10, -11 * sailScale, 6);
  ctx.quadraticCurveTo(-13 * sailScale, -12, 0, -26);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(0, 8);
  ctx.stroke();
  // Jolly Roger on the mainmast: black flag, white skull dot and crossbones.
  const flutter = Math.sin(time * 6) * 2;
  ctx.fillStyle = '#14100c';
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.quadraticCurveTo(10 + flutter, -28, 14 + flutter, -24);
  ctx.lineTo(0, -20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5edd6';
  ctx.beginPath();
  ctx.arc(6 + flutter * 0.5, -25, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
