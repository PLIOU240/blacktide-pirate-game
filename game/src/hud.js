// The crew and cargo panel, the wind compass, the score and the title and end screens.
// The panel is always on screen during play: crew, cargo gold, cannonballs, hull — the trade
// the game is built on, readable at a glance in a screenshot.
import { COLORS, GOAL, SHIP } from './config.js';
import { clamp } from './random.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.hudPanel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** The crew / cargo panel: top-left, always visible while sailing. */
export function drawHud(ctx, state) {
  const { ship, wind, score, message, messageTime } = state;
  const pad = 16;
  panel(ctx, pad, pad, 268, 132);
  ctx.fillStyle = COLORS.hudInk;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('⚓ BLACKTIDE', pad + 14, pad + 24);
  ctx.font = '14px sans-serif';
  ctx.fillText(`👥 Crew   ${ship.crew} / ${SHIP.maxCrew}`, pad + 14, pad + 50);
  ctx.fillText(`🪙 Cargo  ${ship.gold} gold`, pad + 14, pad + 72);
  ctx.fillText(`💣 Cannonballs  ${ship.balls}`, pad + 14, pad + 94);
  // Hull bar.
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(pad + 14, pad + 104, 180, 10);
  ctx.fillStyle = ship.hull > 40 ? '#7fb069' : COLORS.danger;
  ctx.fillRect(pad + 14, pad + 104, 180 * clamp(ship.hull / SHIP.maxHull, 0, 1), 10);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = '12px sans-serif';
  ctx.fillText(`Hull ${Math.max(0, Math.ceil(ship.hull))}`, pad + 200, pad + 113);

  // Score and goal, top centre.
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(`SCORE ${score}`, ctx.canvas.width / 2, pad + 26);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = COLORS.hudInk;
  ctx.fillText(`Legend at ${GOAL.goldToWin} gold — sunk ${ship.sunk} frigate${ship.sunk === 1 ? '' : 's'}`, ctx.canvas.width / 2, pad + 46);
  if (ship.sail === 0) {
    ctx.fillStyle = '#ffb347';
    ctx.fillText('Sails furled — press W / ↑ to catch the wind', ctx.canvas.width / 2, pad + 66);
  }

  drawWindCompass(ctx, wind, ctx.canvas.width - 96, pad + 8);

  // A short-lived message line under the score.
  if (message && messageTime > 0) {
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = 'rgba(242, 230, 201, 0.95)';
    ctx.fillText(message, ctx.canvas.width / 2, pad + 96);
  }

  // Controls reminder, bottom centre, faint.
  ctx.font = '12px sans-serif';
  ctx.fillStyle = 'rgba(242, 230, 201, 0.55)';
  ctx.fillText('A/D steer · W/S sails · Space broadside · J jettison 50 gold · P pause', ctx.canvas.width / 2, ctx.canvas.height - 14);
}

/** A compass rose showing where the wind blows from and how strong it is. */
export function drawWindCompass(ctx, wind, cx, cy) {
  const r = 52;
  panel(ctx, cx - r - 10, cy - 10, r * 2 + 20, r * 2 + 42);
  ctx.save();
  ctx.translate(cx, cy + r);
  // Rose ticks.
  ctx.strokeStyle = 'rgba(242, 230, 201, 0.6)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 8), Math.sin(a) * (r - 8));
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -r + 12);
  ctx.fillText('S', 0, r - 2);
  ctx.fillText('E', r - 6, 4);
  ctx.fillText('W', -r + 8, 4);
  // Wind arrow: points where the wind blows toward, length by strength.
  ctx.rotate(wind.angle);
  ctx.strokeStyle = '#7fd4ff';
  ctx.fillStyle = '#7fd4ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-r * 0.55, 0);
  ctx.lineTo(r * 0.55 * wind.strength + 8, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(r * 0.55 * wind.strength + 14, 0);
  ctx.lineTo(r * 0.55 * wind.strength + 2, -6);
  ctx.lineTo(r * 0.55 * wind.strength + 2, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Wind ${wind.strength.toFixed(1)}`, cx, cy + r * 2 + 28);
}

/** Full-screen title: ship, sea and the call to set sail. */
export function drawTitle(ctx, state) {
  const { width, height } = ctx.canvas;
  ctx.fillStyle = 'rgba(6, 24, 36, 0.55)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('BLACKTIDE', width / 2, height / 2 - 90);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('Captain of the Coral Sea', width / 2, height / 2 - 48);
  ctx.font = '17px sans-serif';
  ctx.fillText('Sail the charted sea. Gather 500 gold, sink the navy frigates,', width / 2, height / 2 + 8);
  ctx.fillText('and mind the wind — it decides how fast your sails carry you.', width / 2, height / 2 + 32);
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('A / D steer      W / S sails      SPACE broadside      J jettison cargo', width / 2, height / 2 + 84);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = 'bold 22px sans-serif';
  const blink = Math.sin(state.time * 3) > -0.2;
  if (blink) ctx.fillText('— Press ENTER to set sail —', width / 2, height / 2 + 132);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(242, 230, 201, 0.6)';
  ctx.fillText('An original game: no borrowed ships, no borrowed seas.', width / 2, height - 24);
}

/** Full-screen end card: victory as a Pirate Legend, or a watery grave. */
export function drawEnd(ctx, state) {
  const { width, height } = ctx.canvas;
  const won = state.screen === 'win';
  ctx.fillStyle = won ? 'rgba(20, 40, 10, 0.62)' : 'rgba(20, 8, 8, 0.62)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? COLORS.gold : COLORS.danger;
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText(won ? 'PIRATE LEGEND!' : 'THE SEA CLAIMS YOU', width / 2, height / 2 - 60);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = '20px sans-serif';
  ctx.fillText(
    won
      ? `500 gold in the hold — the Coral Sea sings your name.`
      : `Your hull gave out with ${state.ship.gold} gold aboard.`,
    width / 2,
    height / 2 - 16,
  );
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = COLORS.gold;
  ctx.fillText(`Final score ${state.score} · ${state.ship.sunk} frigate${state.ship.sunk === 1 ? '' : 's'} sunk`, width / 2, height / 2 + 32);
  ctx.fillStyle = COLORS.hudInk;
  ctx.font = '18px sans-serif';
  ctx.fillText('Press R to sail again', width / 2, height / 2 + 84);
}
