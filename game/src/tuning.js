// Shared tuning for NORTHLIGHT: world size, clock speed and survival rates.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1600 };
export const CAMP_CENTER = { x: 1180, y: 830 };
export const LAKE = { x: 1720, y: 1120, rx: 430, ry: 260 };

export const CLOCK = {
  secondsPerHour: 15, // one full day-night cycle lasts 6 minutes
  startHour: 8,
  nightStart: 18.5,
  nightEnd: 6,
};

export const SURVIVAL = {
  hungerDrain: 0.32, // per second
  sprintHungerBonus: 0.35,
  warmthNightDrain: 0.55,
  warmthBlizzardDrain: 1.15,
  warmthDayRegen: 1.6,
  fireWarmth: 7,
  iglooWarmth: 3.2,
  lanternWarmth: 1.1,
  starvingHealthDrain: 1.1,
  freezingHealthDrain: 1.4,
  restHeal: 0.9,
};

export const PLAYER = {
  speed: 215,
  sprintSpeed: 320,
  radius: 20,
  swingSeconds: 0.32,
  gatherCooldown: 0.42,
  spearDamage: 13,
  fistDamage: 4,
};

export const BEAR = {
  health: 65,
  stalkSpeed: 95,
  chargeSpeed: 235,
  swipeDamage: 13,
  wallDamage: 9,
  swipeEvery: 1.15,
  smellFishRange: 900,
};

export const FOX = {
  speed: 265,
  stealRange: 34,
  lanternFearRadius: 190,
};
