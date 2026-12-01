// The polar bear: a huge cream predator that stalks by smell, charges in a
// straight line, swipes the survivor and breaks snow walls to reach fish.
import { BEAR } from './tuning.js';

export class PolarBear {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.hp = BEAR.health;
    this.state = 'stalk'; // stalk | charge | swipe | wall | flee
    this.swipeT = 0;
    this.chargeT = 0;
    this.walkT = 0;
    this.face = 1;
    this.hurtT = 0;
    this.lastSwingHit = -1;
    this.targetWall = null;
  }

  update(dt, game) {
    const s = game.survivor;
    const dx = s.x - this.x;
    const dy = s.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    this.face = dx >= 0 ? 1 : -1;
    if (this.hurtT > 0) this.hurtT -= dt;
    this.walkT += dt * 6;

    if (this.hp <= 12) this.state = 'flee';
    if (this.state === 'flee') {
      this.x -= (dx / dist) * 210 * dt;
      this.y -= (dy / dist) * 210 * dt;
      return;
    }

    // A built snow wall between bear and survivor becomes the target.
    const wall = game.camp.wallBlocking(this.x, this.y, s.x, s.y);
    if (wall && dist < 420) {
      this.state = 'wall';
      this.targetWall = wall;
    } else if (this.state === 'wall') {
      this.state = 'stalk';
      this.targetWall = null;
    }

    if (this.state === 'wall' && this.targetWall) {
      const w = this.targetWall;
      const wd = Math.hypot(w.x - this.x, w.y - this.y) || 1;
      if (wd > 62) {
        this.x += ((w.x - this.x) / wd) * 150 * dt;
        this.y += ((w.y - this.y) / wd) * 150 * dt;
      } else {
        this.swipeT -= dt;
        if (this.swipeT <= 0) {
          this.swipeT = BEAR.swipeEvery;
          game.camp.damageWall(w, BEAR.wallDamage, game);
        }
      }
      return;
    }

    if (this.state === 'stalk') {
      this.x += (dx / dist) * BEAR.stalkSpeed * dt;
      this.y += (dy / dist) * BEAR.stalkSpeed * dt;
      if (dist < 300) {
        this.state = 'charge';
        this.chargeT = 0.55;
        game.onBearCharge(this);
      }
    } else if (this.state === 'charge') {
      this.chargeT -= dt;
      this.x += (dx / dist) * BEAR.chargeSpeed * dt;
      this.y += (dy / dist) * BEAR.chargeSpeed * dt;
      if (this.chargeT <= 0) this.state = 'swipe';
    } else if (this.state === 'swipe') {
      this.x += (dx / dist) * 120 * dt;
      this.y += (dy / dist) * 120 * dt;
      this.swipeT -= dt;
      if (dist < 74 && this.swipeT <= 0) {
        this.swipeT = BEAR.swipeEvery;
        game.onBearSwipe(this);
      }
      if (dist > 380) this.state = 'stalk';
    }
  }

  takeHit(damage, swingId) {
    if (swingId === this.lastSwingHit) return false;
    this.lastSwingHit = swingId;
    this.hp -= damage;
    this.hurtT = 0.25;
    return true;
  }

  draw(ctx, sx, sy, t) {
    const f = this.face;
    const bob = Math.sin(this.walkT) * 2;
    const swipe = this.swipeT > BEAR.swipeEvery - 0.3 ? Math.sin((BEAR.swipeEvery - this.swipeT) / 0.3 * Math.PI) : 0;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(1.14, 1.14);
    ctx.translate(-sx, -sy);
    ctx.fillStyle = 'rgba(90,130,175,0.5)';
    ctx.beginPath();
    ctx.ellipse(sx + 6, sy + 34, 62, 13, 0, 0, 6.29);
    ctx.fill();

    // Legs.
    ctx.fillStyle = '#cfc8b8';
    const legSwing = Math.sin(this.walkT) * 8;
    for (const [lx, ph] of [[-34, 0], [30, 3.1]]) {
      ctx.beginPath();
      ctx.ellipse(sx + lx * f + legSwing * ph * 0.12, sy + 26, 11, 15, 0, 0, 6.29);
      ctx.fill();
    }
    // Body: big cream mass with shaded belly and a blue-grey outline so the
    // bear reads against snow at a glance.
    ctx.fillStyle = this.hurtT > 0 ? '#ffe3d9' : '#f4f1ea';
    ctx.strokeStyle = 'rgba(90,110,140,0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(sx, sy + bob * 0.4, 62, 36, 0, 0, 6.29);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9d2c2';
    ctx.beginPath();
    ctx.ellipse(sx - 6 * f, sy + 14 + bob * 0.4, 48, 20, 0, 0, 3.14);
    ctx.fill();
    // Shoulder hump.
    ctx.fillStyle = '#f8f5ee';
    ctx.beginPath();
    ctx.ellipse(sx + 26 * f, sy - 18 + bob * 0.4, 30, 20, 0, 0, 6.29);
    ctx.fill();
    ctx.stroke();

    // Head with snout, black nose and bared teeth when close.
    const hx = sx + 58 * f;
    const hy = sy - 14 + bob * 0.4;
    ctx.fillStyle = '#f4f1ea';
    ctx.beginPath();
    ctx.arc(hx, hy, 21, 0, 6.29);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx - 10 * f, hy - 16, 7, 0, 6.29);
    ctx.arc(hx + 8 * f, hy - 17, 7, 0, 6.29);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#efe9da';
    ctx.beginPath();
    ctx.ellipse(hx + 16 * f, hy + 6, 13, 9, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#1d232b';
    ctx.beginPath();
    ctx.ellipse(hx + 26 * f, hy + 3, 5, 4, 0, 0, 6.29);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx + 8 * f, hy - 6, 3, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(hx + 12 * f, hy + 12);
    ctx.lineTo(hx + 15 * f, hy + 19);
    ctx.lineTo(hx + 19 * f, hy + 12);
    ctx.closePath();
    ctx.fill();

    // Front paw swipe with claws.
    const pawX = sx + 44 * f + swipe * 18 * f;
    const pawY = sy + 20 - swipe * 16;
    ctx.fillStyle = '#efe9da';
    ctx.beginPath();
    ctx.ellipse(pawX, pawY, 14, 10, 0, 0, 6.29);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#2a323d';
    ctx.lineWidth = 2.4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(pawX + (10 + i * 3) * f, pawY + 6);
      ctx.lineTo(pawX + (17 + i * 3) * f, pawY + 12);
      ctx.stroke();
    }
    ctx.restore();

    // Health bar while fighting.
    if (this.hp < BEAR.health) {
      ctx.fillStyle = 'rgba(10,25,40,0.7)';
      ctx.fillRect(sx - 42, sy - 58, 84, 9);
      ctx.fillStyle = '#e23b4e';
      ctx.fillRect(sx - 40, sy - 56, 80 * Math.max(0, this.hp / BEAR.health), 5);
    }
    if (this.state === 'charge') {
      ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffdf6b';
      ctx.strokeStyle = 'rgba(10,25,40,0.8)';
      ctx.lineWidth = 4;
      ctx.strokeText('!', hx, hy - 34);
      ctx.fillText('!', hx, hy - 34);
    }
  }
}
