[![best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) [![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zhukaichen007/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) [![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zhukaichen007/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

# Lanternfall — silence the Sunken Bell

An original roguelike deckbuilder. The bell-tower drowned a hundred years
ago, but the Sunken Bell still tolls at the bottom, and every toll pulls
the tide higher. You are the last lantern-keeper: descend fifteen floors
of branching rooms, build your deck from what the water gives up, and
silence it — or drown trying. Death ends the run; every descent is seeded
and different.

- **A full run:** a branching map of battles, elites, rests, shops,
  mysteries and treasure, ending at the Sunken Bell on floor 15. Choose
  your road — greedier routes pay in relics and gold, safer ones in HP.
- **32 playable cards (+ a curse), real plans:** Venom that ticks through Block and can be
  burst with the Widow's Needle, Exposed setups for Bellfall, Strength and
  Thorns builds, draw-and-energy engines, hand-size payoffs, and a Silt
  curse that clogs your hand. Every card upgrades at a rest site.
- **Enemies telegraph:** 12 drowned things — Ledger Crabs, Choir Jellies,
  the Widow of the Stair, a summoning Choirmaster, a telegraphed-CRUSH
  Ballast Brute — each showing its exact next move as an intent banner, so
  every turn is a planning problem.
- **Relics and potions:** 10 passive relics (an Everlit Wick, a Second
  Lantern, a Smuggler's Ledger…) and belt potions bend the rules of a run.
- **Feel:** fanned hand with hover lift, floating damage numbers, screen
  shake on hits, a synthesized WebAudio soundscape (bell tolls, paper,
  brass), and no image or audio files at all — every creature is a
  hand-drawn SVG silhouette, every sound a few oscillators.

## How to run it

Serve `game/` with any static HTTP server and open `game/index.html`
in desktop Chrome.

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

## Controls

| Input | Action |
| --- | --- |
| Click a glowing room | Travel there |
| Click a card | Play it (attacks ask for a target) |
| Click an enemy | Confirm it as the target |
| 1–9 | Play the card in that hand slot |
| Space / E | End turn |
| D | View your deck and relics |
| M | Mute |
| Esc | Close overlay / cancel targeting |
| R | Descend again after the run ends |

## Structure

`game/src/` splits one job per file: `cards.js` (the 33-card pool, relics,
potions), `enemies.js` (the drowned things and their move lists),
`combat.js` (turn engine: energy, piles, statuses, intents), `map.js`
(the branching descent), `render.js` (SVG art, card faces, badges),
`audio.js` (WebAudio synth), `rng.js` (seeded randomness), `main.js`
(run state and screens), `style.css` (the drowned-tower look).
