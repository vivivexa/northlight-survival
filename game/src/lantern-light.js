// Night lighting: a darkness sheet with soft holes cut by the campfire,
// lanterns and the lit beacon, plus an aurora colour wash over the snow.
import { VIEW } from './tuning.js';

let sheet = null;

export function drawLighting(ctx, game) {
  const dark = game.cycle.darkness;
  const aurora = game.weather.auroraStrength(game.cycle);
  if (dark <= 0.02) return;
  if (!sheet) {
    sheet = document.createElement('canvas');
    sheet.width = VIEW.width;
    sheet.height = VIEW.height;
  }
  const g = sheet.getContext('2d');
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, VIEW.width, VIEW.height);
  const nightAlpha = 0.78 * dark - aurora * 0.14;
  g.fillStyle = `rgba(7,15,38,${Math.max(0.1, nightAlpha)})`;
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  g.globalCompositeOperation = 'destination-out';

  const cam = game.camera;
  const cut = (x, y, r, strength = 1) => {
    const sx = x - cam.x;
    const sy = y - cam.y;
    if (sx < -r || sx > VIEW.width + r || sy < -r || sy > VIEW.height + r) return;
    const grad = g.createRadialGradient(sx, sy, 0, sx, sy, r);
    grad.addColorStop(0, `rgba(0,0,0,${strength})`);
    grad.addColorStop(0.55, `rgba(0,0,0,${strength * 0.55})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(sx, sy, r, 0, 6.29);
    g.fill();
  };

  const t = game.time;
  if (game.camp.fireLit) cut(game.camp.fire.x, game.camp.fire.y, 205 + Math.sin(t * 8) * 9);
  if (game.pack.lanternLit) cut(game.survivor.x, game.survivor.y, 150);
  cut(game.survivor.x, game.survivor.y, 62, 0.55); // faint personal visibility
  for (const post of game.camp.lanternPosts) cut(post.x, post.y - 30, 165);
  if (game.camp.beacon.lit) cut(game.camp.beacon.x, game.camp.beacon.y - 90, 320, 0.9);
  if (game.camp.igloo) cut(game.camp.igloo.x + 52, game.camp.igloo.y + 18, 66, 0.7);

  ctx.drawImage(sheet, 0, 0);

  // Aurora wash: green-teal light breathing over the snowfield.
  if (aurora > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    const wash = ctx.createLinearGradient(0, 90, 0, VIEW.height);
    wash.addColorStop(0, `rgba(52,211,153,${0.16 * aurora})`);
    wash.addColorStop(0.5, `rgba(34,211,238,${0.07 * aurora})`);
    wash.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 90, VIEW.width, VIEW.height - 90);
    ctx.restore();
  }

  // Warm glow pools on top of the darkness.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, alpha) => {
    const sx = x - cam.x;
    const sy = y - cam.y;
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    grad.addColorStop(0, `rgba(255,180,80,${alpha})`);
    grad.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, 6.29);
    ctx.fill();
  };
  if (game.camp.fireLit) glow(game.camp.fire.x, game.camp.fire.y, 170, 0.1);
  if (game.pack.lanternLit) glow(game.survivor.x, game.survivor.y, 115, 0.08);
  if (game.camp.beacon.lit) glow(game.camp.beacon.x, game.camp.beacon.y - 90, 260, 0.14);
  ctx.restore();
}
