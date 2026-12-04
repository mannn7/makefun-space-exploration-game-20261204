# KEPLER-442b: fuel the ark in 7 days — 9 planets, 12 discoveries, 1 tank of fuel

![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)
![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/mannn7/makefun-space-exploration-game-20261204/rank.svg)
![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/mannn7/makefun-space-exploration-game-20261204/reward.svg)

[Play the bounty on make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete 2D space exploration game, played offline in a desktop browser.
You fly the survey skiff **KESTREL** across the named star system **KEPLER-442b**
and have **7 days** to fill the ark's tanks. Every route is a bet: thrust burns
the one tank of fuel you have, and every scan costs fuel too — but water ice
refines back into fuel, and helium-3 fills the ark fastest.

## How to play

- **Fly:** WASD / arrow keys to thrust (with real drift), or click anywhere on
  the map to set a course. `SPACE` brakes.
- **Scan:** fly inside a planet's scan ring and hold `E` (or click the planet)
  to channel a scan. Each scan opens a big discovery card and writes a numbered
  entry to the discovery log (`LOG #01/12` … `LOG #12/12`).
- **Win:** reach **100% ark fuel** before DAY 7 ends. Run dry or run out of
  days with the tanks short and the ark is stranded.
- **Restart:** `R` at any time. `M` mutes the synth blips.

## The system — 9 planets, 3 deep-space sites, 12 discoveries

| World | Resource | Ark fuel |
|---|---|---|
| VESK | Water ice 40t | +12% |
| TALLO | Iron ore 55t | +8% |
| MERIDIAN DEEP | Helium-3 30t | +14% |
| KESTREL-3 | Artefact | +10% |
| ORRIN | Water ice 35t | +12% |
| HALCYON | Helium-3 28t | +14% |
| PYRE | Sulfur 48t | +7% |
| NIX | Water ice 25t | +12% |
| VELMORA | Artefact | +10% |
| Derelict Freighter | Salvage 18t | +9% |
| Comet Ikaros | Comet ice 22t | +8% |
| Signal Anomaly | Signal | +11% |

Water ice and comet ice refine to **+10 skiff fuel** each — the only way to
stretch one tank across the whole system. Helium-3 is the fastest ark fuel,
artefacts and the anomaly pay well, and the far worlds are only reachable if
you spend the early game wisely.

## What the screenshots show

1. **Cover** — the full system mid-flight on DAY 3/7: the skiff on a route
   between named worlds, the big FUEL gauge, the discovery log panel and the
   ark-fuel bar, all in one frame.
2. **Scan** — the skiff orbiting VESK as the discovery card opens:
   `WATER ICE — 40t — LOG #05/12`.
3. **Fuel decision** — DAY 6, fuel at 18%, two worlds in opposite directions
   with their distance and fuel cost on the route lines.
4. **Verdict** — `ARK FUELLED — 100%` with the full final stats.

## Run it

```sh
# Serve game/ on http://localhost:8080 (Node 22, stdlib only)
node serve.ts
```

or open `game/index.html` directly in a desktop browser. No network requests,
no build step, no dependencies. Screenshot scenes are staged deterministically
with `?shot=cover|scan|fuel|verdict`.

## Build the entry dossier

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`).

## License

MIT — see [LICENSE](LICENSE).
