// Ice fishing: cast at a hole, wait for the splash, strike inside the bite
// window. The fish trap fishes on its own while you build.
export class Fishing {
  constructor(rng) {
    this.rng = rng;
    this.state = 'idle'; // idle | waiting | bite
    this.hole = null;
    this.timer = 0;
    this.trapTimer = 40;
    this.trapFish = 0;
  }

  cast(hole, game) {
    if (this.state !== 'idle') return;
    this.state = 'waiting';
    this.hole = hole;
    this.timer = 1.4 + this.rng() * 2.2;
    game.sound.splash();
    game.particles.burst(hole.x, hole.y, '#bfe3f5', 5);
  }

  strike(game) {
    if (this.state === 'bite' && this.hole) {
      const two = this.rng() < 0.3;
      game.pack.fish += two ? 2 : 1;
      game.particles.popup(this.hole.x, this.hole.y - 34, two ? '+2 Fish!' : '+1 Fish', '#a8dcff');
      game.particles.burst(this.hole.x, this.hole.y, '#bfe3f5', 10);
      game.sound.pickup();
      game.sound.splash();
    } else if (this.state === 'waiting') {
      game.particles.popup(game.survivor.x, game.survivor.y - 44, 'Too soon…', '#dbe7f2');
    }
    this.state = 'idle';
    this.hole = null;
  }

  update(dt, game) {
    if (this.state === 'waiting') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'bite';
        this.timer = 0.75;
        game.sound.splash();
        if (this.hole) game.particles.burst(this.hole.x, this.hole.y, '#eaf6ff', 8);
      }
    } else if (this.state === 'bite') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'idle';
        this.hole = null;
        game.particles.popup(game.survivor.x, game.survivor.y - 44, 'It slipped away…', '#dbe7f2');
      }
    }
    if (game.pack.hasTrap) {
      this.trapTimer -= dt;
      if (this.trapTimer <= 0) {
        this.trapTimer = 42;
        if (this.trapFish < 3) {
          this.trapFish += 1;
          game.pack.fish += 1;
          const hole = game.terrain.holes[1];
          game.particles.popup(hole.x, hole.y - 30, 'Trap: +1 Fish', '#a8dcff');
        }
      }
    }
  }

  drawRod(ctx, game, cam) {
    if (this.state === 'idle' || !this.hole) return;
    const s = game.survivor;
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    const hx = this.hole.x - cam.x;
    const hy = this.hole.y - cam.y;
    const bend = this.state === 'bite' ? 14 : 5;
    ctx.strokeStyle = '#5c4128';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + 8, sy - 6);
    ctx.quadraticCurveTo(sx + (hx - sx) * 0.4, sy - 34, hx, hy - bend);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240,248,255,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hx, hy - bend);
    ctx.lineTo(hx, hy);
    ctx.stroke();
    if (this.state === 'bite') {
      ctx.font = 'bold 30px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffdf6b';
      ctx.strokeStyle = 'rgba(10,25,40,0.85)';
      ctx.lineWidth = 5;
      ctx.strokeText('!', hx, hy - 26);
      ctx.fillText('!', hx, hy - 26);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(hx, hy, 20 + Math.sin(performance.now() / 90) * 3, 10, 0, 0, 6.29);
      ctx.stroke();
    }
  }
}
