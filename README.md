# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Mochiku444/makefun-lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Mochiku444/makefun-lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A calm wind-down puzzle for desktop Chrome. One slow rotating puzzle: three concentric
rings painted as a night meadow, turned gently back into a single picture while the
scene gradually dims and the sound gradually quiets. When the picture is whole — or
when the evening has fully settled — the session closes on a short guided breathing
cue, then a quiet good night.

No score. No timer. No fail state. Nothing to win; just a slower few minutes.

## Play

Serve the `game/` folder with any static file server and open `index.html`
(for example `node serve.ts` from this repository, then open http://localhost:8080).

- Click **Begin** (or press Space) to start; sound begins with that gesture.
- Drag a ring with the mouse to turn it, slowly. Or select a ring with ↑ / ↓ and turn
  it with ← / →. The scroll wheel turns the selected ring a little at a time.
- A ring that comes home settles with a soft chime and a faint glow.
- **M** or the speaker button mutes the sound.

## How the evening settles

The dimming is the clock. Across roughly five minutes the light eases from soft
evening to night and the pad underneath the scene grows quieter in step; stars come
out as it darkens. Settling each ring home also lets the evening deepen a little, so
a finished picture and a finished evening arrive together. Either way the session
ends the same way: a few quiet seconds on the whole picture, then the breathing cue —
breathe in, hold, breathe out, three times — and a dark screen that simply says
good night.

## Hand-in

`node main.ts` copies `game/` and `screenshots/` to `/output` and writes the dossier
the judge reads. Everything the game loads is a file under `game/`; it makes no
network requests.
