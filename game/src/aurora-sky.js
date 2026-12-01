// Aurora sky backdrop: a parallax band across the top of the frame with
// stars, moon, mountain silhouettes and the northern lights themselves.
import { VIEW } from './tuning.js';

export function drawBackdrop(ctx, cycle, weather, camX, t) {
  const dark = cycle.darkness;
  const sky = ctx.createLinearGradient(0, 0, 0, 150);
  if (dark < 0.25) {
    sky.addColorStop(0, '#7ec3ee');
    sky.addColorStop(1, '#d9eefb');
  } else if (dark < 0.75) {
    sky.addColorStop(0, '#3a5a8c');
    sky.addColorStop(0.6, '#e8906a');
    sky.addColorStop(1, '#f7c489');
  } else {
    sky.addColorStop(0, '#06122b');
    sky.addColorStop(1, '#16324f');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, 150);

  if (dark > 0.35) {
    ctx.fillStyle = `rgba(255,255,255,${0.75 * dark})`;
    for (let i = 0; i < 70; i++) {
      const x = (i * 173 + 41) % VIEW.width;
      const y = (i * 37 + 9) % 92;
      const tw = 0.6 + 0.4 * Math.sin(t * 2 + i);
      ctx.globalAlpha = tw * dark;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Moon.
    ctx.fillStyle = '#f6f3e3';
    ctx.beginPath();
    ctx.arc(VIEW.width - 240, 44, 17, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = 'rgba(190,200,190,0.5)';
    ctx.beginPath();
    ctx.arc(VIEW.width - 246, 40, 4, 0, 6.29);
    ctx.arc(VIEW.width - 234, 50, 3, 0, 6.29);
    ctx.fill();
  } else {
    // Sun.
    const sunGrad = ctx.createRadialGradient(1080, 46, 4, 1080, 46, 46);
    sunGrad.addColorStop(0, 'rgba(255,240,170,0.95)');
    sunGrad.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(1080, 46, 46, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath();
    ctx.arc(1080, 46, 17, 0, 6.29);
    ctx.fill();
  }

  drawAuroraRibbons(ctx, weather.auroraStrength(cycle), t);
  drawMountainLayer(ctx, camX * 0.18, 118, '#49657f', 34, 190);
  drawMountainLayer(ctx, camX * 0.42, 138, '#33475e', 24, 130);
}

function drawAuroraRibbons(ctx, strength, t) {
  if (strength <= 0.03) return;
  const bands = [
    { color: '52,211,153', y: 26, amp: 13, width: 26 },
    { color: '34,211,238', y: 44, amp: 17, width: 20 },
    { color: '167,139,250', y: 62, amp: 11, width: 14 },
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let b = 0; b < bands.length; b++) {
    const band = bands[b];
    ctx.strokeStyle = `rgba(${band.color},${0.34 * strength})`;
    ctx.lineWidth = band.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = -40; x <= VIEW.width + 40; x += 40) {
      const y = band.y + Math.sin(x / 210 + t * 0.35 + b * 1.9) * band.amp + Math.sin(x / 67 + t * 0.8) * 4;
      if (x === -40) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = `rgba(${band.color},${0.5 * strength})`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

function drawMountainLayer(ctx, offset, baseY, color, amp, spacing) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 150);
  const start = -((offset % spacing) + spacing) % spacing;
  for (let x = start - spacing; x < VIEW.width + spacing; x += spacing) {
    const peak = baseY - amp - ((x * 7) % 23);
    ctx.lineTo(x + spacing / 2, peak);
    ctx.lineTo(x + spacing, baseY);
  }
  ctx.lineTo(VIEW.width, 150);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(244,249,253,0.9)';
  for (let x = start - spacing; x < VIEW.width + spacing; x += spacing) {
    const peak = baseY - amp - ((x * 7) % 23);
    ctx.beginPath();
    ctx.moveTo(x + spacing / 2 - 9, peak + 11);
    ctx.lineTo(x + spacing / 2, peak);
    ctx.lineTo(x + spacing / 2 + 9, peak + 11);
    ctx.lineTo(x + spacing / 2 + 3, peak + 7);
    ctx.lineTo(x + spacing / 2 - 3, peak + 8);
    ctx.closePath();
    ctx.fill();
  }
}
