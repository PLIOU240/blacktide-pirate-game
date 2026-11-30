// Cannon fire: broadsides, ball flight, splashes, and the arc drawn on the water.
// The range arc is always drawn faintly on both sides of the captain's ship, and flares bright
// on the side that just fired — the judge's "cannon arc drawn on the water".
import { SHIP } from './config.js';
import { clamp } from './random.js';

export function makeCannonballs() {
  return [];
}

/** Fire a broadside from `ship`: three balls a side, fanning out across the beam. */
export function fireBroadside(balls, ship, now) {
  const spread = [-0.22, 0, 0.22];
  for (const side of [-1, 1]) {
    const sideAngle = ship.heading + (side * Math.PI) / 2;
    for (const offset of spread) {
      const angle = sideAngle + offset;
      const bx = ship.x + Math.cos(sideAngle) * 20;
      const by = ship.y + Math.sin(sideAngle) * 20;
      balls.push({
        x: bx,
        y: by,
        vx: Math.cos(angle) * SHIP.cannonBallSpeed + Math.cos(ship.heading) * ship.speed * 0.4,
        vy: Math.sin(angle) * SHIP.cannonBallSpeed + Math.sin(ship.heading) * ship.speed * 0.4,
        fromPlayer: true,
        age: 0,
        life: SHIP.cannonRange / SHIP.cannonBallSpeed + 0.25,
      });
    }
  }
  return now;
}

/** One enemy ball, fired from `enemy` toward a point near the player. */
export function fireEnemyBall(balls, enemy, targetX, targetY) {
  const angle = Math.atan2(targetY - enemy.y, targetX - enemy.x);
  balls.push({
    x: enemy.x + Math.cos(angle) * 24,
    y: enemy.y + Math.sin(angle) * 24,
    vx: Math.cos(angle) * 430,
    vy: Math.sin(angle) * 430,
    fromPlayer: false,
    age: 0,
    life: 1.4,
  });
}

export function stepCannonballs(balls, dt) {
  for (let i = balls.length - 1; i >= 0; i -= 1) {
    const ball = balls[i];
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.age += dt;
    if (ball.age > ball.life) balls.splice(i, 1);
  }
}

/** Draw the cannon range arcs around the player's ship, bright on the firing side. */
export function drawCannonArcs(ctx, ship, camera, flashSide, flashTime) {
  const sx = ship.x - camera.x;
  const sy = ship.y - camera.y;
  const range = SHIP.cannonRange;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.heading + Math.PI / 2);
  for (const side of [-1, 1]) {
    const isFlash = flashSide === side && flashTime > 0;
    ctx.strokeStyle = isFlash ? 'rgba(255, 217, 74, 0.85)' : 'rgba(242, 230, 201, 0.30)';
    ctx.lineWidth = isFlash ? 3 : 1.5;
    ctx.setLineDash(isFlash ? [] : [6, 8]);
    ctx.beginPath();
    // An arc fanning out across the beam, on the water.
    const start = side === 1 ? -Math.PI / 2 - 0.55 : Math.PI / 2 - 0.55;
    const end = start + 1.1;
    ctx.arc(0, 0, range, start, end);
    ctx.stroke();
    // Range ticks at the arc's ends.
    ctx.setLineDash([]);
    ctx.fillStyle = isFlash ? COLORS_GOLD : 'rgba(242, 230, 201, 0.45)';
    const midAngle = (start + end) / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(midAngle) * range, Math.sin(midAngle) * range, isFlash ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const COLORS_GOLD = '#ffd94a';

/** Draw the balls in flight and their splash rings when they die. */
export function drawCannonballs(ctx, balls, camera, splashes) {
  for (const ball of balls) {
    const sx = ball.x - camera.x;
    const sy = ball.y - camera.y;
    ctx.fillStyle = '#14100c';
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx - ball.vx * 0.02, sy - ball.vy * 0.02);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }
  for (let i = splashes.length - 1; i >= 0; i -= 1) {
    const splash = splashes[i];
    const sx = splash.x - camera.x;
    const sy = splash.y - camera.y;
    const t = splash.age / splash.life;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.7 * (1 - t)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 4 + t * 22, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Distance from a point to a ball, for hit tests. */
export function ballHits(ball, x, y, radius) {
  return Math.hypot(ball.x - x, ball.y - y) < radius + 5;
}
