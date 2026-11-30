// Drawing: one frame of the game, in order — sea, chart, arcs, pickups, enemies, ship,
// cannonballs, then the crew and cargo panel. Screens (title / win / over) draw over the sea.
import { drawSea } from './sea.js';
import { drawShip } from './ship.js';
import { drawEnemy, drawEnemyMarker } from './enemy.js';
import { drawPickups } from './pickups.js';
import { drawCannonArcs, drawCannonballs } from './cannon.js';
import { drawHud, drawTitle, drawEnd, drawWindCompass } from './hud.js';
import { cameraFor, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN, SCREEN_OVER } from './world.js';

/** Draw one frame of `world` onto `ctx`. */
export function drawFrame(ctx, world) {
  const camera = cameraFor(world);
  const { width, height } = ctx.canvas;
  ctx.clearRect(0, 0, width, height);

  drawSea(ctx, world.sea, camera, world.time);

  // A compass rose drawn on the water at the world's north-east corner, for the chart look.
  if (world.sea.islands.length > 0) {
    drawWaterCompass(ctx, camera);
  }

  // Cannon arcs on the water, under the ships so the ships stay readable.
  if (world.screen === SCREEN_PLAY) {
    drawCannonArcs(ctx, world.ship, camera, world.flashSide, world.flashTime);
  }

  drawPickups(ctx, world.pickups, camera, world.time);

  for (const enemy of world.enemies) {
    drawEnemy(ctx, enemy, camera, world.time);
    drawEnemyMarker(ctx, enemy, camera);
  }

  drawShip(ctx, world.ship, world.ship.x - camera.x, world.ship.y - camera.y, world.time);
  drawCannonballs(ctx, world.balls, camera, world.splashes);

  if (world.screen === SCREEN_PLAY) {
    drawHud(ctx, world);
    if (world.paused) {
      ctx.fillStyle = 'rgba(6, 24, 36, 0.5)';
      ctx.fillRect(0, 0, width, height);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f2e6c9';
      ctx.font = 'bold 44px Georgia, serif';
      ctx.fillText('BECALMED — PAUSED', width / 2, height / 2);
      ctx.font = '18px sans-serif';
      ctx.fillText('Press P to sail on', width / 2, height / 2 + 40);
    }
  } else if (world.screen === SCREEN_TITLE) {
    drawTitle(ctx, world);
  } else if (world.screen === SCREEN_WIN || world.screen === SCREEN_OVER) {
    drawHud(ctx, world);
    drawEnd(ctx, world);
  }
}

/** A big compass rose painted on the water, far north-west, as a chart landmark. */
function drawWaterCompass(ctx, camera) {
  const wx = 300 - camera.x;
  const wy = 300 - camera.y;
  const { width, height } = ctx.canvas;
  if (wx < -160 || wx > width + 160 || wy < -160 || wy > height + 160) return;
  ctx.save();
  ctx.translate(wx, wy);
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 90, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 60, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const long = i % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 60, Math.sin(a) * 60);
    ctx.lineTo(Math.cos(a) * (long ? 96 : 78), Math.sin(a) * (long ? 96 : 78));
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(242, 230, 201, 0.75)';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -98);
  ctx.restore();
}
