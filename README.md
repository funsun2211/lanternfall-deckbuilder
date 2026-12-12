[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/funsun2211/lanternfall-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/funsun2211/lanternfall-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# Lanternfall

**Lanternfall** is a browser roguelike deckbuilder where you play as the keeper of a storm-swept lighthouse. Ascend nine branching floors—fighting sea wraiths and drowned bells, trading at the Smuggler's Hold, resting at the Keeper's Hearth, and navigating lighthouse events—before facing the two-phase **Drowned Sovereign** at the Storm Crown.

## Mechanics & Content

- **32 distinct cards** across Attack, Skill, and Power tiers (all upgradable to `+` versions), built around **Luminance** light-stacking, **Oiled + Burning** flame amplification, **Block**, **Dimmed**, **Exposed**, **Focus**, **Prism**, and **Extinguish** (exhaust).
- **12 relics** found in elite drops, events, and shops.
- **10 enemy types**: 6 regular storm foes, 2 elite encounters (*The Reef Warden*, *Sunken Bell-Mother* with *Chime Wisp*), and the two-phase boss (*The Drowned Sovereign*).
- **5 narrative events**, card rewards (pick 1 of 3 or skip), shop with card purge, rest site (heal or upgrade), procedural WebAudio SFX, and pure inline CSS/SVG visuals with zero external assets or network requests.

## How to Play

Serve the static files locally with Node 22 (no build step required):

```bash
node serve.ts
```

Open `http://localhost:8080` in a desktop browser.

- **Mouse**: Click untargeted cards to play them; click a targeted Attack then click an enemy to strike; click pile badges to inspect Draw, Discard, or Extinguished cards.
- **Keyboard shortcuts**: `1`–`9` select/play hand cards, `E` or `Space` ends the turn, `D` / `X` inspect Draw / Discard piles, `M` toggles audio mute, and `Esc` cancels targeting or closes modals.

## Repository Layout

- `game/` — offline static game (`index.html`, `styles.css`, and ES modules under `game/src/`)
- `screenshots/` — rendered JPEG screenshots (`1-battle.jpg` cover, `2-map.jpg`, `3-reward.jpg`, `4-boss.jpg`)
- `shots.json` — deterministic `?shot=<state>&seed=1` screenshot specs
- `serve.ts` — local static HTTP server for `game/`
- `main.ts` — competition packager copying `game/` + `screenshots/` and generating `dossier.json` via `vendor/makefun-game.ts`
- `LICENSE` — MIT License

## License

MIT — see [LICENSE](LICENSE).
