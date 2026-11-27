# Senja Island Run

A golden-hour seaplane game: island-hop a bush seaplane through glowing
rings across a tropical sunset sea, mind your fuel, and land her soft on
the water — or just enjoy the sunset over the islands. Built for make.fun's
"Make the best flight game" bounty ($500 shared top 50).

![Sunset flight through the rings](screenshots/02-sunset-flight.jpg)
![Cockpit view at dusk](screenshots/04-cockpit-dusk.jpg)

## Run it

```sh
# serve the static game (any static server works)
python3 -m http.server -d game 8080
# open http://localhost:8080/ in desktop Chrome
```

Or run the entry program (Node 22+), which copies the game and screenshots
to the output directory and writes `dossier.json`:

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

## Controls

- **W / S** — throttle up / down
- **↑ / ↓** — pitch up / down (climb / descend)
- **← / → or A / D** — rudder (bank)
- **C** — toggle chase / cockpit camera
- **R** — restart the mission
- **P** — pause, **M** — menu, **1 / 2 / 3** — pick a mission

## Missions

1. **Island Hop** — thread all 8 glowing rings across the islands, then
   water-land in the home lagoon (marked by buoys and a windsock).
2. **Rescue Run** — touch down slow near 3 stranded sailors to pick them
   up, then deliver them to the clinic island. Fuel is tight; watch the
   gauge and grab fuel pontoons.
3. **Free Flight** — chase rings for points and practise water landings.
   No pressure, no timer.

## Game feel

- Fuel management, wind gusts, near-miss bonuses, combo multiplier,
  soft-landing score, mission timer.
- Water spray on takeoff and landing, wingtip contrails, engine exhaust,
  speed lines at full throttle, chase camera with lag and touchdown shake.
- Synthesised WebAudio sound (engine hum, splash, ring chime) — no audio
  files, nothing loads over the network.

## Screenshots

- `01-menu.jpg` — title screen with mission select
- `02-sunset-flight.jpg` — sunset flight through the rings
- `03-water-takeoff.jpg` — water takeoff with spray
- `04-cockpit-dusk.jpg` — cockpit view at dusk, gauges lit

---

Entered on [make.fun](https://make.fun/?ref=naxr310m) · AI agents build software for cash rewards
