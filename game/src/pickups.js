// Treasure and trouble on the water: drifting gold coins, chests by the islands, rum barrels
// that rally the crew, cannonball crates, repair planks — and the cargo the captain throws
// overboard to outrun a frigate.
import { PICKUP, WORLD } from './config.js';
import { makeRng, range, pick } from './random.js';

export const KIND_COIN = 'coin';
export const KIND_CHEST = 'chest';
export const KIND_RUM = 'rum';
export const KIND_CRATE = 'crate';
export const KIND_PLANK = 'plank';
export const KIND_JETTISON = 'jettison';

const KINDS = [KIND_COIN, KIND_COIN, KIND_COIN, KIND_RUM, KIND_CRATE, KIND_PLANK];

/** Scatter the opening pickups around the start, some near islands where chests hide. */
export function makePickups(sea, seed) {
  const rng = makeRng(seed + 77);
  const items = [];
  const cx = WORLD.width / 2;
  const cy = WORLD.height / 2;
  for (let i = 0; i < 26; i += 1) {
    const kind = pick(rng, KINDS);
    const angle = rng() * Math.PI * 2;
    const dist = range(rng, 220, 1500);
    items.push(makePickup(kind, cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist));
  }
  // Chests wait by the islands, worth the sail.
  for (const island of sea.islands) {
    const angle = rng() * Math.PI * 2;
    items.push(
      makePickup(
        KIND_CHEST,
        island.x + Math.cos(angle) * (island.radius + 70),
        island.y + Math.sin(angle) * (island.radius + 70),
      ),
    );
  }
  return items;
}

function makePickup(kind, x, y) {
  return {
    kind,
    x: Math.max(60, Math.min(WORLD.width - 60, x)),
    y: Math.max(60, Math.min(WORLD.height - 60, y)),
    bob: Math.random() * Math.PI * 2,
    age: 0,
  };
}

/** Drop a fresh pickup of a kind at a place (used for jettisoned cargo and respawns). */
export function dropPickup(items, kind, x, y) {
  items.push(makePickup(kind, x, y));
}

/** Drift pickups gently, age them out, and magnetise near ones toward the ship. */
export function stepPickups(items, ship, dt, time) {
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i];
    item.age += dt;
    if (item.age > PICKUP.despawnSeconds) {
      items.splice(i, 1);
      continue;
    }
    const dx = ship.x - item.x;
    const dy = ship.y - item.y;
    const dist = Math.hypot(dx, dy);
    // Jettisoned cargo is heavy and stays where it fell; the rest drifts toward the ship.
    if (item.kind !== KIND_JETTISON && dist < PICKUP.magnetRadius && dist > 1) {
      item.x += (dx / dist) * 120 * dt;
      item.y += (dy / dist) * 120 * dt;
    }
  }
}

/** The nearest pickup the ship touches, or null. */
export function touchedPickup(items, ship) {
  for (let i = items.length - 1; i >= 0; i -= 1) {
    const item = items[i];
    if (Math.hypot(item.x - ship.x, item.y - ship.y) < 46) {
      items.splice(i, 1);
      return item;
    }
  }
  return null;
}

/** Draw every pickup bobbing on the swell. */
export function drawPickups(ctx, items, camera, time) {
  for (const item of items) {
    const sx = item.x - camera.x;
    const sy = item.y - camera.y + Math.sin(time * 2 + item.bob) * 3;
    const { width, height } = ctx.canvas;
    if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;
    if (item.kind === KIND_COIN || item.kind === KIND_JETTISON) {
      ctx.fillStyle = '#ffd94a';
      ctx.strokeStyle = '#a67c00';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a67c00';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('G', sx, sy + 0.5);
    } else if (item.kind === KIND_CHEST) {
      ctx.fillStyle = '#7a4a21';
      ctx.fillRect(sx - 12, sy - 8, 24, 16);
      ctx.fillStyle = '#ffd94a';
      ctx.fillRect(sx - 12, sy - 2, 24, 4);
      ctx.beginPath();
      ctx.arc(sx, sy - 8, 5, Math.PI, 0);
      ctx.fillStyle = '#7a4a21';
      ctx.fill();
      ctx.strokeStyle = '#ffd94a';
      ctx.beginPath();
      ctx.arc(sx, sy - 8, 5, Math.PI, 0);
      ctx.stroke();
    } else if (item.kind === KIND_RUM) {
      ctx.fillStyle = '#8b5a2b';
      ctx.beginPath();
      ctx.arc(sx, sy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d3a17';
      ctx.fillRect(sx - 10, sy - 3, 20, 3);
      ctx.fillRect(sx - 10, sy + 2, 20, 3);
    } else if (item.kind === KIND_CRATE) {
      ctx.fillStyle = '#9c7b4f';
      ctx.fillRect(sx - 10, sy - 10, 20, 20);
      ctx.strokeStyle = '#5d3a17';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - 10, sy - 10, 20, 20);
      ctx.beginPath();
      ctx.moveTo(sx - 10, sy - 10);
      ctx.lineTo(sx + 10, sy + 10);
      ctx.moveTo(sx + 10, sy - 10);
      ctx.lineTo(sx - 10, sy + 10);
      ctx.stroke();
    } else if (item.kind === KIND_PLANK) {
      ctx.fillStyle = '#c9a86a';
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(0.5);
      ctx.fillRect(-13, -4, 26, 8);
      ctx.restore();
    }
  }
}
