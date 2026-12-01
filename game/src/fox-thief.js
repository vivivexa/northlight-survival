// The arctic fox: a quick white thief that darts in to steal a fish or a
// handful of berries, then bolts. A lit lantern keeps it at a distance.
import { FOX, WORLD } from './tuning.js';

export class ArcticFox {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.state = 'lurk'; // lurk | steal | flee
    this.walkT = 0;
    this.face = 1;
    this.stealCooldown = 0;
    this.carrying = null;
  }

  update(dt, game) {
    const s = game.survivor;
    const dx = s.x - this.x;
    const dy = s.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    this.face = dx >= 0 ? 1 : -1;
    this.walkT += dt * 10;
    this.stealCooldown -= dt;

    const lanternScares = game.pack.lanternLit && dist < FOX.lanternFearRadius;
    if (this.state === 'flee') {
      this.x -= (dx / dist) * FOX.speed * dt;
      this.y -= (dy / dist) * FOX.speed * dt;
      if (dist > 640) this.state = 'lurk';
      return;
    }
    if (lanternScares) {
      this.x -= (dx / dist) * FOX.speed * 0.8 * dt;
      this.y -= (dy / dist) * FOX.speed * 0.8 * dt;
      return;
    }
    if (this.state === 'lurk') {
      // Circle at a teasing distance until the survivor looks away or night falls.
      const orbit = Math.atan2(dy, dx) + 0.9;
      const tx = s.x - Math.cos(orbit) * 230;
      const ty = s.y - Math.sin(orbit) * 230;
      const td = Math.hypot(tx - this.x, ty - this.y) || 1;
      this.x += ((tx - this.x) / td) * 130 * dt;
      this.y += ((ty - this.y) / td) * 130 * dt;
      if (this.stealCooldown <= 0 && (game.pack.fish > 0 || game.pack.berries > 0)) {
        this.state = 'steal';
      }
    } else if (this.state === 'steal') {
      this.x += (dx / dist) * FOX.speed * dt;
      this.y += (dy / dist) * FOX.speed * dt;
      if (dist < FOX.stealRange) {
        game.onFoxSteal(this);
        this.state = 'flee';
        this.stealCooldown = 26;
      }
    }
    this.x = Math.max(30, Math.min(WORLD.width - 30, this.x));
    this.y = Math.max(220, Math.min(WORLD.height - 30, this.y));
  }

  draw(ctx, sx, sy, t) {
    const f = this.face;
    const bob = Math.sin(this.walkT) * 1.6;
    ctx.fillStyle = 'rgba(120,160,200,0.4)';
    ctx.beginPath();
    ctx.ellipse(sx + 3, sy + 15, 24, 6, 0, 0, 6.29);
    ctx.fill();
    // Bushy tail.
    ctx.fillStyle = '#eef3f7';
    ctx.beginPath();
    ctx.ellipse(sx - 24 * f, sy - 2 + bob, 15, 8, -0.5 * f, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#c9d6e2';
    ctx.beginPath();
    ctx.ellipse(sx - 34 * f, sy - 6 + bob, 7, 5, -0.5 * f, 0, 6.29);
    ctx.fill();
    // Body and legs, outlined so the white fox reads on ice.
    ctx.fillStyle = '#f2f6fa';
    ctx.strokeStyle = 'rgba(120,150,185,0.7)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(sx, sy + bob * 0.4, 25, 13, 0, 0, 6.29);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dbe6f0';
    ctx.beginPath();
    ctx.ellipse(sx - 4 * f, sy - 4 + bob * 0.4, 16, 7, 0, 0, 3.14);
    ctx.fill();
    ctx.strokeStyle = '#d5e0ea';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const ls = Math.sin(this.walkT) * 5;
    ctx.beginPath();
    ctx.moveTo(sx - 12 * f, sy + 8);
    ctx.lineTo(sx - 12 * f + ls * 0.3, sy + 15);
    ctx.moveTo(sx + 13 * f, sy + 8);
    ctx.lineTo(sx + 13 * f - ls * 0.3, sy + 15);
    ctx.stroke();
    // Head: pointed ears, dark nose, amber eye.
    const hx = sx + 24 * f;
    const hy = sy - 8 + bob * 0.4;
    ctx.fillStyle = '#f2f6fa';
    ctx.beginPath();
    ctx.arc(hx, hy, 10, 0, 6.29);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx - 7 * f, hy - 7);
    ctx.lineTo(hx - 5 * f, hy - 16);
    ctx.lineTo(hx - 1 * f, hy - 8);
    ctx.moveTo(hx + 2 * f, hy - 8);
    ctx.lineTo(hx + 6 * f, hy - 16);
    ctx.lineTo(hx + 8 * f, hy - 7);
    ctx.fill();
    ctx.fillStyle = '#1d232b';
    ctx.beginPath();
    ctx.ellipse(hx + 10 * f, hy + 2, 3, 2.2, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.arc(hx + 3 * f, hy - 2, 2, 0, 6.29);
    ctx.fill();
    if (this.carrying) {
      ctx.fillStyle = this.carrying === 'fish' ? '#7cc4e8' : '#e23b4e';
      ctx.beginPath();
      ctx.ellipse(hx + 9 * f, hy + 6, 6, 3.4, 0.4 * f, 0, 6.29);
      ctx.fill();
    }
  }
}
