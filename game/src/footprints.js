// Particles and feedback: footprints in the snow, breath puffs, chop chips,
// hit sparks, floating pickup text and the falling snow itself.
export class Particles {
  constructor(rng) {
    this.rng = rng;
    this.prints = [];
    this.puffs = [];
    this.chips = [];
    this.popups = [];
    this.flakes = [];
    for (let i = 0; i < 240; i++) {
      this.flakes.push({ x: rng() * 1280, y: rng() * 720, s: 0.6 + rng() * 1.9, v: 24 + rng() * 60, drift: rng() * 6.28 });
    }
    this.printTimer = 0;
  }

  addPrint(x, y, angle) {
    this.prints.push({ x, y, angle, life: 14 });
    if (this.prints.length > 220) this.prints.shift();
  }

  breath(x, y) {
    this.puffs.push({ x, y, life: 0.9, max: 0.9 });
  }

  burst(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const sp = 40 + this.rng() * 110;
      this.chips.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50, life: 0.55, color });
    }
  }

  popup(x, y, text, color = '#ffffff') {
    this.popups.push({ x, y, text, color, life: 1.7 });
  }

  update(dt, survivorMoving, survivor, weather, freezePopups = false) {
    for (const p of this.prints) p.life -= dt;
    this.prints = this.prints.filter((p) => p.life > 0);
    this.printTimer -= dt;
    if (survivorMoving && this.printTimer <= 0) {
      this.addPrint(survivor.x, survivor.y + 16, survivor.faceAngle);
      this.printTimer = 0.16;
    }
    for (const p of this.puffs) { p.life -= dt; p.y -= 9 * dt; }
    this.puffs = this.puffs.filter((p) => p.life > 0);
    for (const c of this.chips) {
      c.life -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 260 * dt;
    }
    this.chips = this.chips.filter((c) => c.life > 0);
    if (!freezePopups) {
      for (const p of this.popups) { p.life -= dt; p.y -= 26 * dt; }
      this.popups = this.popups.filter((p) => p.life > 0);
    }
    const windX = weather.wind * 190 * (0.7 + weather.gust * 0.6);
    for (const f of this.flakes) {
      f.y += f.v * dt * (1 + weather.snowRate * 1.6);
      f.x += (windX + Math.sin(f.drift + performance.now() / 700) * 12) * dt;
      if (f.y > 730) { f.y = -8; f.x = this.rng() * 1280; }
      if (f.x > 1290) f.x = -8;
      if (f.x < -10) f.x = 1288;
    }
  }

  drawWorld(ctx, cam) {
    ctx.fillStyle = 'rgba(140,175,210,0.5)';
    for (const p of this.prints) {
      const x = p.x - cam.x;
      const y = p.y - cam.y;
      if (x < -20 || x > 1300 || y < -20 || y > 740) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = Math.min(0.55, p.life / 6);
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 3, 0, 0, 6.29);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (const c of this.chips) {
      ctx.fillStyle = c.color;
      ctx.fillRect(c.x - cam.x - 2, c.y - cam.y - 2, 4, 4);
    }
    for (const p of this.puffs) {
      ctx.fillStyle = `rgba(255,255,255,${0.4 * (p.life / p.max)})`;
      ctx.beginPath();
      ctx.arc(p.x - cam.x, p.y - cam.y, 5 + (1 - p.life / p.max) * 7, 0, 6.29);
      ctx.fill();
    }
  }

  drawPopups(ctx, cam) {
    ctx.font = 'bold 21px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    for (const p of this.popups) {
      const x = p.x - cam.x;
      const y = p.y - cam.y;
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(10,30,50,0.75)';
      ctx.strokeText(p.text, x, y);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, x, y);
    }
    ctx.globalAlpha = 1;
  }

  drawSnow(ctx, weather) {
    const count = Math.floor(this.flakes.length * weather.snowRate);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < count; i++) {
      const f = this.flakes[i];
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.s, 0, 6.29);
      ctx.fill();
    }
    if (weather.kind === 'blizzard') {
      ctx.fillStyle = 'rgba(240,248,255,0.16)';
      ctx.fillRect(0, 0, 1280, 720);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 26; i++) {
        const y = (i * 61 + performance.now() / 9) % 720;
        const x = (i * 211 + performance.now() / 4) % 1400 - 60;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 46, y + 7);
        ctx.stroke();
      }
    }
  }
}
