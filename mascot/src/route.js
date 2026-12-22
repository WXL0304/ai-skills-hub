// Tube router for the flex arms. A clip only says where each claw goes; the tube's exit direction at the socket and
// its bend decide which way the hose loops. This planner tries those three numbers at each sample time and keeps the
// route that stays clear of the body, head, drawer, the other arm and a carried prop, does not hang in front of the
// face, and changes smoothly from the previous sample. Used offline for the book clip (tools/route-book.mjs); the
// same cost works for any future action that moves the claws.
import * as THREE from "../vendor/three.js";
import { shapeTube, FLEX } from "./flexarm.js";
import { obbOf, cuffSpheres } from "./collision.js";

const STILL = ["head", "body", "panelFront", "panelFrontSideL", "panelFrontSideR", "panelFrontLow", "panelSideL", "panelSideR", "pocketFront", "pocketWallL", "pocketWallR", "pocketTray",
  "trackL", "trackR", "shroudOuterL0", "shroudOuterR0", "shroudFrontL0", "shroudFrontR0", "rimF", "rimL", "rimR"];
const BOOK = ["bookSpine", "bookCoverL", "bookCoverR", "bookPagesL", "bookPagesR"];
const _s = new THREE.Sphere(), _d = new THREE.Vector3();

export function exitDir(s, yaw, pitch) { return new THREE.Vector3(s * Math.cos(pitch) * Math.cos(yaw), -Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)); }

// Cost of the current tube of one arm (lower is better). `ctx` holds world OBBs for this frame.
export function tubeCost(pet, side, ctx) {
  const arm = pet.rig.arms[side], other = pet.rig.arms[side === "L" ? "R" : "L"];
  arm.root.updateMatrixWorld(true);
  const pts = arm.pts.map((p) => p.clone().applyMatrix4(arm.root.matrixWorld));
  const toBody = pet.rig.nodes.body.matrixWorld.clone().invert();
  let hits = 0, face = 0, high = 0, near = 0;
  for (const c of pts) {
    _s.set(c, FLEX.tubeR - 0.004);
    for (const o of ctx.obbs) if (o.side !== side && o.box.intersectsSphere(_s)) { hits++; break; }
    for (const q of ctx.otherPts[side]) if (q.distanceTo(c) < 2 * FLEX.tubeR) { near++; break; }
    for (const q of ctx.cuffs[side]) if (q.distanceTo(c) < FLEX.tubeR + 0.054) { near++; break; }
    const b = _d.copy(c).applyMatrix4(toBody);                    // body frame
    if (Math.abs(b.x) < 0.5 && b.y > 1.0 && b.y < 1.75 && b.z > 0.2) face++;   // hanging in front of the screen
    if (b.y > 1.75) high++;
  }
  return hits * 20 + near * 20 + face * 6 + high * 0.6 + arm.length * 1.0;   // short arcs, never in front of the screen
}

function frameCtx(pet) {
  const P = pet.rig.parts; pet.rig.root.updateMatrixWorld(true);
  const obbs = STILL.filter((n) => P[n]).map((n) => ({ box: obbOf(P[n]), side: n === "panelSideL" ? "L" : n === "panelSideR" ? "R" : null }));
  if (pet.held) for (const n of BOOK) obbs.push({ box: obbOf(P[n]), side: null });
  for (const sd of ["L", "R"]) obbs.push({ box: obbOf(P["claw" + sd]), side: sd });
  return { obbs, otherPts: { L: [], R: [] }, cuffs: { L: cuffSpheres(pet.rig.arms.R), R: cuffSpheres(pet.rig.arms.L) } };
}

const YAWS = [-0.3, 0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6], PITCHES = [-1.0, -0.7, -0.4, -0.15, 0.1, 0.35, 0.6, 0.9], BENDS = [0.4, 0.6, 0.85, 1.1, 1.4, 1.8, 2.2];

// Play `name` and pick exit yaw/pitch and bend for both arms every `step` seconds. Returns { L: [[t, yaw, pitch, bend]], R: [...] }.
export function routeClip(pet, name, step = 0.25) {
  pet.motion.active.length = 0; pet.target = null; pet.manual = {}; pet.autonomous = false;
  pet.play(name, { force: true });
  const dur = pet.motion.active[0].clip.dur, fps = 60, out = { L: [], R: [] }, prev = { L: null, R: null };
  let next = 0;
  for (let i = 0; i <= Math.ceil(dur * fps) + 1; i++) {
    const t = i / fps;
    if (t + 1e-9 >= next) {
      next += step;
      const ctx = frameCtx(pet);
      for (const side of ["R", "L"]) {
        const arm = pet.rig.arms[side], other = side === "L" ? "R" : "L", k = side.toLowerCase();
        const om = pet.rig.arms[other]; om.root.updateMatrixWorld(true);
        ctx.otherPts[side] = om.pts.map((p) => p.clone().applyMatrix4(om.root.matrixWorld));
        let best = null;
        for (const y of YAWS) for (const p of PITCHES) for (const b of BENDS) {
          shapeTube(arm, exitDir(arm.s, y, p), b);
          let c = tubeCost(pet, side, ctx);
          const pr = prev[side];
          c += pr ? 1.2 * Math.abs(y - pr[0]) + 1.2 * Math.abs(p - pr[1]) + 0.8 * Math.abs(b - pr[2]) : 0;
          if (!best || c < best.c) best = { c, y, p, b };
        }
        shapeTube(arm, exitDir(arm.s, best.y, best.p), best.b);
        prev[side] = [best.y, best.p, best.b];
        out[side].push([+t.toFixed(3), best.y, best.p, best.b, +best.c.toFixed(2)]);
      }
    }
    pet.update(1 / fps);
  }
  return out;
}

// Repair pass: play the clip as planned; wherever a tube still touches something between two planned samples, plan
// one more sample at that frame (searching near the current route). Returns the extra samples.
export function repairClip(pet, name) {
  pet.motion.active.length = 0; pet.target = null; pet.manual = {}; pet.autonomous = false;
  pet.play(name, { force: true });
  const dur = pet.motion.active[0].clip.dur, fps = 30, out = { L: [], R: [] };
  for (let i = 0; i <= Math.ceil(dur * fps); i++) {
    pet.update(1 / fps);
    const t = (i + 1) / fps, ctx = frameCtx(pet);
    for (const side of ["R", "L"]) {
      const arm = pet.rig.arms[side], o = pet.rig.arms[side === "L" ? "R" : "L"], k = side.toLowerCase();
      o.root.updateMatrixWorld(true); ctx.otherPts[side] = o.pts.map((p) => p.clone().applyMatrix4(o.root.matrixWorld));
      const base = tubeCost(pet, side, ctx);
      if (base < 20) continue;
      const P = pet.pose, y0 = P[k + "ExitYaw"], p0 = P[k + "ExitPitch"], b0 = P[k + "Bend"];
      let best = null;
      for (let dy = -1.0; dy <= 1.01; dy += 0.125) for (let dp = -1.0; dp <= 1.01; dp += 0.125) for (const db of [-0.5, -0.25, 0, 0.25, 0.5]) {
        const y = y0 + dy, p = p0 + dp, b = Math.max(0.3, b0 + db);
        shapeTube(arm, exitDir(arm.s, y, p), b);
        const c = tubeCost(pet, side, ctx) + 0.8 * (Math.abs(dy) + Math.abs(dp)) + 0.5 * Math.abs(db);
        if (!best || c < best.c) best = { c, y, p, b };
      }
      shapeTube(arm, exitDir(arm.s, best.y, best.p), best.b);
      out[side].push([+t.toFixed(3), best.y, best.p, best.b, +best.c.toFixed(2)]);
    }
  }
  return out;
}
