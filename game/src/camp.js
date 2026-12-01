// The camp: campfire, igloo, workbench, a ring of snow-wall slots, lantern
// posts and the signal beacon whose three parts are the rescue goal.
import { CAMP_CENTER } from './tuning.js';

const WALL_SLOTS = 14;
const WALL_RX = 305;
const WALL_RY = 208;
const GATE_SLOT = 3; // south-east opening, never buildable

export class Camp {
  constructor() {
    this.fire = { x: CAMP_CENTER.x, y: CAMP_CENTER.y, built: false };
    this.fireLit = false;
    this.igloo = null;
    this.workbench = null;
    this.beacon = { x: CAMP_CENTER.x - 235, y: CAMP_CENTER.y - 175, parts: 0, lit: false };
    this.lanternPosts = [];
    this.postSpots = [
      { x: CAMP_CENTER.x - 290, y: CAMP_CENTER.y - 120 },
      { x: CAMP_CENTER.x + 290, y: CAMP_CENTER.y - 120 },
      { x: CAMP_CENTER.x - 290, y: CAMP_CENTER.y + 140 },
      { x: CAMP_CENTER.x + 290, y: CAMP_CENTER.y + 140 },
    ];
    this.walls = [];
    for (let i = 0; i < WALL_SLOTS; i++) {
      const a = (i / WALL_SLOTS) * Math.PI * 2 - Math.PI / 2;
      this.walls.push({
        index: i,
        x: CAMP_CENTER.x + Math.cos(a) * WALL_RX,
        y: CAMP_CENTER.y + Math.sin(a) * WALL_RY,
        angle: a,
        built: false,
        hp: 40,
        gate: i === GATE_SLOT,
      });
    }
  }

  get wallsBuilt() {
    return this.walls.filter((w) => w.built).length;
  }

  nextWallSlot() {
    return this.walls.find((w) => !w.built && !w.gate) ?? null;
  }

  buildWall() {
    const slot = this.nextWallSlot();
    if (!slot) return null;
    slot.built = true;
    slot.hp = 40;
    return slot;
  }

  // The built wall segment standing between (x1,y1) and (x2,y2), if any.
  wallBlocking(x1, y1, x2, y2) {
    for (const w of this.walls) {
      if (!w.built) continue;
      if (segmentNearPoint(x1, y1, x2, y2, w.x, w.y, 40)) return w;
    }
    return null;
  }

  damageWall(wall, damage, game) {
    wall.hp -= damage;
    game.particles.burst(wall.x, wall.y - 10, '#eaf4fc', 7);
    game.sound.thud();
    if (wall.hp <= 0) {
      wall.built = false;
      wall.hp = 40;
      game.banner('The bear broke through the snow wall!');
      game.particles.popup(wall.x, wall.y - 40, 'Wall broken!', '#ff9d8a');
    }
  }

  // Solid structures block walking; walls block both survivor and bear.
  blocks(x, y, forBear = false) {
    if (this.igloo && Math.hypot(x - this.igloo.x, y - this.igloo.y) < 46) return true;
    if (this.workbench && Math.hypot(x - this.workbench.x, y - this.workbench.y) < 34) return true;
    if (Math.hypot(x - this.beacon.x, y - this.beacon.y) < 30) return true;
    if (this.fire.built && Math.hypot(x - this.fire.x, y - this.fire.y) < 26) return true;
    for (const w of this.walls) {
      if (w.built && Math.hypot(x - w.x, y - w.y) < (forBear ? 44 : 30)) return true;
    }
    return false;
  }

  draw(ctx, cam, t) {
    this.drawBeacon(ctx, cam, t);
    if (this.igloo) this.drawIgloo(ctx, this.igloo.x - cam.x, this.igloo.y - cam.y);
    if (this.workbench) this.drawWorkbench(ctx, this.workbench.x - cam.x, this.workbench.y - cam.y);
    for (const post of this.lanternPosts) this.drawLanternPost(ctx, post.x - cam.x, post.y - cam.y, t);
  }

  drawWalls(ctx, cam) {
    for (const w of this.walls) {
      if (!w.built) continue;
      const x = w.x - cam.x;
      const y = w.y - cam.y;
      if (x < -80 || x > 1360 || y < -80 || y > 800) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(w.angle + Math.PI / 2);
      ctx.fillStyle = 'rgba(90,130,175,0.5)';
      ctx.beginPath();
      ctx.ellipse(3, 10, 38, 8, 0, 0, 6.29);
      ctx.fill();
      // Two stacked snow-block courses in a brick pattern with a shaded
      // base and wooden end posts, so the wall reads as built snow blocks.
      ctx.fillStyle = '#e8f1fa';
      ctx.strokeStyle = '#7ea6cc';
      ctx.lineWidth = 3;
      ctx.fillRect(-38, -16, 76, 26);
      ctx.strokeRect(-38, -16, 76, 26);
      ctx.fillStyle = 'rgba(90,130,175,0.35)';
      ctx.fillRect(-38, 5, 76, 5);
      ctx.strokeStyle = '#a9c6e2';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-38, -3);
      ctx.lineTo(38, -3);
      ctx.stroke();
      ctx.lineWidth = 2;
      for (const bx of [-13, 12]) {
        ctx.beginPath();
        ctx.moveTo(bx, -16);
        ctx.lineTo(bx, -3);
        ctx.stroke();
      }
      for (const bx of [-25, 0, 25]) {
        ctx.beginPath();
        ctx.moveTo(bx, -3);
        ctx.lineTo(bx, 10);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-38, -21, 76, 6);
      ctx.fillStyle = '#7a5a3c';
      ctx.fillRect(-42, -22, 6, 34);
      ctx.fillRect(36, -22, 6, 34);
      if (w.hp < 26) {
        ctx.strokeStyle = '#7d93a9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-16, -18);
        ctx.lineTo(-6, -6);
        ctx.lineTo(-14, 4);
        ctx.moveTo(10, -16);
        ctx.lineTo(16, -4);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawFire(ctx, cam, t) {
    if (!this.fire.built) return;
    const x = this.fire.x - cam.x;
    const y = this.fire.y - cam.y;
    ctx.fillStyle = 'rgba(120,160,200,0.4)';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 30, 8, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#7d93a9';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 24, y + Math.sin(a) * 10 + 4, 6, 0, 6.29);
      ctx.fill();
    }
    ctx.strokeStyle = '#6b4a2e';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 14, y + 4);
    ctx.lineTo(x + 14, y - 2);
    ctx.moveTo(x - 12, y - 3);
    ctx.lineTo(x + 13, y + 5);
    ctx.stroke();
    if (!this.fireLit) return;
    const flick = Math.sin(t * 9) * 3 + Math.sin(t * 23) * 1.5;
    const flame = (w, h, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x - w, y + 2);
      ctx.quadraticCurveTo(x - w * 0.4, y - h * 0.5, x + flick * 0.4, y - h + flick);
      ctx.quadraticCurveTo(x + w * 0.4, y - h * 0.5, x + w, y + 2);
      ctx.closePath();
      ctx.fill();
    };
    flame(17, 42, '#f97316');
    flame(11, 30, '#fbbf24');
    flame(6, 18, '#fef3c7');
  }

  drawIgloo(ctx, x, y) {
    ctx.fillStyle = 'rgba(90,130,175,0.5)';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 26, 58, 12, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#eef6fd';
    ctx.strokeStyle = '#9db9d6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y + 22, 54, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Shaded right flank so the dome has volume against the snow.
    ctx.fillStyle = 'rgba(150,180,215,0.28)';
    ctx.beginPath();
    ctx.arc(x, y + 22, 54, -Math.PI / 2, 0);
    ctx.lineTo(x, y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a9c6e2';
    ctx.lineWidth = 2.5;
    for (const r of [54, 40, 26]) {
      ctx.beginPath();
      ctx.arc(x, y + 22, r, Math.PI, 0);
      ctx.stroke();
    }
    for (const a of [0.4, 0.9, 1.4, 1.9, 2.4, 2.8]) {
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a + Math.PI) * 26, y + 22 + Math.sin(a + Math.PI) * 26);
      ctx.lineTo(x + Math.cos(a + Math.PI) * 54, y + 22 + Math.sin(a + Math.PI) * 54);
      ctx.stroke();
    }
    // Entrance tunnel with warm light spilling out.
    ctx.fillStyle = '#e8f2fa';
    ctx.fillRect(x + 30, y + 8, 30, 20);
    ctx.fillStyle = '#3a2c1e';
    ctx.beginPath();
    ctx.arc(x + 52, y + 20, 9, Math.PI, 0);
    ctx.fillRect(x + 43, y + 20, 18, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,190,90,0.85)';
    ctx.beginPath();
    ctx.arc(x + 52, y + 21, 5, Math.PI, 0);
    ctx.fill();
    // Flag.
    ctx.strokeStyle = '#6b4a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 32);
    ctx.lineTo(x, y - 50);
    ctx.stroke();
    ctx.fillStyle = '#e23b4e';
    ctx.beginPath();
    ctx.moveTo(x, y - 50);
    ctx.lineTo(x + 16, y - 45);
    ctx.lineTo(x, y - 40);
    ctx.closePath();
    ctx.fill();
  }

  drawWorkbench(ctx, x, y) {
    ctx.fillStyle = 'rgba(120,160,200,0.4)';
    ctx.beginPath();
    ctx.ellipse(x, y + 16, 40, 9, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#8a6a44';
    ctx.fillRect(x - 36, y - 8, 72, 10);
    ctx.fillRect(x - 30, y + 2, 8, 14);
    ctx.fillRect(x + 22, y + 2, 8, 14);
    ctx.fillStyle = '#a87f52';
    ctx.fillRect(x - 36, y - 12, 72, 5);
    // Tools on top: saw and hammer silhouettes.
    ctx.fillStyle = '#dbe7f2';
    ctx.fillRect(x - 22, y - 16, 20, 4);
    ctx.fillStyle = '#6b4a2e';
    ctx.fillRect(x + 8, y - 15, 14, 4);
    ctx.fillStyle = '#7d93a9';
    ctx.fillRect(x + 18, y - 18, 8, 8);
  }

  drawLanternPost(ctx, x, y, t) {
    ctx.strokeStyle = '#5c4128';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y + 14);
    ctx.lineTo(x, y - 34);
    ctx.stroke();
    ctx.strokeStyle = '#3a2c1e';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x - 7, y - 46, 14, 17);
    const glow = ctx.createRadialGradient(x, y - 37, 1, x, y - 37, 18);
    glow.addColorStop(0, 'rgba(255,214,120,0.95)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 37, 18 + Math.sin(t * 7 + x) * 1.5, 0, 6.29);
    ctx.fill();
  }

  drawBeacon(ctx, cam, t) {
    const b = this.beacon;
    const x = b.x - cam.x;
    const y = b.y - cam.y;
    if (x < -120 || x > 1400 || y < -200 || y > 820) return;
    ctx.fillStyle = 'rgba(120,160,200,0.4)';
    ctx.beginPath();
    ctx.ellipse(x, y + 16, 36, 9, 0, 0, 6.29);
    ctx.fill();
    if (b.parts === 0) {
      // The marked build site.
      ctx.strokeStyle = 'rgba(20,120,160,0.65)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.ellipse(x, y + 6, 34, 13, 0, 0, 6.29);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0e7490';
      ctx.fillText('BEACON SITE', x, y - 12);
      return;
    }
    const height = 44 + b.parts * 26;
    ctx.strokeStyle = '#6b4a2e';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 22, y + 14);
    ctx.lineTo(x, y - height);
    ctx.moveTo(x + 22, y + 14);
    ctx.lineTo(x, y - height);
    ctx.moveTo(x, y + 14);
    ctx.lineTo(x, y - height);
    ctx.stroke();
    ctx.lineWidth = 3.5;
    for (let i = 1; i <= b.parts; i++) {
      const yy = y + 14 - (height * i) / (b.parts + 0.6);
      ctx.beginPath();
      ctx.moveTo(x - 16 + i * 2, yy);
      ctx.lineTo(x + 16 - i * 2, yy);
      ctx.stroke();
    }
    // Lamp box at the top; the beam itself is drawn over the sky band by
    // drawBeaconBeam so it is not clipped by the world viewport.
    ctx.fillStyle = '#3a2c1e';
    ctx.fillRect(x - 10, y - height - 16, 20, 18);
    if (b.lit) {
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(x, y - height - 7, 6.5, 0, 6.29);
      ctx.fill();
    } else {
      ctx.fillStyle = '#8fa6ba';
      ctx.fillRect(x - 6, y - height - 12, 12, 10);
    }
    ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0e7490';
    ctx.fillText(b.lit ? 'BEACON LIT!' : `BEACON ${b.parts}/3`, x, y + 34);
  }

  // Screen-space light beam from the lit beacon into the aurora sky.
  drawBeaconBeam(ctx, cam, t) {
    const b = this.beacon;
    if (!b.lit) return;
    const x = b.x - cam.x;
    const lampY = b.y - cam.y - (44 + b.parts * 26) - 14;
    if (x < -80 || x > 1360) return;
    const pulse = 0.75 + Math.sin(t * 3) * 0.25;
    const beam = ctx.createLinearGradient(x, lampY, x, lampY - 260);
    beam.addColorStop(0, `rgba(255,240,180,${0.6 * pulse})`);
    beam.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x - 8, lampY);
    ctx.lineTo(x + 8, lampY);
    ctx.lineTo(x + 38, lampY - 260);
    ctx.lineTo(x - 38, lampY - 260);
    ctx.closePath();
    ctx.fill();
    const halo = ctx.createRadialGradient(x, lampY, 0, x, lampY, 44);
    halo.addColorStop(0, `rgba(255,243,196,${0.75 * pulse})`);
    halo.addColorStop(1, 'rgba(255,243,196,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, lampY, 44, 0, 6.29);
    ctx.fill();
  }
}

function segmentNearPoint(x1, y1, x2, y2, px, py, radius) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy) < radius;
}
