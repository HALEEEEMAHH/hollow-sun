# Hollow Sun

In 4812 the people of Vael live under a sky made of farmland, cities and water. The ship's mind has slept for three centuries. Ring a festival bell and follow its echo to find out what TIDE has kept behind the iris.

**Playable prototype, not a release build.** Open `dist/HollowSun.html` directly in desktop Chrome, or run `npx serve .` from this directory for the native module version. Requires WebGL 2. No network connection is needed to play the bundle. For GitHub Pages select **Deploy from a branch → gh-pages → / (root)**. The published branch is a snapshot, not an automatic deployment.

## First flight

Walk forward down the painted line to the amber drone. Press F when prompted. Follow the courier or open M and choose **Travel to objective**. The five stops are the festival, the courier intercept, the archive, the spindle and the iris. Look up after the final stop. Esc lets you save and return to the title screen. Saves are local to your browser and origin.

| Action | Input |
|---|---|
| Move, sprint, jump, climb against a tower | WASD, left Shift, Space, E + W |
| Look, change camera distance | Drag or arrow keys, C |
| Interact, board, launch or land | F |
| Glider pitch, bank, boost | W/S, A/D, Space |
| Drift up / down, hover at altitude | Space / left Shift, H |
| Map, freeze for a photo, pause | M, F2, Esc |
| Change time, weather, radio | T / Shift+T, Y, R |

## Districts

The central **Ribtown** avenue has rail travel beside its painted lanes and a lift near the start. **The Spokes** reach **The Spindle** at the low-gravity axis. **The Warrens** are under the avenue at z = 900 m; use F above the archive. To the fore lie **Canopy**, **The Quiet**, **Old Hull** and **Iris Station**. Aft, **The Long Fields** give way to **Saltglass Sea** and **The Falls of Aft**. Press F on the sea to sail. Use the flat map for direct travel; drag the projected cylinder to inspect the wrap.

## How it was made

Two agents built the landscape and life systems against the same cylindrical coordinate contract. The integration layer supplies radial gravity, camera, weather, the iris sequence, interface and capture tools. Named deterministic streams populate instanced geometry and canvas texture atlases. Shaders approximate atmospheric density along the viewing chord. The 26-hour day is accelerated. Web Audio synthesizes the score and calls. The only runtime library is vendored Three.js r180 (MIT, `vendor/LICENSE`).

Run `npm ci` with Node 22+ and then `npm run build`. Browser checks require Google Chrome:

| Command | Result |
|---|---|
| `node tools/review.js story` | Checks all objectives via fast travel, iris and reload |
| `npm run shoot` | Seven `?shot=` views listed in `src/core/main.js` |
| `npm run bench` | Two fixed routes; JSON under `captures/` |
| `npm run tour` | 90 s tour and 60 s trailer, 720p24; requires FFmpeg with libx264 |

Use `?perf=1` or `?quality=low`, `medium`, `high` (default), `ultra`. Quality scales render resolution.

### Measured performance

Chrome headless on macOS, ANGLE Metal Apple Paravirtual device, high at 1920×1080. Each short sample uses 140 animation-frame intervals after 20 warm-up frames. Low = inverse mean of the slowest two intervals. These timings measure browser cadence, not GPU execution or RTX certification.

| Route | Mean FPS | 1% low FPS | Last draws | Last triangles |
|---|---:|---:|---:|---:|
| Ribtown walk | 60.00 | 59.52 | 66 | 900,110 |
| Glider at 720 m | 60.00 | 59.52 | 64 | 871,806 |

### Scope and release gaps

The visuals are stylized, not photoreal. Geometry is resident rather than streamed; the benchmark tracks aggregate renderer counts and grouped CPU times, not a full per-module memory audit. Motion uses simplified gravity, collisions and airborne deflection rather than full rotating-frame dynamics. Pods, lifts and sails are movement modes, not fully simulated vehicles. The Warrens are a short corridor. There are no races, collectible logs or mural hunt. TIDE uses text, musical calls, lights, drones and dimming, not spoken dialogue or habitat reconfiguration. The finale does not animate a city-wide crowd response. See `docs/REVIEW.md` for the visual review.
