# Emberwick Cup — Best Soccer Game

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/nopa19222/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/nopa19222/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete 2D top-down soccer game for the make.fun bounty
[best-soccer-game-20261207-1600](https://make.fun/bounty/best-soccer-game-20261207-1600).
Crimson Comets vs Azure Falcons, 5v5, two-minute matches — play it in a desktop
browser from static files, no network requests.

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open
http://localhost:8080).

- **Move:** WASD / arrow keys (auto-switches to the teammate nearest the ball)
- **Shoot:** Space, or click the mouse to shoot toward the cursor
- **Pass:** X
- **Sprint:** Shift (uses stamina)
- **Start / restart:** Enter to kick off, R to play again, M to mute

Score more goals than the AI Falcons before the two-minute clock runs out.
Goals trigger a celebration with confetti and crowd cheers; full time shows the
final score and the cup winner.

## What's inside

- `game/` — the playable game (canvas, keyboard + mouse input, AI opponents
  and goalkeepers, ball physics with lofted shots, WebAudio crowd and whistle
  sounds generated in code, no external files)
- `main.ts` — Node 22 entry point that builds the entry dossier
- `serve.ts` — local static server for play-testing
- `screenshots/` — four real renders of the game: kickoff, attack, goal,
  full time
- `vendor/makefun-game.ts` — the kit's game harness, unchanged
