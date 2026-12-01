// Frost-styled HUD: health, hunger and warmth meters, day clock, beacon
// objective, minimap, inventory hotbar, craft panel and title/end screens.
import { VIEW, WORLD, LAKE, CAMP_CENTER } from './tuning.js';
import { RECIPES, costLabel, canCraft } from './crafting.js';

export const CRAFT_GEOM = { x: 864, y: 132, w: 400, header: 56, rowH: 47 };

export function craftRowIndexAt(mx, my) {
  const g = CRAFT_GEOM;
  if (mx < g.x || mx > g.x + g.w) return -1;
  const row = Math.floor((my - g.y - g.header) / g.rowH);
  return row >= 0 && row < RECIPES.length ? row : -1;
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(8,22,40,${alpha})`;
  ctx.strokeStyle = 'rgba(125,211,252,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
}

function meter(ctx, x, y, label, value, color, icon) {
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e6f2fb';
  ctx.fillText(label, x, y + 13);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(x + 62, y, 128, 15, 7);
  ctx.fill();
  ctx.fillStyle = value <= 25 ? '#ff5d5d' : color;
  ctx.beginPath();
  ctx.roundRect(x + 62, y, Math.max(4, 128 * (value / 100)), 15, 7);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.round(value)), x + 228, y + 13);
  icon(ctx, x + 246, y + 7);
}

export function drawHud(ctx, game) {
  const s = game.survivor;
  // Title + meters, top-left.
  panel(ctx, 14, 12, 300, 118);
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText('✦ NORTHLIGHT', 28, 40);
  meter(ctx, 28, 52, 'HEALTH', s.health, '#f0526b', (c, x, y) => {
    c.fillStyle = '#f0526b';
    c.beginPath(); c.arc(x - 3, y - 2, 4, 0, 6.29); c.arc(x + 3, y - 2, 4, 0, 6.29); c.fill();
    c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x, y + 7); c.lineTo(x + 6, y); c.closePath(); c.fill();
  });
  meter(ctx, 28, 76, 'HUNGER', s.hunger, '#f59e0b', (c, x, y) => {
    c.fillStyle = '#f59e0b';
    c.beginPath(); c.ellipse(x, y, 7, 4.4, 0.3, 0, 6.29); c.fill();
    c.beginPath(); c.moveTo(x + 6, y); c.lineTo(x + 11, y - 4); c.lineTo(x + 11, y + 4); c.closePath(); c.fill();
  });
  meter(ctx, 28, 100, 'WARMTH', s.warmth, '#38bdf8', (c, x, y) => {
    c.strokeStyle = '#38bdf8'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x, y + 6); c.moveTo(x - 5, y - 3); c.lineTo(x + 5, y + 3); c.moveTo(x + 5, y - 3); c.lineTo(x - 5, y + 3); c.stroke();
  });

  // Day clock + weather, top-center.
  panel(ctx, 470, 12, 340, 52);
  ctx.textAlign = 'center';
  ctx.font = 'bold 21px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  const icon = game.cycle.phase === 'Night' ? '☾' : game.cycle.phase === 'Dusk' ? '◐' : '☀';
  ctx.fillText(`${icon} DAY ${game.cycle.day}`, 640, 38);
  ctx.font = '15px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#bfe3f5';
  ctx.fillText(`${game.cycle.phase} · ${game.cycle.clockLabel} · ${game.weather.label}`, 640, 57);

  // Beacon objective under the clock.
  const b = game.camp.beacon;
  panel(ctx, 452, 72, 376, 36, 0.75);
  ctx.font = 'bold 15.5px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = b.lit ? '#fde68a' : '#a5f3fc';
  ctx.fillText(
    b.lit ? '✦ BEACON LIT — rescue is coming!' : b.parts >= 3 ? '✦ Beacon complete — light it (E at the site)' : `✦ Beacon parts ${b.parts}/3 — craft at the workbench (C)`,
    640, 96,
  );

  drawMinimap(ctx, game);
  drawHotbar(ctx, game);

  // Context prompt above the hotbar.
  if (game.promptText) {
    ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
    const w = ctx.measureText(game.promptText).width + 36;
    panel(ctx, 640 - w / 2, 596, w, 34, 0.8);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(game.promptText, 640, 619);
  }

  // Event banner.
  if (game.bannerT > 0) {
    ctx.globalAlpha = Math.min(1, game.bannerT);
    ctx.font = 'bold 21px "Segoe UI", Arial, sans-serif';
    const w = ctx.measureText(game.bannerText).width + 44;
    panel(ctx, 640 - w / 2, 118, w, 40, 0.85);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(game.bannerText, 640, 145);
    ctx.globalAlpha = 1;
  }

  ctx.font = '13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(8,22,40,0.65)';
  const hint = 'WASD move · Shift sprint · E gather/fish · Space/click spear · C craft · Q eat · F lantern';
  ctx.strokeText(hint, 16, 708);
  ctx.fillStyle = 'rgba(230,242,251,0.92)';
  ctx.fillText(hint, 16, 708);

  if (game.craftOpen) drawCraftPanel(ctx, game);
}

function drawMinimap(ctx, game) {
  const x = VIEW.width - 188;
  const y = 12;
  panel(ctx, x, y, 174, 140);
  const mx = x + 12;
  const my = y + 12;
  const mw = 150;
  const mh = 100;
  const sx = (wx) => mx + (wx / WORLD.width) * mw;
  const sy = (wy) => my + (wy / WORLD.height) * mh;
  ctx.fillStyle = '#dcebf8';
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 6);
  ctx.fill();
  ctx.fillStyle = '#8fc6e8';
  ctx.beginPath();
  ctx.ellipse(sx(LAKE.x), sy(LAKE.y), (LAKE.rx / WORLD.width) * mw, (LAKE.ry / WORLD.height) * mh, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath(); ctx.arc(sx(CAMP_CENTER.x), sy(CAMP_CENTER.y), 4, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath(); ctx.arc(sx(game.camp.beacon.x), sy(game.camp.beacon.y), 3.4, 0, 6.29); ctx.fill();
  for (const bear of game.bears) {
    ctx.fillStyle = '#e23b4e';
    ctx.beginPath(); ctx.arc(sx(bear.x), sy(bear.y), 4, 0, 6.29); ctx.fill();
  }
  if (game.fox) {
    ctx.fillStyle = '#d97706';
    ctx.beginPath(); ctx.arc(sx(game.fox.x), sy(game.fox.y), 3, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = '#0b2a44';
  ctx.lineWidth = 2;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(sx(game.survivor.x), sy(game.survivor.y), 4.4, 0, 6.29); ctx.fill(); ctx.stroke();
  ctx.font = 'bold 12.5px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  const nearBear = game.bears.some((bear) => Math.hypot(bear.x - game.survivor.x, bear.y - game.survivor.y) < 540);
  ctx.fillStyle = nearBear ? '#ff8a8a' : '#bfe3f5';
  ctx.fillText(nearBear ? '⚠ POLAR BEAR NEAR' : 'Snowfield map', x + 87, y + 132);
}

function drawHotbar(ctx, game) {
  const p = game.pack;
  const slots = [
    { label: p.hasSpear ? 'Spear' : 'Hands', sub: 'Space', icon: 'spear' },
    { label: 'Wood', sub: String(p.wood), icon: 'wood' },
    { label: 'Stone', sub: String(p.stone), icon: 'stone' },
    { label: 'Berries', sub: `${p.berries} · Q`, icon: 'berries' },
    { label: 'Fish', sub: `${p.fish} · Q`, icon: 'fish' },
    { label: 'Lantern', sub: p.hasLantern ? (p.lanternLit ? 'lit · F' : 'off · F') : 'craft (C)', icon: 'lantern' },
    { label: 'Stew', sub: `${p.stew} · Q`, icon: 'stew' },
  ];
  const w = 104;
  const gap = 8;
  const total = slots.length * w + (slots.length - 1) * gap;
  let x = 640 - total / 2;
  const y = 642;
  for (const slot of slots) {
    panel(ctx, x, y, w, 62, 0.85);
    drawSlotIcon(ctx, slot.icon, x + 24, y + 24);
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(slot.label, x + 44, y + 26);
    ctx.font = '13px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#bfe3f5';
    ctx.fillText(slot.sub, x + 44, y + 46);
    x += w + gap;
  }
}

function drawSlotIcon(ctx, kind, x, y) {
  if (kind === 'spear') {
    ctx.strokeStyle = '#c9a06a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 9, y + 9); ctx.lineTo(x + 7, y - 7); ctx.stroke();
    ctx.fillStyle = '#dbe7f2';
    ctx.beginPath(); ctx.moveTo(x + 13, y - 13); ctx.lineTo(x + 4, y - 9); ctx.lineTo(x + 9, y - 4); ctx.closePath(); ctx.fill();
  } else if (kind === 'wood') {
    ctx.fillStyle = '#8a6a44';
    ctx.fillRect(x - 12, y - 4, 24, 8);
    ctx.fillStyle = '#c9a06a';
    ctx.beginPath(); ctx.arc(x + 12, y, 4, 0, 6.29); ctx.fill();
  } else if (kind === 'stone') {
    ctx.fillStyle = '#93a7ba';
    ctx.beginPath(); ctx.moveTo(x - 11, y + 6); ctx.lineTo(x - 4, y - 8); ctx.lineTo(x + 8, y - 6); ctx.lineTo(x + 12, y + 6); ctx.closePath(); ctx.fill();
  } else if (kind === 'berries') {
    ctx.fillStyle = '#e23b4e';
    for (const [dx, dy] of [[-5, 2], [4, -3], [6, 5], [-1, 6]]) {
      ctx.beginPath(); ctx.arc(x + dx, y + dy, 4.4, 0, 6.29); ctx.fill();
    }
    ctx.strokeStyle = '#2c5f46'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 2, y - 10); ctx.stroke();
  } else if (kind === 'fish') {
    ctx.fillStyle = '#7cc4e8';
    ctx.beginPath(); ctx.ellipse(x, y, 11, 5.5, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 9, y); ctx.lineTo(x + 16, y - 5); ctx.lineTo(x + 16, y + 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0b2a44';
    ctx.beginPath(); ctx.arc(x - 6, y - 1, 1.7, 0, 6.29); ctx.fill();
  } else if (kind === 'lantern') {
    ctx.strokeStyle = '#d9b26a'; ctx.lineWidth = 2.6;
    ctx.strokeRect(x - 6, y - 9, 12, 17);
    ctx.fillStyle = '#ffd678';
    ctx.beginPath(); ctx.arc(x, y, 3.6, 0, 6.29); ctx.fill();
  } else if (kind === 'stew') {
    ctx.fillStyle = '#b45309';
    ctx.beginPath(); ctx.ellipse(x, y + 2, 12, 6, 0, 0, 3.14); ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.ellipse(x, y - 1, 11, 4, 0, 0, 6.29); ctx.fill();
  }
}

function drawCraftPanel(ctx, game) {
  const g = CRAFT_GEOM;
  panel(ctx, g.x, g.y, g.w, g.header + RECIPES.length * g.rowH + 34, 0.92);
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText('CRAFT — press 1–0 or click', g.x + 16, g.y + 26);
  ctx.font = '13.5px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#bfe3f5';
  ctx.fillText('Built things answer the bear, the fox and the cold · C closes', g.x + 16, g.y + 46);
  RECIPES.forEach((recipe, i) => {
    const y = g.y + g.header + i * g.rowH;
    const blocked = canCraft(game, recipe);
    const state = recipe.state(game);
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(g.x + 6, y + 2, g.w - 12, g.rowH - 4);
    }
    ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = blocked ? '#8fa6ba' : '#ffffff';
    ctx.fillText(`${recipe.key}. ${recipe.name}`, g.x + 16, y + 20);
    ctx.font = '12.5px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#9fc6e2';
    ctx.fillText(recipe.desc, g.x + 16, y + 38);
    ctx.textAlign = 'right';
    ctx.font = 'bold 14.5px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = state === 'Built' || state === 'Owned' ? '#6ee7a8' : blocked ? '#f0a35e' : '#ffd678';
    ctx.fillText(state || costLabel(recipe.cost), g.x + g.w - 16, y + 22);
    if (blocked && state) {
      ctx.font = '12px "Segoe UI", Arial, sans-serif';
      ctx.fillStyle = '#f0a35e';
      ctx.fillText(costLabel(recipe.cost), g.x + g.w - 16, y + 38);
    }
    ctx.textAlign = 'left';
  });
  ctx.font = '13.5px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#e6f2fb';
  const p = game.pack;
  ctx.fillText(`You carry: ${p.wood} wood · ${p.stone} stone · ${p.fish} fish · ${p.berries} berries`, g.x + 16, g.y + g.header + RECIPES.length * g.rowH + 22);
}

export function drawTitle(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#050f24');
  sky.addColorStop(0.55, '#123154');
  sky.addColorStop(0.78, '#27506e');
  sky.addColorStop(1, '#dfeaf2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 130; i++) {
    const x = (i * 149 + 31) % VIEW.width;
    const y = (i * 53 + 7) % 360;
    ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 1.4 + i));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Aurora ribbons across the title sky.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const bands = [['52,211,153', 90, 30, 40], ['34,211,238', 140, 40, 30], ['167,139,250', 190, 26, 22]];
  for (let b = 0; b < bands.length; b++) {
    const [color, y0, amp, w] = bands[b];
    ctx.strokeStyle = `rgba(${color},0.4)`;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = -40; x <= VIEW.width + 40; x += 40) {
      const y = y0 + Math.sin(x / 230 + t * 0.4 + b * 1.8) * amp;
      if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  // Mountains and snowfield.
  ctx.fillStyle = '#22394f';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  for (let x = 0; x <= VIEW.width; x += 160) ctx.lineTo(x + 80, 430 + ((x * 7) % 50)), ctx.lineTo(x + 160, 520);
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.lineTo(0, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e9f1f8';
  ctx.beginPath();
  ctx.ellipse(640, 830, 900, 260, 0, 0, 6.29);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.font = 'bold 92px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#eaf7ff';
  ctx.strokeStyle = 'rgba(20,120,160,0.8)';
  ctx.lineWidth = 3;
  ctx.strokeText('NORTHLIGHT', 640, 240);
  ctx.fillText('NORTHLIGHT', 640, 240);
  ctx.font = 'bold 27px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#a5f3fc';
  ctx.fillText('Survive the Aurora Nights', 640, 282);
  ctx.font = '19px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#e6f2fb';
  ctx.fillText('Chop, fish and build by day. Hold the snow wall against the polar bear by night.', 640, 330);
  ctx.fillText('Craft 3 beacon parts and light the signal to be rescued.', 640, 358);
  ctx.font = '16px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#bfe3f5';
  ctx.fillText('WASD move · E gather & fish · Space spear · C craft · Q eat · F lantern · Shift sprint', 640, 410);
  const pulse = 0.65 + Math.sin(t * 3) * 0.35;
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 24px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText('Click or press Enter to start', 640, 470);
  ctx.globalAlpha = 1;
}

export function drawEnd(ctx, game) {
  ctx.fillStyle = 'rgba(5,15,30,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  const won = game.mode === 'win';
  ctx.font = 'bold 58px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = won ? '#fde68a' : '#ff9d8a';
  ctx.fillText(won ? '✦ RESCUED ✦' : 'THE SNOW KEEPS YOU', 640, 250);
  ctx.font = '21px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#e6f2fb';
  ctx.fillText(
    won
      ? `The rescue plane saw your beacon on day ${game.cycle.day}. The aurora waves you home.`
      : `You survived to day ${game.cycle.day}. The beacon stays dark — this time.`,
    640, 300,
  );
  ctx.font = '18px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#bfe3f5';
  ctx.fillText(`Beacon parts ${game.camp.beacon.parts}/3 · Snow walls ${game.camp.wallsBuilt}/13 · Bears repelled ${game.stats.bearsRepelled}`, 640, 342);
  ctx.font = 'bold 22px "Segoe UI", Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Press R to play again', 640, 410);
}
