// Clip player: each clip moves only the channels in its mask, fades in and out, has a priority and a cooldown.
// Clips with separate masks play together (wave while driving); overlapping masks go to the higher priority.
// Pure logic, no 3D, unit tested in Node.
import { lerp, smooth } from "./pose.js";

const FADE = 0.2;
export const wrap = (a) => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

export function sample(keys, t, spline = false) {
  if (t <= keys[0][0]) return keys[0][1];
  if (spline) { // Catmull-Rom through the keys: no stop at every key (used for planned, densely keyed channels)
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1] = keys[i];
      if (t <= t1) {
        const [t0, v0] = keys[i - 1], vm = (keys[i - 2] ?? keys[i - 1])[1], vp = (keys[i + 1] ?? keys[i])[1], u = (t - t0) / (t1 - t0 || 1);
        const m0 = (v1 - vm) / 2, m1 = (vp - v0) / 2, u2 = u * u, u3 = u2 * u;
        return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * m1;
      }
    }
    return keys[keys.length - 1][1];
  }
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i];
    if (t <= t1) { const [t0, v0] = keys[i - 1]; return lerp(v0, v1, smooth((t - t0) / (t1 - t0 || 1))); }
  }
  return keys[keys.length - 1][1];
}

export class MotionPlayer {
  constructor(clips) { this.clips = clips; this.active = []; this.lastEnd = {}; this.time = 0; this.onEvent = null; }
  get playing() { return this.active.filter((a) => !a.out).map((a) => a.clip.name); }
  // Returns { ok, reason }.
  play(name, { speed = 1, force = false } = {}) {
    const clip = this.clips[name];
    if (!clip) return { ok: false, reason: "unknown clip" };
    const since = this.time - (this.lastEnd[name] ?? -1e9);
    if (!force && clip.cooldown && since < clip.cooldown) return { ok: false, reason: `cooling down (${(clip.cooldown - since).toFixed(1)} s)` };
    const clash = this.active.filter((a) => !a.out && a.clip.mask.some((c) => clip.mask.includes(c)));
    if (clash.some((a) => a.clip.priority > clip.priority)) return { ok: false, reason: `busy: ${clash[0].clip.name}` };
    for (const a of clash) this.#stop(a);
    this.active.push({ clip, t: 0, speed, w: 0, out: false, start: null, fired: 0 });
    return { ok: true };
  }
  stop(name) { for (const a of this.active) if (a.clip.name === name) this.#stop(a); }
  stopAll() { for (const a of this.active) this.#stop(a); }
  #stop(a) { if (!a.out) { a.out = true; this.lastEnd[a.clip.name] = this.time; } }

  // Advance and write the blended pose into `pose` (which holds the base/idle pose on entry).
  update(dt, pose) {
    this.time += dt;
    this.active.sort((x, y) => x.clip.priority - y.clip.priority);
    for (const a of this.active) {
      const c = a.clip;
      if (!a.start) { a.start = {}; for (const ch of c.relative || []) a.start[ch] = pose[ch]; }
      if (!a.out) {
        a.t += dt * a.speed;
        while (c.events && a.fired < c.events.length && a.t >= c.events[a.fired][0]) { const [, type, data] = c.events[a.fired++]; this.onEvent?.(type, data, c.name); }
        if (a.t >= c.dur) { if (c.loop) { a.t %= c.dur; a.fired = 0; } else { a.t = c.dur; this.#stop(a); } }
        a.w = Math.min(1, a.w + dt / FADE);
      } else a.w = Math.max(0, a.w - dt / FADE);
      const w = smooth(a.w);
      for (const ch of c.mask) {
        const k = c.keys[ch]; if (!k) continue;
        let v = sample(k, a.t, !!c.spline?.includes(ch));
        if (a.start[ch] !== undefined) { v += a.start[ch]; pose[ch] += wrap(v - pose[ch]) * w; continue; } // yaw: shortest way, same look
        pose[ch] = lerp(pose[ch], v, w);
      }
    }
    this.active = this.active.filter((a) => !(a.out && a.w <= 0));
    return pose;
  }
}
