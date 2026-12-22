// Reading review (book clip v4): plays the clip in simulated time and measures what the eye checks in slow motion,
// frame by frame: where the finger tips are against the book and the sheet, whether something always holds the book,
// where the eyes point, how far the arms reach and whether anything crosses the face screen.
// Used by tests/lab.browser.mjs and the Lab console (__lab.readingReview()).
import * as THREE from "../vendor/three.js";
import { OBB } from "../vendor/obb.js";
import { DIM } from "./rig.js";
import { sheetGeom, pagePoint, PINCH, GAZE } from "./pet.js";
import { CLIPS } from "./clips.js";
import { tubeSpheres, cuffSpheres } from "./collision.js";

const FINGER = { R: 0.046, r: 0.015, arc: Math.PI * 0.95 };
const OPEN = 1.2;
const BOOK = ["bookSpine", "bookCoverL", "bookCoverR", "bookPagesL", "bookPagesR"];

function obbRaw(mesh) {            // the part's own box, not shrunk (contacts are measured to the millimetre)
  mesh.geometry.computeBoundingBox();
  return new OBB().fromBox3(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
}
const _l = new THREE.Vector3(), _m = new THREE.Matrix3();
function signedDist(box, p) {      // < 0 inside the box
  _m.copy(box.rotation).transpose(); _l.copy(p).sub(box.center).applyMatrix3(_m);
  const dx = Math.abs(_l.x) - box.halfSize.x, dy = Math.abs(_l.y) - box.halfSize.y, dz = Math.abs(_l.z) - box.halfSize.z;
  const out = Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0));
  return out > 0 ? out : Math.max(dx, dy, dz);
}
// sphere centres along each finger (world), the first one is the tip
function fingerSpheres(arm) {
  return arm.fingers.map((f) => {
    const m = f.pivot.children[0]; m.updateMatrixWorld(true);
    return Array.from({ length: 9 }, (_, k) => { const a = (FINGER.arc * k) / 8; return new THREE.Vector3(FINGER.R * Math.cos(a), FINGER.R * Math.sin(a), 0).applyMatrix4(m.matrixWorld); });
  });
}

export function readingReview(pet, fps = 30) {
  pet.motion.active.length = 0; pet.target = null; pet.manual = {}; pet.autonomous = false;
  const R = pet.rig, P0 = R.parts, A = R.arms, B = DIM.book;
  pet.play("book", { force: true });
  const dur = pet.motion.active[0].clip.dur, n = Math.ceil(dur * fps) + 2;
  const r = { frames: n, held: 0, unsupported: 0, unsupportedAt: [], fingerIn: 0, fingerInAt: [], pressGap: [1, 0], spineGap: [1, 0], pinchFrames: 0, pinchErr: 0, pinchSides: true,
    gazeFrames: 0, gazeErr: 0, gazeClamped: 0, lineBreaks: 0, blinks: 0, holds: [], maxTube: 0, maxDetour: 0, screen: 0, bookTurn: 0, pitch: [9, -9], sheetJump: 0, handJump: 0 };
  const prevSheet = [], prevHand = { L: null, R: null }, toBody = new THREE.Matrix4();
  let hold = 0, lastX = null; const prevClaw = {};
  for (let i = 0; i < n; i++) {
    pet.update(1 / fps); R.root.updateMatrixWorld(true);
    const P = pet.pose, boxes = Object.fromEntries(BOOK.map((k) => [k, obbRaw(P0[k])]));
    toBody.copy(R.nodes.body.matrixWorld).invert();
    // fingers never inside the book; tips touching where a claw holds it
    const touching = { L: false, R: false };
    for (const side of ["L", "R"]) {
      const fs = fingerSpheres(A[side]);
      let tipGap = 1;
      for (const f of fs) {
        for (const c of f) for (const k of BOOK) { const pen = FINGER.r - signedDist(boxes[k], c); if (pen > r.fingerIn) r.fingerIn = pen; if (pen > 0.003) { const at = r.fingerInAt, t = +(i / fps).toFixed(2), last = at.find((e) => e[1] === side && e[2] === k && t - e[4] < 0.4); if (last) { last[4] = t; if (pen > last[3]) last[3] = +pen.toFixed(3); } else if (at.length < 12) at.push([t, side, k, +pen.toFixed(3), t]); } }
        for (const k of BOOK) tipGap = Math.min(tipGap, signedDist(boxes[k], f[0]) - FINGER.r);
      }
      const k = side.toLowerCase(), onBook = P[k + "Attach"] > 0.99 && !(side === "R" && P.rPage > 0.01);
      if (onBook && tipGap < 0.004) touching[side] = true;
      if (onBook && pet.held) {
        const steady = Math.abs(P[k + "Claw"] - (prevClaw[side] ?? -1)) < 1e-4, g = !steady ? null : side === "L" && Math.abs(P.lClaw - 0.5008) < 0.01 ? r.spineGap : Math.abs(P[k + "Claw"] - 0.85) < 0.01 ? r.pressGap : null;
        if (g) { g[0] = Math.min(g[0], tipGap); if (tipGap > g[1]) { g[1] = tipGap; g[2] = [+(i / fps).toFixed(2), side]; } }
      }
      prevClaw[side] = P[k + "Claw"];
      // hand speed (no jumps)
      const h = new THREE.Vector3().setFromMatrixPosition(A[side].hand.matrixWorld);
      if (prevHand[side]) r.handJump = Math.max(r.handJump, h.distanceTo(prevHand[side])); prevHand[side] = h;
      // arm reach and detour, nothing in front of the screen
      const tube = tubeSpheres(A[side]), cuffs = cuffSpheres(A[side]);
      if (A[side].length > r.maxTube) { r.maxTube = A[side].length; r.maxTubeAt = [+(i / fps).toFixed(2), side]; }
      const sock = new THREE.Vector3().setFromMatrixPosition(A[side].root.matrixWorld), end = cuffs[2];
      const det = A[side].length / Math.max(0.3, sock.distanceTo(end)); if (det > r.maxDetour) { r.maxDetour = det; r.maxDetourAt = [+(i / fps).toFixed(2), side]; }
      for (const q of [...tube, ...cuffs]) { const b = q.clone().applyMatrix4(toBody); if (Math.abs(b.x) < 0.45 && b.y > 1.0 && b.z > 0.3) { r.screen++; (r.screenAt ??= []).length < 6 && r.screenAt.push([+(i / fps).toFixed(2), side]); } }
    }
    if (pet.held) {
      r.held++;
      if (!touching.L && !touching.R) { r.unsupported++; if (r.unsupportedAt.length < 10) r.unsupportedAt.push(+(i / fps).toFixed(2)); }
      if (Math.abs(P.bookYaw) > 1e-6 || Math.abs(P.bookRoll) > 1e-6) r.bookTurn++;
      r.pitch[0] = Math.min(r.pitch[0], P.bookPitch); r.pitch[1] = Math.max(r.pitch[1], P.bookPitch);
    }
    // the pinched sheet sits between the two finger tips, one tip on each side
    if (P.rPage > 0.99 && P.rPageOff < 0.002 && P.rClaw < 0.35) {
      const a = P.bookOpen * OPEN, idx = Math.round(P.rPageIdx), g = sheetGeom(Math.min(1, Math.max(0, P.pageTurn - idx)), a, idx, B, P.pagePeel);
      const d = g.W + PINCH.d, y = -g.H / 2 + PINCH.y, M = R.book.matrixWorld;
      const c = g.point(d, y).applyMatrix4(M), nrm = g.point(d - 0.01, y).applyMatrix4(M).sub(c).cross(g.point(d, y + 0.01).applyMatrix4(M).sub(c)).normalize();
      const [t1, t2] = fingerSpheres(A.R).map((f) => f[0]);
      r.pinchFrames++; r.pinchErr = Math.max(r.pinchErr, t1.clone().add(t2).multiplyScalar(0.5).distanceTo(c));
      const s1 = t1.clone().sub(c).dot(nrm), s2 = t2.clone().sub(c).dot(nrm); if (Math.sign(s1) === Math.sign(s2)) { r.pinchSides = false; (r.pinchSidesAt ??= []).length < 8 && r.pinchSidesAt.push([+(i / fps).toFixed(2), +s1.toFixed(4), +s2.toFixed(4)]); }
    }
    // sheets move smoothly (no jumps)
    R.book.userData.sheets.forEach((m, j) => { const p = m.geometry.attributes.position, v = new THREE.Vector3(p.getX(p.count - 1), p.getY(p.count - 1), p.getZ(p.count - 1)).applyMatrix4(m.matrixWorld);
      if (prevSheet[j] && pet.held) r.sheetJump = Math.max(r.sheetJump, v.distanceTo(prevSheet[j])); prevSheet[j] = v; });
    // eyes on the page while reading: rebuild the eye ray from what the face shows and compare with the target
    if (P.readOn > 0.99 && pet.readTarget) {
      const e = pet.face.current, head = R.nodes.head.matrixWorld, eye = new THREE.Vector3(0, -0.01, DIM.head.d / 2);
      const t = pet.readTarget.clone().applyMatrix4(head.clone().invert()).sub(eye), dist = t.length();
      const yaw = e.gx * GAZE.x, down = e.gy * GAZE.y, ray = new THREE.Vector3(Math.sin(yaw) * Math.cos(down), -Math.sin(down), Math.cos(yaw) * Math.cos(down));
      r.gazeFrames++; if (P.bookOpen > 0.99 && (Math.abs(pet.face.read.x) >= 1 || Math.abs(pet.face.read.y) >= 1)) { r.gazeClamped++; (r.gazeClampedAt ??= []).length < 6 && r.gazeClampedAt.push([+(i / fps).toFixed(2), +pet.face.read.x.toFixed(2), +pet.face.read.y.toFixed(2)]); }
      if (P.bookOpen > 0.99 && P.readTurn < 0.01) r.gazeErr = Math.max(r.gazeErr, ray.multiplyScalar(dist).distanceTo(t));
      if (lastX !== null && P.readX < lastX - 0.2) r.lineBreaks++;
    }
    lastX = P.readX;
    // reading holds: the book open, the claw waiting off the corner, the eyes on the lines
    const reading = P.bookOpen > 0.99 && P.rPage > 0.99 && P.rPageOff > 0.069 && P.readTurn < 0.01 && P.rPageU < 0.001;
    if (reading) hold++; else if (hold) { r.holds.push(+(hold / fps).toFixed(2)); hold = 0; }
  }
  r.blinks = CLIPS.book.events.filter((e) => e[1] === "blink").length;
  for (const k of ["fingerIn", "pinchErr", "gazeErr", "maxTube", "maxDetour", "sheetJump", "handJump"]) r[k] = +r[k].toFixed(4);
  r.pressGap = r.pressGap.map((v) => (typeof v === "number" ? +v.toFixed(4) : v)); r.spineGap = r.spineGap.map((v) => (typeof v === "number" ? +v.toFixed(4) : v)); r.pitch = r.pitch.map((v) => +v.toFixed(3));
  return r;
}
