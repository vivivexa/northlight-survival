// Snowfield terrain: seeded drifts, snow pines, rocks, berry bushes, the
// ice lake and the northern ridge. The static ground is pre-rendered once;
// trees and rocks stay dynamic so gathering can change them.
import { WORLD, LAKE, CAMP_CENTER } from './tuning.js';
import { range } from './seeded-rng.js';

export class SnowTerrain {
  constructor(rng) {
    this.rng = rng;
    this.trees = [];
    this.rocks = [];
    this.bushes = [];
    this.driftwood = [];
    this.holes = [
      { x: LAKE.x - 180, y: LAKE.y - 40 },
      { x: LAKE.x + 40, y: LAKE.y + 70 },
      { x: LAKE.x + 230, y: LAKE.y - 90 },
    ];
    this.scatter();
    this.ground = this.prerenderGround();
  }

  scatter() {
    const rng = this.rng;
    const clearOfCamp = (x, y, r) => Math.hypot(x - CAMP_CENTER.x, y - CAMP_CENTER.y) > r;
    const clearOfBeacon = (x, y) => Math.hypot(x - (CAMP_CENTER.x - 235), y - (CAMP_CENTER.y - 175)) > 85;
    const inLake = (x, y, pad = 0) => {
      const dx = (x - LAKE.x) / (LAKE.rx + pad);
      const dy = (y - LAKE.y) / (LAKE.ry + pad);
      return dx * dx + dy * dy < 1;
    };
    for (let i = 0; i < 150; i++) {
      const x = range(rng, 60, WORLD.width - 60);
      const y = range(rng, 200, WORLD.height - 60);
      if (inLake(x, y, 30) || !clearOfCamp(x, y, 330) || !clearOfBeacon(x, y)) continue;
      this.trees.push({ x, y, hp: 3, stump: false, size: range(rng, 0.8, 1.35), sway: rng() * 6.28 });
    }
    for (let i = 0; i < 46; i++) {
      const x = range(rng, 80, WORLD.width - 80);
      const y = range(rng, 220, WORLD.height - 80);
      if (inLake(x, y, 10) || !clearOfCamp(x, y, 300) || !clearOfBeacon(x, y)) continue;
      this.rocks.push({ x, y, hp: 3, mined: false, size: range(rng, 0.7, 1.3) });
    }
    for (let i = 0; i < 34; i++) {
      const x = range(rng, 80, WORLD.width - 80);
      const y = range(rng, 220, WORLD.height - 80);
      if (inLake(x, y, 16) || !clearOfCamp(x, y, 290) || !clearOfBeacon(x, y)) continue;
      this.bushes.push({ x, y, berries: 2, regrow: 0 });
    }
    for (let i = 0; i < 12; i++) {
      const a = rng() * Math.PI * 2;
      const x = LAKE.x + Math.cos(a) * (LAKE.rx + 26);
      const y = LAKE.y + Math.sin(a) * (LAKE.ry + 22);
      this.driftwood.push({ x, y, taken: false, angle: rng() * 3.14 });
    }
    // A hero pine and rock close to camp so the first gather is seconds away.
    this.trees.push({ x: CAMP_CENTER.x - 360, y: CAMP_CENTER.y - 60, hp: 3, stump: false, size: 1.25, sway: 1 });
    this.rocks.push({ x: CAMP_CENTER.x + 350, y: CAMP_CENTER.y + 120, hp: 3, mined: false, size: 1.15 });
    this.bushes.push({ x: CAMP_CENTER.x - 300, y: CAMP_CENTER.y + 170, berries: 2, regrow: 0 });
  }

  prerenderGround() {
    const c = document.createElement('canvas');
    c.width = WORLD.width;
    c.height = WORLD.height;
    const g = c.getContext('2d');
    const rng = this.rng;
    g.fillStyle = '#e9f1f8';
    g.fillRect(0, 0, WORLD.width, WORLD.height);
    // Soft blue drift shading.
    for (let i = 0; i < 260; i++) {
      const x = rng() * WORLD.width;
      const y = rng() * WORLD.height;
      const r = 40 + rng() * 150;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      const tone = rng() > 0.5 ? 'rgba(255,255,255,0.55)' : 'rgba(178,205,230,0.35)';
      grad.addColorStop(0, tone);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(x, y, r, r * 0.55, rng() * 3, 0, 6.29);
      g.fill();
    }
    // Packed-snow path from camp to the lake.
    g.strokeStyle = 'rgba(196,216,236,0.8)';
    g.lineWidth = 46;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(CAMP_CENTER.x + 120, CAMP_CENTER.y + 90);
    g.quadraticCurveTo(1450, 1010, LAKE.x - 320, LAKE.y - 60);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    g.lineWidth = 30;
    g.stroke();
    // Northern rocky ridge.
    for (let x = -40; x < WORLD.width + 40; x += 90) {
      const h = 90 + rng() * 70;
      g.fillStyle = '#5b7186';
      g.beginPath();
      g.moveTo(x, 190);
      g.lineTo(x + 45, 190 - h);
      g.lineTo(x + 95, 190);
      g.closePath();
      g.fill();
      g.fillStyle = '#f4f9fd';
      g.beginPath();
      g.moveTo(x + 28, 190 - h * 0.62);
      g.lineTo(x + 45, 190 - h);
      g.lineTo(x + 63, 190 - h * 0.6);
      g.lineTo(x + 52, 190 - h * 0.48);
      g.lineTo(x + 40, 190 - h * 0.52);
      g.closePath();
      g.fill();
    }
    // Ice lake.
    const lakeGrad = g.createRadialGradient(LAKE.x, LAKE.y, 40, LAKE.x, LAKE.y, LAKE.rx);
    lakeGrad.addColorStop(0, '#bfe3f5');
    lakeGrad.addColorStop(0.7, '#8fc6e8');
    lakeGrad.addColorStop(1, '#6fb0dc');
    g.fillStyle = lakeGrad;
    g.beginPath();
    g.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, 6.29);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 5;
    g.stroke();
    // Ice cracks.
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 2;
    for (let i = 0; i < 22; i++) {
      let x = LAKE.x + (rng() - 0.5) * LAKE.rx * 1.5;
      let y = LAKE.y + (rng() - 0.5) * LAKE.ry * 1.5;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        x += (rng() - 0.5) * 90;
        y += (rng() - 0.5) * 46;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    // Fishing holes.
    for (const hole of this.holes) {
      g.fillStyle = '#2e6ea8';
      g.beginPath();
      g.ellipse(hole.x, hole.y, 26, 15, 0, 0, 6.29);
      g.fill();
      g.strokeStyle = '#eaf6ff';
      g.lineWidth = 3;
      g.stroke();
    }
    return c;
  }

  drawGround(ctx, cam) {
    ctx.drawImage(this.ground, cam.x, cam.y, 1280, 720, 0, 0, 1280, 720);
  }

  // Aurora ribbons reflected in the ice, stronger on clear nights.
  drawLakeShine(ctx, cam, t, aurora) {
    if (aurora <= 0.03) return;
    const x = LAKE.x - cam.x;
    const y = LAKE.y - cam.y;
    if (x < -LAKE.rx || x > 1280 + LAKE.rx || y < -LAKE.ry || y > 720 + LAKE.ry) return;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, LAKE.rx - 8, LAKE.ry - 8, 0, 0, 6.29);
    ctx.clip();
    for (let band = 0; band < 3; band++) {
      ctx.strokeStyle = ['rgba(52,211,153,', 'rgba(34,211,238,', 'rgba(167,139,250,'][band] + (0.22 * aurora) + ')';
      ctx.lineWidth = 16 - band * 3;
      ctx.beginPath();
      for (let px = -LAKE.rx; px <= LAKE.rx; px += 32) {
        const py = y - 60 + band * 42 + Math.sin(px / 130 + t * 0.7 + band * 1.7) * 16;
        if (px === -LAKE.rx) ctx.moveTo(x + px, py);
        else ctx.lineTo(x + px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  drawTree(ctx, tree, sx, sy, t) {
    if (tree.stump) {
      ctx.fillStyle = '#7a5a3c';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 13, 7, 0, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = '#a87f52';
      ctx.beginPath();
      ctx.ellipse(sx, sy - 2, 9, 4.5, 0, 0, 6.29);
      ctx.fill();
      return;
    }
    const s = tree.size;
    const sway = Math.sin(t * 0.8 + tree.sway) * 2;
    ctx.fillStyle = 'rgba(120,160,200,0.35)';
    ctx.beginPath();
    ctx.ellipse(sx + 8, sy + 6, 30 * s, 9 * s, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#6b4a2e';
    ctx.fillRect(sx - 4 * s, sy - 16 * s, 8 * s, 18 * s);
    const tiers = [
      { w: 46, y: -14, h: 34 },
      { w: 36, y: -38, h: 30 },
      { w: 25, y: -60, h: 26 },
    ];
    for (const tier of tiers) {
      ctx.fillStyle = '#1d4d3a';
      ctx.beginPath();
      ctx.moveTo(sx - tier.w * s + sway, sy + tier.y * s);
      ctx.lineTo(sx + sway, sy + (tier.y - tier.h) * s);
      ctx.lineTo(sx + tier.w * s + sway, sy + tier.y * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(244,249,253,0.9)';
      ctx.beginPath();
      ctx.moveTo(sx - tier.w * 0.45 * s + sway, sy + (tier.y - tier.h * 0.42) * s);
      ctx.lineTo(sx + sway, sy + (tier.y - tier.h) * s);
      ctx.lineTo(sx + tier.w * 0.45 * s + sway, sy + (tier.y - tier.h * 0.42) * s);
      ctx.lineTo(sx + tier.w * 0.2 * s + sway, sy + (tier.y - tier.h * 0.3) * s);
      ctx.lineTo(sx - tier.w * 0.2 * s + sway, sy + (tier.y - tier.h * 0.3) * s);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawRock(ctx, rock, sx, sy) {
    if (rock.mined) {
      ctx.fillStyle = '#93a7ba';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 12, 6, 0, 0, 6.29);
      ctx.fill();
      return;
    }
    const s = rock.size;
    ctx.fillStyle = 'rgba(120,160,200,0.35)';
    ctx.beginPath();
    ctx.ellipse(sx + 6, sy + 5, 26 * s, 8 * s, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#7d93a9';
    ctx.beginPath();
    ctx.moveTo(sx - 24 * s, sy + 4 * s);
    ctx.lineTo(sx - 12 * s, sy - 20 * s);
    ctx.lineTo(sx + 8 * s, sy - 26 * s);
    ctx.lineTo(sx + 24 * s, sy - 6 * s);
    ctx.lineTo(sx + 18 * s, sy + 5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4f9fd';
    ctx.beginPath();
    ctx.moveTo(sx - 12 * s, sy - 20 * s);
    ctx.lineTo(sx + 8 * s, sy - 26 * s);
    ctx.lineTo(sx + 16 * s, sy - 14 * s);
    ctx.lineTo(sx - 2 * s, sy - 12 * s);
    ctx.closePath();
    ctx.fill();
  }

  drawBush(ctx, bush, sx, sy) {
    ctx.fillStyle = '#2c5f46';
    ctx.beginPath();
    ctx.ellipse(sx, sy - 8, 22, 15, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = 'rgba(244,249,253,0.85)';
    ctx.beginPath();
    ctx.ellipse(sx - 4, sy - 16, 13, 6, -0.3, 0, 6.29);
    ctx.fill();
    if (bush.berries > 0) {
      ctx.fillStyle = '#e23b4e';
      for (const [dx, dy] of [[-10, -8], [2, -14], [11, -6], [-2, -4], [7, -11]]) {
        ctx.beginPath();
        ctx.arc(sx + dx, sy + dy, 3.4, 0, 6.29);
        ctx.fill();
      }
    }
  }

  drawDriftwood(ctx, log, sx, sy) {
    if (log.taken) return;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(log.angle);
    ctx.fillStyle = '#8a6a44';
    ctx.fillRect(-22, -4, 44, 8);
    ctx.fillStyle = '#a87f52';
    ctx.beginPath();
    ctx.arc(22, 0, 4, 0, 6.29);
    ctx.fill();
    ctx.restore();
  }

  update(dt) {
    for (const bush of this.bushes) {
      if (bush.berries <= 0) {
        bush.regrow -= dt;
        if (bush.regrow <= 0) bush.berries = 2;
      }
    }
  }
}
