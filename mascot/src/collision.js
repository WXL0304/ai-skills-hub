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
  const arms = ["upperArmL", "foreArmL", "upperArmR", "foreArmR"];
  const shroud = Object.keys(P).filter((n) => n.startsWith("shroud"));
  const skirts = Object.keys(P).filter((n) => n.startsWith("skirt"));
  const shell = ["body", "panelFront", "panelBack", "panelFrontLow", "panelBackLow", "panelSideL", "panelSideR"];
  const pocket = Object.keys(P).filter((n) => n.startsWith("pocketVolume"));
  for (const t of ["trackL", "trackR"]) for (const n of ["chassis", ...shell, ...shroud, ...skirts, ...arms]) out.push([t, n]);
  for (const n of [...pocket, ...arms, "panelFront", "panelBack", "panelSideL", "panelSideR", ...shroud]) out.push(["head", n]);
  for (const a of arms) for (const n of [...pocket, ...shroud.filter((x) => /Top|Outer/.test(x))]) out.push([a, n]);
  for (const k of skirts) out.push([k, "chassis"]);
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

// Clip review: play a clip in simulated time and check the moving arm and the carried prop against the body.
export function clipReview(pet, name, fps = 30) {
  pet.motion.active.length = 0; pet.target = null; pet.manual = {}; pet.autonomous = false;
  const P = pet.rig.parts, movers = ["upperArmR", "foreArmR", "bookSpine", "bookCoverA", "bookCoverB"];
  const still = ["head", "body", "panelFront", "panelFrontSideR", "panelFrontLow", "panelSideR", "pocketFront", "trackR", "shroudOuterR0", "shroudFrontR0"];
  const list = []; for (const a of movers) for (const b of still) if (P[a] && P[b]) list.push([a, b]);
  const found = new Map(); pet.play(name, { force: true });
  const dur = pet.motion.active[0]?.clip.dur ?? 0;
  for (let i = 0, n = Math.ceil(dur * fps) + 2; i < n; i++) {
    pet.update(1 / fps); pet.rig.root.updateMatrixWorld(true);
    const box = {}, get = (k) => (box[k] ??= obbOf(P[k]));
    // while the book sits in its tray it is inside the pocket by design
    for (const [a, b] of list) { if (a.startsWith("book") && pet.rig.book.parent !== pet.rig.root) continue;
      if (get(a).intersectsOBB(get(b))) { const k = a + " × " + b, r = found.get(k) || { pair: k, from: i / fps, to: i / fps, n: 0 }; r.to = i / fps; r.n++; found.set(k, r); } }
  }
  return { clip: name, checked: list.length, frames: Math.ceil(dur * fps), overlaps: [...found.values()].map((r) => ({ ...r, from: +r.from.toFixed(2), to: +r.to.toFixed(2) })) };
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
const roundPose = (p) => Object.fromEntries(Object.entries(p).filter(([k]) => !["bodyY", "lShoulderPitch", "rShoulderPitch", "headYaw", "headPitch"].includes(k)).map(([k, v]) => [k, Math.round(v * 100) / 100]));
