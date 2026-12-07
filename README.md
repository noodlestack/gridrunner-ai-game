# GridRunner: Autonomous Precinct — Ultimate AI Game Hackathon

A brand-new, free-to-play HTML5 Canvas 2D top-down stealth courier game built for the **Ultimate AI Game Hackathon** (Starfield Labs). Zero third-party copyrighted assets.

## Gameplay
- Drive through an autonomous urban grid using **WASD / Arrow Keys** and **Space** to boost.
- Reach green drop-off beacons to complete contracts while breaking line-of-sight from **3 autonomous patrol AI units** (`Unit-Alpha`, `Unit-Bravo`, `Unit-Gamma`) running finite-state **Patrol -> Chase -> Search Last Known Position** logic with raycast building occlusion.
- Each completed delivery escalates patrol sensor range and contract payouts.

## AI Tools & Models Used
- **Antigravity (Gemini 4 Neon):** Architecture design, finite-state patrol/occlusion engine implementation, unit testing, and documentation.
- **In-Game AI:** Autonomous multi-agent patrol FSM with building-occluded raycasting and dynamic contract director.

## Run Locally & Test
```bash
node --test game.test.mjs
npx serve .
```
