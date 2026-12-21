// Cube transformation (brief 3.1): one reversible path, driven by a single progress value p (0 deployed, 1 cube).
// Stowing and deploying walk the same path in opposite directions, so a cancel simply turns around from where it is:
// every p is a safe recovery point and nothing jumps. Pure logic, no 3D, so it is unit tested in Node.
import { REST, lerp, smooth, nearestTurn } from "./pose.js";

const ARM = ["ShoulderPitch", "ShoulderRoll", "ShoulderTwist", "Elbow", "Ext", "Wrist"];
// [start, end, channel, target]. Targets may be functions of the pose captured when stowing began.
export const SEGMENTS = [
  [0.00, 0.12, "pocket", 0],
  [0.00, 0.12, "lClaw", 0], [0.00, 0.12, "rClaw", 0], [0.00, 0.12, "rTool", 0],
  ...["l", "r"].flatMap((s) => ARM.map((j) => [0.12, 0.28, s + j, j === "Elbow" ? -2.5 : 0])),   // elbows fold 145° so the arm fits below the head
  [0.12, 0.28, "bodyLean", 0], [0.12, 0.28, "bodyRoll", 0], [0.12, 0.28, "bodyY", 0],
  [0.12, 0.30, "headYaw", (snap) => nearestTurn(snap.headYaw)], [0.12, 0.30, "headPitch", 0], [0.12, 0.30, "headRoll", 0],
  [0.12, 0.30, "baseYaw", (snap) => nearestTurn(snap.baseYaw)],
  [0.24, 0.33, "lTuck", 1], [0.24, 0.33, "rTuck", 1],
  [0.30, 0.38, "lids", 1],
  [0.36, 0.50, "headSink", 0.51],
  [0.50, 0.56, "chassisDrop", 1], [0.50, 0.56, "bodyY", 0.08],   // body rises a little so the tracks can tip out under it
  [0.56, 0.72, "trackFall", 1],
  [0.72, 0.79, "trackSlide", 1],
  [0.79, 0.86, "bodyY", -0.15],
  [0.86, 1.00, "tiles", 2],
];
export const OWNED = [...new Set(SEGMENTS.map((s) => s[2]))];

// Phase names for the Lab readout, matching the six steps in 02-cube-transformation.png.
export const PHASES = [[0, "deployed"], [0.001, "close pocket"], [0.12, "fold arms"], [0.30, "lower head"], [0.50, "fold tracks"], [0.86, "lock panels"], [1, "cube"]];
export const phaseAt = (p) => PHASES.reduce((name, [at, n]) => (p >= at ? n : name), "deployed");

// The pose along the path. `snap` is the pose when stowing began; deploying from a fresh cube uses REST.
export function poseAt(p, snap = REST) {
  const out = {};
  for (const ch of OWNED) out[ch] = snap[ch] ?? REST[ch];
  for (const [a, b, ch, target] of SEGMENTS) {
    const goal = typeof target === "function" ? target(snap) : target;
    const t = smooth((p - a) / (b - a));
    if (p >= a) out[ch] = lerp(out[ch], goal, t);   // later segments on the same channel start from the earlier result
  }
  return out;
}

export const SPEEDS = { normal: 2.8, emergency: 0.9, sleep: 4.6 }; // seconds for the whole path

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
