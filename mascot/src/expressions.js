// M01 face display: expression presets as numbers, so any two can be blended smoothly.
// Pure data and math, no DOM, so it runs in Node tests too.

// Every preset sets every field. Numbers blend linearly; `symbol` crossfades.
//   open    eye height (1 = normal pill, 0 = closed line)
//   arc     0 = pill eye, 1 = happy "^" arc, -1 = closed "u" arc (sleeping)
//   ring    0 = filled eye, 1 = hollow ring (surprised)
//   size    eye scale
//   lid     0..1 flat upper lid covering the eye (sleepy)
//   browL/R  brow tilt in radians (+ = outer end up), browY lift, brow alpha
//   mouth   curve -1 frown .. 1 smile; mouthOpen 0..1 filled; mouthO 0..1 small "o"; mouthW width; mouthSkew
//   blush   coral cheeks alpha; gx/gy gaze offset (-1..1)
export const FIELDS = ["open", "arc", "ring", "size", "lid", "browL", "browR", "browY", "brow", "mouth", "mouthOpen", "mouthO", "mouthW", "mouthSkew", "mouthWave", "blush", "gx", "gy", "leftBig"];

const base = { open: 1, arc: 0, ring: 0, size: 1, lid: 0, browL: 0, browR: 0, browY: 0, brow: 0, mouth: 0.6, mouthOpen: 0, mouthO: 0, mouthW: 1, mouthSkew: 0, mouthWave: 0, blush: 0, gx: 0, gy: 0, leftBig: 0, symbol: "" };
const p = (o) => ({ ...base, ...o });

// The eight MVP expressions (brief section 9, P2). The other sixteen are P3.
export const PRESETS = {
  neutral: p({}),
  happy: p({ arc: 1, mouth: 1, mouthOpen: 0.75, mouthW: 1.1 }),
  curious: p({ leftBig: 0.35, brow: 1, browL: 0.35, browR: 0, browY: 0.25, mouth: 0, mouthO: 0.6, gx: 0.35, gy: -0.2, symbol: "?" }),
  thinking: p({ size: 0.9, brow: 1, browL: 0.25, browR: -0.15, browY: 0.15, mouth: -0.15, mouthW: 0.7, mouthSkew: 0.5, gx: -0.55, gy: -0.6, symbol: "..." }),
  surprised: p({ ring: 1, size: 1.25, mouth: 0, mouthO: 1, symbol: "!" }),
  scared: p({ open: 1.15, size: 0.95, brow: 1, browL: -0.45, browR: -0.45, browY: 0.2, mouth: -0.4, mouthOpen: 0.45, mouthWave: 1, symbol: "sweat" }),
  sleepy: p({ lid: 0.6, size: 1.05, mouth: 0, mouthO: 0.45, gy: 0.2 }),
  sleeping: p({ open: 0, arc: -1, mouth: 0.1, mouthW: 0.5, symbol: "zzz" }),
};
export const MVP = Object.keys(PRESETS);
PRESETS.sneaky = p({ lid: 0.45, size: 1.15, mouth: 0, mouthW: 0 });      // narrowed eyes, only for the entrance

export function blend(a, b, t) {
  const out = {};
  for (const k of FIELDS) out[k] = a[k] + (b[k] - a[k]) * t;
  out.symbol = t < 0.5 ? a.symbol : b.symbol;
  out.symbolAlpha = a.symbol === b.symbol ? 1 : Math.abs(1 - 2 * t);
  return out;
}

// Scale an expression toward neutral: intensity 0 = neutral, 1 = full preset.
export function withIntensity(e, k) {
  const out = blend(PRESETS.neutral, e, k);
  out.symbol = e.symbol; out.symbolAlpha = (e.symbolAlpha ?? 1) * Math.min(1, k * 1.5);
  return out;
}

// Face state over time: target expression, eased transition, random blinks (3 to 7 s) from a seeded random source.
export class FaceState {
  constructor(rand = Math.random) {
    this.rand = rand; this.from = { ...PRESETS.neutral, symbolAlpha: 1 }; this.to = PRESETS.neutral; this.name = "neutral";
    this.t = 1; this.dur = 0.25; this.reach = 1;      // reach: how far the eyes may travel (more in the entrance)
    this.intensity = 1; this.gaze = { x: 0, y: 0 }; this.clipGaze = { x: 0, y: 0 }; this.clipGazeTo = { x: 0, y: 0 }; this.read = { x: 0, y: 0, w: 0 }; this.blinkIn = 3 + rand() * 4; this.blinkT = -1; this.current = this.from;
  }
  set(name, dur = 0.25) {
    if (!PRESETS[name]) throw new Error("unknown expression " + name);
    if (name === this.name) return;
    this.from = this.current; this.to = PRESETS[name]; this.name = name; this.t = 0; this.dur = dur;
  }
  blink() { if (this.blinkT < 0) this.blinkT = 0; }
  update(dt) {
    this.t = Math.min(1, this.t + dt / this.dur);
    const s = this.t * this.t * (3 - 2 * this.t);
    const e = withIntensity(blend(this.from, this.to, s), this.intensity);
    this.blinkIn -= dt;
    if (this.blinkIn <= 0 && this.name !== "sleeping") { this.blink(); this.blinkIn = 3 + this.rand() * 4; }
    let lidClose = 0;
    if (this.blinkT >= 0) { this.blinkT += dt; const b = this.blinkT / 0.16; lidClose = b < 0.5 ? b * 2 : 2 - b * 2; if (this.blinkT > 0.16) this.blinkT = -1; }
    e.open *= 1 - Math.max(0, lidClose);
    // gaze: the pointer's (set every frame by the page) plus a clip's (eased, e.g. reading along the lines)
    const g = this.clipGaze, k = 1 - Math.exp(-dt * 6); g.x += (this.clipGazeTo.x - g.x) * k; g.y += (this.clipGazeTo.y - g.y) * k;
    e.gx = Math.max(-this.reach, Math.min(this.reach, e.gx + this.gaze.x + g.x * this.reach)); e.gy = Math.max(-1, Math.min(1, e.gy + this.gaze.y + g.y));
    // reading: the eyes follow a point on the page (set by the pet every frame), over everything else
    const r = this.read; if (r.w > 0) { e.gx += (r.x - e.gx) * r.w; e.gy += (r.y - e.gy) * r.w; }
    this.current = e;
    return e;
  }
}
