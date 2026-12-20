// Collision review for the cube path (brief 3: check volume with simple geometry before changing the structure).
// Each part is an oriented box from its own geometry; we walk p from 0 to 1 and list pairs that overlap.
import * as THREE from "../vendor/three.js";
import { OBB } from "../vendor/obb.js";

const SHRINK = 0.006; // parts that only touch are fine

function obbOf(mesh) {
  mesh.geometry.computeBoundingBox();
  const b = mesh.geometry.boundingBox.clone(); b.min.addScalar(SHRINK); b.max.addScalar(-SHRINK);
  return new OBB().fromBox3(b).applyMatrix4(mesh.matrixWorld);
}

// Pairs that must never overlap. Tiles are checked only once they move (while stored, they share the body's inside:
// that storage volume is a separate open item in the report).
export function pairs(rig) {
  const P = rig.parts, out = [];
  const arms = ["upperArmL", "foreArmL", "upperArmR", "foreArmR"];
  for (const t of ["trackL", "trackR"]) {
    out.push([t, "body"], [t, "chassis"], [t, "lidL"], [t, "lidR"]);
    for (const a of arms) out.push([t, a]);
  }
  const pocket = ["pocketVolume0", "pocketVolume1", "pocketVolume2"];
  out.push(["head", "lidL"], ["head", "lidR"]);
  for (const v of pocket) out.push(["head", v]);
  for (const a of arms) { out.push(["head", a], ["lidL", a], ["lidR", a]); for (const v of pocket) out.push([v, a]); }
  return out.filter(([a, b]) => P[a] && P[b]);
}

export function review(pet, steps = 50) {
  pet.motion.active.length = 0; pet.target = null; pet.manual = {};   // review the path itself, not a clip that happens to be playing
  const rig = pet.rig, found = [], saved = { p: pet.transform.p, dir: pet.transform.dir, state: pet.transform.state };
  const list = pairs(rig), tileTargets = ["trackL", "trackR", "lidL", "lidR", "upperArmL", "foreArmL", "upperArmR", "foreArmR", "pocketFront"];
  for (let i = 0; i <= steps; i++) {
    const p = i / steps;
    pet.transform.scrub(p); pet.update(0.0001); rig.root.updateMatrixWorld(true);
    const box = {};
    const get = (n) => (box[n] ??= obbOf(rig.parts[n]));
    for (const [a, b] of list) if (get(a).intersectsOBB(get(b))) found.push({ p, a, b });
    if (pet.pose.tiles > 0.001) for (const t of rig.tiles) {
      const tb = obbOf(t);
      for (const n of tileTargets) if (rig.parts[n] && tb.intersectsOBB(get(n))) found.push({ p, a: "tile " + t.userData.ax + (t.userData.sg > 0 ? "+" : "-"), b: n });
    }
  }
  pet.transform.scrub(saved.p); pet.transform.dir = saved.dir; pet.transform.state = saved.state; pet.update(0.0001);
  // merge into ranges per pair
  const byPair = new Map();
  for (const f of found) { const k = f.a + " × " + f.b; const r = byPair.get(k) || { pair: k, from: f.p, to: f.p, n: 0 }; r.from = Math.min(r.from, f.p); r.to = Math.max(r.to, f.p); r.n++; byPair.set(k, r); }
  return { steps, checked: list.length, overlaps: [...byPair.values()] };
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
