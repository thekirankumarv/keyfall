# Keyfall

**Type to survive.** A free 3D action typing game that runs in your browser. Soldiers advance through a neon city at night. Type the word above one to lock on and shoot, and take them down before they reach you.

**Play now: [keyfall-game.vercel.app](https://keyfall-game.vercel.app)**

![Keyfall gameplay](docs/screenshots/combat.jpg)

## How to play

1. Pick a tier and a weapon, then press **Deploy** (or Enter).
2. Type the first letter of any word to lock on to that soldier. The rest of the word fires your weapon.
3. A wrong key breaks your streak. Clear 8 soldiers to reach the next wave.
4. Losing all your lives ends the mission.

| Key | Action |
| --- | --- |
| Letters, Space, symbols | Lock on and shoot |
| Esc | Pause and resume; on the results screen, back to menu |
| Enter | Deploy or redeploy |
| ← → | Switch tier in the menu |

## Features

### Three difficulty tiers

![Main menu](docs/screenshots/menu.jpg)

| Tier | Words | Lives | Notes |
| --- | --- | --- | --- |
| Basic | Lowercase words and phrases with Space | 5 | Slow enemies, next-key hints |
| Intermediate | Capitals and phrases, case-sensitive | 3 | Faster waves |
| Pro | Capitals, symbols and numbers | 1 | No hints, one hit ends the run |

### Enemies that fight back

![Locking on](docs/screenshots/lock-on.jpg)

- **Blade**: runs at you with a knife and short words. Reaches you and you lose a life.
- **Gunner**: stops at range, lays down suppressing fire, then lands a hit when the aim bar on its label fills.
- **Heavy**: appears from wave 3 with long words and fires a rocket that costs two lives.

Labels never overlap; when soldiers bunch up, their words stack so every one stays readable. The label turns red when a soldier gets close.

### Weapons you unlock by playing well

| Weapon | Perk | Unlock |
| --- | --- | --- |
| K-7 Carbine | Reliable all-rounder, combo multiplier up to x10 | Start |
| Viper SMG | Rapid fire, combo multiplier up to x15 | Reach wave 3 |
| Breacher | Every hit shoves the enemy far back | 60 kills in total |
| Lancer Rail | +30% score on every kill | Type 40 WPM in a run |

![Results with an unlock](docs/screenshots/results.jpg)

### Built to train your typing

- Translucent on-screen keyboard showing live key presses, right and wrong keys, and the next key to press. It follows your layout (AZERTY, QWERTZ) in Chromium browsers.
- Hide or show the keyboard any time from the in-game HUD.
- Live WPM, accuracy, streak and score multiplier, plus your most-missed keys after each run.
- Caps Lock warning on case-sensitive tiers.
- Personal bests per tier.

### Feels like a game

![Pause menu](docs/screenshots/pause.jpg)

- First-person 3D city: rain, steam, flying cars, hover bikes, a train, neon signs and billboards.
- Synthesized sound for every shot, hit, lock-on and menu move, with calm ambient music that builds each wave.
- Full screen mode, pause on tab switch, and a slow-motion "mission failed" finish.

![Settings](docs/screenshots/settings.jpg)

Settings include separate volume sliders, keyboard and hint toggles, full screen on deploy, and a **High graphics** switch for slower machines.

### No account, no database

Progress, records, unlocks and settings are saved in your browser's local storage. Nothing is sent anywhere.

## Tech

- [Vite](https://vite.dev) + [React 19](https://react.dev) + TypeScript
- [three.js](https://threejs.org) for the 3D scene, with bloom post-processing
- Web Audio API for all sound (no audio files)
- [Vitest](https://vitest.dev) for game logic tests

```
src/
  game/          game rules: tiers, words, typing, scoring, weapons, enemies
    scene/       three.js: city, traffic, soldiers, guns, effects
  audio/         synthesized sound and music
  store/         local storage backed settings, records and profile
  ui/            React menus, HUD and on-screen keyboard
```

## Run locally

```bash
npm install
npm run dev
```

## Check

```bash
npm run typecheck
npm test
npm run build
```

## Deploy

`npm run build` produces a static site in `dist/`. On Vercel, import the repo with the Vite preset; no configuration is needed.

## Assets

`public/models/soldier.glb` is the sample soldier from the [three.js examples](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf), originally from Mixamo. It is planned to be replaced with a CC0 character.
