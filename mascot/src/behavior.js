// Personality and autonomous choices (brief 7 and 7.1). Seeded random + utility scores, no AI model.
// Fixed traits stay put; fear, energy, interest and the urge to perform change over time.
// Pure logic: it reads a small snapshot of the world and returns one decision. Unit tested in Node.

export function mulberry32(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Defaults from the brief, 0..100.
export const TRAITS = { curiosity: 98, showoff: 92, timid: 80, friendly: 96, lively: 85, mature: 35 };

export const MODES = {
  balanced: { performGap: [60, 120], wanderEvery: [8, 16], maxPerform: 6 },
  lab: { performGap: [12, 20], wanderEvery: [4, 8], maxPerform: 6 },   // faster, for testing in the Lab only
  quiet: { performGap: [Infinity, Infinity], wanderEvery: [Infinity, Infinity], maxPerform: 0 },
};

export class Behavior {
  constructor({ seed = 1, traits = TRAITS, mode = "lab" } = {}) {
    this.seed = seed; this.rand = mulberry32(seed); this.traits = { ...traits }; this.setMode(mode);
    this.mood = { fear: 0, energy: 1, interest: 0.5, perform: 0.2 };
    this.time = 0; this.nextThink = 0; this.lastPerform = -1e9; this.nextWander = this.#range(this.cfg.wanderEvery);
    this.stillFor = 0; this.afterStartle = -1; this.asleep = false; this.log = [];
  }
  setMode(mode) { this.mode = mode; this.cfg = MODES[mode]; this.performGap = this.#range(this.cfg.performGap); }
  #range([a, b]) { return a === Infinity ? Infinity : a + (b - a) * this.rand(); }
  #say(t, what, why) { this.log.push({ t: +t.toFixed(2), what, why }); if (this.log.length > 200) this.log.shift(); return { do: what, why }; }

  wake() { this.asleep = false; this.mood.energy = Math.max(this.mood.energy, 0.6); }

  // world: { busy, pointer: { present, dist, speed, approaching } } distances in metres, speed in m/s.
  // Returns a decision { do, why } or null. Possible `do`: startle, peek, approach, retreat, observe, tilt, wave,
  // celebrate, spin, wander, sleepy, sleep, look.
  update(dt, world) {
    this.time += dt;
    const m = this.mood, T = this.traits, p = world.pointer || { present: false };
    m.fear = Math.max(0, m.fear - dt * 0.12 * (1 + T.mature / 100));
    m.energy = Math.max(0, m.energy - dt * 0.004 * (2 - T.lively / 100));
    m.perform = Math.min(1, m.perform + dt * 0.02 * (T.showoff / 100));
    m.interest = Math.max(0, Math.min(1, m.interest + dt * (p.present ? 0.08 : -0.02) * (T.curiosity / 100)));
    this.stillFor = p.present && p.speed < 0.25 ? this.stillFor + dt : 0;
    if (this.asleep) return null;

    // Startle overrides everything except being busy with a transform: fast pointer coming close.
    const startleDist = 0.9 + 0.8 * (T.timid / 100), startleSpeed = 3.2 - 1.2 * (T.timid / 100);
    if (p.present && p.approaching && p.dist < startleDist && p.speed > startleSpeed && !world.busyTransform) {
      if (this.time - (this.lastStartle ?? -1e9) > 2.5) {
        this.lastStartle = this.time; m.fear = Math.min(1, m.fear + 0.55 * (T.timid / 100) + 0.15); this.afterStartle = this.time;
        return this.#say(this.time, "startle", `pointer ${p.speed.toFixed(1)} m/s at ${p.dist.toFixed(2)} m`);
      }
    }
    if (world.busy || this.time < this.nextThink) return null;
    this.nextThink = this.time + 0.5;

    // after a scare: peek, then (if the pointer stays still) come closer slowly
    if (this.afterStartle >= 0 && this.time - this.afterStartle > 1.8) { this.afterStartle = -1; return this.#say(this.time, "peek", `still a bit scared (fear ${m.fear.toFixed(2)}), peeking`); }
    if (p.present && this.stillFor > 1.2 && m.fear < 0.45 && p.dist > 1.1 && this.rand() < T.curiosity / 100) { this.stillFor = 0; return this.#say(this.time, "approach", "pointer is still: slowly coming closer"); }
    if (m.energy < 0.08) { this.asleep = true; return this.#say(this.time, "sleep", "out of energy"); }
    if (m.energy < 0.18 && this.rand() < 0.1) return this.#say(this.time, "sleepy", "getting tired");

    // urge to perform, at most once per gap
    if (m.perform > 0.6 && this.time - this.lastPerform > this.performGap && m.fear < 0.2 && !world.userBusy) {
      this.lastPerform = this.time; this.performGap = this.#range(this.cfg.performGap); m.perform = 0.1; m.energy = Math.max(0, m.energy - 0.05);
      const what = this.rand() < 0.5 ? "celebrate" : "spin";
      return this.#say(this.time, what, "wants an audience");
    }
    if (p.present && p.dist < 1.6 && m.fear < 0.2 && this.rand() < 0.05 * (T.friendly / 100)) return this.#say(this.time, "wave", "someone is near");
    if (this.time > this.nextWander) {
      this.nextWander = this.time + this.#range(this.cfg.wanderEvery);
      const r = this.rand() * (T.curiosity + T.lively);
      if (r < T.curiosity * 0.2) return this.#say(this.time, "inspect", "takes out the magnifier for a closer look");
      if (r < T.curiosity * 0.29) return this.#say(this.time, "plant", "wants to show its seedling");
      if (r < T.curiosity * 0.36) return this.#say(this.time, "mend", "a bolt came loose");
      if (r < T.curiosity * 0.56) return this.#say(this.time, "observe", "curious about the surroundings");
      if (r < T.curiosity) return this.#say(this.time, "tilt", "curious");
      return this.#say(this.time, "wander", "patrolling");
    }
    return null;
  }
}
