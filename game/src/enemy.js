// Enemy sails on the horizon: navy frigates that hunt the captain, fire when abeam, and
// sink with a splash and a bounty. They are drawn darker, with red sails, so their silhouette
// reads at a glance against the captain's white sails.
import { ENEMY, WORLD, COLORS } from './config.js';
import { angleDelta, clamp, wrapAngle, range, makeRng } from './random.js';

export function makeEnemies() {
  return [];
}

/** Spawn one frigate just off-screen from the player, on a random bearing. */
export function spawnEnemy(enemies, player, rng) {
  const bearing = rng() * Math.PI * 2;
  const x = clamp(
    player.x + Math.cos(bearing) * ENEMY.spawnDistance,
    120,
    WORLD.width - 120,
  );
  const y = clamp(
    player.y + Math.sin(bearing) * ENEMY.spawnDistance,
    120,
    WORLD.height - 120,
  );
  enemies.push({
    x,
    y,
    heading: Math.atan2(player.y - y, player.x - x),
    hull: ENEMY.hull,
    reload: range(rng, 1.5, 3),
    hitFlash: 0,
    sinkTime: 0, // > 0 while sinking
    wobble: rng() * Math.PI * 2,
  });
}

/** Steer each frigate toward the player and fire when it is in range and roughly abeam. */
export function stepEnemies(enemies, player, balls, fireEnemyBall, dt, time) {
  for (const enemy of enemies) {
    if (enemy.sinkTime > 0) {
      enemy.sinkTime += dt;
      continue;
    }
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const dist = Math.hypot(dx, dy);
    const want = Math.atan2(dy, dx);
    // Chase, but weave a little so two frigates never stack on one line.
    const weave = Math.sin(time * 0.7 + enemy.wobble) * 0.35;
    const turn = clamp(angleDelta(enemy.heading, want + weave), -1, 1);
    enemy.heading = wrapAngle(enemy.heading + turn * ENEMY.turnRate * dt);
    enemy.x += Math.cos(enemy.heading) * ENEMY.speed * dt;
    enemy.y += Math.sin(enemy.heading) * ENEMY.speed * dt;
    if (enemy.hitFlash > 0) enemy.hitFlash -= dt;
    enemy.reload -= dt;
    // Fire a single ball at the player when close and roughly abeam of the frigate.
    if (enemy.reload <= 0 && dist < ENEMY.fireRange) {
      const abeam = Math.abs(Math.sin(want - enemy.heading));
      if (abeam > 0.45) {
        const spread = (Math.random() - 0.5) * 0.16;
        const aim = want + spread;
        fireEnemyBall(balls, enemy, player.x + Math.cos(aim) * 30, player.y + Math.sin(aim) * 30);
        enemy.reload = ENEMY.reloadSeconds;
      }
    }
  }
  // Drop frigates that finished sinking.
  for (let i = enemies.length - 1; i >= 0; i -= 1) {
    if (enemies[i].sinkTime > 1.6) enemies.splice(i, 1);
  }
}

/** Draw a frigate: dark hull, red sails, a navy ensign — unmistakable at distance. */
export function drawEnemy(ctx, enemy, camera, time) {
  const sx = enemy.x - camera.x;
  const sy = enemy.y - camera.y;
  const sinking = enemy.sinkTime > 0;
  const sinkDepth = sinking ? Math.min(1, enemy.sinkTime / 1.6) : 0;
  ctx.save();
  ctx.translate(sx, sy + sinkDepth * 26);
  ctx.rotate(enemy.heading + Math.PI / 2 + Math.sin(time * 1.2 + enemy.wobble) * 0.02);
  ctx.globalAlpha = 1 - sinkDepth * 0.8;
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.quadraticCurveTo(13, -12, 11, 20);
  ctx.quadraticCurveTo(10, 30, 0, 32);
  ctx.quadraticCurveTo(-10, 30, -11, 20);
  ctx.quadraticCurveTo(-13, -12, 0, -30);
  ctx.fill();
  ctx.fillStyle = COLORS.sailRed;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.quadraticCurveTo(11, -10, 9, 5);
  ctx.quadraticCurveTo(0, 9, -9, 5);
  ctx.quadraticCurveTo(-11, -10, 0, -24);
  ctx.fill();
  // Navy ensign: a small dark-blue flag.
  ctx.fillStyle = '#1d3a5f';
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(12, -25);
  ctx.lineTo(0, -21);
  ctx.closePath();
  ctx.fill();
  // Hull damage: smoke puffs where the frigate has been hit.
  if (enemy.hull < ENEMY.hull) {
    ctx.fillStyle = 'rgba(60, 60, 60, 0.5)';
    ctx.beginPath();
    ctx.arc(-4, -6, 5 + Math.sin(time * 3) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hit flash.
  if (enemy.hitFlash > 0) {
    ctx.fillStyle = `rgba(255, 217, 74, ${enemy.hitFlash * 2})`;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** An off-screen direction marker: a red sail icon at the screen edge pointing at the frigate. */
export function drawEnemyMarker(ctx, enemy, camera) {
  const { width, height } = ctx.canvas;
  const sx = enemy.x - camera.x;
  const sy = enemy.y - camera.y;
  if (sx > 0 && sx < width && sy > 0 && sy < height) return; // on screen already
  const cx = width / 2;
  const cy = height / 2;
  const angle = Math.atan2(sy - cy, sx - cx);
  const mx = cx + Math.cos(angle) * (Math.min(width, height) / 2 - 46);
  const my = cy + Math.sin(angle) * (Math.min(width, height) / 2 - 46);
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(angle + Math.PI / 2);
  ctx.fillStyle = COLORS.sailRed;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(8, 8);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2e6c9';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', 0, 20);
  ctx.restore();
}
