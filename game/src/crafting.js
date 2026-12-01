// Crafting: ten recipes that turn gathered wood, stone, fish and berries
// into warmth, walls, a spear and the three beacon parts.
import { CAMP_CENTER } from './tuning.js';

export const RECIPES = [
  {
    key: '1', name: 'Campfire', cost: { wood: 3 },
    desc: 'Warmth, light and cooking',
    state: (g) => (g.camp.fire.built ? 'Built' : ''),
    build: (g) => { g.camp.fire.built = true; g.camp.fireLit = true; return 'Campfire built — stay warm!'; },
  },
  {
    key: '2', name: 'Lantern', cost: { wood: 2, stone: 1 },
    desc: 'Carry light; the fox keeps back (F)',
    state: (g) => (g.pack.hasLantern ? 'Owned' : ''),
    build: (g) => { g.pack.hasLantern = true; g.pack.lanternLit = true; return 'Lantern lit — press F to toggle'; },
  },
  {
    key: '3', name: 'Snow wall', cost: { wood: 2 },
    desc: 'Ring segment that blocks the bear',
    state: (g) => `${g.camp.wallsBuilt}/13 built`,
    build: (g) => {
      const slot = g.camp.buildWall();
      return slot ? `Snow wall built! ${g.camp.wallsBuilt}/13` : 'The wall ring is complete';
    },
  },
  {
    key: '4', name: 'Igloo', cost: { wood: 6, stone: 2 },
    desc: 'Rest inside: warmth and healing',
    state: (g) => (g.camp.igloo ? 'Built' : ''),
    build: (g) => { g.camp.igloo = { x: CAMP_CENTER.x - 175, y: CAMP_CENTER.y - 35 }; return 'Igloo built — rest inside to heal'; },
  },
  {
    key: '5', name: 'Workbench', cost: { wood: 4, stone: 2 },
    desc: 'Unlocks the spear and beacon parts',
    state: (g) => (g.camp.workbench ? 'Built' : ''),
    build: (g) => { g.camp.workbench = { x: CAMP_CENTER.x + 175, y: CAMP_CENTER.y + 55 }; return 'Workbench built — spear unlocked'; },
  },
  {
    key: '6', name: 'Spear', cost: { wood: 3, stone: 2 }, needs: 'workbench',
    desc: 'Fight the bear (Space / click)',
    state: (g) => (g.pack.hasSpear ? 'Owned' : ''),
    build: (g) => { g.pack.hasSpear = true; return 'Spear crafted — Space to swing'; },
  },
  {
    key: '7', name: 'Oiled parka', cost: { fish: 3, wood: 2 },
    desc: 'Warmth drains less than half as fast',
    state: (g) => (g.pack.hasCoat ? 'Owned' : ''),
    build: (g) => { g.pack.hasCoat = true; return 'Oiled parka on — the cold bites less'; },
  },
  {
    key: '8', name: 'Fish trap', cost: { wood: 4 },
    desc: 'Catches fish while you build',
    state: (g) => (g.pack.hasTrap ? 'Built' : ''),
    build: (g) => { g.pack.hasTrap = true; return 'Fish trap set at the ice holes'; },
  },
  {
    key: '9', name: 'Fish stew', cost: { fish: 2, berries: 2 }, needs: 'fire',
    desc: 'Cooked at the fire: +55 hunger, +18 health (Q)',
    state: (g) => (g.pack.stew > 0 ? `x${g.pack.stew}` : ''),
    build: (g) => { g.pack.stew += 1; return 'Fish stew cooked — press Q to eat'; },
  },
  {
    key: '0', name: 'Beacon part', cost: { wood: 6, stone: 4 }, needs: 'workbench',
    desc: 'Build 3, then light the beacon to be rescued',
    state: (g) => `${g.camp.beacon.parts}/3`,
    build: (g) => {
      if (g.camp.beacon.parts >= 3) return 'The beacon is complete — light it with E';
      g.camp.beacon.parts += 1;
      return g.camp.beacon.parts >= 3
        ? 'Beacon complete! Light it at the site (E, 2 wood)'
        : `Beacon part built: ${g.camp.beacon.parts}/3`;
    },
  },
];

export function costLabel(cost) {
  const parts = [];
  if (cost.wood) parts.push(`${cost.wood} wood`);
  if (cost.stone) parts.push(`${cost.stone} stone`);
  if (cost.fish) parts.push(`${cost.fish} fish`);
  if (cost.berries) parts.push(`${cost.berries} berries`);
  return parts.join(' + ');
}

export function canCraft(game, recipe) {
  if (recipe.needs === 'workbench' && !game.camp.workbench) return 'needs workbench';
  if (recipe.needs === 'fire' && !game.camp.fireLit) return 'needs lit fire';
  for (const [item, amount] of Object.entries(recipe.cost)) {
    if ((game.pack[item] ?? 0) < amount) return 'not enough';
  }
  return '';
}

export function craftByIndex(game, index) {
  const recipe = RECIPES[index];
  if (!recipe) return;
  const blocked = canCraft(game, recipe);
  if (blocked) {
    game.banner(`${recipe.name}: ${blocked === 'not enough' ? `needs ${costLabel(recipe.cost)}` : blocked}.`);
    game.sound.denied();
    return;
  }
  const doneStates = ['Built', 'Owned'];
  if (doneStates.includes(recipe.state(game)) && recipe.name !== 'Snow wall') {
    game.banner(`${recipe.name} is already ${recipe.state(game).toLowerCase()}.`);
    return;
  }
  for (const [item, amount] of Object.entries(recipe.cost)) game.pack[item] -= amount;
  const message = recipe.build(game);
  game.banner(message);
  game.sound.craft();
  game.particles.burst(game.survivor.x, game.survivor.y - 20, '#ffd678', 10);
}
