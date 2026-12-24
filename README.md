<div align="center">

# NOSTOS: The Road to Ithaca

**A pixel-art soulslike boss rush. Five giants and gods stand between Odysseus and home.**

[![Deploy](https://github.com/nhhthong/odyssey/actions/workflows/pages.yml/badge.svg)](https://github.com/nhhthong/odyssey/actions/workflows/pages.yml)
![Phaser 4](https://img.shields.io/badge/Phaser-4-8a4fff)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)

### [▶ Play in your browser](https://nhhthong.github.io/odyssey/)

Desktop and mobile. No install, no account.

<img src="docs/screenshots/enyalios.webp" alt="The hero faces Enyalios, a giant Spartan, as a wall of spears falls" width="860">

</div>

## Features

- **Five boss fights** drawn from Greek, Egyptian and Norse myth, each with its own arena and music.
- **Four phases per boss.** Every boss opens with at least five skills. At 75%, 50% and 25% health it gains a new skill or upgrades an old one, and the game names what changed.
- **Readable, punishing combat.** Manage stamina, break poise, parry on time. A white flash can be blocked, parried or rolled; a red flash can only be dodged.
- **Boons.** Each victory offers a choice of one from three blessings that last for the rest of the run.
- **Everything is made by code.** Python scripts draw the sprites, layered parallax arenas, fire, water and lightning at 1280×720, and the browser synthesises music and sound effects.
- **Runs anywhere.** On a slow device the game lowers its rendering resolution instead of slowing the fight down.
- **Plays anywhere.** Keyboard and mouse, gamepad, or multi-touch in landscape and portrait.

| Phase changes | Boons |
|:---:|:---:|
| <img src="docs/screenshots/phase.webp" alt="Phase III banner naming a new and an upgraded skill"> | <img src="docs/screenshots/boon.webp" alt="Choosing one of three boons"> |

## Bosses

| | Boss | Opening skills | 75% | 50% | 25% |
|---|---|---|---|---|---|
| <img src="docs/screenshots/enyalios.webp" alt="Enyalios" width="260"> | **Enyalios**<br>The Spartan Colossus<br>Greece · The Hot Gates | Heartpiercer, Spear Cleave, Twin Slash, Shield Bash, Skyfall | Triple Thrust, *Heartpiercer: Fire Wave* | Spear Rain, *Spear Cleave: Earthquake* | *Skyfall: Double Drop*, Phalanx of Death |
| <img src="docs/screenshots/polyphemus.webp" alt="Polyphemus" width="260"> | **Polyphemus**<br>The One-Eyed<br>Greece · Cave of the Cyclops | Club Smash, Club Sweep, Ground Stomp, Boulder Throw, Raging Charge | *Boulder Throw: Barrage*, Shackle Lash | Triple Smash, *Raging Charge: Turnabout* | Cave-In, *Ground Stomp: Aftershock* |
| <img src="docs/screenshots/anubis.webp" alt="Anubis" width="260"> | **Anubis**<br>The Weigher of Souls<br>Egypt · Temple of Sand | Blade Flurry, Sand Dash, Vanish, Summon Souls, Sand Spikes | *Summon Souls: Five Shades*, Cross Slash | Judgement, *Double Vanish* | *Sand Dash: Triple Shadow*, Hounds of Duat |
| <img src="docs/screenshots/thor.webp" alt="Thor" width="260"> | **Thor**<br>The Thunderer<br>The North · Peaks of Jötunheim | Hammer Throw, Thunder Slam, Hammer Spin, Thunderfall, Call Lightning | *Hammer Throw: Lightning Rod*, Thunderclap | Lightning Storm, *Thunder Combo* | *Hammer Spin: Gale*, Ragnarök |
| <img src="docs/screenshots/poseidon.webp" alt="Poseidon" width="260"> | **Poseidon**<br>The Earth-Shaker<br>The Last Sea · Sunken Temple | Twin Trident, Tidal Sweep, Raging Wave, Waterspout, Sea Bubbles, Flood Rush | Nine Pillars, *Waterspout: Twins* | Maelstrom, *Wrath of the Sea* | *Raging Wave: Three Swells*, Trident Rain |

*Italics mark an upgrade that replaces an earlier skill.*

## Controls

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Move | `A` `D` | Drag on the left half |
| Spear combo | `J` or left click | Attack |
| Heavy attack | `K` or right click | Heavy |
| Dodge roll | `L` or `Shift` | Roll |
| Block, or parry with good timing | `I`, `S` or middle click | Shield |
| Jump | `W` or `Space` | Jump |
| Drink nectar | `E` | Flask |
| Pause | `Esc` or `P` | Pause |
| Mute | `M` | |

Standard gamepads also work.

<div align="center"><img src="docs/screenshots/mobile.webp" alt="Touch controls on a phone in landscape" width="720"></div>

## Getting started

Requires Node.js 24 (also tested on 22.24).

```bash
git clone https://github.com/nhhthong/odyssey.git
cd odyssey
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build one self-contained `dist/index.html` that opens straight from disk |
| `npm test` | Test the combat rules |
| `npm run balance` | Let bots of varying skill fight every boss and print win rates |
| `npm run art` | Redraw all sprites and arenas (Python 3 with NumPy, SciPy and Pillow) |

## Project structure

```
art/          Python scripts that draw every sprite and background
src/sim/      Combat rules in plain TypeScript, with no Phaser dependency
src/view/     Rendering, poses and synthesised audio
src/art/      Generated sprites, frame data and joint positions
src/input.ts  Keyboard, mouse and gamepad
src/touch.ts  Touch controls
tests/        Rule tests, bot player and balance report
```

The simulation runs in fixed 1/60-second steps and sends events to the view, so the same rules drive the game, the tests and the balance bots. Bosses and skills are data: to add or tune one, start in [`src/sim/bosses.ts`](src/sim/bosses.ts).

## Deployment

Every push to `main` runs the tests, builds the game and publishes it to GitHub Pages through [`pages.yml`](.github/workflows/pages.yml).

## Credits

Built with [Phaser](https://phaser.io), [Vite](https://vite.dev) and [TypeScript](https://www.typescriptlang.org). Typeface: [VT323](https://fonts.google.com/specimen/VT323) by Peter Hull, SIL Open Font License 1.1.
