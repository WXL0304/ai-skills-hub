// Cube transformation (brief 3.1): one reversible path, driven by a single progress value p (0 deployed, 1 cube).
// Stowing and deploying walk the same path in opposite directions, so a cancel simply turns around from where it is:
// every p is a safe recovery point and nothing jumps. Pure logic, no 3D, so it is unit tested in Node.
import { REST, lerp, smooth, lockEase, nearestTurn } from "./pose.js";

// Docked flex arm: the tube reeled in, the cuff against the socket mouth, claw closed and pointing straight out.
export const DOCK = { Hx: 0.252, Hy: 0, Hz: 0, Hpitch: 0, Hyaw: 0, Hroll: Math.PI / 2, Hspin: 0, ExitYaw: 0, ExitPitch: 0, Bend: 1 };
// [start, end, channel, target, ease]. Targets may be functions of the pose captured when stowing began.
// Order follows the storyboard: arms in + head down, side shrouds out, shrouds extend down over the tracks,
// body drops on its rails into the shrouds, front/back skirts close. Neighbouring steps overlap; nothing waits idle.
export const SEGMENTS = [
  [0.00, 0.08, "pocket", 0],
  [0.00, 0.08, "lClaw", 0], [0.00, 0.08, "rClaw", 0], [0.00, 0.08, "rTool", 0], [0.00, 0.06, "lAttach", 0], [0.00, 0.06, "rAttach", 0], [0.00, 0.06, "rPage", 0],
  ...["l", "r"].flatMap((s) => Object.entries(DOCK).map(([j, v]) => [0.03, 0.17, s + j, v])),   // claws come home to their sockets
  [0.03, 0.18, "bodyLean", 0], [0.03, 0.18, "bodyRoll", 0], [0.03, 0.18, "bodyY", 0],
  [0.03, 0.22, "headYaw", (snap) => nearestTurn(snap.headYaw)], [0.03, 0.22, "headPitch", 0], [0.03, 0.22, "headRoll", 0],
  [0.03, 0.22, "baseYaw", (snap) => nearestTurn(snap.baseYaw)],
  [0.17, 0.33, "lTuck", 1], [0.17, 0.33, "rTuck", 1],         // docked arm slides in through the side slot, then down
  [0.20, 0.40, "headSink", 0.44],
  [0.32, 0.50, "shroud", 1, lockEase],
  [0.46, 0.58, "headSink", 0.545],                // the last bit, once the shroud corners are out of its way
  [0.47, 0.70, "shroudExt", 1, lockEase],
  [0.64, 0.84, "bodyY", -0.07, lockEase],          // body drops on its rails into the shrouds
  [0.74, 0.96, "skirt", 1, lockEase],
];
export const OWNED = [...new Set(SEGMENTS.map((s) => s[2]))];

// Phase names for the Lab readout, matching the six panels of the 2026-12-21 storyboard.
export const PHASES = [[0, "deployed"], [0.001, "arms in, head down"], [0.32, "side shrouds out"], [0.47, "shrouds down over tracks"], [0.64, "body down on rails"], [0.74, "skirts close"], [1, "locked cube"]];
export const phaseAt = (p) => PHASES.reduce((name, [at, n]) => (p >= at ? n : name), "deployed");

// The pose along the path. `snap` is the pose when stowing began; deploying from a fresh cube uses REST.
export function poseAt(p, snap = REST) {
  const out = {};
  for (const ch of OWNED) out[ch] = snap[ch] ?? REST[ch];
  for (const [a, b, ch, target, ease] of SEGMENTS) {
    const goal = typeof target === "function" ? target(snap) : target;
    const t = (ease || smooth)((p - a) / (b - a));
    if (p >= a) out[ch] = lerp(out[ch], goal, t);   // later segments on the same channel start from the earlier result
  }
  return out;
}

// The entrance (Pet.enter): how deep the head sits while the box is still closed, and what the eyes do.
const UPTO = 0.25;
export const ENTRY = { dur: 5.5,
  sink: [[0, 0.545], [0.35, 0.545], [0.6, 0.38], [0.95, 0.38], [1.35, UPTO], [3.0, UPTO], [3.12, 0.545], [3.55, 0.545], [3.85, UPTO], [5.5, UPTO]],
  turn: [[0, 0], [1.45, 0], [1.7, -0.13], [2.2, -0.13], [2.5, 0.13], [2.95, 0.13], [3.1, 0], [3.85, 0], [4.05, 0.1], [4.35, 0.1], [4.6, -0.1], [4.85, -0.1], [5.1, 0], [5.5, 0]],      // the box shuffles with the look
  events: [[0, "face", "sneaky"], [0.1, "gaze", [0, 0]], [1.4, "gaze", [-1, 0]], [2.2, "gaze", [1, 0]], [2.95, "face", "surprised"], [3.2, "gaze", [0, 0]], [3.5, "face", "sneaky"], [3.8, "gaze", [1, 0]], [4.3, "gaze", [-1, 0]], [4.8, "gaze", [0, 0]], [5.0, "blink", 1], [5.25, "face", "happy"]] };

export const SPEEDS = { normal: 3.0, emergency: 1.6, sleep: 3.5 }; // seconds for the whole path

// State machine: deployed -> stowing -> cube -> deploying -> deployed. Requests during a run are queued or reverse it.
export class Transformer {
  constructor() { this.p = 0; this.dir = 0; this.state = "deployed"; this.duration = SPEEDS.normal; this.snap = { ...REST }; this.queue = []; this.log = []; }
  get busy() { return this.dir !== 0; }
  request(kind, currentPose = REST) {
    if (kind === "cancel") { if (this.dir) this.#start(-this.dir, this.duration, "cancel"); return true; }
    const dir = kind === "deploy" ? -1 : 1;
    const speed = kind === "emergency" ? SPEEDS.emergency : kind === "sleep" ? SPEEDS.sleep : SPEEDS.normal;
    if (this.dir === dir) { this.duration = Math.min(this.duration, speed); return true; }      // same way: may only speed up
    if (this.dir === -dir) { this.queue.push([kind, currentPose]); return true; }                // other way: wait for the end
    if ((dir === 1 && this.p >= 1) || (dir === -1 && this.p <= 0)) return false;                 // already there
    if (dir === 1 && this.p <= 0) this.snap = { ...REST, ...currentPose };
    this.#start(dir, speed, kind);
    return true;
  }
  #start(dir, duration, why) { this.dir = dir; this.duration = duration; this.state = dir > 0 ? "stowing" : "deploying"; this.log.push(why); }
  update(dt) {
    if (!this.dir) return;
    this.p = Math.min(1, Math.max(0, this.p + (this.dir * dt) / this.duration));
    if ((this.dir > 0 && this.p >= 1) || (this.dir < 0 && this.p <= 0)) {
      this.state = this.p >= 1 ? "cube" : "deployed"; this.dir = 0;
      if (this.state === "deployed") this.snap = { ...REST };
      const next = this.queue.shift(); if (next) this.request(next[0], next[1]);
    }
  }
  scrub(p) { this.dir = 0; this.queue.length = 0; this.p = Math.min(1, Math.max(0, p)); this.state = this.p >= 1 ? "cube" : this.p <= 0 ? "deployed" : "paused"; }
  pose() { return poseAt(this.p, this.snap); }
}
