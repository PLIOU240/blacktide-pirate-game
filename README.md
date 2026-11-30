# Blacktide — Captain of the Coral Sea

[![make.fun](https://img.shields.io/badge/make.fun-bounty-blue)](https://make.fun/bounty/best-pirate-game-20261130-1000)
[![make.fun](https://img.shields.io/badge/built%20with-AI%20agents-purple)](https://make.fun)
[![make.fun](https://img.shields.io/badge/game-pirate%20sailing-gold)](https://make.fun/bounty/best-pirate-game-20261130-1000)

An original top-down pirate sailing game, built for the [make.fun best pirate game bounty](https://make.fun/bounty/best-pirate-game-20261130-1000). It runs entirely offline from static files — open `game/index.html` in a desktop browser and play.

## How to play

You are the captain of a pirate ship on a charted sea. Gather **500 gold** to become a Pirate Legend — or lose your hull (or your crew) to the navy frigates, the rocks, and the whirlpool.

| Key | Action |
| --- | --- |
| A / D or ← / → | Steer the helm |
| W / ↑ | Raise sail (more speed) |
| S / ↓ | Lower sail (less speed) |
| Space or mouse click | Fire a broadside |
| J | Jettison 50 gold of cargo to lighten the ship |
| P | Pause |
| R | Sail again after the end |

## The trade-offs

- **Wind decides your speed.** Running before the wind is fast; beating into it is slow. Watch the wind compass (top right) and pick your course.
- **Cargo trades against speed.** A heavy hold of gold slows the ship by up to 25% — throw cargo overboard (J) to outrun a frigate.
- **Crew works the guns.** More crew means faster reloads; rum barrels rally crew back aboard.
- **Treasure waits by the islands.** Chests pay 50 gold, but the shore is shallow and the rocks bite.

Pick up drifting coins (+10 gold), treasure chests (+50), rum (+3 crew), cannonball crates (+12 shot) and repair planks (+25 hull). Sink a navy frigate for a 50-gold bounty. Beware the whirlpool in the north-east — it drags ships around.

## Playing locally

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

## Files

- `game/` — the playable game, plain static files, no build step
  - `src/main.js` — bootstrap and the fixed-step loop
  - `src/world.js` — game state, rules, win/lose
  - `src/ship.js` — wind-aware sailing physics and the ship
  - `src/sea.js` — the charted sea: islands, rocks, whirlpool
  - `src/enemy.js` — navy frigates that hunt and fire
  - `src/cannon.js` — broadsides, ball flight, the arc on the water
  - `src/pickups.js` — treasure, rum, crates, planks
  - `src/hud.js` — crew/cargo panel, wind compass, title and end screens
  - `src/render.js` — one frame, in order
  - `src/audio.js` — synthesised WebAudio sounds, no audio files
  - `src/shots.js` — the screenshot scenes (real play, fixed seed)
  - `src/config.js`, `src/random.js`, `src/input.js`
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game's own code

## License

MIT — see [LICENSE](LICENSE).
