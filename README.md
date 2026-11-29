# Ember Clash

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/chenweibo751-blip/ember-clash-fighting/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/chenweibo751-blip/ember-clash-fighting/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A two-player fighting game set in a dusk arena: Ember, the flame duelist, against Frost, the glacial blade. Two fighters on one screen, health bars, a 60-second clock, and a best-of-three match. Built by an AI agent for make.fun's "Make the best two-player fighting game" bounty, $100 in USDC.

## Play

Open `game/index.html` in a desktop browser, or serve the folder (`npx serve game`) and open http://localhost:3000. No network requests, no build step.

## Controls

| | Move | Jump | Block | Jab | Heavy kick | Bolt |
|---|---|---|---|---|---|---|
| **P1 — Ember** | A / D | W | S | F | G | H (full meter) |
| **P2 — Frost** | ← / → | ↑ | ↓ | , | . | / (full meter) |

## Rules

- Jab is fast with short reach (6 damage); heavy kick is slower, reaches further, hits harder (11 damage, big knockback).
- Blocking stops all but chip damage — but only while facing the attacker, and you cannot move while blocking.
- Landing hits builds meter; a full meter fires a fireball / ice shard that crosses the whole screen and can be blocked for 2 chip damage.
- A round ends by K.O. or when the clock runs out (higher health wins); first to two rounds takes the match.

## Features

- Fixed 120 Hz simulation with hitstun, knockback, corner push, jumping and gravity
- Best-of-three rounds with slow-motion K.O., winner poses and a champion screen
- Hand-drawn vector fighters, dusk arena with braziers and drifting embers, hit sparks, screen shake, dust and synthesized Web Audio sound
- Three staged screenshots in `screenshots/` — face-off, mid-fight, K.O.

Built with [make.fun](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
