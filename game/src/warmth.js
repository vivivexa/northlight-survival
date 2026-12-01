// Warmth model: the arctic meter beside health and hunger. Night and
// blizzard drain it; fire, igloo, lantern and a crafted coat answer back.
import { SURVIVAL } from './tuning.js';

export function warmthDeltaPerSecond(game) {
  const { cycle, weather, survivor, camp, pack } = game;
  let delta = 0;
  if (weather.kind === 'blizzard') delta -= SURVIVAL.warmthBlizzardDrain;
  else if (cycle.isNight) delta -= SURVIVAL.warmthNightDrain;
  else if (cycle.phase === 'Dusk' || cycle.phase === 'Dawn') delta -= 0.18;
  else delta += SURVIVAL.warmthDayRegen;

  if (pack.hasCoat && delta < 0) delta *= 0.45;

  if (camp.fireLit && dist(survivor, camp.fire) < 190) delta += SURVIVAL.fireWarmth;
  if (camp.igloo && dist(survivor, camp.igloo) < 120) delta += SURVIVAL.iglooWarmth;
  if (pack.lanternLit) delta += SURVIVAL.lanternWarmth;
  for (const post of camp.lanternPosts) {
    if (dist(survivor, post) < 150) delta += 1.4;
  }
  return delta;
}

export function applySurvivalMeters(game, dt, sprinting) {
  const s = game.survivor;
  s.warmth = clamp(s.warmth + warmthDeltaPerSecond(game) * dt, 0, 100);
  const hungerDrain = SURVIVAL.hungerDrain + (sprinting ? SURVIVAL.sprintHungerBonus : 0);
  s.hunger = clamp(s.hunger - hungerDrain * dt, 0, 100);

  if (s.hunger <= 0) s.health -= SURVIVAL.starvingHealthDrain * dt;
  if (s.warmth <= 0) s.health -= SURVIVAL.freezingHealthDrain * dt;
  const resting = game.camp.fireLit && dist(s, game.camp.fire) < 190;
  if (resting && s.warmth > 55 && s.hunger > 45) {
    s.health = clamp(s.health + SURVIVAL.restHeal * dt, 0, 100);
  }
  s.health = clamp(s.health, 0, 100);
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
