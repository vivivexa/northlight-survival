# NORTHLIGHT — Survive the Aurora Nights

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/vivivexa/northlight-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/vivivexa/northlight-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An arctic survival game for the [make.fun](https://make.fun/bounty/best-survival-game-20261130-2200) best-survival-game bounty. You are alone on a snowfield under the aurora: chop snow pines, mine stone, fish through the ice, and build an igloo, snow walls and a signal beacon before the polar bear, the food-stealing fox and the blizzard finish you. Warmth is a third meter beside health and hunger — burn wood to stay warm, or save it for the beacon.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

- **WASD / arrows** move, **Shift** sprint, **mouse** aims the spear, **click / Space** swings it
- **E** gather (chop, mine, pick, fish), **C** craft panel (keys 1–0 or click), **Q** eat, **F** lantern
- Survive the nights, craft 3 beacon parts, light the beacon to be rescued.

Static files only: `game/index.html` plus ES modules under `game/src/`, no build step, no network.
