# Shadow Protocol — Forest Stealth Game

A top-down 2D forest stealth infiltration game built with **HTML5 Canvas**, **CSS3**, **Vanilla ES Modules**, and **Web Audio API**.

## Features
- **5 Playable Levels:**
  1. **Forest Training** (`01:30`) — Introductory mission teaching movement, hiding, and avoiding guards.
  2. **River Crossing** (`02:00`) — Rivers, wooden bridges, locked gate, and switch puzzle.
  3. **Lost Treasure** (`02:30`) — Dual-switch vault puzzle, 3 hidden treasures, and objective-based extraction.
  4. **Locked Outpost** (`02:40`) — Outpost key, locked door, gate switch, and 4 patrolling guards.
  5. **Final Stealth Mission** (`03:00`) — Multi-river finale with key, door, 2 switches, vault gate, 2 treasures, Forest Relic, and 5 guards.
- **Intelligent Guard AI:** Patrol routes, raycast line-of-sight vision cones, bush/tree hiding protection, acoustic decoy/sprint investigation, suspicion meter, and chase/search states.
- **Player Animations & Stealth:** Articulated human ranger with Idle, Walk, Run, Crouch, and Hide animations plus 3 lives with respawn invulnerability.
- **Gadgets & Power-Ups:** Invisibility Cloak (`1`), Speed Boost with silent sprint (`2`), and Guard Detection Radar (`3`).
- **Progression & Economy:**
  - Persistent `localStorage` save system (`shadowProtocolSave_v1`) covering coins, unlocked/completed levels, claimed rewards, daily reward streak, owned/equipped cosmetics, and settings.
  - **7-Day Daily Rewards Calendar** with a Special Day 7 Reward (`500 Coins + Royal Shadow Outfit`).
  - **Character Shop** with purchasable Outfits, Hairstyles, and Accessories rendered live on the player.
  - **Player Dashboard** showing level progress, coins, unlocks, daily rewards, and equipped gear.
- **Responsive Design & Mobile Touch Controls:** Fluid canvas scaling with on-screen D-pad and action buttons for laptops, tablets, and mobile phones.
- **Audio & Effects:** Synthesized Web Audio SFX (footsteps, coins, pickups, decoys, alerts, victory, game over) and lightweight particle effects.

## Controls
| Action | Keyboard | Mobile / Touch |
| :--- | :--- | :--- |
| Move | `WASD` / `Arrow Keys` | D-Pad (`▲ ◀ ▼ ▶`) |
| Sprint | `Shift` | `Sprint` |
| Crouch / Hide | `C` / `Ctrl` | `Crouch` |
| Throw Decoy | `E` | `Decoy` |
| Invisibility Cloak | `1` | `Cloak [1]` |
| Speed Boost | `2` | `Boost [2]` |
| Guard Radar | `3` | `Radar [3]` |
| Pause / Resume | `P` / `Esc` | `Pause (P)` |
| Restart Level | `R` | `Restart (R)` |

## Project Structure
```text
guard pattern/
├── index.html
├── README.md
├── .gitignore
├── css/
│   └── style.css
├── js/
│   ├── audio.js       # Web Audio API sound effects
│   ├── config.js      # Constants, speeds, vision cones, palette
│   ├── guard.js       # Guard AI state machine & LOS raycasting
│   ├── main.js        # Game loop, UI, menus, shop, daily rewards
│   ├── map.js         # 5 level maps, collision, rivers, bridges, puzzles
│   ├── player.js      # Player movement, animations, hiding, gadgets, lives
│   ├── renderer.js    # 2D canvas rendering & cosmetics
│   └── storage.js     # Unified localStorage save/load/migration
└── assets/
    ├── audio/
    └── images/
```

## How to Run Locally
Because the project uses ES modules (`<script type="module">`), serve it with any local static server:

```bash
# Python
python -m http.server 8000

# or Node.js
npx serve .
```

Then open `http://localhost:8000` in your browser.
