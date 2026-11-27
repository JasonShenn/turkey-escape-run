# Gobble Dash — A Turkey Escape Game

A turkey escapes becoming Thanksgiving dinner. The night before the feast, Gobble the
turkey slips out of the coop and runs for the woods — through the farmyard, the garden,
and the kitchen back door — while the farmer gives chase, the oven breathes heat, and
carving knives rain from above.

Run, jump, slide, and hide. Sprint on a stamina bar, snack on corn to recover, duck
into haystacks and barrels to break the farmer's line of sight, and hold your breath
while he searches. Three zones grow harder as you go: the farmyard (patrolling farmer),
the garden (fences and sprinklers), the kitchen (oven heat and falling cleavers).

An original entry for the make.fun bounty `turkey-run-game-01` — "Make the best turkey
escape game". Desktop browser, keyboard and mouse, pure static files, no network
requests, all art and sound drawn and synthesized in code.

## How to play

| Key | Action |
| --- | --- |
| `←` / `→` or `A` / `D` | Run left / right (the turkey runs right; left slows him) |
| `Space` / `↑` / `W` | Jump (hold for a higher hop) |
| `↓` / `S` | Slide — or hide, when standing by a haystack or barrel |
| `Shift` | Sprint (drains stamina) |
| `P` | Pause |
| `M` | Mute |
| `Enter` | Start / restart |
| Mouse | Click the on-screen buttons on the title and end screens |

- Grab corn to restore stamina and score.
- When the farmer spots you, the screen edges flash red and his chase begins — break
  line of sight behind a haystack or barrel to make him search, then slip away.
- Hiding costs breath: stay hidden too long and Gobble gasps, giving himself away.
- Reach the woods at 1200 m to escape. Lose all three hearts and you are caught.

## Run it locally

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`).

## License

MIT — see `LICENSE`.
