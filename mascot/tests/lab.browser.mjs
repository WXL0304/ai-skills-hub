// Browser checks for the Mascot Lab, using the installed Chrome (same helper as the site tests). No packages needed.
//   node mascot/tests/lab.browser.mjs            prints PASS/FAIL lines, exits 1 on any failure
import http from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "../../tests/browser/browser.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  let body; try { body = await readFile(join(root, p)); } catch { res.writeHead(404).end(); return; }
  res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" }).end(body);
}).listen(0);
await new Promise((r) => server.on("listening", r));
const base = `http://127.0.0.1:${server.address().port}/lab/`;
const fails = [], ok = (cond, name, extra = "") => { console.log(cond ? "PASS" : "FAIL", name, extra); if (!cond) fails.push(name); };
const browser = await launch(9555);
try {
  const p = await browser.page({ width: 1400, height: 860 });
  await p.goto(base + "?manual", 1500);
  ok(!p.errors.length && !p.bad.length, "loads without errors", p.errors.join(" | "));
  ok(await p.eval("!!window.__lab && !!document.querySelector('#view')"), "Lab ready");
  // the canvas is not blank in all six views
  for (const v of ["front", "back", "left", "right", "top", "bottom"]) {
    const n = await p.eval(`(() => { __lab.setView("${v}"); __lab.step(1/60, 2); const c = document.querySelector('#view'); const g = c.getContext('webgl2') || c.getContext('webgl'); const px = new Uint8Array(4 * 64); let diff = 0; for (let i = 0; i < 16; i++) { g.readPixels(Math.floor(c.width * (0.3 + i * 0.025)), Math.floor(c.height * 0.5), 4, 1, g.RGBA, g.UNSIGNED_BYTE, px); diff += px[0] + px[1] + px[2]; } return diff; })()`);
    ok(n > 0, `view ${v} renders`);
  }
  await p.eval(`__lab.setView("free")`);
  // A02: head and base turn a full circle independently
  const r = await p.eval(`(() => { const pet = __lab.pet; pet.manual.headYaw = Math.PI * 2; pet.manual.baseYaw = -Math.PI; __lab.step(1/60, 2); const n = pet.rig.nodes; const out = [n.headMount.rotation.y, n.base.rotation.y, n.upper.rotation.y]; pet.manual = {}; __lab.step(1/60, 2); return out; })()`);
  ok(Math.abs(r[0] - Math.PI * 2) < 1e-6 && Math.abs(r[1] + Math.PI) < 1e-6 && r[2] === 0, "head 360° and base yaw are independent of the body");
  // A02: tracks move with the drive: forward = both forward, turn in place = opposite
  const tr = await p.eval(`(() => { const pet = __lab.pet; pet.play("turn"); __lab.step(1/60, 50); return pet.trackSpeed; })()`);
  ok(tr.L < 0 && tr.R > 0 && Math.abs(tr.L + tr.R) < 1e-6, "turning in place runs the tracks in opposite directions", JSON.stringify(tr));
  // Storyboard rules: nothing is hidden by scaling, visibility or opacity; tracks and ground contact never move
  const rules = await p.eval(`(() => { const L = __lab, pet = L.pet, T = L.THREE; L.resetPet(1); pet.autonomous = false; const v = new T.Vector3(); const meshes = [];
    pet.rig.root.traverse((o) => { if (o.isMesh) meshes.push(o); });
    const snap = () => { pet.rig.root.updateMatrixWorld(true); const s = new T.Vector3(); return meshes.map((m) => { m.getWorldScale(s); return [m.visible, +s.x.toFixed(4), +s.y.toFixed(4), +s.z.toFixed(4), m.material.opacity]; }).join("|"); };
    const ground = () => { const b = new T.Box3().setFromObject(pet.rig.tracks.L.body); return [+b.min.y.toFixed(4), +pet.rig.tracks.L.group.getWorldPosition(v).y.toFixed(4)].join(","); };
    pet.transform.scrub(0); L.step(1e-4); const s0 = snap(), g0 = ground(); let same = true, ground0 = true;
    for (let i = 1; i <= 60; i++) { pet.transform.scrub(i / 60); L.step(1e-4); same = same && snap() === s0; ground0 = ground0 && ground() === g0; }
    pet.transform.scrub(0); L.step(1e-4); return { same, ground0, meshes: meshes.length }; })()`);
  ok(rules.same && rules.ground0, "transform: no part scaled, hidden or faded; tracks and ground contact fixed", JSON.stringify(rules));
  // A04: collision review of the cube path and 20 rounds in a row
  const rev = await p.eval(`__lab.review()`);
  ok(rev.overlaps.length === 0, `collision review: ${rev.checked} part pairs, 51 samples`, JSON.stringify(rev.overlaps));
  ok(rev.closure.ok, "closed box: tracks covered, front/back/side flush, on the ground", JSON.stringify(rev.closure));
  const loop = await p.eval(`(() => { __lab.resetPet(1); __lab.step(1/60, 5); const r = __lab.loopTest(20); return { passed: r.passed, same: r.sameEndPose }; })()`);
  ok(loop.passed === 20 && loop.same, "20 stow/deploy rounds", JSON.stringify(loop));
  // Flex arm: the claw goes where it is told (any distance), the tube follows from the fixed socket
  const fa = await p.eval(`(() => { const L = __lab; L.resetPet(1); const pet = L.pet; pet.autonomous = false; const a = pet.rig.arms.R;
    const sock = a.root.position.clone(); pet.manual = { rHx: 1.6, rHy: 0.6, rHz: 1.2 }; L.step(1/60, 2);
    const far = a.length, hand = a.hand.position.clone(), socket = a.root.position.equals(sock);
    pet.manual = {}; L.step(1/60, 2); return { far: +far.toFixed(2), rest: +a.length.toFixed(2), hand: hand.toArray().map((v) => +v.toFixed(3)), socket, rings: a.rings.count }; })()`);
  ok(fa.far > 2 && fa.rest < 1 && fa.socket && Math.abs(fa.hand[0] - 1.6) < 1e-6, "flex arm: claw reaches any target, tube stretches from the fixed socket", JSON.stringify(fa));
  // Reading v4: both claws press the book's two covers in the drawer and lift it out, tilt it back into a reading
  // slope (no turning), open it together; the L claw pinches the spine from below, the R claw turns two single sheets
  // in six steps computed from the sheet; both close it and put it back.
  const bk = await p.eval(`(() => { __lab.resetPet(1); const pet = __lab.pet; pet.autonomous = false; const home = pet.rig.book.parent.name, v = new __lab.THREE.Vector3(); pet.play("book");
    let lifted = false, opened = false, pages = 0, spine = false, steps = new Set();
    for (let i = 0; i < 30 * 38; i++) { pet.update(1/30); const P = pet.pose;
      pet.rig.book.getWorldPosition(v); if (v.y > 1.2) lifted = true; if (P.bookOpen > 0.99) opened = true; pages = Math.max(pages, P.pageTurn);
      if (P.lAttach > 0.99 && Math.abs(P.lClaw - 0.5008) < 0.01) spine = true;
      if (P.rPage > 0.99) { if (P.rPageOff > 0.001 && P.rPageOff < 0.069 && P.rClaw > 0.5) steps.add(P.pageTurn % 1 > 0.3 ? "release" : "approach"); if (P.rClaw < 0.35 && P.pageTurn % 1 < 0.005) steps.add("pinch");
        if (P.rClaw < 0.35 && P.pageTurn % 1 > 0.01 && P.pageTurn % 1 < 0.12) steps.add("lift"); if (P.rClaw < 0.35 && P.pageTurn % 1 > 0.2) steps.add("flip"); if (P.rPageU > 0.01 && P.rClaw > 0.5 && P.rPageOff > 0.069) steps.add("reset"); } }
    return { lifted, opened, pages, spine, steps: [...steps].sort().join(","), back: pet.rig.book.parent.name === home, pocket: pet.pose.pocket }; })()`);
  ok(bk.lifted && bk.opened && bk.pages > 1.99 && bk.spine && bk.back && bk.pocket < 1e-6 && bk.steps === "approach,flip,lift,pinch,release,reset",
    "book: out with both claws, opened, spine held from below, two sheets turned in six steps, put back, drawer closed", JSON.stringify(bk));
  const bkRev = await p.eval(`(() => { __lab.resetPet(1); return __lab.clipReview("book"); })()`);
  ok(bkRev.overlaps.length === 0, `book clip: tubes, cuffs, claws and book never pass through body, head, drawer or each other (${bkRev.frames} frames)`, JSON.stringify(bkRev.overlaps));
  const rr = await p.eval(`(() => { __lab.resetPet(1); return __lab.readingReview(); })()`);
  ok(rr.unsupported === 0 && rr.held > 900, "book: something holds it in every frame it is out (finger tips within 4 mm of the book)", JSON.stringify({ held: rr.held, unsupported: rr.unsupportedAt }));
  ok(rr.fingerIn <= 0.003, "claw fingers never go into the book (sphere-swept fingers vs covers, spine, page blocks; 3 mm tolerance)", JSON.stringify({ fingerIn: rr.fingerIn, at: rr.fingerInAt }));
  ok(rr.pressGap[1] <= 0.004 && rr.spineGap[1] <= 0.002, "grip points: pressing tips 0-4 mm off the cover, spine pinch tips touch both faces (opening set by thickness)", JSON.stringify({ press: rr.pressGap, spine: rr.spineGap }));
  ok(rr.pinchFrames > 60 && rr.pinchErr < 0.003 && rr.pinchSides, "page contact: while pinched the sheet sits between the two finger tips, one on each side", JSON.stringify({ frames: rr.pinchFrames, err: rr.pinchErr }));
  ok(rr.gazeClamped === 0 && rr.gazeErr < 0.01 && rr.lineBreaks >= 30 && rr.blinks >= 4, "reading gaze: eyes on the line being read (ray error < 1 cm), line breaks, blinks", JSON.stringify({ err: rr.gazeErr, breaks: rr.lineBreaks, blinks: rr.blinks }));
  ok(rr.holds.length === 3 && rr.holds.every((h) => h >= 3 && h <= 5), "reads 3-5 s after opening and after each page turn", JSON.stringify(rr.holds));
  ok(rr.screen === 0 && rr.maxTube < 1.6 && rr.maxDetour < 1.8, "arms: never in front of the face screen, tube at most 1.6 m and at most 1.8x the straight distance", JSON.stringify({ screen: rr.screen, tube: rr.maxTube, detour: rr.maxDetour }));
  ok(rr.bookTurn === 0 && rr.pitch[0] >= 0.6 - 1e-6 && rr.pitch[1] <= 0.9 + 1e-6 && rr.sheetJump < 0.05 && rr.handJump < 0.08, "no book spin (yaw, roll 0; only tilts 0.6-0.9 rad), no paper or claw jumps", JSON.stringify({ pitch: rr.pitch, sheet: rr.sheetJump, hand: rr.handJump }));
  const others = await p.eval(`(() => { const o = {}; for (const n of ["wave", "startle", "peek", "celebrate", "spin", "inspect", "plant", "mend"]) { __lab.resetPet(1); o[n] = __lab.clipReview(n).overlaps.length; } return o; })()`);
  ok(Object.values(others).every((n) => n === 0), "arm clips: no tube or claw passes through the body", JSON.stringify(others));
  // A05: all MVP expressions and clips trigger
  const fx = await p.eval(`(() => { const pet = __lab.pet; const out = []; for (const n of ["neutral","happy","curious","thinking","surprised","scared","sleepy","sleeping"]) { pet.setExpression(n); __lab.step(1/60, 20); out.push(pet.face.name === n); } return out.every(Boolean); })()`);
  ok(fx, "8 MVP expressions");
  const cl = await p.eval(`(() => { const out = {}; for (const n of ["move","turn","wave","tilt","observe","startle","peek","celebrate","book","spin","inspect","plant","mend"]) { __lab.resetPet(1); out[n] = __lab.pet.play(n).ok; __lab.step(1/60, 10); } return out; })()`);
  ok(Object.values(cl).every(Boolean), "13 clips trigger", JSON.stringify(cl));
  // P2 Morph Arm: claw folds away and the magnifier turns out at the wrist, then the claw comes back
  const ma = await p.eval(`(() => { const L = __lab; L.resetPet(1); L.pet.autonomous = false; const a = L.pet.rig.arms.R; L.pet.play("inspect", { force: true });
    L.step(1/30, 66); const mid = { clawIn: Math.abs(a.claw.rotation.x - Math.PI) < 0.01, toolOut: Math.abs(a.tool.rotation.x - 2 * Math.PI) < 0.01, scale: a.claw.scale.x === 1 && a.tool.scale.x === 1 };
    L.step(1/30, 80); return { mid, end: { clawOut: Math.abs(a.claw.rotation.x) < 1e-6, toolFolded: Math.abs(a.tool.rotation.x - Math.PI) < 1e-6 } }; })()`);
  ok(ma.mid.clawIn && ma.mid.toolOut && ma.mid.scale && ma.end.clawOut && ma.end.toolFolded, "Morph Arm: turret turns the magnifier out of the cuff and back (no scaling)", JSON.stringify(ma));
  // The seedling leaves the drawer and the nut driver the back in the right hand, and each comes back to the same place; the driver's tip
  // reaches the loose bolt, and the bolt ends tight. Cut short, a thing still goes home.
  const kept = await p.eval(`(() => { const L = __lab, T = L.THREE, out = {}; for (const [clip, thing] of [["plant", "pot"], ["mend", "driver"]]) { L.resetPet(1); const pet = L.pet, R = pet.rig, t = R.things[thing]; pet.autonomous = false; L.step(1/60, 2);
      const v = new T.Vector3(), w = new T.Vector3(), at = () => t.obj.getWorldPosition(new T.Vector3()); let jump = 0, last = at(), front = false, tip = 9, loose = 0; pet.play(clip, { force: true });
      for (let i = 0; i < 60 * 17; i++) { pet.update(1/60); R.root.updateMatrixWorld(true); const n = at(); jump = Math.max(jump, n.distanceTo(last)); last = n; if (t.held && n.z > 0.2) front = true; loose = Math.max(loose, pet.pose.bolt);
        if (clip === "mend" && t.held) { v.set(0, -0.11, 0).applyMatrix4(t.obj.matrixWorld); R.bolt.getWorldPosition(w); tip = Math.min(tip, v.distanceTo(w)); } }
      const home = !t.held && t.obj.position.distanceTo(t.home) < 1e-6 && t.obj.parent === t.parent;
      pet.play(clip, { force: true }); for (let i = 0; i < 210; i++) pet.update(1/60); const was = t.held; pet.motion.stopAll(); for (let i = 0; i < 40; i++) pet.update(1/60);
      out[clip] = { jump: +jump.toFixed(3), front, home, cut: was && !t.held && t.obj.position.distanceTo(t.home) < 1e-6, tip: +tip.toFixed(3), loose, end: pet.pose.bolt }; } return out; })()`);
  ok(Object.values(kept).every((k) => k.jump < 0.06 && k.front && k.home && k.cut) && kept.mend.tip < 0.02 && kept.mend.loose === 1 && kept.mend.end === 0, "seedling and nut driver: taken, shown or used, and put back", JSON.stringify(kept));
  // The entrance: only the eyes come out of the closed box and look both ways before it opens; a click (deploy) skips it.
  const en = await p.eval(`(() => { __lab.resetPet(1); const pet = __lab.pet, r = __lab.entryReview(), g = []; __lab.resetPet(1); const q = __lab.pet; q.autonomous = false; q.transform.scrub(1); q.update(1/60); const box = q.pose.headSink; q.enter(); q.update(1/60); const start = q.pose.headSink; let shut = true, still = 0;
    for (let i = 0; i < 60 * 5; i++) { q.update(1/60); g.push(q.face.clipGaze.x); shut &&= q.transform.p === 1; } still = q.pose.headSink; __lab.resetPet(1); const s = __lab.pet; s.autonomous = false; s.transform.scrub(1); s.enter(); for (let i = 0; i < 60; i++) s.update(1/60); s.requestTransform("deploy"); for (let i = 0; i < 190; i++) s.update(1/60);
    return { ...r, box, start, left: Math.min(...g), right: Math.max(...g), shut, still, skip: s.transform.state, sink: s.pose.headSink, shuffle: s.shuffle, over: !s.entry }; })()`);
  ok(en.state === "deployed" && en.start === en.box && !en.overlaps.length && en.shut && en.left < -0.8 && en.right > 0.8 && en.still < 0.3 && en.skip === "deployed" && en.sink === 0 && en.shuffle === 0 && en.over, "entrance: eyes out of the closed box, both ways, then it unfolds without overlap; can be skipped", JSON.stringify(en));
  // A06: replay with a fixed seed gives the same decisions twice, with startle then peek
  const rp = await p.eval(`(() => { const runs = []; for (const k of [0, 1]) { __lab.replay(); for (let i = 0; i < 60 * 14; i++) __lab.step(1/60); runs.push(__lab.pet.behavior.log.map((l) => l.t + ":" + l.what).join(" ")); } return runs; })()`);
  ok(rp[0] === rp[1] && /startle.*peek/.test(rp[0]), "replay is repeatable: " + rp[0]);
  // A08: reduced motion refuses big moves; close and reopen
  const rm = await p.eval(`(() => { __lab.resetPet(1); const pet = __lab.pet; pet.reduced = true; const a = pet.play("spin").ok; pet.reduced = false; return a; })()`);
  ok(rm === false, "reduced motion: no spin");
  const cr = await p.eval(`(() => { document.querySelector('#close').click(); const hidden = !__lab.pet.object.visible; document.querySelector('#reopen').click(); return hidden && __lab.pet.object.visible; })()`);
  ok(cr, "close hides it at once, reopen brings it back");
  // frame cost in this browser (software WebGL in headless Chrome is far slower than a real GPU)
  const ms = await p.eval(`(() => { const t = performance.now(); __lab.step(1/60, 120); return (performance.now() - t) / 120; })()`);
  console.log("INFO frame cost (update + render, headless software GL):", ms.toFixed(1), "ms");
  ok(!p.errors.length, "no errors after all checks", p.errors.join(" | "));
  await p.close();
  // no WebGL: falls back to a static cube with a note, no errors
  const q = await browser.page({ width: 1000, height: 700 });
  await q.goto(base + "?nogl", 1200);
  ok(await q.eval(`!document.querySelector('#nogl').hidden`) && !q.errors.length, "without WebGL: static cube, no errors");
  await q.close();
} finally { await browser.close(); server.close(); }
console.log(fails.length ? `${fails.length} check(s) failed` : "All Lab checks passed");
process.exit(fails.length ? 1 : 0);
