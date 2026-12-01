// Gathering: chop snow pines, mine rocks, pick frost berries and collect
// driftwood. Each swing chips the node; the last one pays out with a popup.
import { LAKE } from './tuning.js';

export function nearestGatherable(game) {
  const s = game.survivor;
  const t = game.terrain;
  let best = null;
  const consider = (kind, obj, x, y, range, label) => {
    const d = Math.hypot(x - s.x, y - s.y);
    if (d < range && (!best || d < best.d)) best = { kind, obj, x, y, d, label };
  };
  for (const tree of t.trees) if (!tree.stump) consider('tree', tree, tree.x, tree.y, 86, 'E — Chop pine');
  for (const rock of t.rocks) if (!rock.mined) consider('rock', rock, rock.x, rock.y, 80, 'E — Mine stone');
  for (const bush of t.bushes) if (bush.berries > 0) consider('bush', bush, bush.x, bush.y, 70, 'E — Pick berries');
  for (const log of t.driftwood) if (!log.taken) consider('driftwood', log, log.x, log.y, 64, 'E — Take driftwood');
  for (const hole of t.holes) consider('hole', hole, hole.x, hole.y, 78, 'E — Fish the ice hole');
  if (game.camp.beacon.parts >= 3 && !game.camp.beacon.lit) {
    consider('beacon', game.camp.beacon, game.camp.beacon.x, game.camp.beacon.y, 90, 'E — Light the beacon (2 wood)');
  }
  if (game.camp.fire.built && !game.camp.fireLit) {
    consider('fire', game.camp.fire, game.camp.fire.x, game.camp.fire.y, 80, 'E — Relight fire (1 wood)');
  }
  return best;
}

export function doGather(game, target) {
  const s = game.survivor;
  const pack = game.pack;
  s.faceAngle = Math.atan2(target.y - s.y, target.x - s.x);
  s.startSwing();
  game.sound.swing();

  if (target.kind === 'tree') {
    target.obj.hp -= 1;
    game.particles.burst(target.x, target.y - 30, '#c9a06a', 7);
    game.sound.chop();
    if (target.obj.hp <= 0) {
      target.obj.stump = true;
      pack.wood += 3;
      game.particles.popup(target.x, target.y - 60, '+3 Wood', '#ffd9a0');
      game.particles.burst(target.x, target.y - 20, '#ffffff', 12);
      game.sound.pickup();
    }
  } else if (target.kind === 'rock') {
    target.obj.hp -= 1;
    game.particles.burst(target.x, target.y - 14, '#aebfd2', 6);
    game.sound.chop();
    if (target.obj.hp <= 0) {
      target.obj.mined = true;
      pack.stone += 2;
      game.particles.popup(target.x, target.y - 44, '+2 Stone', '#dbe7f2');
      game.sound.pickup();
    }
  } else if (target.kind === 'bush') {
    const got = target.obj.berries;
    target.obj.berries = 0;
    target.obj.regrow = 55;
    pack.berries += got;
    game.particles.popup(target.x, target.y - 36, `+${got} Berries`, '#ff9db0');
    game.sound.pickup();
  } else if (target.kind === 'driftwood') {
    target.obj.taken = true;
    pack.wood += 2;
    game.particles.popup(target.x, target.y - 30, '+2 Wood', '#ffd9a0');
    game.sound.pickup();
  } else if (target.kind === 'hole') {
    game.fishing.cast(target.obj, game);
  } else if (target.kind === 'beacon') {
    if (pack.wood >= 2) {
      pack.wood -= 2;
      game.camp.beacon.lit = true;
      game.onBeaconLit();
    } else {
      game.banner('The beacon needs 2 wood for fuel.');
    }
  } else if (target.kind === 'fire') {
    if (pack.wood >= 1) {
      pack.wood -= 1;
      game.camp.fireLit = true;
      game.particles.popup(target.x, target.y - 40, 'Fire relit', '#ffd678');
      game.sound.craft();
    } else {
      game.banner('You need 1 wood to relight the fire.');
    }
  }
}

export function onIceLake(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx;
  const dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy < 1;
}
