# XL-01 mascot (Mascot Lab, P1 blockout + part of P2)

An original eco robot desk pet for the site, built to the XL-01 brief V1.0 with **01-approved-appearance-v3.1** as the only visual reference.
This folder is **not part of the built site**: `scripts/generate_dashboard.py` copies only `dashboard/`, so nothing here reaches wxl0304.github.io
until a later, approved P4 step wires it in.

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
| `src/flexarm.js` | Flex arm, XL-01's permanent arm structure (see docs/flex-arm.zh.md): fixed socket, corrugated telescoping tube on a spline, cuff, claw turret. Driven by the claw pose, not by joints. |
| `src/route.js` | Tube router: picks the tube's exit direction and bend so it stays clear of the body, head, props and the other arm. |
| `src/face.js`, `src/expressions.js` | Face screen drawn as vector shapes on a canvas texture; 8 MVP presets as numbers that blend; seeded blinking. |
| `src/motion.js`, `src/clips.js` | Clip player (masks, priority, cooldown, fade in/out, events) and the MVP clips. |
| `src/transform.js` | Cube transformation v1 (storyboard 2026-12-21, see docs/transform-v1.zh.md): one reversible path driven by progress p, overlapping steps with lock easing, cancel turns around anywhere. |
| `src/behavior.js` | Personality and autonomous choices: seeded random + utility rules, no AI model. |
| `src/pet.js` | Runtime: joins the above and turns the pose into the 3D rig; tracks follow the drive command. |
| `src/collision.js` | Collision review of the cube path (oriented boxes, 51 samples), closed-box check, 20-round endurance check, and per-frame clip review (tubes and cuffs as spheres). |
| `lab/` | The Mascot Lab page (brief 9.1). |
| `vendor/` | three.js r187 subset (MIT), RoundedBoxGeometry and OBB from three's examples (MIT). See `THREE-LICENSE.txt`. |
| `tools/vendor-three.mjs` | Rebuilds `vendor/three.js` with only the parts used (run by hand when the three.js version changes). |
| `tools/genbook.py`, `tools/route-book.mjs`, `tools/book-tube.json` | Generate the two-handed reading clip (v4, docs/flex-arm.zh.md) into `src/clips.js`, plan its tube routes, and the saved plan. |
| `src/readcheck.js` | Reading review: per frame, finger tips against the book and the pinched sheet, who holds the book, gaze error, arm reach, screen clearance. |
| `tests/` | `logic.test.mjs` (Node, no browser) and `lab.browser.mjs` (installed Chrome, same helper as the site tests). |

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

## Roll back

Everything lives in this folder on the `mascot-lab` branch. Deleting the folder (or the branch) removes it; `main` and the site are untouched.
