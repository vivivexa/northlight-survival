// The survivor: a big readable parka figure with a fur hood, teal scarf,
// spear and lantern. Movement, swing animation and drawing live here.
import { PLAYER, WORLD } from './tuning.js';

export class Survivor {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.health = 100;
    this.hunger = 82;
    this.warmth = 88;
    this.faceAngle = 0; // radians, 0 = east
    this.walkT = 0;
    this.moving = false;
    this.swingT = 0;
    this.swingId = 0;
    this.hurtT = 0;
    this.breathT = 0;
    this.knockX = 0;
    this.knockY = 0;
  }

  update(dt, input, blocked) {
    let mx = 0;
    let my = 0;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    if (input.up) my -= 1;
    if (input.down) my += 1;
    const len = Math.hypot(mx, my) || 1;
    const speed = input.sprint ? PLAYER.sprintSpeed : PLAYER.speed;
    this.moving = mx !== 0 || my !== 0;
    if (this.moving) {
      const nx = this.x + (mx / len) * speed * dt + this.knockX * dt;
      const ny = this.y + (my / len) * speed * dt + this.knockY * dt;
      if (!blocked(nx, this.y)) this.x = nx;
      if (!blocked(this.x, ny)) this.y = ny;
      this.walkT += dt * (input.sprint ? 11 : 8);
      if (!input.aiming) this.faceAngle = Math.atan2(my, mx);
    } else {
      this.x += this.knockX * dt;
      this.y += this.knockY * dt;
    }
    this.knockX *= Math.pow(0.0015, dt);
    this.knockY *= Math.pow(0.0015, dt);
    this.x = Math.max(40, Math.min(WORLD.width - 40, this.x));
    this.y = Math.max(210, Math.min(WORLD.height - 40, this.y));
    if (this.swingT > 0) this.swingT -= dt;
    if (this.hurtT > 0) this.hurtT -= dt;
    this.breathT -= dt;
  }

  startSwing() {
    this.swingT = PLAYER.swingSeconds;
    this.swingId += 1;
  }

  get swingProgress() {
    return this.swingT > 0 ? 1 - this.swingT / PLAYER.swingSeconds : 0;
  }

  draw(ctx, sx, sy, t, pack) {
    const bob = this.moving ? Math.sin(this.walkT) * 2.4 : Math.sin(t * 1.6) * 0.8;
    const legSwing = this.moving ? Math.sin(this.walkT) * 7 : 0;
    ctx.fillStyle = 'rgba(120,160,200,0.4)';
    ctx.beginPath();
    ctx.ellipse(sx + 4, sy + 24, 22, 7, 0, 0, 6.29);
    ctx.fill();

    // Boots and legs.
    ctx.strokeStyle = '#3b2d22';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 7, sy + 8);
    ctx.lineTo(sx - 7 + legSwing * 0.4, sy + 22);
    ctx.moveTo(sx + 7, sy + 8);
    ctx.lineTo(sx + 7 - legSwing * 0.4, sy + 22);
    ctx.stroke();

    // Parka body (orange reads instantly against snow).
    const bodyY = sy - 6 + bob;
    ctx.fillStyle = this.hurtT > 0 ? '#ff7a5c' : '#e85d26';
    ctx.beginPath();
    ctx.ellipse(sx, bodyY, 19, 22, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#c94a1c';
    ctx.beginPath();
    ctx.ellipse(sx, bodyY + 12, 17, 9, 0, 0, 3.14);
    ctx.fill();
    ctx.strokeStyle = '#8a3a14';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - 15, bodyY + 6);
    ctx.lineTo(sx + 15, bodyY + 6);
    ctx.stroke();

    // Fur hood and face.
    ctx.fillStyle = '#f3e5cf';
    ctx.beginPath();
    ctx.arc(sx, bodyY - 24, 15, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#f2c49b';
    ctx.beginPath();
    ctx.arc(sx, bodyY - 23, 9.5, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#26303a';
    ctx.beginPath();
    ctx.arc(sx - 3.4, bodyY - 24, 1.6, 0, 6.29);
    ctx.arc(sx + 3.4, bodyY - 24, 1.6, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = '#26303a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(sx, bodyY - 19.5, 3.4, 0.25, 2.9);
    ctx.stroke();

    // Teal scarf, fluttering.
    const flutter = Math.sin(t * 5) * 3;
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(sx - 10, bodyY - 12);
    ctx.quadraticCurveTo(sx - 22, bodyY - 6 + flutter, sx - 26, bodyY + 4 + flutter);
    ctx.stroke();
    ctx.fillStyle = '#0f9488';
    ctx.fillRect(sx - 11, bodyY - 15, 22, 6);

    // Spear arm: swings in an arc toward the aim direction.
    const aim = this.faceAngle;
    const swing = this.swingT > 0 ? Math.sin(this.swingProgress * Math.PI) : 0;
    const armAngle = aim - 0.5 + swing * 1.15;
    const handX = sx + Math.cos(armAngle) * 20;
    const handY = bodyY + 2 + Math.sin(armAngle) * 14;
    ctx.strokeStyle = '#e85d26';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(sx + 8, bodyY);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    if (pack.hasSpear) {
      const tipX = handX + Math.cos(armAngle) * 44;
      const tipY = handY + Math.sin(armAngle) * 44;
      ctx.strokeStyle = '#8a6a44';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(handX - Math.cos(armAngle) * 10, handY - Math.sin(armAngle) * 10);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      ctx.fillStyle = '#dbe7f2';
      ctx.beginPath();
      ctx.moveTo(tipX + Math.cos(armAngle) * 11, tipY + Math.sin(armAngle) * 11);
      ctx.lineTo(tipX + Math.cos(armAngle + 2.5) * 6, tipY + Math.sin(armAngle + 2.5) * 6);
      ctx.lineTo(tipX + Math.cos(armAngle - 2.5) * 6, tipY + Math.sin(armAngle - 2.5) * 6);
      ctx.closePath();
      ctx.fill();
      if (swing > 0.25) {
        ctx.strokeStyle = `rgba(255,255,255,${0.5 * swing})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sx, bodyY, 52, aim - 0.9, aim - 0.9 + swing * 1.5);
        ctx.stroke();
      }
    }

    // Lantern in the off hand.
    if (pack.lanternLit) {
      const lx = sx - 20;
      const ly = bodyY + 10 + Math.sin(t * 2.2) * 1.5;
      ctx.strokeStyle = '#4a3826';
      ctx.lineWidth = 3;
      ctx.strokeRect(lx - 6, ly - 8, 12, 16);
      const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 16);
      glow.addColorStop(0, 'rgba(255,214,120,0.95)');
      glow.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 16, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = '#ffd678';
      ctx.beginPath();
      ctx.arc(lx, ly, 4, 0, 6.29);
      ctx.fill();
    }
  }
}
