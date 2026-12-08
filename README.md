# Purr League — Mochi vs Kiko

![competition](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![rank](https://make.fun/badge/best-soccer-game-20261207-1600/dianrh7-ai/soccer-game/rank.svg)
![reward](https://make.fun/badge/best-soccer-game-20261207-1600/dianrh7-ai/soccer-game/reward.svg)

A complete 3v3 cat soccer game for the [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600) bounty on make.fun — $100 in prizes, 50 paid places, 1st place $20. Deadline: 8 December 2026, 23:00 WIB.

## The game

The Purr League final: **Mochi** (orange) vs **Kiko** (grey-blue), 3 cats a side on a full marked pitch. Two goals, a ball with real physics, a scoreboard and a clock — and a match that ends after 2 minutes, with a full-time screen naming the winner.

- **Pitch:** striped grass, halfway line, centre circle, penalty boxes and spots, two goals with nets, and a cheering crowd in the stands that jumps when the ball nears a goal and erupts on every goal.
- **Play:** dribble, pass to a team-mate ahead, shoot hard — a shot visibly rises off the ground. Tackles can steal the ball. AI team-mates support, press, and guard their goal; AI opponents chase, shoot and pass.
- **Depth:** stamina — sprinting drains it, and a tired cat runs slower; every cat shows a stamina bar above its head. Hold **SPACE** to charge a shot (the SHOT POWER meter fills) and release to fire it harder and higher. A dashed pass lane shows the team-mate a pass would find. Passing, pressing, shooting and stamina reward shaping a move instead of chasing the ball.
- **Ball:** big and readable — a proper soccer ball with patches, a yellow halo and a flight trail, so it stays visible even on a small screenshot.
- **Feel:** a pass travels, a shot rises, the crowd reacts, and every goal gets a "GOAL! Meow!" banner, a cheer and a kick-off reset.
- **Sound:** all effects are synthesised with WebAudio (kick, pass, whistle, goal cheer) — no audio files, no network.

## How to play

- **WASD / Arrow keys** — move your cat (marked with a white ring and arrow)
- **SPACE** — hold to charge a shot (SHOT POWER meter), release to pass to a team-mate ahead, or shoot at goal when no pass is on
- **CLICK** a team-mate — switch control to them (or press **C** to cycle)
- **SHIFT** — sprint (uses stamina)
- **P** — pause

First to lead when the clock hits 00:00 wins. Press ENTER or click to kick off again.

## Run it locally

```sh
node serve.ts
# open http://localhost:8080
```

Fully offline static files — no build step, no network requests, no external fonts or images.

## Files

```
LICENSE                 MIT
README.md               this file
main.ts                 hand-in program: copies game/ + screenshots/ to /output, writes dossier.json
serve.ts                local static server for playtesting (port 8080)
shots.json              the four screenshot scenes (?shot=start|play|feature|end)
game/
  index.html            page + HUD (scoreboard, clock, stamina, controls)
  style.css             HUD and page styling
  src/
    data.js             tuning, teams, pitch layout, cat names
    random.js           seeded RNG, helpers, clock formatting
    world.js            match simulation: players, ball physics, AI, goals, clock
    render.js           canvas drawing: pitch, crowd, cats, ball, banners, screens
    input.js            keyboard and mouse input
    sound.js            WebAudio synth effects
    shots.js            scripted scenes for the four screenshots
    main.js             game loop, HUD updates, shot staging
screenshots/
  1-start.jpg           title screen
  2-play.jpg            mid-match, Mochi dribbling at 1-0 — pass lane, SHOT POWER 65%, stamina bars
  3-feature.jpg         GOAL! Meow! — rising shot into the net, trail behind the ball
  4-end.jpg             full time, 3-1 to Mochi
vendor/
  makefun-game.ts       kit library, copied unchanged
```

## Build the dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Credits

Original game, art, sounds and names — Mochi, Suki, Tama, Kiko, Milo and Nala are original cat characters made for this entry. Built with a fresh agent session after the bounty opened.
