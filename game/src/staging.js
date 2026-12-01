// Deterministic screenshot staging: each ?shot= scene sets the clock,
// weather, camp, creatures and HUD text so the four screenshots show the
// complete survival game at its best.
import { CAMP_CENTER } from './tuning.js';
import { PolarBear } from './polar-bear.js';
import { ArcticFox } from './fox-thief.js';

function buildCamp(game, walls) {
  game.camp.fire.built = true;
  game.camp.fireLit = true;
  game.camp.igloo = { x: CAMP_CENTER.x - 175, y: CAMP_CENTER.y - 35 };
  game.camp.workbench = { x: CAMP_CENTER.x + 175, y: CAMP_CENTER.y + 55 };
  for (let i = 0; i < walls; i++) game.camp.buildWall();
  game.camp.lanternPosts.push(game.camp.postSpots[0], game.camp.postSpots[1]);
}

function stockPack(game, pack) {
  Object.assign(game.pack, {
    wood: 9, stone: 5, berries: 4, fish: 3, stew: 1,
    hasSpear: true, hasLantern: true, lanternLit: true,
    hasCoat: false, hasTrap: true,
  }, pack);
}

function footprintTrail(game, fromX, fromY, toX, toY) {
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    game.particles.addPrint(
      fromX + (toX - fromX) * t + Math.sin(t * 9) * 6,
      fromY + (toY - fromY) * t,
      Math.atan2(toY - fromY, toX - fromX),
    );
  }
}

export function applyShot(game, name) {
  game.staged = true;
  game.mode = 'play';
  const s = game.survivor;

  if (name === 'aurora-bear') {
    game.cycle.day = 3;
    game.cycle.hour = 18.9;
    game.weather.kind = 'clear';
    buildCamp(game, 13);
    game.camp.beacon.parts = 2;
    stockPack(game, {});
    s.x = CAMP_CENTER.x + 50;
    s.y = CAMP_CENTER.y + 62;
    s.health = 86; s.hunger = 62; s.warmth = 54;
    s.faceAngle = -0.12;
    s.swingT = 0.16;
    const bear = new PolarBear(s.x + 275, s.y - 42);
    bear.state = 'charge';
    bear.chargeT = 0.4;
    bear.face = -1;
    game.bears.push(bear);
    game.fox = new ArcticFox(s.x - 300, s.y + 150);
    game.fox.state = 'lurk';
    footprintTrail(game, s.x + 390, s.y + 170, s.x + 10, s.y + 30);
    game.particles.popup(s.x + 46, s.y - 96, '+2 Fish', '#ffdf6b');
    game.banner('A polar bear smells your fish!');
    game.promptText = 'Space — swing the spear!';
    game.camera = { x: 660, y: 448 };
    return;
  } else if (name === 'day-fishing') {
    game.cycle.day = 2;
    game.cycle.hour = 10.2;
    game.weather.kind = 'clear';
    buildCamp(game, 8);
    game.camp.beacon.parts = 1;
    stockPack(game, { wood: 6, stone: 3, berries: 5, fish: 2, stew: 0, lanternLit: false });
    const hole = game.terrain.holes[1];
    s.x = hole.x - 52;
    s.y = hole.y - 34;
    s.health = 100; s.hunger = 74; s.warmth = 92;
    s.faceAngle = Math.atan2(hole.y - s.y, hole.x - s.x);
    game.fishing.state = 'bite';
    game.fishing.hole = hole;
    game.fishing.timer = 0.7;
    game.fox = new ArcticFox(hole.x - 270, hole.y - 150);
    game.fox.state = 'lurk';
    footprintTrail(game, hole.x - 330, hole.y - 190, s.x, s.y + 10);
    game.particles.popup(hole.x + 30, hole.y - 46, '+1 Fish', '#ffdf6b');
    game.banner('Day 2 — fish while the ice holds');
    game.promptText = 'E — strike! The fish is biting';
  } else if (name === 'craft-igloo') {
    game.cycle.day = 3;
    game.cycle.hour = 14.5;
    game.weather.kind = 'clear';
    buildCamp(game, 11);
    game.camp.beacon.parts = 2;
    stockPack(game, { wood: 12, stone: 7, berries: 6, fish: 4, hasCoat: true, lanternLit: false });
    s.x = CAMP_CENTER.x + 60;
    s.y = CAMP_CENTER.y + 95;
    s.health = 100; s.hunger = 71; s.warmth = 88;
    s.faceAngle = -0.4;
    game.craftOpen = true;
    game.particles.popup(game.camp.igloo.x, game.camp.igloo.y - 70, 'Igloo built! Rest to heal', '#a8dcff');
    game.banner('Workbench unlocked the beacon');
    game.promptText = 'Press 0 — build a beacon part';
    game.camera = { x: 600, y: 418 };
    return;
  } else if (name === 'blizzard-beacon') {
    game.cycle.day = 4;
    game.cycle.hour = 21.3;
    game.weather.kind = 'blizzard';
    game.weather.wind = 1;
    buildCamp(game, 13);
    game.camp.beacon.parts = 3;
    game.camp.beacon.lit = true;
    stockPack(game, { wood: 4, stone: 2, berries: 1, fish: 1, stew: 0, hasCoat: true });
    s.x = CAMP_CENTER.x + 20;
    s.y = CAMP_CENTER.y + 122;
    s.health = 68; s.hunger = 44; s.warmth = 24;
    s.faceAngle = 0.35;
    const wall = game.camp.walls[4];
    wall.hp = 17;
    const bear = new PolarBear(wall.x + 58, wall.y + 6);
    bear.state = 'wall';
    bear.targetWall = wall;
    bear.swipeT = 1.0;
    bear.hp = 41;
    bear.face = -1;
    game.bears.push(bear);
    game.fox = new ArcticFox(s.x - 330, s.y - 120);
    game.fox.state = 'flee';
    game.particles.popup(wall.x, wall.y - 52, 'Wall cracking!', '#ff9d8a');
    game.banner('Blizzard! The bear is breaking the wall!');
    game.promptText = 'Hold the wall — spear ready (Space)';
    game.camera = { x: 640, y: 448 };
    return;
  }

  game.snapCamera();
}
