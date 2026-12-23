// XL-01 runtime: joins the pose contract, clips, transform, face and behaviour, and turns the pose into the 3D rig.
// Rendering, camera and page wiring stay outside (the Lab now, the site overlay in P4).
import * as THREE from "../vendor/three.js";
import { buildRobot, DIM } from "./rig.js";
import { REST, clampPose, smooth, lerp, lockEase } from "./pose.js";
import { shapeTube, FLEX } from "./flexarm.js";
import { MotionPlayer, wrap, sample } from "./motion.js";
import { CLIPS } from "./clips.js";
import { Transformer, phaseAt, ENTRY } from "./transform.js";
import { FaceState } from "./expressions.js";
import { drawFace } from "./face.js";
import { Behavior, mulberry32 } from "./behavior.js";

const _e = new THREE.Euler(0, 0, 0, "YXZ"), _qs = new THREE.Quaternion(), _Y = new THREE.Vector3(0, 1, 0);
const quatOf = (pitch, yaw, roll, spin = 0, out = new THREE.Quaternion()) => out.setFromEuler(_e.set(pitch, yaw, roll, "YXZ")).multiply(_qs.setFromAxisAngle(_Y, spin));
const OPEN = 1.2;   // each book half turns up to 1.2 rad about its hinge (about 140° between the halves)
const easeIO = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// A loose sheet of the book at turn progress u (0 = lying on the right half, 1 = on the left half): the sheet turns
// about the spine and bends, the bottom outer corner (the one the right claw pinches) leading. `peel` (0..1) lifts that
// corner off the page block toward the reader, as the lower finger slides under it. Book frame.
const PEEL = 0.085, smooth01 = (t) => easeIO(Math.min(1, Math.max(0, t)));
export function sheetGeom(u, a, i, B, peel = 0) {
  const W = B.W - 0.014, H = B.H - 0.016, e = easeIO(u);
  const offR = (B.sheets - i) * 0.0009, offL = (i + 1) * 0.0009, inner = B.T / 2 - 0.0015;   // inner face of a page block, from its hinge
  const bR = new THREE.Vector3(-(inner + offR), 0, 0).applyAxisAngle(_Y, -a).add(new THREE.Vector3(B.T / 2, 0, 0));
  const bL = new THREE.Vector3(inner + offL, 0, 0).applyAxisAngle(_Y, a).add(new THREE.Vector3(-B.T / 2, 0, 0));
  const base = bR.lerp(bL, e), psi = lerp(-a, a, e), k = 1.15 * Math.sin(Math.PI * u);
  const theta = (d, y) => psi + k * Math.pow(d / W, 1.5) * (0.55 + 0.45 * (0.5 - y / H));
  const drop = 0.05 * Math.sin(Math.PI * u), pk = PEEL * peel;   // the pinched corner is pulled out a little over the bottom edge
  const point = (d, y, out = new THREE.Vector3()) => {      // integrate along the sheet from the spine
    const n = 12, h = d / n, fy = Math.max(0, 0.5 - y / H); out.set(base.x, y - drop * (d / W) ** 2 * fy * fy, base.z);
    for (let j = 0; j < n; j++) { const t = theta((j + 0.5) * h, y); out.x += -Math.sin(t) * h; out.z += -Math.cos(t) * h; }
    if (pk > 0) {                                           // peel: the corner region bends off toward the sheet's front
      const w = smooth01((d - (W - 0.1)) / 0.1) * smooth01((-y - (H / 2 - 0.1)) / 0.1), t = theta(d, y);
      out.x -= Math.cos(t) * pk * w; out.z += Math.sin(t) * pk * w;
    }
    return out;
  };
  return { W, H, theta, point };
}
// Where the right claw pinches a sheet: 2.5 cm in from the bottom outer corner (sheet frame: along, up).
export const PINCH = { d: -0.025, y: 0.025 };
// Points on the two printed pages (book frame), for the reading gaze: page "L" or "R", d from the spine, y up.
export function pagePoint(side, d, y, a, B, out = new THREE.Vector3()) {
  const sx = side === "R" ? 1 : -1, face = B.T / 2 - (B.cover + (B.T / 2 - B.cover - 0.002) + 0.0006);
  return out.set(sx * face, y, -d).sub(new THREE.Vector3(sx * B.T / 2, 0, 0)).applyAxisAngle(_Y, -sx * a).add(new THREE.Vector3(sx * B.T / 2, 0, 0));
}
const AXIS_X = new THREE.Vector3(1, 0, 0);
export const GAZE = { x: 0.42, y: 0.95 };   // radians of eye turn for gaze 1 (face.js moves the eyes 26 px / 18 px)

const HALF_TRACK = DIM.track.x;

export class Pet {
  constructor({ seed = 1, outlines = true, look = "patched", detail } = {}) {
    this.rig = buildRobot({ outlines, look, detail });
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
    this.pos = new THREE.Vector3(); this.heading = 0; this.shuffle = 0; this.target = null; this.bounds = 2.4;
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
  get #busyHands() { return ["book", "plant"].find((n) => this.motion.playing.includes(n)); }      // something from the drawer is out
  // The entrance: still a closed box, it lifts its head just far enough for the eyes, looks left and right, ducks, looks
  // again, and only then unfolds. Asking for `deploy` at any moment skips the rest.
  enter() { if (this.transform.state !== "cube" || this.entry || this.reduced) return false; this.entry = { t: 0, sink: ENTRY.sink[0][1], fired: 0 }; this.#emit("transform", "enter"); return true; }
  #enter(dt, pose) {
    const e = this.entry, T = this.transform; if (!e) return;
    if (T.state === "cube") {
      e.t += dt; e.sink = sample(ENTRY.sink, e.t);
      while (e.fired < ENTRY.events.length && e.t >= ENTRY.events[e.fired][0]) { const [, type, data] = ENTRY.events[e.fired++]; this.#event(type, data, "enter"); }
      if (e.t >= ENTRY.dur) this.requestTransform("deploy");
    } else if (T.dir >= 0) { this.entry = null; this.face.reach = 1; if (this.face.name === "happy") this.face.set("neutral"); return; }
    if (T.state !== "cube") this.face.clipGazeTo = { x: 0, y: 0 };
    this.shuffle = T.state === "cube" ? sample(ENTRY.turn, e.t) : 0; this.face.reach = T.state === "cube" ? 2.4 : 1;
    pose.headSink = Math.min(pose.headSink, e.sink);      // the head stays up while the box opens around it
  }
  requestTransform(kind) {
    if (this.#busyHands && kind !== "deploy") { this.pendingTransform = kind; this.#emit("transform", `${kind}: waits for the ${this.#busyHands} to go back`); return true; }
    if (kind !== "deploy" && kind !== "cancel") this.motion.stopAll();
    const ok = this.transform.request(kind, this.pose);
    this.#emit("transform", ok ? kind : `${kind}: already there`);
    return ok;
  }
  goTo(x, z, speed = 0.5) { this.target = { x, z, speed }; }

  #event(type, data, clip) {
    if (type === "face") this.face.set(data);
    if (type === "blush") this.blush = data;
    if (type === "blink") this.face.blink();
    if (type === "gaze") { this.face.clipGazeTo = { x: data[0], y: data[1] }; this.gazeClip = clip === "enter" ? null : clip; }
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
    else if (this.pendingTransform && !this.#busyHands) { const k = this.pendingTransform; this.pendingTransform = null; this.requestTransform(k); }
    this.#enter(dt, pose);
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
    this.#applyPose(pose, dt);
    this.#readGaze(pose);
    this.#carry(dt);
    const e = this.face.update(dt); e.blush = Math.max(e.blush, this.blush);
    const ctx = this.rig.faceCanvas.getContext("2d"); drawFace(ctx, e, { time: this.time }); this.rig.faceTex.needsUpdate = true;
  }

  // The seedling waits in the drawer, the nut driver on the back. A clip takes one exactly where the hand meets it; if the clip is cut
  // short, the thing goes back in a fifth of a second, as the book does.
  #carry(dt) {
    const R = this.rig;
    for (const [name, t] of Object.entries(R.things)) {
      const want = this.pose[name] > 0.5 && this.motion.playing.includes(t.clip);
      if (want && !t.held) { t.held = true; t.back = 0; R.arms.R.hand.add(t.obj); t.obj.position.copy(t.grip); t.obj.quaternion.identity(); }
      else if (!want && t.held) { t.held = false; t.parent.attach(t.obj); t.from = t.obj.position.clone(); t.fromQ = t.obj.quaternion.clone(); t.back = 0.2; }
      if (t.held && t.level) t.obj.quaternion.setFromAxisAngle(AXIS_X, this.pose.rHroll);      // swings in the claw, so it stays level
      if (t.back > 0) { t.back = Math.max(0, t.back - dt); const s = smooth(1 - t.back / 0.2); t.obj.position.lerpVectors(t.from, t.home, s); t.obj.quaternion.slerpQuaternions(t.fromQ, t.homeQ, s); }
    }
    if (R.sprig) R.sprig.rotation.z = -0.32 * this.pose.sprout;
    if (R.bolt) { R.bolt.position.z = R.boltZ + this.pose.bolt * 0.026; R.bolt.rotation.z = -this.pose.bolt * 9; }
  }

  // Eyes on the page: aim from the middle of the face screen at the reading point, in the head's own frame.
  #readGaze(P) {
    const R = this.rig, f = this.face;
    if (P.readOn <= 0) { f.read.w = 0; this.readTarget = null; return; }
    const t = this.readPoint(P).applyMatrix4(R.book.matrixWorld);
    const eye = new THREE.Vector3(0, -0.01, DIM.head.d / 2), d = t.clone().applyMatrix4(R.nodes.head.matrixWorld.clone().invert()).sub(eye);
    const yaw = Math.atan2(d.x, d.z), down = Math.atan2(-d.y, Math.hypot(d.x, d.z));
    f.read.x = Math.max(-1, Math.min(1, yaw / GAZE.x)); f.read.y = Math.max(-1, Math.min(1, down / GAZE.y)); f.read.w = P.readOn;
    this.readTarget = t;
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
    R.root.position.copy(this.pos); R.root.rotation.y = this.heading + this.shuffle;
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
    const sink = P.headSink - R.neck * (1 - smooth(Math.min(1, P.headSink / 0.2)));   // a longer neck is pulled in first
    for (const f of R.folding) f.obj.scale.setScalar(Math.max(0.001, smooth(Math.min(1, Math.max(0, (D.head.h / 2 + f.y - sink) / 0.07)))));   // small parts on the head fold as they reach the rim
    for (const g of R.turning) g.obj.rotation.z = g.arm ? g.arm * P.lHy : this.reduced ? 0 : this.time * g.speed;
    for (const s of R.shoulder || []) s.obj.position.x = s.out + s.travel * smooth(Math.min(1, P.lTuck * 1.7));      // the shoulder gear draws in with the arm, clear of the rising wall
    N.headMount.position.set(0, D.body.h + D.body.lid - sink, 0); N.headMount.rotation.y = P.headYaw;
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
      const u = Math.min(1, Math.max(0, P.pageTurn - i)), g = sheetGeom(u, a, i, B, i === Math.round(P.rPageIdx) ? P.pagePeel : 0), pos = m.geometry.attributes.position, v = new THREE.Vector3();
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
  // The right claw's target on a sheet, all from the sheet's current shape: the pinch point near the bottom outer corner,
  // jaws across the sheet, the cuff in the sheet's plane, standing off rPageOff along the cuff. rPageU says where along the sheet's turn the claw is.
  #pageCorner(P, pos, quat, sock) {
    const B = DIM.book, i = Math.round(P.rPageIdx), a = P.bookOpen * OPEN, u = P.rPageU;
    const g = sheetGeom(u, a, i, B, P.pagePeel), g0 = P.pagePeel > 0 ? sheetGeom(u, a, i, B) : g;
    const d = g.W + PINCH.d, y = -g.H / 2 + PINCH.y, c = g.point(d, y);
    // jaws across the (peeled) sheet; the cuff's lean comes from the flat sheet, so peeling does not swing the arm
    const n = c.clone().sub(g.point(d - 0.01, y)).cross(g.point(d, y + 0.01).sub(c)).normalize();
    const c0 = g0.point(d, y), T = c0.clone().sub(g0.point(d - 0.01, y)).normalize(), U = g0.point(d, y + 0.01).sub(c0).normalize();
    // cuff: toward a point just outside the front corner of the body on the way to the right socket (the shortest
    // way back for the tube that clears the body), tipped out past the corner while the sheet
    // lies on the block so it never lies over the page; once the sheet lifts, the arm follows it from behind
    const Yv = sock.clone().sub(c0).normalize().addScaledVector(T, 0.7 * (1 - smooth01(u / 0.3))).addScaledVector(U, -0.25).normalize();
    { const nf = T.clone().cross(U).normalize(), yn = Yv.dot(nf), yp = Yv.clone().addScaledVector(nf, -yn), lim = 1.5 * yp.length();   // at most ~56° off the sheet,
      if (Math.abs(yn) > lim) Yv.copy(yp).addScaledVector(nf, Math.sign(yn) * lim).normalize(); }                               // so the jaws stay across it
    const X = n.sub(Yv.clone().multiplyScalar(n.dot(Yv))).normalize(), Zv = new THREE.Vector3().crossVectors(X, Yv);
    quat.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Yv, Zv));
    pos.copy(c).addScaledVector(Yv, 0.03 + P.rPageOff);   // finger tips sit 3 cm below the hand origin
  }
  // Reading gaze target (book frame): a point on the line being read, or on the sheet being turned.
  readPoint(P, out = new THREE.Vector3()) {
    const B = DIM.book, a = P.bookOpen * OPEN, y = lerp(B.H / 2 - 0.045, -B.H / 2 + 0.045, P.readLine);
    const l = pagePoint("L", lerp(B.W - 0.03, 0.03, P.readX), y, a, B), r = pagePoint("R", lerp(0.03, B.W - 0.03, P.readX), y, a, B);
    out.copy(l).lerp(r, P.readPage);
    if (P.readTurn > 0) {
      const i = Math.min(B.sheets - 1, Math.floor(P.pageTurn)), u = Math.min(1, Math.max(0, P.pageTurn - i));
      const g = sheetGeom(u, a, i, B, i === Math.round(P.rPageIdx) ? P.pagePeel : 0);
      out.lerp(g.point(g.W * 0.6, 0), P.readTurn);
    }
    return out;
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
      if (pg > 0) { this.#pageCorner(P, cp, cq, a.root.position.clone().add(new THREE.Vector3(s * 0.35, 0, 0.55)).applyMatrix4(M.clone().invert())); toArm(cp, cq); pos.lerp(cp, pg); quat.slerp(cq, pg); }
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
