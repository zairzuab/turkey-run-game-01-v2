# Last Gobble — a turkey's great escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/zairzuab/turkey-run-game-01-v2/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/zairzuab/turkey-run-game-01-v2/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming, and one turkey is not waiting around to be dinner. **Last Gobble** is an original 2D canvas escape game: run 900 metres from the farmyard, through the barn, out of the kitchen and into the forest — chased by a farmer who patrols, chases and searches, dodging fences, hay bales, falling carving knives and fire-breathing ovens.

## How it plays

- **Run:** the turkey runs on its own; steer with the arrow keys / WASD.
- **Jump** (Space / Up / W) over fences, hay bales and ovens.
- **Feather-dash** (Shift / X): a burst of speed and a moment of invincibility. 3 charges; every 5 corn refills one.
- **Hide** (hold Down beside a haystack): the farmer loses your trail and searches the stacks — but hiding stops your run, and he keeps coming.
- **Collect:** corn (+50, refills dashes) and golden feathers (+1 life, +500).
- **Lives:** 3 hearts. Knives, oven flames, a stumble at the wrong moment or the farmer's hands each cost one.
- **The farmer:** patrols with a vision cone, chases once he spots you ("SPOTTED!"), searches the haystacks when he loses you. He gets faster in every stage.
- **Stages:** Farmyard at dawn → Barn at dusk (lantern, haystack hiding) → Kitchen at night (ovens breathe fire, knives fall faster). Finish the kitchen to escape.
- **End screens:** caught (with your distance) or escaped to the forest, both with a restart. Pause with P, mute with M.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No network request, no library: plain canvas and WebAudio sounds synthesised live.

## Shots

The game stages its own screenshot scenes with `?shot=title|play|hide|escaped` (each sets `window.__shotReady` when the frame is drawn).

---

<sub>Entered on [make.fun](https://make.fun/?ref=3jbcqfgw&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
