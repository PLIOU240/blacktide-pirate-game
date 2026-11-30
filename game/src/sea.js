// The charted sea: islands, rocks, whirlpools and the parchment-chart look of the water.
// The sea is generated once from the seed: islands ringed with sand, rocky outcrops and one
// whirlpool, all placed away from the centre where the captain starts.
import { WORLD, COLORS } from './config.js';
import { makeRng, range, rangeInt } from './random.js';

export function makeSea(seed) {
  const rng = makeRng(seed);
  const islands = [];
  const rocks = [];
  // Seven islands, spread out but never within 320px of the start at the centre.
  for (let i = 0; i < 7; i += 1) {
    let x = 0;
    let y = 0;
    let tries = 0;
    do {
      x = range(rng, 260, WORLD.width - 260);
      y = range(rng, 260, WORLD.height - 260);
      tries += 1;
    } while (
      tries < 40 &&
      Math.hypot(x - WORLD.width / 2, y - WORLD.height / 2) < 340
    );
    islands.push({
      x,
      y,
      radius: range(rng, 90, 170),
      palms: rangeInt(rng, 2, 5),
      seed: rangeInt(rng, 1, 99999),
    });
  }
  // Fourteen rocky outcrops to dodge.
  for (let i = 0; i < 14; i += 1) {
    rocks.push({
      x: range(rng, 160, WORLD.width - 160),
      y: range(rng, 160, WORLD.height - 160),
      radius: range(rng, 18, 42),
    });
  }
  // One whirlpool, far from the start.
  const whirlpool = {
    x: WORLD.width * 0.78,
    y: WORLD.height * 0.24,
    radius: 150,
    spin: 0,
  };
  return { islands, rocks, whirlpool, seed };
}

/** True when the point is on dry land (an island disc). */
export function onLand(sea, x, y) {
  for (const island of sea.islands) {
    if (Math.hypot(x - island.x, y - island.y) < island.radius * 0.82) return true;
  }
  return false;
}

/** True when the point hits a rock. Returns the rock or null. */
export function hitRock(sea, x, y, margin) {
  for (const rock of sea.rocks) {
    if (Math.hypot(x - rock.x, y - rock.y) < rock.radius + margin) return rock;
  }
  return null;
}

/** Draw the sea, its chart lines, islands, rocks and whirlpool for the camera view. */
export function drawSea(ctx, sea, camera, time) {
  const { width, height } = ctx.canvas;
  // Water: a deep-to-shallow vertical wash.
  const wash = ctx.createLinearGradient(0, 0, 0, height);
  wash.addColorStop(0, COLORS.seaDeep);
  wash.addColorStop(1, COLORS.seaShallow);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);

  // Faint chart grid, anchored to the world so it scrolls with the sea.
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.07)';
  ctx.lineWidth = 1;
  const grid = 240;
  const startX = -(camera.x % grid);
  const startY = -(camera.y % grid);
  ctx.beginPath();
  for (let x = startX; x <= width; x += grid) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = startY; y <= height; y += grid) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Slow swell: a few long sine strokes drifting across the view.
  ctx.strokeStyle = 'rgba(191, 232, 239, 0.16)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const baseY = ((i * 173 + time * 12) % (height + 120)) - 60;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 32) {
      const y = baseY + Math.sin((x + time * 40 + i * 90) / 130) * 9;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Islands: sand ring, green heart, palm dots, a dotted chart route around each.
  for (const island of sea.islands) {
    const sx = island.x - camera.x;
    const sy = island.y - camera.y;
    if (sx < -island.radius - 60 || sx > width + island.radius + 60) continue;
    if (sy < -island.radius - 60 || sy > height + island.radius + 60) continue;
    ctx.fillStyle = COLORS.sand;
    ctx.beginPath();
    ctx.arc(sx, sy, island.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fae62';
    ctx.beginPath();
    ctx.arc(sx, sy, island.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    // Palms: little dark-green fans.
    const palmRng = makeRng(island.seed);
    for (let p = 0; p < island.palms; p += 1) {
      const angle = palmRng() * Math.PI * 2;
      const dist = island.radius * (0.25 + palmRng() * 0.3);
      const px = sx + Math.cos(angle) * dist;
      const py = sy + Math.sin(angle) * dist;
      ctx.strokeStyle = COLORS.palm;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - 12);
      ctx.stroke();
      ctx.fillStyle = COLORS.palm;
      ctx.beginPath();
      ctx.arc(px, py - 13, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Dotted chart circle around the island, like a surveyed shore.
    ctx.strokeStyle = 'rgba(242, 230, 201, 0.35)';
    ctx.setLineDash([2, 9]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, island.radius + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Rocks: grey lumps with a white foam ring.
  for (const rock of sea.rocks) {
    const sx = rock.x - camera.x;
    const sy = rock.y - camera.y;
    if (sx < -80 || sx > width + 80 || sy < -80 || sy > height + 80) continue;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, rock.radius + 5 + Math.sin(time * 2 + rock.x) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.arc(sx, sy, rock.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a766c';
    ctx.beginPath();
    ctx.arc(sx - rock.radius * 0.25, sy - rock.radius * 0.25, rock.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  // Whirlpool: concentric spinning arcs.
  const w = sea.whirlpool;
  const wx = w.x - camera.x;
  const wy = w.y - camera.y;
  if (wx > -220 && wx < width + 220 && wy > -220 && wy < height + 220) {
    for (let r = 0; r < 4; r += 1) {
      const radius = 30 + r * 34;
      ctx.strokeStyle = `rgba(191, 232, 239, ${0.55 - r * 0.1})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const start = time * (1.6 - r * 0.25);
      ctx.arc(wx, wy, radius, start, start + Math.PI * 1.5);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(6, 32, 48, 0.55)';
    ctx.beginPath();
    ctx.arc(wx, wy, 22, 0, Math.PI * 2);
    ctx.fill();
  }
}
