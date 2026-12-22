// Logic tests without a browser:  node --test mascot/tests/
import test from "node:test";
import assert from "node:assert/strict";
import { Transformer, poseAt, SEGMENTS, SPEEDS } from "../src/transform.js";
import { MotionPlayer, sample } from "../src/motion.js";
import { CLIPS, MVP_CLIPS } from "../src/clips.js";
import { REST, CHANNELS } from "../src/pose.js";
import { Behavior } from "../src/behavior.js";
import { PRESETS, MVP, FIELDS, blend, FaceState } from "../src/expressions.js";

const run = (tr, secs, dt = 1 / 60) => { for (let t = 0; t < secs; t += dt) tr.update(dt); };

test("transform: stow then deploy, normal speed 3.0 s (storyboard asks 2.5-3.5 s)", () => {
  assert.ok(SPEEDS.normal >= 2.5 && SPEEDS.normal <= 3.5);
  const tr = new Transformer();
  assert.ok(tr.request("stow", REST)); run(tr, 2.9); assert.equal(tr.state, "stowing");
  run(tr, 0.15); assert.equal(tr.state, "cube");
  tr.request("deploy"); run(tr, 3.1); assert.equal(tr.state, "deployed"); assert.equal(tr.p, 0);
});

test("transform: emergency is faster, sleep slower", () => {
  assert.ok(SPEEDS.emergency < SPEEDS.normal && SPEEDS.sleep > SPEEDS.normal && SPEEDS.sleep <= 3.5);
  const tr = new Transformer(); tr.request("emergency", REST); run(tr, SPEEDS.emergency + 0.05); assert.equal(tr.state, "cube");
});

test("transform: cancel turns around from the current point, no jump", () => {
  const tr = new Transformer(); tr.request("stow", REST); run(tr, 1.4);
  const p = tr.p; tr.request("cancel"); tr.update(1 / 60);
  assert.ok(tr.p < p && p - tr.p < 0.01, "moves back by one small step");
  run(tr, 3); assert.equal(tr.state, "deployed");
});

test("transform: opposite request while running is queued, not mixed", () => {
  const tr = new Transformer(); tr.request("stow", REST); run(tr, 0.5); tr.request("deploy"); assert.equal(tr.state, "stowing");
  run(tr, 2.5); assert.equal(tr.state, "deploying"); run(tr, 3); assert.equal(tr.state, "deployed");
});

test("transform: path is continuous (no channel jumps between close samples)", () => {
  const snap = { ...REST, headYaw: 7.0, baseYaw: -2.5, pocket: 0.7, rHx: -0.2, rHpitch: 1.2 };
  let prev = poseAt(0, snap);
  for (let i = 1; i <= 2000; i++) { const cur = poseAt(i / 2000, snap); for (const k in cur) assert.ok(Math.abs(cur[k] - prev[k]) < 0.02, `${k} jumps at ${i / 2000}`); prev = cur; }
});

test("transform: head and base return to a whole turn, all parts reach the cube pose", () => {
  const end = poseAt(1, { ...REST, headYaw: 7.0, baseYaw: -2.5 });
  assert.ok(Math.abs(end.headYaw - 2 * Math.PI) < 1e-9); assert.ok(Math.abs(end.baseYaw) < 1e-9);
  assert.equal(end.pocket, 0); assert.equal(end.lTuck, 1); assert.equal(end.shroud, 1); assert.equal(end.shroudExt, 1); assert.equal(end.skirt, 1); assert.ok(Math.abs(end.bodyY + 0.07) < 1e-9);
  for (const [, , ch] of SEGMENTS) assert.ok(CHANNELS.includes(ch), ch + " is in the pose contract");
});

test("transform: 20 rounds in a row end where they started", () => {
  const tr = new Transformer();
  for (let r = 0; r < 20; r++) { tr.request("stow", REST); run(tr, 3); assert.equal(tr.state, "cube"); tr.request("deploy"); run(tr, 3); assert.equal(tr.state, "deployed"); }
  assert.equal(tr.p, 0);
});

test("motion: keys interpolate smoothly and hold the ends", () => {
  const k = [[0, 0], [1, 10]];
  assert.equal(sample(k, -1), 0); assert.equal(sample(k, 0.5), 5); assert.equal(sample(k, 2), 10);
});

test("motion: higher priority interrupts, lower is refused, separate masks run together", () => {
  const m = new MotionPlayer(CLIPS);
  assert.ok(m.play("wave").ok);
  assert.ok(m.play("tilt").ok, "head tilt uses other channels");
  assert.deepEqual(m.playing.sort(), ["tilt", "wave"]);
  assert.ok(m.play("startle").ok, "startle (6) beats wave (3)");
  assert.ok(!m.playing.includes("wave"));
  assert.equal(m.play("peek").ok, false, "peek (3) cannot cut into startle (6)");
});

test("motion: cooldown blocks repeats until it passes", () => {
  const m = new MotionPlayer(CLIPS); const pose = { ...REST };
  m.play("celebrate"); for (let i = 0; i < 200; i++) m.update(1 / 60, { ...pose });
  assert.equal(m.play("celebrate").ok, false);
  for (let i = 0; i < 300; i++) m.update(1 / 60, { ...pose });
  assert.equal(m.play("celebrate").ok, true);
});

test("motion: every clip ends at the rest pose (no snap when it fades out)", () => {
  for (const [name, c] of Object.entries(CLIPS)) for (const ch of c.mask) {
    const k = c.keys[ch]; if (!k) continue;
    const end = k[k.length - 1][1] + (c.relative?.includes(ch) ? 0 : 0);
    if (c.relative?.includes(ch)) assert.ok(Math.abs(Math.sin(end / 2)) < 1e-9 || Math.abs(end) < 1e-9 || Math.abs(Math.abs(end) - 2 * Math.PI) < 1e-9, `${name}.${ch}`);
    else assert.ok(Math.abs(end - REST[ch]) < 1e-9, `${name}.${ch} ends at ${end}, rest ${REST[ch]}`);
  }
});

test("motion: the MVP list has the brief's core actions", () => {
  for (const n of ["move", "turn", "wave", "tilt", "observe", "startle", "peek", "celebrate", "book"]) assert.ok(MVP_CLIPS.includes(n));
});

test("motion: book clip takes the book out of the open drawer, reads with it closed, puts it back and closes", () => {
  const c = CLIPS.book, held = c.keys.bookHeld, up = held.find(([, v]) => v > 0.5)[0], down = held.filter(([, v]) => v > 0.5).pop()[0];
  const giveBack = held.find(([t, v]) => t > down && v < 0.5)[0];
  assert.ok(up < down);
  assert.ok(sample(c.keys.pocket, up) >= 0.55, "drawer open when the book comes out");
  assert.ok(sample(c.keys.pocket, (up + down) / 2) < 0.01, "drawer closed while reading");
  assert.ok(sample(c.keys.pocket, giveBack) >= 0.55, "drawer open when the book goes back");
  assert.equal(sample(c.keys.pocket, c.dur), 0);
  assert.ok(sample(c.keys.pageTurn, (up + down) / 2 + 2) > 0, "pages are turned while reading");
  for (const s of ["l", "r"]) assert.ok(sample(c.keys[s + "Attach"], (up + down) / 2) > 0.99, s + " claw is on the book while it is held");
});

test("motion: reading v4 never turns the book, only tilts it into the reading slope; the claw rides the sheet while pinched", () => {
  const c = CLIPS.book;
  assert.ok(!c.keys.bookYaw && !c.keys.bookRoll, "no yaw or roll keys: the book is never spun");
  const pitches = c.keys.bookPitch.map(([, v]) => v);
  assert.ok(Math.max(...pitches) <= 0.9 + 1e-9 && Math.max(...pitches) >= 0.85, "reading slope about 52°");
  // while the claw is closed on a sheet its turn equals the sheet's own turn (same keys), so the claw cannot slip
  for (let t = 0; t < c.dur; t += 0.05) {
    if (sample(c.keys.rClaw, t) < 0.35 && sample(c.keys.rPage, t) > 0.99) {
      const i = Math.round(sample(c.keys.rPageIdx, t));
      assert.ok(Math.abs(sample(c.keys.pageTurn, t) - i - sample(c.keys.rPageU, t)) < 1e-6, "claw and sheet together at " + t.toFixed(2));
    }
  }
});

test("behaviour: same seed, same decisions", () => {
  const go = (seed) => { const b = new Behavior({ seed }); const out = []; for (let i = 0; i < 6000; i++) { const d = b.update(1 / 30, { busy: false, pointer: { present: i > 3000, x: 1, z: 1, dist: 1.5, speed: 0, approaching: false } }); if (d) out.push(d.do); } return out.join(","); };
  assert.equal(go(42), go(42)); assert.notEqual(go(42), go(43));
});

test("behaviour: a fast close pointer startles, then a peek follows; startle has a cooldown", () => {
  const b = new Behavior({ seed: 3 });
  const fast = { present: true, x: 0.5, z: 0.5, dist: 0.7, speed: 6, approaching: true };
  assert.equal(b.update(0.03, { busy: false, pointer: fast }).do, "startle");
  assert.equal(b.update(0.03, { busy: true, pointer: fast }), null, "cooldown");
  let next = null; for (let i = 0; i < 200 && !next; i++) next = b.update(1 / 30, { busy: false, pointer: { ...fast, speed: 0, approaching: false } });
  assert.equal(next.do, "peek");
});

test("behaviour: slow pointer does not startle; quiet mode never performs", () => {
  const b = new Behavior({ seed: 5 }); assert.notEqual(b.update(0.03, { busy: false, pointer: { present: true, dist: 0.7, speed: 0.5, approaching: true } })?.do, "startle");
  const q = new Behavior({ seed: 5, mode: "quiet" }); let performed = false;
  for (let i = 0; i < 30 * 600; i++) { const d = q.update(1 / 30, { busy: false, pointer: { present: false } }); if (d && ["celebrate", "spin", "wander"].includes(d.do)) performed = true; }
  assert.equal(performed, false);
});

test("behaviour: balanced mode waits at least 60 s between performances", () => {
  const b = new Behavior({ seed: 9, mode: "balanced" }); const times = [];
  for (let i = 0; i < 30 * 900; i++) { const d = b.update(1 / 30, { busy: false, pointer: { present: false } }); if (d && ["celebrate", "spin"].includes(d.do)) times.push(b.time); }
  for (let i = 1; i < times.length; i++) assert.ok(times[i] - times[i - 1] >= 60, "gap " + (times[i] - times[i - 1]));
});

test("face: 8 MVP presets, complete, and blends stay in range", () => {
  assert.deepEqual(MVP, ["neutral", "happy", "curious", "thinking", "surprised", "scared", "sleepy", "sleeping"]);
  for (const n of MVP) for (const f of FIELDS) assert.ok(Number.isFinite(PRESETS[n][f]), `${n}.${f}`);
  const m = blend(PRESETS.happy, PRESETS.scared, 0.5); assert.ok(m.open > 0 && m.arc > 0 && m.arc < 1);
});

test("face: blinks every 3 to 7 seconds, not while sleeping", () => {
  const f = new FaceState(() => 0.5); let closed = 0, t = 0, first = null;
  for (; t < 12; t += 1 / 60) { const e = f.update(1 / 60); if (e.open < 0.3) { closed++; first ??= t; } }
  assert.ok(first >= 3 && first <= 7, "first blink at " + first);
  const s = new FaceState(() => 0.5); s.set("sleeping", 0.01); for (let i = 0; i < 600; i++) s.update(1 / 60); assert.equal(s.blinkT, -1);
});
