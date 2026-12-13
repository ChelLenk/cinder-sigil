# Cinder Sigil

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ChelLenk/cinder-sigil/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ChelLenk/cinder-sigil/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Beneath a drowned chapel hangs a bell that tolls for the living. You are the
Sigil-Bearer: climb fifteen floors of branching rooms, draft a deck card by
card, read every enemy's telegraphed intent, and spend your three energy
wisely — then silence **THE DROWNED BELL**. Built for the make.fun bounty
**[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)**.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser. No network, no build step,
no assets — every sprite is drawn in code and every sound is synthesised
live with WebAudio (a slow bell-and-drone loop under the climb).

## How to play

| Input | Action |
| --- | --- |
| Click a room | Travel the branching map (⚔ fight · ☠ elite · ◉ shop · ♨ rest · ? mystery · ◆ treasure · ♛ boss) |
| Click a card / 1–9 | Play it against the targeted enemy (click an enemy or Tab to retarget) |
| E | End turn — enemies then act on their shown intents |
| D | View your deck and relics |
| Q / click potion | Drink a potion (heal, energy, block, fire flask) |

Each combat you draw 5 cards with 3 energy. Block absorbs damage and resets
each turn; Vulnerable enemies take +50%, Weak enemies hit for 75%, Poison
ticks down at the end of the enemy turn. Win a fight to draft 1 of 3 cards
(and gold); elites also drop a relic. Rests heal 30% or upgrade a card,
shops sell cards/potions and card removal, mystery rooms gamble, confess
and offer cards to the fire. Death ends the run; the seed (daily by
default, `?seed=N` for a custom run) determines map, shuffles and rewards.

## Controls

Everything is playable with the mouse alone; the keyboard shortcuts below
mirror the same actions in combat, so either hand can drive the climb.

**Mouse**

- Click a glowing room on the map to travel there.
- Click a card in your hand to play it on the targeted enemy (the one with
  the ember ring under it); click another enemy to retarget first.
- Click **END TURN**, a potion icon in the top bar, or the deck counter
  (top bar) to end your turn, drink that potion, or inspect your deck.
- Click reward cards, shop stock, rest/event/treasure choices, and cards in
  the upgrade/remove picker to choose them.

**Keyboard**

| Key | Action |
| --- | --- |
| `1`–`9` | Play the hand card in that slot (slots are numbered under the cards) |
| `E` or `Space` | End turn |
| `Tab` | Cycle the targeted enemy |
| `Q` | Drink the first potion on your belt |
| `D` | Toggle the deck/relic overlay |
| `C` | Open the Codex (all cards, relics, enemies + strategy guide; ←/→ pages, Tab switches tab) |
| `Esc` (or any key) | Close the deck overlay |
| `Enter` / `Space` | Begin the climb from the title screen |

## What's inside

- **A 36-card pool in three interlocking archetypes** — Ember (Poison,
  Vulnerable, multi-hit), Aegis (Block that becomes damage, Retain, Thorns),
  Echo (draw, energy, hand-cycling) — every card upgradeable at a rest site,
  drafted 1-of-3 after each fight with rarity-weighted offers.
- **Readable enemy intents**: 12 regulars, 3 elites and a 210-HP boss, each
  with an intent cycle (attack / defend / buff / debuff / heal) telegraphed
  above its head, so every turn is a real decision.
- **A branching 15-floor map** (5 lanes, gaps, guaranteed shop + elite,
  rest before the boss) with shops, events, treasure and elites that drop
  from **12 relics** (Phoenix Feather revive, Bell Clapper free third card,
  Iron Anchor retained Block, …) plus a 3-slot potion belt.
- **Full run structure**: title → map → combat/reward/shop/rest/event →
  boss → victory/defeat summary, deterministic seeded RNG throughout, and
  screenshot scenes (`?shot=start|combat|map|boss&seed=7`, see `shots.json`)
  that stage real mid-run states. `screenshots/` holds four real renders
  showing the deck, hand, energy counter, enemy intents and room map.

## Files

- `game/index.html` — the page; `game/src/` — one job per file:
  `config.js` (tuning), `random.js` (seeded RNG), `cards.js` (38 cards,
  relics, potions), `enemies.js` (roster + intents), `world.js` (map +
  events), `combat.js` (turn engine), `render.js` (canvas UI),
  `audio.js` (synth music + SFX), `shots.js` (screenshot scenes),
  `main.js` (state + input).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun
  library (`vendor/makefun-game.ts`). Run it with
  `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
- `serve.ts` — a tiny local static server for development.
- `LICENSE` — MIT.

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
