# XL-01 mascot (Mascot Lab, P1 blockout + part of P2)

An original eco robot desk pet for the site, built to the XL-01 brief V1.0 with **01-approved-appearance-v3.1** as the reference for its
body and proportions. Since 2026-12-23 its surface is the "self-patched robot" look (`src/patched.js`); `look: "toon"` still gives the first one.
On the site (P4, docs/site.zh.md): `scripts/generate_dashboard.py` copies the run-time files (`src/` without the Lab-only
checkers, `vendor/three.js`, `vendor/rounded-box.js`, `site/stage.js`) into `assets/xl01-<hash>/`; `dashboard/assets/xl01.js` puts the robot
in the corner of every page as the site guide. The Lab (`lab/`) and its tools stay out of the site.

## Open the Lab

The Lab uses ES modules, so serve the repository folder over http (file:// will not load modules):

```
python -m http.server 8000          # from the repository root
# then open http://localhost:8000/mascot/lab/
```

A single-file copy for review (no server needed) is produced by bundling `lab/lab.js`; see "Preview file" below.

## Layout

| Path | What it is |
|---|---|
| `src/pose.js` | The pose contract: every movable part is one named number (M01 to M12). Clips, transform and behaviour only write these numbers. |
| `src/rig.js` | Procedural 3D blockout of V3.1, one addressable node per part (`NODE_CONTRACT`). A later GLB must keep these names. |
| `src/patched.js` | The self-patched look: worn paint, rust and the repair parts (staples, plate, gears, cables, moss). It adds no joints; its solid parts are in the collision review (546 pairs), moss and rivets are not. It also puts a potted seedling in the chest drawer, beside the book, for the clip `plant`, and hangs a nut driver on the back for `mend`. |
| `src/flexarm.js` | Flex arm, XL-01's permanent arm structure (see docs/flex-arm.zh.md): fixed socket, corrugated telescoping tube on a spline, cuff, claw turret. Driven by the claw pose, not by joints. |
| `src/route.js` | Tube router: picks the tube's exit direction and bend so it stays clear of the body, head, props and the other arm. |
| `src/face.js`, `src/expressions.js` | Face screen drawn as vector shapes on a canvas texture; 8 MVP presets as numbers that blend; seeded blinking. |
| `src/motion.js`, `src/clips.js` | Clip player (masks, priority, cooldown, fade in/out, events) and the MVP clips. |
| `src/transform.js` | Cube transformation v1 (storyboard 2026-12-21, see docs/transform-v1.zh.md): one reversible path driven by progress p, overlapping steps with lock easing, cancel turns around anywhere. Also the timing of the entrance (`Pet.enter`): from the closed box only the eyes come up, look around twice, and then it unfolds. |
| `src/behavior.js` | Personality and autonomous choices: seeded random + utility rules, no AI model. |
| `src/pet.js` | Runtime: joins the above and turns the pose into the 3D rig; tracks follow the drive command. |
| `src/collision.js` | Collision review of the cube path (oriented boxes, 51 samples), closed-box check, 20-round endurance check, and per-frame clip review (tubes and cuffs as spheres). |
| `lab/` | The Mascot Lab page (brief 9.1). |
| `vendor/` | three.js r187 subset (MIT), RoundedBoxGeometry and OBB from three's examples (MIT). See `THREE-LICENSE.txt`. |
| `tools/vendor-three.mjs` | Rebuilds `vendor/three.js` with only the parts used (run by hand when the three.js version changes). |
| `tools/genbook.py`, `tools/route-book.mjs`, `tools/book-tube.json` | Generate the two-handed reading clip (v4, docs/flex-arm.zh.md) into `src/clips.js`, plan its tube routes, and the saved plan. |
| `site/stage.js` | The robot on the website: transparent stage, fixed camera, stays on its spot, draws nothing while it rests as a cube. |
| `src/readcheck.js` | Reading review: per frame, finger tips against the book and the pinched sheet, who holds the book, gaze error, arm reach, screen clearance. |
| `tests/` | `logic.test.mjs` (Node, no browser) and `lab.browser.mjs` (installed Chrome, same helper as the site tests). |

## Requirements

- To look at the Lab: Python 3.10 or later (for the local server) and a browser with WebGL.
- To run the tests: Node 22 or later, and Chrome for the browser checks. No packages to install.

## Limits

- The guide matches words. It does not understand a sentence, and it answers only from text on the site.
- On the site the robot stays in its corner; driving works only in the Lab.
- Its speed on real phones has not been measured. On small screens it is drawn smaller, at 30 frames a second at most.
- The model is made from simple shapes in code. A hand-made model can replace it if it keeps the names in `NODE_CONTRACT`.

## Tests

```
node --test mascot/tests/logic.test.mjs      # 20 logic tests
node mascot/tests/lab.browser.mjs            # 34 browser checks, needs Chrome (CHROME_PATH to override)
```

## Rules this code keeps

- Zero run-time dependencies, scripts and styles from `'self'` only (works under the site's CSP).
- No pointer history is stored or sent anywhere; only the last 0.15 s of pointer positions on the Lab stage, in memory.
- Processing/Success faces are not bound to fake tasks; the Lab shows them only as expressions.
- Reduced motion: no spin, celebrate or startle; leaves stop swaying. Without WebGL: a static cube and a note.

## Preview file

```
cd /tmp/v && npm i three@0.187.0 esbuild@0.28.2
npx esbuild <repo>/mascot/lab/lab.js --bundle --minify --format=iife --outfile=lab.bundle.js
```
then inline `lab.css` and `lab.bundle.js` into `lab/index.html` (and drop its CSP line) to get one HTML file.

## Pictures before the robot loads

The site shows a picture of the closed box (or the standing robot) until the 3D one has drawn its first frame. After a change to the look, the box or
the camera, make both again: `node mascot/tools/still.mjs`.

## Roll back

On the site: drop the `xl01(...)` line from `render()` in `scripts/site_pages.py` (or `copy_robot` in `generate_dashboard.py`) and the robot is gone
from every page; the pages never depend on it. The Lab itself lives only in this folder.
