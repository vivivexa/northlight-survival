// NORTHLIGHT main loop: input, the night director, camera that leans toward
// danger, and rendering — backdrop, snowfield, creatures, light, HUD.
import { VIEW, WORLD, CAMP_CENTER, PLAYER } from './tuning.js';
import { makeRng } from './seeded-rng.js';
import { DayCycle } from './daycycle.js';
import { Weather } from './blizzard.js';
import { SnowTerrain } from './snow-terrain.js';
import { drawBackdrop } from './aurora-sky.js';
import { Particles } from './footprints.js';
import { Survivor } from './survivor.js';
import { PolarBear } from './polar-bear.js';
import { ArcticFox } from './fox-thief.js';
import { Camp } from './camp.js';
import { Fishing } from './ice-lake.js';
import { nearestGatherable, doGather } from './gathering.js';
import { craftByIndex } from './crafting.js';
import { applySurvivalMeters } from './warmth.js';
import { drawLighting } from './lantern-light.js';
import { drawHud, drawTitle, drawEnd, craftRowIndexAt } from './hud-frost.js';
import { SoundKit } from './sound-wind.js';
import { applyShot } from './staging.js';

const params = new URLSearchParams(location.search);
const seed = params.get('seed') ?? 'northlight';
const shotName = params.get('shot');

class Game {
  constructor() {
    this.rng = makeRng(seed);
    this.cycle = new DayCycle();
    this.weather = new Weather(this.rng);
    this.terrain = new SnowTerrain(this.rng);
    this.particles = new Particles(this.rng);
    this.survivor = new Survivor(CAMP_CENTER.x, CAMP_CENTER.y + 40);
    this.camp = new Camp();
    this.fishing = new Fishing(this.rng);
    this.sound = new SoundKit();
    this.pack = {
      wood: 0, stone: 0, berries: 1, fish: 0, stew: 0,
      hasSpear: false, hasLantern: false, lanternLit: false,
      hasCoat: false, hasTrap: false,
    };
    this.bears = [];
    this.fox = null;
    this.mode = 'title'; // title | play | dead | win
    this.time = 0;
    this.camera = { x: 0, y: 0 };
    this.craftOpen = false;
    this.promptText = '';
    this.bannerText = '';
    this.bannerT = 0;
    this.gatherCooldown = 0;
    this.nightSpawnedDay = 0;
    this.secondBearDay = 0;
    this.foxSpawnedDay = 0;
    this.prevPhase = this.cycle.phase;
    this.winT = -1;
    this.staged = false;
    this.stats = { bearsRepelled: 0, fishCaught: 0 };
    this.input = { left: false, right: false, up: false, down: false, sprint: false, aiming: false };
    this.mouse = { x: VIEW.width / 2, y: VIEW.height / 2 };
    this.snapCamera();
    if (shotName) applyShot(this, shotName);
  }

  banner(text) {
    this.bannerText = text;
    this.bannerT = 3.8;
  }

  snapCamera() {
    const target = this.cameraTarget();
    this.camera.x = target.x;
    this.camera.y = target.y;
  }

  cameraTarget() {
    const s = this.survivor;
    let tx = s.x - VIEW.width / 2;
    let ty = s.y - VIEW.height / 2;
    // Lean toward the nearest bear so danger is visible before it arrives.
    let nearest = null;
    let nd = Infinity;
    for (const bear of this.bears) {
      const d = Math.hypot(bear.x - s.x, bear.y - s.y);
      if (d < nd) { nd = d; nearest = bear; }
    }
    if (nearest && nd < 560) {
      tx += (nearest.x - s.x) * 0.14;
      ty += (nearest.y - s.y) * 0.14;
    }
    return {
      x: Math.max(0, Math.min(WORLD.width - VIEW.width, tx)),
      y: Math.max(0, Math.min(WORLD.height - VIEW.height, ty)),
    };
  }

  blocked(x, y) {
    if (this.camp.blocks(x, y)) return true;
    for (const tree of this.terrain.trees) {
      if (!tree.stump && Math.hypot(x - tree.x, y - tree.y) < 15) return true;
    }
    for (const rock of this.terrain.rocks) {
      if (!rock.mined && Math.hypot(x - rock.x, y - rock.y) < 17) return true;
    }
    return false;
  }

  start() {
    if (this.mode !== 'title') return;
    this.mode = 'play';
    this.sound.start();
    this.banner('Day 1 — gather wood and stone before dark (E)');
  }

  attack() {
    if (this.mode !== 'play') return;
    const s = this.survivor;
    s.startSwing();
    this.sound.swing();
    const damage = this.pack.hasSpear ? PLAYER.spearDamage : PLAYER.fistDamage;
    for (const bear of this.bears) {
      const d = Math.hypot(bear.x - s.x, bear.y - s.y);
      if (d > 108) continue;
      const angle = Math.atan2(bear.y - s.y, bear.x - s.x);
      let diff = Math.abs(angle - s.faceAngle) % (Math.PI * 2);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < 1.15 && bear.takeHit(damage, s.swingId)) {
        this.particles.burst(bear.x, bear.y - 20, '#ffd9d9', 9);
        this.sound.thud();
        this.sound.growl();
        if (bear.hp <= 12) {
          this.stats.bearsRepelled += 1;
          this.banner('The bear backs off into the snow!');
        }
      }
    }
  }

  interact() {
    if (this.mode !== 'play' || this.gatherCooldown > 0) return;
    if (this.fishing.state !== 'idle') {
      this.fishing.strike(this);
      this.gatherCooldown = 0.3;
      return;
    }
    const target = nearestGatherable(this);
    if (target) {
      doGather(this, target);
      this.gatherCooldown = PLAYER.gatherCooldown;
    }
  }

  eat() {
    if (this.mode !== 'play') return;
    const s = this.survivor;
    if (this.pack.stew > 0) {
      this.pack.stew -= 1;
      s.hunger = Math.min(100, s.hunger + 55);
      s.health = Math.min(100, s.health + 18);
      this.particles.popup(s.x, s.y - 46, 'Stew: +55 hunger', '#ffd678');
      this.sound.pickup();
    } else if (this.pack.fish > 0) {
      this.pack.fish -= 1;
      s.hunger = Math.min(100, s.hunger + 16);
      if (this.rng() < 0.25) {
        s.health = Math.max(1, s.health - 6);
        this.banner('Raw fish turns your stomach — cook a stew next time.');
      } else {
        this.particles.popup(s.x, s.y - 46, '+16 hunger', '#a8dcff');
      }
      this.sound.pickup();
    } else if (this.pack.berries > 0) {
      this.pack.berries -= 1;
      s.hunger = Math.min(100, s.hunger + 8);
      this.particles.popup(s.x, s.y - 46, '+8 hunger', '#ff9db0');
      this.sound.pickup();
    } else {
      this.banner('Nothing to eat — fish, pick berries, or cook a stew.');
      this.sound.denied();
    }
  }

  onBearCharge() {
    this.sound.growl();
    this.banner('The bear charges — dodge or swing!');
  }

  onBearSwipe(bear) {
    const s = this.survivor;
    s.health = Math.max(0, s.health - 13);
    s.hurtT = 0.3;
    const d = Math.hypot(s.x - bear.x, s.y - bear.y) || 1;
    s.knockX = ((s.x - bear.x) / d) * 260;
    s.knockY = ((s.y - bear.y) / d) * 260;
    this.particles.burst(s.x, s.y - 16, '#ff9d8a', 8);
    this.sound.hurt();
    this.banner('The bear swipes you!');
  }

  onFoxSteal(fox) {
    if (this.pack.fish > 0) {
      this.pack.fish -= 1;
      fox.carrying = 'fish';
      this.banner('The fox stole a fish!');
    } else if (this.pack.berries > 0) {
      this.pack.berries -= 1;
      fox.carrying = 'berries';
      this.banner('The fox stole your berries!');
    }
    this.sound.steal();
  }

  onBeaconLit() {
    this.banner('✦ The beacon blazes into the aurora sky!');
    this.sound.win();
    this.winT = 2.6;
  }

  spawnBear() {
    const s = this.survivor;
    const angle = this.rng() * Math.PI * 2;
    const x = Math.max(60, Math.min(WORLD.width - 60, s.x + Math.cos(angle) * 720));
    const y = Math.max(230, Math.min(WORLD.height - 60, s.y + Math.sin(angle) * 520));
    this.bears.push(new PolarBear(x, y));
  }

  nightDirector() {
    if (this.cycle.isNight && this.nightSpawnedDay !== this.cycle.day) {
      this.nightSpawnedDay = this.cycle.day;
      this.spawnBear();
      this.banner('Night falls — something big is out there…');
      this.sound.growl();
    }
    if (this.cycle.day >= 3 && this.cycle.isNight && this.cycle.hour > 22 && this.secondBearDay !== this.cycle.day) {
      this.secondBearDay = this.cycle.day;
      this.spawnBear();
    }
    if (!this.fox && this.foxSpawnedDay !== this.cycle.day && this.cycle.hour > 9) {
      this.foxSpawnedDay = this.cycle.day;
      this.fox = new ArcticFox(this.survivor.x - 480, this.survivor.y - 260);
    }
    if (this.cycle.phase === 'Day' && this.prevPhase !== 'Day') {
      this.bears = this.bears.filter((b) => b.state === 'flee');
      if (this.camp.fireLit) {
        this.camp.fireLit = false;
        this.banner('The fire died at dawn — relight it with E (1 wood).');
      }
      this.banner(`Day ${this.cycle.day} — the aurora fades, work begins`);
    }
    this.prevPhase = this.cycle.phase;
  }

  update(dt) {
    this.time += dt;
    if (this.bannerT > 0 && !this.staged) this.bannerT -= dt;
    if (this.mode !== 'play') return;
    if (this.gatherCooldown > 0) this.gatherCooldown -= dt;

    if (this.staged) {
      // Screenshot scenes: animate in place, keep the composition frozen.
      for (const bear of this.bears) {
        bear.walkT += dt * 6;
        bear.swipeT -= dt;
        if (bear.swipeT < 0) bear.swipeT = 1.15;
      }
      if (shotName === 'aurora-bear') this.survivor.swingT = 0.16; // freeze mid-swing for the cover
      else if (this.survivor.swingT > 0) this.survivor.swingT -= dt;
      this.particles.update(dt, false, this.survivor, this.weather, true);
      this.sound.setWind(this.weather.wind);
      return;
    }

    this.cycle.advance(dt);
    this.weather.update(dt, this.cycle);
    this.sound.setWind(this.weather.wind);
    this.nightDirector();

    const s = this.survivor;
    if (this.input.aiming) {
      s.faceAngle = Math.atan2(this.mouse.y + this.camera.y - s.y, this.mouse.x + this.camera.x - s.x);
    }
    s.update(dt, this.input, (x, y) => this.blocked(x, y));
    if (s.breathT <= 0 && (this.cycle.isNight || s.warmth < 70)) {
      this.particles.breath(s.x + Math.cos(s.faceAngle) * 14, s.y - 26);
      s.breathT = 2.4;
    }
    applySurvivalMeters(this, dt, this.input.sprint && s.moving);

    for (const bear of this.bears) bear.update(dt, this);
    this.bears = this.bears.filter((b) => !(b.state === 'flee' && Math.hypot(b.x - s.x, b.y - s.y) > 980));
    if (this.fox) {
      this.fox.update(dt, this);
      if (this.fox.state === 'flee' && Math.hypot(this.fox.x - s.x, this.fox.y - s.y) > 1100) this.fox = null;
    }
    this.fishing.update(dt, this);
    this.terrain.update(dt);
    this.particles.update(dt, s.moving, s, this.weather);

    const target = this.cameraTarget();
    const k = 1 - Math.pow(0.002, dt);
    this.camera.x += (target.x - this.camera.x) * k;
    this.camera.y += (target.y - this.camera.y) * k;

    // Context prompt.
    if (this.fishing.state === 'bite') this.promptText = 'E — strike! The fish is biting';
    else if (this.fishing.state === 'waiting') this.promptText = 'Wait for the splash…';
    else if (this.craftOpen) this.promptText = 'Press 1–0 to craft · C to close';
    else {
      const near = nearestGatherable(this);
      this.promptText = near ? near.label : (this.camp.beacon.parts < 3 ? 'C — craft · gather wood & stone' : 'Light the beacon at the site (E)');
    }

    if (this.winT > 0) {
      this.winT -= dt;
      if (this.winT <= 0) this.mode = 'win';
    }
    if (s.health <= 0) {
      this.mode = 'dead';
      this.sound.lose();
    }
  }

  draw(ctx) {
    if (this.mode === 'title') {
      drawTitle(ctx, this.time);
      this.particles.drawSnow(ctx, { snowRate: 0.35, kind: 'snow', wind: 0.1, gust: 0.5 });
      return;
    }
    drawBackdrop(ctx, this.cycle, this.weather, this.camera.x, this.time);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 92, VIEW.width, VIEW.height - 92);
    ctx.clip();
    this.terrain.drawGround(ctx, this.camera);
    this.terrain.drawLakeShine(ctx, this.camera, this.time, this.weather.auroraStrength(this.cycle));
    this.particles.drawWorld(ctx, this.camera);
    this.camp.drawWalls(ctx, this.camera);
    this.camp.draw(ctx, this.camera, this.time);
    this.camp.drawFire(ctx, this.camera, this.time);
    this.drawEntities(ctx);
    this.fishing.drawRod(ctx, this, this.camera);
    drawLighting(ctx, this);
    this.particles.drawPopups(ctx, this.camera);
    ctx.restore();
    this.camp.drawBeaconBeam(ctx, this.camera, this.time);
    this.particles.drawSnow(ctx, this.weather);
    drawHud(ctx, this);
    if (this.mode === 'dead' || this.mode === 'win') drawEnd(ctx, this);
  }

  drawEntities(ctx) {
    const cam = this.camera;
    const t = this.time;
    const items = [];
    const visible = (x, y, pad = 90) => x - cam.x > -pad && x - cam.x < VIEW.width + pad && y - cam.y > -pad && y - cam.y < VIEW.height + pad;
    for (const tree of this.terrain.trees) if (visible(tree.x, tree.y)) items.push({ y: tree.y, draw: () => this.terrain.drawTree(ctx, tree, tree.x - cam.x, tree.y - cam.y, t) });
    for (const rock of this.terrain.rocks) if (visible(rock.x, rock.y)) items.push({ y: rock.y, draw: () => this.terrain.drawRock(ctx, rock, rock.x - cam.x, rock.y - cam.y) });
    for (const bush of this.terrain.bushes) if (visible(bush.x, bush.y)) items.push({ y: bush.y, draw: () => this.terrain.drawBush(ctx, bush, bush.x - cam.x, bush.y - cam.y) });
    for (const log of this.terrain.driftwood) if (visible(log.x, log.y)) items.push({ y: log.y, draw: () => this.terrain.drawDriftwood(ctx, log, log.x - cam.x, log.y - cam.y) });
    if (this.fox) items.push({ y: this.fox.y, draw: () => this.fox.draw(ctx, this.fox.x - cam.x, this.fox.y - cam.y, t) });
    for (const bear of this.bears) items.push({ y: bear.y, draw: () => bear.draw(ctx, bear.x - cam.x, bear.y - cam.y, t) });
    items.push({ y: this.survivor.y, draw: () => this.survivor.draw(ctx, this.survivor.x - cam.x, this.survivor.y - cam.y, t, this.pack) });
    items.sort((a, b) => a.y - b.y);
    for (const item of items) item.draw();
  }
}

const game = new Game();
window.__northlight = game;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const pos = canvasPos(event);
  game.mouse.x = pos.x;
  game.mouse.y = pos.y;
  game.input.aiming = true;
});
canvas.addEventListener('mousedown', (event) => {
  game.sound.start();
  if (game.mode === 'title') {
    game.start();
    return;
  }
  if (game.mode !== 'play') return;
  const pos = canvasPos(event);
  if (game.craftOpen) {
    const row = craftRowIndexAt(pos.x, pos.y);
    if (row >= 0) {
      craftByIndex(game, row);
      return;
    }
  }
  game.attack();
});

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};
window.addEventListener('keydown', (event) => {
  game.sound.start();
  if (game.mode === 'title' && (event.code === 'Enter' || event.code === 'Space')) {
    game.start();
    event.preventDefault();
    return;
  }
  if ((game.mode === 'dead' || game.mode === 'win') && event.code === 'KeyR') {
    location.reload();
    return;
  }
  if (KEYMAP[event.code]) game.input[KEYMAP[event.code]] = true;
  if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') game.input.sprint = true;
  if (event.code === 'Space') { game.attack(); event.preventDefault(); }
  if (event.code === 'KeyE') game.interact();
  if (event.code === 'KeyQ') game.eat();
  if (event.code === 'KeyC') game.craftOpen = !game.craftOpen;
  if (event.code === 'KeyF' && game.pack.hasLantern) {
    game.pack.lanternLit = !game.pack.lanternLit;
    game.sound.craft();
  }
  if (game.craftOpen && /^Digit\d$/.test(event.code)) {
    const digit = Number(event.code.slice(5));
    craftByIndex(game, digit === 0 ? 9 : digit - 1);
  }
});
window.addEventListener('keyup', (event) => {
  if (KEYMAP[event.code]) game.input[KEYMAP[event.code]] = false;
  if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') game.input.sprint = false;
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  game.draw(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
