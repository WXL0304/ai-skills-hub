// XL-01 runtime: joins the pose contract, clips, transform, face and behaviour, and turns the pose into the 3D rig.
// Rendering, camera and page wiring stay outside (the Lab now, the site overlay in P4).
import * as THREE from "../vendor/three.js";
import { buildRobot, DIM } from "./rig.js";
import { REST, clampPose, smooth, lerp, lockEase } from "./pose.js";
import { shapeTube, FLEX } from "./flexarm.js";
import { MotionPlayer, wrap } from "./motion.js";
import { CLIPS } from "./clips.js";
import { Transformer, phaseAt } from "./transform.js";
import { FaceState } from "./expressions.js";
import { drawFace } from "./face.js";
import { Behavior, mulberry32 } from "./behavior.js";

const _e = new THREE.Euler(0, 0, 0, "YXZ"), _qs = new THREE.Quaternion(), _Y = new THREE.Vector3(0, 1, 0);
const quatOf = (pitch, yaw, roll, spin = 0, out = new THREE.Quaternion()) => out.setFromEuler(_e.set(pitch, yaw, roll, "YXZ")).multiply(_qs.setFromAxisAngle(_Y, spin));
const OPEN = 1.2;   // each book half turns up to 1.2 rad about its hinge (about 140° between the halves)
const easeIO = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// A loose sheet of the book at turn progress u (0 = lying on the right half, 1 = on the left half): the sheet turns
// about the spine and bends, the top outer corner leading, as if pulled by that corner. Book frame.
export function sheetGeom(u, a, i, B) {
  const W = B.W - 0.014, H = B.H - 0.016, e = easeIO(u);
  const offR = (B.sheets - i) * 0.0009, offL = (i + 1) * 0.0009, inner = B.T / 2 - 0.0015;   // inner face of a page block, from its hinge
  const bR = new THREE.Vector3(-(inner + offR), 0, 0).applyAxisAngle(_Y, -a).add(new THREE.Vector3(B.T / 2, 0, 0));
  const bL = new THREE.Vector3(inner + offL, 0, 0).applyAxisAngle(_Y, a).add(new THREE.Vector3(-B.T / 2, 0, 0));
  const base = bR.lerp(bL, e), psi = lerp(-a, a, e), k = 1.15 * Math.sin(Math.PI * u);
  const theta = (d, y) => psi + k * Math.pow(d / W, 1.5) * (0.55 + 0.45 * (y / H + 0.5));
  const lift = 0.16 * Math.sin(Math.PI * u);                // the pinched corner is pulled up over the top edge
  const point = (d, y, out = new THREE.Vector3()) => {      // integrate along the sheet from the spine
    const n = 12, h = d / n; out.set(base.x, y + lift * Math.pow(d / W, 2) * Math.max(0, y / H + 0.5) ** 2, base.z);
    for (let j = 0; j < n; j++) { const t = theta((j + 0.5) * h, y); out.x += -Math.sin(t) * h; out.z += -Math.cos(t) * h; }
    return out;
  };
  return { W, H, theta, point };
}

const HALF_TRACK = DIM.track.x;

export class Pet {
  constructor({ seed = 1, outlines = true } = {}) {
    this.rig = buildRobot({ outlines });
    this.object = this.rig.root;
    this.seed = seed;
    this.face = new FaceState(mulberry32(seed + 1)); this.rand = mulberry32(seed + 2);
    this.motion = new MotionPlayer(CLIPS);
    this.motion.onEvent = (type, data, clip) => this.#event(type, data, clip);
    this.transform = new Transformer();
    this.behavior = new Behavior({ seed });
    this.autonomous = false;
    this.manual = {};            // Lab sliders: channel -> value (wins over everything except the transform)
    this.pose = { ...REST };
    this.pos = new THREE.Vector3(); this.heading = 0; this.target = null; this.bounds = 2.4;
    this.trackOffset = { L: 0, R: 0 };
    this.look = { yaw: 0, pitch: 0, want: null };  // soft head tracking
    this.time = 0; this.events = []; this.blush = 0; this.prop = null; this.held = false; this.reduced = false;
    this.pendingTransform = null;
    this.#applyPose(this.pose, 0);
  }

  on(fn) { this.listener = fn; }
  #emit(type, detail) { this.events.push({ t: +this.time.toFixed(2), type, detail }); if (this.events.length > 300) this.events.shift(); this.listener?.(type, detail); }

  play(name, opts) {
    if (this.transform.p > 0) { this.#emit("rejected", `${name}: not deployed`); return { ok: false, reason: "not deployed" }; }
    if (this.reduced && ["spin", "celebrate", "startle"].includes(name)) { this.#emit("rejected", `${name}: reduced motion`); return { ok: false, reason: "reduced motion" }; }
    const r = this.motion.play(name, opts);
    this.#emit(r.ok ? "clip" : "rejected", r.ok ? name : `${name}: ${r.reason}`);
    return r;
  }
  setExpression(name) { this.face.set(name); this.#emit("face", name); }
  requestTransform(kind) {
    if (this.motion.playing.includes("book") && kind !== "deploy") { this.pendingTransform = kind; this.#emit("transform", `${kind}: waits for the book to go back`); return true; }
    if (kind !== "deploy" && kind !== "cancel") this.motion.stopAll();
    const ok = this.transform.request(kind, this.pose);
    this.#emit("transform", ok ? kind : `${kind}: already there`);
    return ok;
  }
  goTo(x, z, speed = 0.5) { this.target = { x, z, speed }; }

  #event(type, data, clip) {
    if (type === "face") this.face.set(data);
    if (type === "blush") this.blush = data;
    if (type === "gaze") { this.face.clipGazeTo = { x: data[0], y: data[1] }; this.gazeClip = clip; }
    this.#emit("clip-event", `${clip}: ${type} ${data}`);
  }
  // The book: while the book clip holds it (bookHeld > 0.5) it sits at its keyed pose in the body frame; otherwise it
  // stands in the drawer. The clip hands over at a pose that matches the drawer exactly, so nothing jumps.
  #putBack() {
    const b = this.rig.book, h = this.rig.bookHome; this.held = false;
    h.parent.attach(b); this.prop = { obj: b, from: b.position.clone(), fromQ: b.quaternion.clone(), to: h.position.clone(), toQ: h.quaternion.clone(), t: 0 };
  }

  update(dt, world = {}) {
    dt = Math.min(dt, 1 / 15);
    this.time += dt;
    // 1. behaviour (only when deployed and not driven by hand)
    if (this.autonomous && this.transform.state === "deployed") {
      const d = this.behavior.update(dt, { busy: this.motion.playing.length > 0 || !!this.target, busyTransform: this.transform.busy, pointer: world.pointer, userBusy: world.userBusy });
      if (d) this.#act(d, world);
    }
    // 2. base pose: rest + idle life + head tracking + locomotion toward a target
    const pose = { ...REST };
    const idle = this.reduced ? 0 : 1;
    pose.bodyY += Math.sin(this.time * 1.6) * 0.006 * idle;
    pose.lHy += Math.sin(this.time * 1.1) * 0.012 * idle; pose.rHy += Math.sin(this.time * 1.1 + 1) * 0.012 * idle;
    if (this.look.want) { this.look.yaw = lerp(this.look.yaw, this.look.want.yaw, 1 - Math.exp(-dt * 4)); this.look.pitch = lerp(this.look.pitch, this.look.want.pitch, 1 - Math.exp(-dt * 4)); }
    else { this.look.yaw = lerp(this.look.yaw, 0, 1 - Math.exp(-dt * 2)); this.look.pitch = lerp(this.look.pitch, 0, 1 - Math.exp(-dt * 2)); }
    pose.headYaw += this.look.yaw; pose.headPitch += this.look.pitch;
    if (this.target) {
      const dx = this.target.x - this.pos.x, dz = this.target.z - this.pos.z, dist = Math.hypot(dx, dz);
      const want = Math.atan2(dx, dz); let err = ((want - this.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (this.target.backwards) err = ((want + Math.PI - this.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      if (dist < 0.06) this.target = null;
      else { pose.driveW = Math.max(-1.6, Math.min(1.6, err * 3)); pose.driveV = Math.abs(err) < 0.35 ? (this.target.backwards ? -1 : 1) * Math.min(this.target.speed, dist * 1.5) : 0; }
    }
    // 3. clips, 4. hand-set channels, 5. transform (owns its channels while not fully deployed)
    this.motion.update(dt, pose);
    Object.assign(pose, this.manual);
    this.transform.update(dt);
    if (this.transform.p > 0) Object.assign(pose, this.transform.pose());
    else if (this.pendingTransform && !this.motion.playing.includes("book")) { const k = this.pendingTransform; this.pendingTransform = null; this.requestTransform(k); }
    clampPose(pose);
    this.pose = pose;
    // locomotion: tracks follow the drive command (differential), position stays inside the stage
    const v = this.transform.p > 0 ? 0 : pose.driveV, w = this.transform.p > 0 ? 0 : pose.driveW;
    this.heading += w * dt;
    this.pos.x += Math.sin(this.heading) * v * dt; this.pos.z += Math.cos(this.heading) * v * dt;
    const r = Math.hypot(this.pos.x, this.pos.z); if (r > this.bounds) this.pos.multiplyScalar(this.bounds / r);
    const dBase = wrap(pose.baseYaw - (this.lastBaseYaw ?? pose.baseYaw)); this.lastBaseYaw = pose.baseYaw;
    this.trackOffset.L += (v - w * HALF_TRACK) * dt - dBase * HALF_TRACK;
    this.trackOffset.R += (v + w * HALF_TRACK) * dt + dBase * HALF_TRACK;
    this.trackSpeed = { L: v - w * HALF_TRACK, R: v + w * HALF_TRACK };
    // props easing
    const wantHeld = pose.bookHeld > 0.5 && this.motion.playing.includes("book");
    if (wantHeld && !this.held) { this.held = true; this.prop = null; this.rig.nodes.body.add(this.rig.book); }
    else if (!wantHeld && this.held) this.#putBack();            // handed back (or the clip was cut short: eased home)
    if (this.prop) { const p = this.prop; p.t = Math.min(1, p.t + dt / 0.2); const s = smooth(p.t); p.obj.position.lerpVectors(p.from, p.to, s); p.obj.quaternion.slerpQuaternions(p.fromQ, p.toQ, s); if (p.t >= 1) this.prop = null; }
    // face (a clip's gaze ends with the clip)
    if (this.gazeClip && !this.motion.playing.includes(this.gazeClip)) { this.face.clipGazeTo = { x: 0, y: 0 }; this.gazeClip = null; }
    const e = this.face.update(dt); e.blush = Math.max(e.blush, this.blush);
    this.#applyPose(pose, dt);
    const ctx = this.rig.faceCanvas.getContext("2d"); drawFace(ctx, e, { time: this.time }); this.rig.faceTex.needsUpdate = true;
  }

  #act(d, world) {
    const p = world.pointer;
    this.#emit("decide", `${d.do}: ${d.why}`);
    switch (d.do) {
      case "startle": {
        this.motion.stopAll(); this.target = null; this.play("startle", { force: true });
        if (p?.present) { const away = Math.atan2(this.pos.x - p.x, this.pos.z - p.z); this.target = { x: this.pos.x + Math.sin(away) * 0.6, z: this.pos.z + Math.cos(away) * 0.6, speed: 0.6, backwards: true }; }
        break;
      }
      case "peek": this.play("peek"); break;
      case "approach": if (p?.present) { const k = Math.max(0, (p.dist - 1.0) / p.dist); this.goTo(this.pos.x + (p.x - this.pos.x) * k, this.pos.z + (p.z - this.pos.z) * k, 0.25); this.face.set("curious"); } break;
      case "wander": { const a = this.rand() * Math.PI * 2, r = this.rand() * this.bounds * 0.8; this.goTo(Math.sin(a) * r, Math.cos(a) * r, 0.4); break; }
      case "sleepy": this.face.set("sleepy"); break;
      case "sleep": this.face.set("sleeping"); break;
      default: this.play(d.do);
    }
  }

  wake() { this.behavior.wake(); this.face.set("surprised"); setTimeout(() => this.face.set("happy"), 500); setTimeout(() => this.face.set("neutral"), 1600); }

  // Pointer seen from the robot: gaze follows it (head turns a little, eyes the rest).
  lookAt(point) {
    if (!point) { this.look.want = null; this.face.gaze = { x: 0, y: 0 }; return; }
    const dx = point.x - this.pos.x, dz = point.z - this.pos.z;
    let yaw = Math.atan2(dx, dz) - this.heading; yaw = ((yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    const turn = Math.max(-1.1, Math.min(1.1, yaw));
    this.look.want = { yaw: turn * 0.7, pitch: Math.max(-0.2, Math.min(0.25, (point.y ?? 0) < 1 ? 0.12 : -0.1)) };
    this.face.gaze = { x: Math.max(-1, Math.min(1, turn * 0.6)), y: 0 };
  }

  #applyPose(P, dt) {
    const R = this.rig, N = R.nodes, D = DIM, T = R.tracks;
    R.root.position.copy(this.pos); R.root.rotation.y = this.heading;
    N.base.rotation.y = P.baseYaw;
    for (const side of ["L", "R"]) T[side].place(this.trackOffset[side]);   // tracks never leave the base
    const bodyWorldY = D.body.y + P.bodyY;
    N.upper.position.y = bodyWorldY; N.upper.rotation.set(P.bodyLean, 0, P.bodyRoll);
    // side shrouds: slide out, then the top section rises to the final top and the bottom one drops to the floor.
    // Extended sections hold their height above the ground, so the body then slides down between them.
    const S = D.shroud, top = D.body.y - D.body.drop + D.body.h + D.body.lid;          // final top of the box, above ground
    const finalY = [top - S.h, top - 2 * S.h + 0.005, 0.001];                           // bottom of each section, above ground
    for (const side of ["L", "R"]) {
      const sh = R.shrouds[side];
      sh.group.position.x = sh.s * (P.shroud - 1) * S.out;
      sh.sections.forEach((sec, k) => { sec.position.y = lerp(0, finalY[k] - bodyWorldY, P.shroudExt); });
    }
    // skirts: step forward out of the body, then the three plates drop to the floor in front of the track ends
    const K = D.skirt, fwd = smooth(Math.min(1, P.skirt * 3)), down = smooth(Math.max(0, (P.skirt - 0.2) / 0.8));
    for (const side of ["F", "B"]) {
      const sk = R.skirts[side], zFinal = D.body.d / 2 - K.t / 2 - 0.001;   // 1 mm behind the face: no z-fighting while still inside
      sk.plates.forEach((pl, k) => {
        const z = zFinal - k * K.t, y0 = 0.015, y1 = (D.body.y - D.body.drop) - bodyWorldY - (k + 1) * (K.h - 0.0025) + 0.0025;
        pl.position.set(0, lerp(y0, y1, down) + K.h / 2, sk.s * lerp(z - K.back, z, fwd));
      });
    }
    N.headMount.position.set(0, D.body.h + D.body.lid - P.headSink, 0); N.headMount.rotation.y = P.headYaw;
    N.headTilt.rotation.set(P.headPitch, 0, P.headRoll);
    N.pocket.rotation.x = P.pocket;
    this.#applyBook(P);
    for (const side of ["L", "R"]) this.#applyArm(P, side);
    // vines: leaves sway a little on their own pivots (secondary motion), more when moving
    const sway = this.reduced ? 0 : 1, move = Math.min(1, Math.abs(P.driveV) + Math.abs(P.driveW) * 0.4 + Math.abs(P.bodyY) * 4);
    for (const l of R.leaves) { l.piv.rotation.x = l.base.x + Math.sin(this.time * 2.2 + l.phase) * l.amp * (0.4 + move) * sway; }
  }

  #applyBook(P) {
    const R = this.rig, b = R.book, B = DIM.book, a = P.bookOpen * OPEN, ud = b.userData;
    if (this.held) { b.position.set(P.bookX, P.bookY, P.bookZ); quatOf(P.bookPitch, P.bookYaw, P.bookRoll, 0, b.quaternion); }
    ud.halves.R.hinge.rotation.y = -a; ud.halves.L.hinge.rotation.y = a;
    ud.sheets.forEach((m, i) => {
      const u = Math.min(1, Math.max(0, P.pageTurn - i)), g = sheetGeom(u, a, i, B), pos = m.geometry.attributes.position, v = new THREE.Vector3();
      if (!m.userData.grid) { m.userData.grid = []; for (let j = 0; j < pos.count; j++) m.userData.grid.push([pos.getX(j) + 0.5, pos.getY(j)]); }
      m.userData.grid.forEach(([fx, fy], j) => { g.point(fx * g.W, fy * g.H, v); pos.setXYZ(j, v.x, v.y, v.z); });
      pos.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingBox();
    });
    R.nodes.body.updateMatrixWorld(true);
  }
  // Frame of a contact on the book, in the body frame: offset (C*) in the book frame, optionally carried by one half's hinge.
  #bookFrame(out) { const R = this.rig; R.root.updateMatrixWorld(true); return out.copy(R.nodes.body.matrixWorld).invert().multiply(R.book.matrixWorld); }
  #contact(P, k, side, pos, quat) {
    const B = DIM.book, sx = side === "R" ? 1 : -1, phi = P[k + "Hinge"] * (side === "R" ? -1 : 1) * P.bookOpen * OPEN;
    const hinge = new THREE.Vector3(sx * B.T / 2, 0, 0);
    pos.set(P[k + "Cx"], P[k + "Cy"], P[k + "Cz"]).sub(hinge).applyAxisAngle(_Y, phi).add(hinge);
    quatOf(P[k + "Cpitch"], P[k + "Cyaw"], P[k + "Croll"], 0, quat).premultiply(new THREE.Quaternion().setFromAxisAngle(_Y, phi));
  }
  #pageCorner(P, pos, quat) {
    const B = DIM.book, i = Math.round(P.rPageIdx), u = Math.min(1, Math.max(0, P.pageTurn - i)), g = sheetGeom(u, P.bookOpen * OPEN, i, B);
    const d = g.W - 0.03, y = g.H / 2 - 0.022; g.point(d, y, pos);
    // pinch across the sheet; the cuff leans up and out to the right, where this arm comes from
    const t = g.theta(d, y), X = new THREE.Vector3(Math.cos(t), 0, -Math.sin(t)), v = new THREE.Vector3(0.75, 1, 0.15);
    const Yv = v.sub(X.clone().multiplyScalar(v.dot(X))).normalize(), Zv = new THREE.Vector3().crossVectors(X, Yv);
    quat.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Yv, Zv));
  }
  #applyArm(P, side) {
    const R = this.rig, D = DIM, a = R.arms[side], s = a.s, k = side.toLowerCase();
    const tin = smooth(Math.min(1, P[k + "Tuck"] * 1.7)), tdown = smooth(Math.max(0, (P[k + "Tuck"] - 0.4) / 0.6)); // in through the slot, then down
    a.root.position.set(s * (D.arm.socketX - tin * 0.47), D.arm.shoulderY + 0.06 * tin - tdown * 0.5, D.arm.socketZ - tdown * 0.12);
    const pos = new THREE.Vector3(s * P[k + "Hx"], P[k + "Hy"], P[k + "Hz"]), quat = quatOf(P[k + "Hpitch"], s * P[k + "Hyaw"], s * P[k + "Hroll"], s * P[k + "Hspin"]);
    const att = P[k + "Attach"], pg = side === "R" ? P.rPage : 0;
    if (att > 0 || pg > 0) {
      const M = this.#bookFrame(new THREE.Matrix4()), cp = new THREE.Vector3(), cq = new THREE.Quaternion(), mq = new THREE.Quaternion().setFromRotationMatrix(M);
      const toArm = (p, q) => { p.applyMatrix4(M).sub(a.root.position); q.premultiply(mq); };
      if (att > 0) { this.#contact(P, k, side, cp, cq); toArm(cp, cq); pos.lerp(cp, att); quat.slerp(cq, att); }
      if (pg > 0) { this.#pageCorner(P, cp, cq); toArm(cp, cq); pos.lerp(cp, pg); quat.slerp(cq, pg); }
    }
    a.hand.position.copy(pos); a.hand.quaternion.copy(quat);
    const ey = P[k + "ExitYaw"], ep = P[k + "ExitPitch"];
    shapeTube(a, new THREE.Vector3(s * Math.cos(ep) * Math.cos(ey), -Math.sin(ep), Math.cos(ep) * Math.sin(ey)), P[k + "Bend"]);
    for (const f of a.fingers) f.pivot.rotation.z = f.f * (0.05 + P[k + "Claw"] * 0.45);
    if (a.tool) { // Morph Arm turret: claw closes, the turret turns half a turn (claw into the cuff, magnifier out), then latches
      const t = P.rTool, shut = smooth(Math.min(1, t / 0.2)), turn = lockEase(Math.min(1, Math.max(0, (t - 0.15) / 0.8)));
      if (shut > 0) for (const f of a.fingers) f.pivot.rotation.z *= 1 - shut;
      a.claw.rotation.x = Math.PI * turn; a.tool.rotation.x = Math.PI * (1 + turn);
    }
  }

  status() {
    return { state: this.transform.state, p: this.transform.p, phase: phaseAt(this.transform.p), clips: this.motion.playing, face: this.face.name, mood: this.behavior.mood, asleep: this.behavior.asleep, trackSpeed: this.trackSpeed };
  }
}
