// Collision review for the cube path (brief 3: check volume with simple geometry before changing the structure).
// Each part is an oriented box from its own geometry; we walk p from 0 to 1 and list pairs that overlap.
import * as THREE from "../vendor/three.js";
import { OBB } from "../vendor/obb.js";

const SHRINK = 0.006; // parts that only touch are fine

export function obbOf(mesh) {
  mesh.geometry.computeBoundingBox();
  const b = mesh.geometry.boundingBox.clone(); b.min.addScalar(SHRINK); b.max.addScalar(-SHRINK);
  return new OBB().fromBox3(b).applyMatrix4(mesh.matrixWorld);
}

// Pairs that must never overlap anywhere on the path. Parts stored inside the closed body (shroud sections,
// skirts, the folded arms) are allowed to share that hidden volume with each other, so those pairs are not listed.
export function pairs(rig) {
  const P = rig.parts, out = [];
  const arms = ["cuffL", "clawL", "cuffR", "clawR"];
  const shroud = Object.keys(P).filter((n) => n.startsWith("shroud"));
  const skirts = Object.keys(P).filter((n) => n.startsWith("skirt"));
  const shell = ["body", "panelFront", "panelBack", "panelFrontLow", "panelBackLow", "panelSideL", "panelSideR"];
  const pocket = Object.keys(P).filter((n) => n.startsWith("pocketVolume"));
  for (const t of ["trackL", "trackR"]) for (const n of ["chassis", ...shell, ...shroud, ...skirts, ...arms]) out.push([t, n]);
  for (const n of [...pocket, ...arms, "panelFront", "panelBack", "panelSideL", "panelSideR", ...shroud]) out.push(["head", n]);
  for (const a of arms) for (const n of [...pocket, ...shroud.filter((x) => /Top|Outer/.test(x))]) out.push([a, n]);
  for (const k of skirts) out.push([k, "chassis"]);
  if (rig.fits) out.push(...rig.fits);      // the repair parts of the patched look, listed where they are made
  return out.filter(([a, b]) => P[a] && P[b]);
}

export function review(pet, steps = 50) {
  pet.motion.active.length = 0; pet.target = null; pet.manual = {};   // review the path itself, not a clip that happens to be playing
  const rig = pet.rig, found = [], saved = { p: pet.transform.p, dir: pet.transform.dir, state: pet.transform.state };
  const list = pairs(rig);
  for (let i = 0; i <= steps; i++) {
    const p = i / steps;
    pet.transform.scrub(p); pet.update(0.0001); rig.root.updateMatrixWorld(true);
    const box = {};
    const get = (n) => (box[n] ??= obbOf(rig.parts[n]));
    for (const [a, b] of list) if (get(a).intersectsOBB(get(b))) found.push({ p, a, b });
  }
  const closure = closureCheck(pet);
  pet.transform.scrub(saved.p); pet.transform.dir = saved.dir; pet.transform.state = saved.state; pet.update(0.0001);
  // merge into ranges per pair
  const byPair = new Map();
  for (const f of found) { const k = f.a + " × " + f.b; const r = byPair.get(k) || { pair: k, from: f.p, to: f.p, n: 0 }; r.from = Math.min(r.from, f.p); r.to = Math.max(r.to, f.p); r.n++; byPair.set(k, r); }
  return { steps, checked: list.length, overlaps: [...byPair.values()], closure };
}

// The entrance: the same pairs, frame by frame, from the closed box to standing.
export function entryReview(pet, fps = 30) {
  pet.motion.active.length = 0; pet.manual = {}; pet.autonomous = false; pet.transform.scrub(1); pet.update(1 / fps); pet.enter();
  const list = pairs(pet.rig), found = new Map(); let eyes = 9, n = 0;
  for (; n < fps * 12 && pet.transform.state !== "deployed"; n++) {
    pet.update(1 / fps); pet.rig.root.updateMatrixWorld(true); const box = {}, get = (k) => (box[k] ??= obbOf(pet.rig.parts[k]));
    if (pet.transform.state === "cube") eyes = Math.min(eyes, pet.pose.headSink);
    for (const [a, b] of list) if (get(a).intersectsOBB(get(b))) found.set(a + " × " + b, (found.get(a + " × " + b) || 0) + 1);
  }
  return { frames: n, checked: list.length, overlaps: [...found], up: eyes, state: pet.transform.state, face: pet.face.name };
}

// Closed box at p = 1: the tracks must sit fully inside the outer walls, the walls must be flush, and the seams
// between plates must be real but small gaps. Numbers in metres, measured on world-space bounding boxes.
export function closureCheck(pet) {
  const rig = pet.rig; pet.transform.scrub(1); pet.update(0.0001); rig.root.updateMatrixWorld(true);
  const geo = (n) => { const m = rig.parts[n]; m.geometry.computeBoundingBox(); return m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); };
  const tr = geo("trackL").union(geo("trackR"));
  const out = { L: geo("shroudOuterL2"), R: geo("shroudOuterR2"), F: geo("skirtF3"), B: geo("skirtB3"), front: geo("panelFront"), back: geo("panelBack") };
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const res = {
    trackClear: { side: r3(Math.min(out.R.min.x - tr.max.x, tr.min.x - out.L.max.x)), front: r3(out.F.min.z - tr.max.z), back: r3(tr.min.z - out.B.max.z) },
    frontFlush: r3(Math.abs(geo("skirtF0").max.z - out.front.max.z)), backFlush: r3(Math.abs(geo("skirtB0").min.z - out.back.min.z)),
    shroudFrontFlush: r3(Math.abs(geo("shroudFrontR0").max.z - out.front.max.z)),
    onGround: r3(Math.min(out.L.min.y, out.F.min.y)),
    width: r3(geo("shroudOuterR0").max.x - geo("shroudOuterL0").min.x), depth: r3(out.front.max.z - out.back.min.z), height: r3(geo("shroudTopR").max.y),
  };
  res.tracksInside = res.trackClear.side > 0 && res.trackClear.front > 0 && res.trackClear.back > 0;
  res.ok = res.tracksInside && res.frontFlush <= 0.004 && res.backFlush <= 0.004 && res.shroudFrontFlush <= 0.004 && res.onGround >= -0.003 && res.onGround <= 0.012;
  return res;
}

// Flex arm collision shapes: the tube and the cuff are round, so they are checked as chains of spheres (world space);
// the claw fingers as a box.
const _s = new THREE.Sphere();
export function tubeSpheres(arm) { arm.root.updateMatrixWorld(true); return arm.pts.map((p) => p.clone().applyMatrix4(arm.root.matrixWorld)); }
export function cuffSpheres(arm) { arm.hand.updateMatrixWorld(true); return [0.1, 0.14, 0.18].map((y) => new THREE.Vector3(0, y, 0).applyMatrix4(arm.hand.matrixWorld)); }
const CUFF_R = 0.05, TUBE_R = 0.045;
const hitSpheres = (box, pts, r) => pts.some((c) => box.intersectsSphere(_s.set(c, r)));
const near = (a, ra, b, rb) => a.some((p) => b.some((q) => p.distanceTo(q) < ra + rb));

// Clip review: play a clip in simulated time and check both flex arms (tube, cuff, claw) and the carried book against
// the body, head, drawer and each other. Claw fingers on the book are contacts by design; cuffs and tubes stay off it.
export function clipReview(pet, name, fps = 30) {
  pet.motion.active.length = 0; pet.target = null; pet.manual = {}; pet.autonomous = false;
  const P = pet.rig.parts, A = pet.rig.arms;
  const book = ["bookSpine", "bookCoverL", "bookCoverR", "bookPagesL", "bookPagesR"];
  const still = ["head", "body", "panelFront", "panelFrontSideL", "panelFrontSideR", "panelFrontLow", "panelSideL", "panelSideR", "pocketFront", "pocketWallL", "pocketWallR", "pocketTray",
    "panelBack", "panelBackLow", "trackL", "trackR", "shroudOuterL0", "shroudOuterR0", "shroudFrontL0", "shroudFrontR0", "rimF", "rimL", "rimR", "gear", "gearHub", "door", "key", "potCan", "potLeaves", ...(name === "mend" ? [] : ["driverGrip"])].filter((n) => P[n]);
  const found = new Map(), note = (k, i) => { const r = found.get(k) || { pair: k, from: i / fps, to: i / fps, n: 0, at: [] }; r.to = i / fps; r.n++; if (r.at.length < 60) r.at.push(+(i / fps).toFixed(2)); found.set(k, r); };
  pet.play(name, { force: true });
  const dur = pet.motion.active[0]?.clip.dur ?? 0;
  for (let i = 0, n = Math.ceil(dur * fps) + 2; i < n; i++) {
    pet.update(1 / fps); pet.rig.root.updateMatrixWorld(true);
    const box = {}, get = (k) => (box[k] ??= obbOf(P[k])), held = pet.held;
    const tube = { L: tubeSpheres(A.L), R: tubeSpheres(A.R) }, cuff = { L: cuffSpheres(A.L), R: cuffSpheres(A.R) };
    if (held) for (const b of book) for (const t of still) if (get(b).intersectsOBB(get(t))) note(b + " × " + t, i);
    if (P.potCan) for (const b of ["potCan", "potLeaves"]) for (const t of [...still.filter((x) => !x.startsWith("pot") && x !== "pocketTray"), ...book]) if (get(b).intersectsOBB(get(t))) note(b + " × " + t, i);
    for (const side of ["L", "R"]) {
      const o = side === "L" ? "R" : "L", targets = [...still.filter((t) => t !== "panelSide" + side), ...(held ? book : [])];
      const mine = (t) => name === "plant" && (side === "R" ? t === "potCan" : t === "potLeaves");      // touching these is the point
      for (const t of still) if (!mine(t) && get("claw" + side).intersectsOBB(get(t))) note("claw" + side + " × " + t, i);
      for (const t of targets) {
        if (hitSpheres(get(t), cuff[side], CUFF_R)) note("cuff" + side + " × " + t, i);
        if (hitSpheres(get(t), tube[side], TUBE_R)) note("tube" + side + " × " + t, i);
      }
      if (hitSpheres(get("claw" + o), tube[side], TUBE_R) || hitSpheres(get("claw" + o), cuff[side], CUFF_R)) note("arm" + side + " × claw" + o, i);
    }
    if (near(tube.L, TUBE_R, tube.R, TUBE_R) || near(cuff.L, CUFF_R, cuff.R, CUFF_R) || near(tube.L, TUBE_R, cuff.R, CUFF_R) || near(cuff.L, CUFF_R, tube.R, TUBE_R)) note("armL × armR", i);
    if (get("clawL").intersectsOBB(get("clawR"))) note("clawL × clawR", i);
  }
  return { clip: name, checked: still.length * 6 + book.length * (still.length + 4) + 4, frames: Math.ceil(dur * fps), overlaps: [...found.values()].map((r) => ({ ...r, from: +r.from.toFixed(2), to: +r.to.toFixed(2) })) };
}

// Endurance: stow and deploy N times in simulated time; after each round the pose must be back at the start
// (within a small tolerance) and contain no invalid numbers. Covers the logic of A04; the visual part is the video.
export function loopTest(pet, rounds = 20) {
  const results = [];
  const before = JSON.stringify(roundPose(pet.pose));
  for (let r = 0; r < rounds; r++) {
    pet.requestTransform("stow");
    for (let i = 0; i < 400 && pet.transform.state !== "cube"; i++) pet.update(1 / 60);
    const cube = pet.transform.state === "cube";
    pet.requestTransform("deploy");
    for (let i = 0; i < 400 && pet.transform.state !== "deployed"; i++) pet.update(1 / 60);
    for (let i = 0; i < 30; i++) pet.update(1 / 60);
    const bad = Object.values(pet.pose).some((v) => !Number.isFinite(v));
    results.push({ round: r + 1, reachedCube: cube, back: pet.transform.state === "deployed", finite: !bad });
  }
  const after = JSON.stringify(roundPose(pet.pose));
  return { rounds, passed: results.filter((x) => x.reachedCube && x.back && x.finite).length, sameEndPose: before === after, results };
}
const roundPose = (p) => Object.fromEntries(Object.entries(p).filter(([k]) => !["bodyY", "lHy", "rHy", "headYaw", "headPitch"].includes(k)).map(([k, v]) => [k, Math.round(v * 100) / 100]));
