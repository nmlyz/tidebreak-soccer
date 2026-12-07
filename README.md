[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/nmlyz/tidebreak-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/nmlyz/tidebreak-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Tidebreak Soccer

An eight-a-side soccer game that plays offline in a desktop browser. Tidebreak
(teal) face Emberfall (crimson) under the lights at Breakwater Arena: pass and
move, press as a team, charge rising shots, manage stamina, and play a full
match with a clock, half-time switch of ends, restarts and a full-time result.

## Play

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game itself is plain
static files under `game/` and needs no build step or network access.

## Controls

- WASD or arrow keys: move
- Shift: sprint (uses stamina)
- Space or mouse click: pass to the highlighted team-mate
- L: through ball
- Hold K: charge a shot, release to strike
- E: tackle / press
- Q: switch player
- Mouse: aim passes and shots
- P: pause, M: sound, R: restart
- On the title screen: 1 / 2 / 3 difficulty, T match length

## Features

- Two full teams with formations, support runs, pressing, tackles and fouls
- Goalkeepers who track the ball, dive, parry rebounds and distribute
- Ball height, spin, post and bar rebounds, corners, throw-ins and goal kicks
- Broadcast scoreboard, match clock, possession strip, stamina and radar
- Live commentary line, crowd that reacts to chances and goals
- Synthesised crowd, kicks, whistle and goal roar with no audio files
- Three difficulties and 2, 3 or 5 minute matches
