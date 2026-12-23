// The "patched" look: a small robot that has kept itself going for years. Aged ivory paint, chips down to steel, rust that
// runs from its screws, and repairs that each answer one old damage: a stapled crack, a riveted plate, borrowed gears.
// It changes surfaces and adds small parts only. Joints, sizes, clips and the cube path are the same as in the toon look.
import * as THREE from "../vendor/three.js";
import { PALETTE } from "./palette.js";
import { BACK, POT } from "./clips.js";

const PAINT = "#EBC59A", STEEL = "#6E6A66", RUST = "#A9572A";
export const NECK = 0.075;     // the head rides this much higher when it is up, so the mended cables show

function canvasPair(w, h) {
  return [0, 1].map(() => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d"); });
}
// One panel, w by h metres. Second picture: red = height, green = roughness, blue = metal.
function panel(r, w, h, screws, size) {
  const K = size / Math.max(w, h), W = Math.max(size / 8, Math.round(w * K)), H = Math.max(size / 8, Math.round(h * K)), kx = W / w, ky = H / h;
  const [g, m] = canvasPair(W, H), px = (v) => v * Math.min(kx, ky);
  g.fillStyle = PAINT; g.fillRect(0, 0, W, H); m.fillStyle = "rgb(190,165,0)"; m.fillRect(0, 0, W, H);
  for (let i = 0; i < 46; i++) {                                    // years of sun and dust: large soft patches
    const x = r() * W, y = r() * H, R = px(0.05 + r() * 0.16), s = g.createRadialGradient(x, y, 0, x, y, R), c = r() < 0.5 ? "255,226,184" : "168,116,68";
    s.addColorStop(0, `rgba(${c},${0.1 + r() * 0.12})`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  const edge = (x0, y0, x1, y1) => { const s = g.createLinearGradient(x0, y0, x1, y1); s.addColorStop(0, "rgba(120,66,30,.34)"); s.addColorStop(1, "rgba(120,66,30,0)"); g.fillStyle = s; g.fillRect(0, 0, W, H); };
  const e = px(Math.min(0.05, Math.min(w, h) * 0.14)); edge(0, 0, e, 0); edge(W, 0, W - e, 0); edge(0, H, 0, H - e); edge(0, 0, 0, e * 0.6);
  for (let i = 0; i < Math.min(5, 1 + w * h * 9); i++) {              // hairline cracks in the paint
    let x = r() * W, y = r() * H, a = r() * 6.28; for (const c of [g, m]) { c.beginPath(); c.moveTo(x, y); }
    for (let j = 0; j < 6; j++) { a += (r() - 0.5) * 1.5; x += Math.cos(a) * px(0.025); y += Math.sin(a) * px(0.025); g.lineTo(x, y); m.lineTo(x, y); }
    g.strokeStyle = "rgba(105,62,34,.38)"; g.lineWidth = px(0.0022); g.stroke(); m.strokeStyle = "rgb(160,200,0)"; m.lineWidth = px(0.003); m.stroke();
  }
  const run = (x, y, len, wide, a) => { const s = g.createLinearGradient(0, y, 0, y + len); s.addColorStop(0, `rgba(188,78,18,${a})`); s.addColorStop(1, "rgba(188,78,18,0)"); g.fillStyle = s; g.beginPath(); g.moveTo(x - wide, y); g.lineTo(x + wide, y); g.lineTo(x + wide * 0.35, y + len); g.lineTo(x - wide * 0.35, y + len); g.fill(); };
  let jag = 1;      // how ragged a chip's outline is
  const blob = (c, x, y, a, b, k, t) => { c.beginPath(); for (let i = 0; i < 22; i++) { const q = i / 22 * 6.283, z = 1 + 0.3 * jag * Math.sin(q * 3 + k) + 0.22 * jag * Math.sin(q * 5 + k * 2.3) + 0.12 * Math.sin(q * 9 + k); c.lineTo(x + Math.cos(q) * a * z + t, y + Math.sin(q) * b * z + t); } c.closePath(); c.fill(); };
  const chip = (x, y, a, b) => {                                     // paint gone: rusty rim, bare steel, sometimes the older green coat
    const k = r() * 9, old = r() < 0.3;
    g.fillStyle = "rgba(255,232,196,.9)"; blob(g, x, y, a * 1.1, b * 1.1, k, px(0.002));
    g.fillStyle = RUST; blob(g, x, y, a * 1.05, b * 1.05, k, 0); g.fillStyle = old ? "#7E8F77" : STEEL; blob(g, x, y, a * 0.86, b * 0.86, k, 0);
    m.fillStyle = old ? "rgb(150,190,0)" : "rgb(105,120,170)"; blob(m, x, y, a, b, k, 0);
  };
  const n = Math.round(6 + (w + h) * 7);
  for (let i = 0; i < n; i++) {                                      // wear sits on edges and corners, never in the middle
    const side = Math.floor(r() * 4), t = r() < 0.6 ? (r() < 0.5 ? r() * 0.22 : 1 - r() * 0.22) : r(), big = px(0.014 + r() * r() * 0.06), thin = px(0.007 + r() * r() * 0.022);
    if (side < 2) chip(t * W, side ? H - thin * 0.5 : thin * 0.5, big, thin); else chip(side === 2 ? thin * 0.5 : W - thin * 0.5, t * H, thin, big);
    if (r() < 0.45) { const x = side < 2 ? t * W : side === 2 ? 0 : W, y = side < 2 ? (side ? H : 0) : t * H, R = big * 1.7, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, "rgba(196,92,30,.55)"); q.addColorStop(1, "rgba(196,92,30,0)"); g.globalCompositeOperation = "multiply"; g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); g.globalCompositeOperation = "source-over"; }
    if (side === 0 && r() < 0.65) run(t * W, thin, px(0.07 + r() * 0.08), px(0.007), 0.75);
  }
  jag = 0.55;
  for (let i = 0; i < 1 + w * h * 9; i++) { const x = (0.12 + r() * 0.76) * W, y = (0.12 + r() * 0.76) * H, a = px(0.006 + r() * r() * 0.018); chip(x, y, a, a * (0.4 + r() * 0.5)); if (r() < 0.4) run(x, y, px(0.03 + r() * 0.04), px(0.004), 0.6); }   // a few small knocks
  if (w * h > 0.12) chip((0.2 + r() * 0.6) * W, H - px(0.012), px(0.06), px(0.02));
  if (screws) for (const x of [screws * kx, W - screws * kx]) for (const y of [screws * ky, H - screws * ky]) {
    const R = px(0.04), s = g.createRadialGradient(x, y, 0, x, y, R); s.addColorStop(0, "rgba(140,62,22,.95)"); s.addColorStop(0.45, "rgba(196,98,38,.6)"); s.addColorStop(1, "rgba(196,98,38,0)"); g.fillStyle = s; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    run(x, y, px(0.12 + r() * 0.06), px(0.011), 0.95); run(x + px(0.013), y, px(0.07 + r() * 0.05), px(0.005), 0.85); run(x - px(0.011), y, px(0.04 + r() * 0.05), px(0.004), 0.8);
  }
  return [g.canvas, m.canvas];
}
// Metal or rubber with rust or dirt worn into it.
function worn(r, base, dark, spots, metal, rough, n = 70, flecks = 0) {
  const [g, m] = canvasPair(128, 128); g.fillStyle = base; g.fillRect(0, 0, 128, 128); m.fillStyle = `rgb(160,${rough},${metal})`; m.fillRect(0, 0, 128, 128);
  for (let i = 0; i < n; i++) { const x = r() * 128, y = r() * 128, a = 2 + r() * 9, at = r() < 0.5; g.globalAlpha = 0.25 + r() * 0.45; g.fillStyle = at ? spots : dark; g.beginPath(); g.ellipse(x, y, a, a * (0.3 + r() * 0.6), r() * 3, 0, 6.3); g.fill(); if (at) { m.globalAlpha = 0.6; m.fillStyle = "rgb(120,225,30)"; m.beginPath(); m.ellipse(x, y, a, a * 0.5, r() * 3, 0, 6.3); m.fill(); } }
  for (let i = 0; i < flecks; i++) { g.globalAlpha = 0.5 + r() * 0.5; g.fillStyle = r() < 0.7 ? "#b0662c" : "#d08a48"; g.fillRect(r() * 128, r() * 128, 1 + r() * 3.5, 1 + r() * 2); }
  g.globalAlpha = 0.8; g.strokeStyle = spots; g.lineWidth = 5; g.strokeRect(0, 0, 128, 128);
  return [g.canvas, m.canvas];
}
function room() {      // a soft workshop window, a warm floor: enough for steel and glass to have something to mirror
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"), s = g.createLinearGradient(0, 0, 0, 256);
  s.addColorStop(0, "#8b8579"); s.addColorStop(0.5, "#4a453f"); s.addColorStop(1, "#6e553d"); g.fillStyle = s; g.fillRect(0, 0, 512, 256);
  g.fillStyle = g.shadowColor = "#fff3df"; g.shadowBlur = 16; g.fillRect(262, 40, 62, 74); g.fillRect(470, 30, 40, 90);
  const t = new THREE.CanvasTexture(c); t.mapping = 303; t.colorSpace = THREE.SRGBColorSpace; return t;    // 303: three's EquirectangularReflectionMapping
}

export function patched(rng, size = 512) {      // size: pixels along a panel's longer side
  const envMap = room(), sets = new Map();
  const std = (o) => new THREE.MeshStandardMaterial({ envMap, envMapIntensity: 0.9, ...o });
  const skin = ([colour, data], bump, o) => { const map = new THREE.CanvasTexture(colour), d = new THREE.CanvasTexture(data); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = d.anisotropy = 4; map.wrapS = map.wrapT = d.wrapS = d.wrapT = 1000;   // 1000: three's RepeatWrapping
    return std({ map, bumpMap: d, bumpScale: bump, roughnessMap: d, metalnessMap: d, roughness: 1, metalness: 1, ...o }); };
  // Panels of a similar shape share one picture, so the whole robot needs about ten.
  const shell = (seed, w = 0.4, h = 0.4, d = 0, screws = 0) => {
    const [a, b] = d && w < Math.min(h, d) ? [d, h] : d && h < Math.min(w, d) ? [w, d] : [w, h];
    const ratio = Math.max(-3, Math.min(3, Math.round(Math.log2(a / b) * 1.5))), key = `${ratio}:${screws ? `${a}:${b}` : `${Math.round(Math.log2(Math.max(a, b)) * 1.5)}:${seed % 2}`}`;
    if (!sets.has(key)) sets.set(key, skin(panel(rng(ratio * 31 + (screws ? seed * 7 + 100 : seed % 2) + 9), a, b, screws, size), 2.2));
    return sets.get(key);
  };
  const r = rng(77);
  const steel = skin(worn(r, "#6d6863", "#35312f", "#8a4d2a", 215, 105, 70, 40), 1.5), rubber = skin(worn(r, "#3d342d", "#28211c", "#8a5932", 0, 200, 14, 110), 0.8);
  const copper = skin(worn(r, "#a8683a", "#5a3320", "#c98548", 190, 110), 1.5), brass = skin(worn(r, "#b98f42", "#6d5426", "#8a5a2a", 215, 85), 1), olive = skin(worn(r, "#7d7f4c", "#565a35", "#9a6a34", 60, 165), 2);
  const flat = (color) => color === PALETTE.rubber ? rubber : color === PALETTE.joint ? steel : color === PALETTE.cavity ? std({ color: 0x3a2d24, roughness: 0.9 }) : std({ color, roughness: 0.75, envMapIntensity: 0.5 });
  const glass = (map) => {      // the pane bows outward a little, so the window shows as a soft shape near its edge
    const m = std({ color: 0x030405, roughness: 0.16, envMapIntensity: 1.5, emissive: 0xffffff, emissiveMap: map });
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBow;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvBow = normalMatrix * vec3(position.x * .75, position.y * .6, 0.);");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vBow;").replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(normal + vBow);");
    };
    return m;
  };
  return {
    shell, flat, screen: glass, line: std({}), seam: std({ color: 0x4a2f1f, roughness: 0.9 }), bezel: std({ color: 0x1a1512, roughness: 0.6 }),
    leaf: (color) => std({ color: color === PALETTE.leaf ? 0x7fa034 : 0x587c28, roughness: 0.55, envMapIntensity: 0.6, side: THREE.DoubleSide }),
    leafGeo: leafShape(), stem: 0.014, steel, rubber, copper, brass, olive, std,
  };
}

// A heart-shaped leaf, folded along its middle and curling down at the tip.
function leafShape() {
  const L = 0.088, g = new THREE.PlaneGeometry(2, 1, 2, 8), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5, side = p.getX(i), w = 0.043 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, t)), 0.62)) + 1e-6, 0.85);
    p.setXYZ(i, side * w, t * L - Math.abs(side) * w * 0.15, Math.abs(side) * w * 0.5 - 0.03 * t * t);
  }
  g.computeVertexNormals(); return g;
}
function gear(R, teeth, thick, hole) {
  const s = new THREE.Shape(), n = teeth * 4;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, q = i % 4 < 2 ? R : R * 0.82; s.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  const h = new THREE.Shape(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1, curveSegments: 12 }); g.translate(0, 0, -thick / 2); return g;
}

// Adds the repairs. Returns what has to move: gears that turn and small parts that fold away as the head sinks into the body.
export function dress({ nodes, parts, tracks, arms, mats, D, rng }) {
  const r = rng(5), watch = {}, onHead = [], M = mats, turning = [], folding = [], q = new THREE.Group();
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const many = (parent, geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((f, i) => { q.position.set(...f.at); q.rotation.set(...(f.turn || [0, 0, 0])); q.scale.setScalar(f.size || 1); q.updateMatrix(); m.setMatrixAt(i, q.matrix); }); parent.add(m); return m; };
  const dome = new THREE.CylinderGeometry(0.011, 0.018, 0.012, 14); dome.translate(0, 0.005, 0); dome.rotateX(Math.PI / 2);   // rivet, facing +z
  const corners = (w, h, z, k, turn) => [-1, 1].flatMap((a) => [-1, 1].map((b) => ({ at: [a * (w / 2 - k), b * (h / 2 - k), z], turn })));
  const size = (m) => m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox);
  const screwed = (m, back) => { const b = size(m), w = b.max.x - b.min.x, h = b.max.y - b.min.y; many(m, dome, M.steel, corners(w, h, back ? b.min.z : b.max.z, SCREW, back ? [0, Math.PI, 0] : null)); };
  screwed(parts.panelFront); screwed(parts.pocketFront); screwed(parts.chassis); screwed(parts.panelBack, true);

  // moss: tufts of short blades where water would stand
  const blade = new THREE.CylinderGeometry(0, 0.0075, 0.034, 4), mossMat = [0x7d9a2c, 0x5d7c22, 0x97ad3c].map((c) => M.std({ color: c, roughness: 0.95, envMapIntensity: 0.4 }));
  const moss = (parent, n, place) => { const lots = [[], [], []]; for (let i = 0; i < n; i++) lots[i % 3].push({ at: place(r), turn: [(r() - 0.5) * 1.9, r() * 6, (r() - 0.5) * 1.9], size: 0.7 + r() * 0.8 }); lots.forEach((l, i) => many(parent, blade, mossMat[i], l)); };
  const H = D.head, hh = H.h / 2, hw = H.w / 2, hd = H.d / 2, top = D.body.h + D.body.lid;
  const pile = (cx, cz, rx, rz, y, up) => (f) => { const a = f() * 6.28, k = Math.sqrt(f()); return [cx + Math.cos(a) * rx * k, y + up * (1 - k * k) * f(), cz + Math.sin(a) * rz * k]; };
  moss(parts.head, 300, pile(-0.17, 0.08, 0.2, 0.17, hh, 0.035)); moss(parts.head, 110, pile(0.04, -0.06, 0.13, 0.13, hh, 0.02));
  moss(nodes.body, 70, pile(-0.3, 0.375, 0.13, 0.02, top, 0.012)); moss(nodes.body, 60, pile(0.33, 0.375, 0.12, 0.02, top, 0.012));
  moss(nodes.body, 60, (f) => [-0.4 + f() * 0.3, D.pocket.y + D.pocket.h + 0.012 + f() * 0.012, 0.402]);

  // the sprout on the head
  { const g = new THREE.Group(); g.position.set(-0.06, hh, 0.06); parts.head.add(g);
    add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.012, 0.06, 0), new THREE.Vector3(0, 0.125, 0)]), 8, 0.008, 6, false), M.leaf(PALETTE.leaf));
    for (const s of [-1, 1]) { const l = add(g, M.leafGeo, M.leaf(PALETTE.leaf), 0, 0.12, 0); l.rotation.set(-0.15, s * 0.25, -s * 0.95); l.scale.set(0.72, 1.45, 1); } }

  // head: a crack from an old knock, held by three staples; a rusty strap round the back
  { const pts = [[0.215, 0.228], [0.238, 0.243], [0.232, 0.258], [0.262, 0.272], [0.256, 0.287], [0.285, 0.298], [0.29, 0.306]];
    const face = (x, y) => { const c = 0.14, dx = Math.max(0, Math.abs(x) - (hw - c)), dy = Math.max(0, Math.abs(y) - (hh - c)); return hd - c + Math.sqrt(Math.max(0.0004, c * c - dx * dx - dy * dy)); };   // front of the rounded shell
    add(parts.head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, face(x, y)))), 30, 0.0045, 5, false), M.std({ color: 0x24140c, roughness: 1 }));
    for (const [x, y, a] of [[0.226, 0.243, -0.5], [0.25, 0.268, -0.35], [0.274, 0.293, -0.45]]) {
      const w = 0.032, p = [-1, -1, 0, 1, 1].map((s, i) => { const X = x + s * w * Math.cos(a), Y = y + s * w * Math.sin(a); return new THREE.Vector3(X, Y, face(X, Y) + (i % 4 ? 0.007 : -0.006)); });
      onHead.push(add(parts.head, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, "catmullrom", 0.1), 16, 0.008, 6, false), M.std({ color: 0xb9b2a8, roughness: 0.35, metalness: 0.7, envMapIntensity: 1.6 }))); folding.push({ obj: onHead[onHead.length - 1], y });
    }
    const strap = new THREE.Shape(), c = 0.14, o = 0.006;            // the shell's outline in (z, y), a little larger, open at the front
    strap.moveTo(0.1, hh + o); strap.lineTo(-(hd - c), hh + o); strap.absarc(-(hd - c), hh - c, c + o, Math.PI / 2, Math.PI, false); strap.absarc(-(hd - c), -hh + c, c + o, Math.PI, Math.PI * 1.5, false); strap.lineTo(0, -hh - o); strap.lineTo(0, -hh + 0.01);
    strap.lineTo(-(hd - c), -hh + 0.01); strap.lineTo(-hd + 0.02, 0); strap.lineTo(-(hd - c), hh - 0.01); strap.lineTo(0.1, hh - 0.01);
    const g = new THREE.ExtrudeGeometry(strap, { depth: 0.1, bevelEnabled: false, curveSegments: 8 }); g.rotateY(-Math.PI / 2); g.translate(0.17, 0, 0); g.computeVertexNormals(); onHead.push(add(parts.head, g, M.copper.clone()));
    many(parts.head, dome, M.brass, [{ at: [0.12, -0.12, -hd - o], turn: [0, Math.PI, 0] }, { at: [0.12, 0.12, -hd - o], turn: [0, Math.PI, 0] }]); }

  // neck: a steel column with mended cables wound round it
  { const n = nodes.headMount; add(n, new THREE.CylinderGeometry(0.13, 0.13, 0.3, 24), M.steel, 0, -0.13, 0); add(n, new THREE.CylinderGeometry(0.2, 0.21, 0.035, 28), M.steel, 0, -NECK + 0.005, 0);
    [[0xb5452a, 0.205, -0.046], [0x3a3431, 0.222, -0.03], [0xc9622f, 0.212, -0.012], [0x3a3431, 0.196, 0.004]].forEach(([c, R, y], i) => { const t = add(n, new THREE.TorusGeometry(R, 0.011, 8, 36), M.std({ color: c, roughness: 0.6 }), 0, y, 0); t.rotation.set(Math.PI / 2 + (i - 1.5) * 0.035, (i % 2 - 0.5) * 0.06, 0); });
    for (const a of [-0.35, 2.2]) for (let i = 0; i < 3; i++) { const t = add(n, new THREE.TorusGeometry(0.036, 0.007, 6, 14), M.brass, Math.sin(a + i * 0.075) * 0.209, -0.021, Math.cos(a + i * 0.075) * 0.209); t.rotation.y = a + i * 0.075 + Math.PI / 2; } }

  // chest: a riveted plate over a hole
  { const s = new THREE.Shape(), z = D.body.d / 2; [[0.2, 0.622], [0.462, 0.622], [0.462, 0.79], [0.27, 0.755]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 5);
    watch.patch = add(nodes.body, g, M.olive, 0, 0, z); many(nodes.body, dome, M.brass, [[0.235, 0.645], [0.438, 0.762], [0.288, 0.735]].map(([x, y]) => ({ at: [x, y, z + 0.012] }))); }

  // the fourth bolt works itself loose now and then; the robot tightens it (clip `mend`)
  const boltZ = D.body.d / 2 + 0.012, bolt = new THREE.Group(); bolt.position.set(0.438, 0.645, boltZ); nodes.body.add(bolt);
  add(bolt, dome, M.brass); { const g = new THREE.CylinderGeometry(0.0125, 0.0125, 0.012, 6); g.rotateX(Math.PI / 2); add(bolt, g, M.brass, 0, 0, 0.012); const s = new THREE.CylinderGeometry(0.006, 0.006, 0.04, 8); s.rotateX(Math.PI / 2); add(bolt, s, M.steel, 0, 0, -0.018); }

  // things the right hand takes: `grip` = where the thing sits in the hand, `home` = where it waits (in its parent's frame)
  const things = {}, A = D.arm, Y = new THREE.Vector3(0, 1, 0), thing = (name, clip, parent, grip, at, turn, build) => {
    const obj = new THREE.Group(); obj.name = name; build(obj); obj.position.copy(at); obj.quaternion.copy(turn); parent.add(obj);
    things[name] = { obj, clip, parent, grip, home: at.clone(), homeQ: turn.clone(), level: name === "pot", held: false, back: 0 };
  };
  const hiddenM = new THREE.MeshBasicMaterial({ visible: false });
  // in the drawer, beside the book: a seedling in an old tin mug. Its frame sits on the handle's bar, with the claw's axes
  const spin = new THREE.Quaternion().setFromAxisAngle(Y, Math.PI / 2); let sprig;
  thing("pot", "plant", parts.pocketTray.parent, new THREE.Vector3(0, -POT.grip, 0), new THREE.Vector3(...POT.bar), spin, (o) => {
    const can = new THREE.Group(); can.quaternion.copy(spin).invert(); can.position.set(0, 0.028 - POT.bar[1], -0.095); o.add(can);
    parts.potCan = add(can, new THREE.CylinderGeometry(0.066, 0.05, 0.13, 24), M.std({ color: 0xa8472a, roughness: 0.5 }), 0, 0.065, 0);
    for (const [y, R] of [[0.004, 0.051], [0.045, 0.057], [0.07, 0.06], [0.128, 0.067]]) { const t = add(can, new THREE.TorusGeometry(R, 0.0035, 6, 28), M.steel, 0, y, 0); t.rotation.x = Math.PI / 2; }
    add(can, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.06, 0.108], [0.085, 0.112], [0.095, 0.1], [0.095, 0.055], [0.083, 0.042], [0.054, 0.046]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 24, 0.006, 8, false), M.steel);
    moss(can, 130, (f) => { const a = f() * 6.28, k = Math.sqrt(f()) * 0.058; return [Math.cos(a) * k, 0.124 + (1 - k / 0.058) * 0.014, Math.sin(a) * k]; });
    sprig = new THREE.Group(); sprig.position.y = 0.12; can.add(sprig); const plant = new THREE.Group(); plant.rotation.y = Math.PI / 2; sprig.add(plant);
    add(plant, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.006, 0.04, 0), new THREE.Vector3(0, 0.08, 0)]), 8, 0.0065, 6, false), M.leaf(PALETTE.leaf));
    for (const s of [-1, 1]) { const l = add(plant, M.leafGeo, M.leaf(PALETTE.leaf), 0, 0.075, 0); l.rotation.set(-0.15, s * 0.25, -s * 0.95); l.scale.set(1, 1.3, 1); }
    parts.potLeaves = add(sprig, new THREE.BoxGeometry(0.06, 0.115, 0.18), hiddenM, 0, 0.0875, 0);      // for the overlap review
  });
  // on the back: a nut driver on two pegs
  { const b = BACK.driver, grip = new THREE.Vector3(0, -0.047, 0), q0 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), b.Hroll).multiply(new THREE.Quaternion().setFromAxisAngle(Y, b.Hspin));
    const at = grip.clone().applyQuaternion(q0).add(new THREE.Vector3(A.socketX + b.Hx, A.shoulderY + b.Hy, A.socketZ + b.Hz)), back = -D.body.d / 2;
  thing("driver", "mend", nodes.body, grip, at, q0, (o) => {
      parts.driverGrip = add(o, new THREE.CylinderGeometry(0.02, 0.024, 0.08, 12), M.std({ color: 0xa8472a, roughness: 0.55 })); add(o, new THREE.CylinderGeometry(0.008, 0.008, 0.07, 10), M.steel, 0, -0.07, 0); add(o, new THREE.CylinderGeometry(0.017, 0.015, 0.03, 12), M.steel, 0, -0.095, 0);
    });
    for (const x of [-0.032, -0.075]) add(nodes.body, new THREE.BoxGeometry(0.01, 0.012, back - at.z), M.steel, at.x + x, at.y - 0.026, (back + at.z) / 2); }

  let shoulder;
  // left shoulder: the old joint was replaced by a gear that meshes with the socket's own teeth
  { const x = -D.body.w / 2 - 0.02, a = D.arm, plate = add(nodes.body, new THREE.BoxGeometry(0.008, 0.24, 0.16), M.std({ color: 0x17110d, roughness: 1 }), x + 0.0165, 0.83, 0.205);
    const big = add(nodes.body, gear(0.082, 14, 0.016, 0.02), M.copper, x - 0.004, a.shoulderY + 0.075, a.socketZ + 0.14); big.rotation.y = Math.PI / 2;
    const hub = add(nodes.body, new THREE.CylinderGeometry(0.02, 0.026, 0.022, 14), M.brass, x - 0.018, big.position.y, big.position.z); hub.rotation.z = Math.PI / 2;
    const small = add(nodes.socketL, gear(0.096, 16, 0.016, 0.05), M.copper, 0.012, 0, 0); small.rotation.y = Math.PI / 2;
    shoulder = [{ obj: big, out: big.position.x, travel: 0.0325 }, { obj: hub, out: hub.position.x, travel: 0.0465 }];
    watch.gear = big; watch.gearHub = hub; watch.gearPlate = plate;
    turning.push({ obj: big, arm: 5 }, { obj: small, arm: -4.4 }); plate.name = "gearPlate"; }

  // back: a small service door with the drive behind a window, and the key that winds it
  { const g = new THREE.Group(); g.position.set(-0.13, 0.3, -D.body.d / 2 + 0.02); g.rotation.y = Math.PI; nodes.body.add(g);
    const door = (w, h, k) => { const s = new THREE.Shape(); s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.closePath(); if (k) s.holes.push(new THREE.Shape([[-0.1, -0.075], [-0.1, 0.075], [0.03, 0.075], [0.03, -0.075]].map(([x, y]) => ({ x, y })))); return s; };
    const leaf = new THREE.ExtrudeGeometry(door(0.33, 0.27, true), { depth: 0.016, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.004, bevelSegments: 2 }), at = leaf.attributes.position, uv = leaf.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / 0.34 + 0.5, at.getY(i) / 0.28 + 0.5);
    watch.door = add(g, leaf, M.shell(1, 0.34, 0.28), 0, 0, 0.004);
    add(g, new THREE.BoxGeometry(0.16, 0.18, 0.004), M.std({ color: 0x17110d, roughness: 1 }), -0.03, 0, 0.005);
    const a = add(g, gear(0.052, 12, 0.008, 0.012), M.copper, -0.062, -0.03, 0.013), b = add(g, gear(0.04, 9, 0.008, 0.01), M.steel, 0.008, 0.028, 0.013); turning.push({ obj: a, speed: 0.5 }, { obj: b, speed: -0.667 });
    many(g, dome, M.steel, corners(0.33, 0.27, 0.024, 0.03)); for (const y of [-0.07, 0.07]) add(g, new THREE.CylinderGeometry(0.011, 0.011, 0.06, 10), M.steel, -0.172, y, 0.018);
    const key = new THREE.Group(); key.position.set(0.095, 0, 0.022); g.add(key); const rod = watch.key = add(key, new THREE.CylinderGeometry(0.012, 0.014, 0.05, 12), M.brass, 0, 0, 0.022); rod.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) add(key, new THREE.TorusGeometry(0.02, 0.008, 8, 18), M.brass, s * 0.024, 0, 0.05); turning.push({ obj: key, speed: 0.25 }); }

  // tracks: two wheels of different ages. The left hub is a found copper disc, the right keeps its old cover
  for (const side of ["L", "R"]) {
    const s = tracks[side].s, g = tracks[side].group, x = s * (D.track.w / 2 + 0.018), turn = [0, s * Math.PI / 2, 0];
    if (side === "L") { for (const [z, R] of [[0.1, 0.135], [-0.17, 0.085]]) { const d = add(g, new THREE.CylinderGeometry(R, R, 0.018, 32), M.copper, x, 0, z); d.rotation.z = Math.PI / 2; const c = add(g, new THREE.CylinderGeometry(R * 0.45, R * 0.5, 0.026, 24), M.steel, x, 0, z); c.rotation.z = Math.PI / 2; many(g, dome, M.steel, [0, 1, 2, 3, 4].map((i) => ({ at: [x + s * 0.008, Math.cos(i * 1.2566) * R * 0.74, z + Math.sin(i * 1.2566) * R * 0.74], turn, size: R * 6 }))); } }
    else many(g, dome, M.steel, [[-0.17, 0], [0.17, 0], [-0.09, 0.1], [0.09, 0.1], [-0.09, -0.1], [0.09, -0.1]].map(([z, y]) => ({ at: [x + s * 0.006, y, z], turn, size: 0.9 })));
  }
  // For the overlap review: each added part, and what it must keep clear of while the robot folds.
  const walls = Object.keys(parts).filter((n) => /^(shroud|skirt|track)/.test(n)), fits = [];
  const fit = (name, mesh, against) => { parts[name] = mesh; for (const a of against) fits.push([name, a]); };
  for (const [name, mesh] of Object.entries(watch)) fit(name, mesh, [...walls, "chassis", "head", "cuffL", "cuffR", "clawL", "clawR"]);
  for (const n of ["potCan", "potLeaves", "driverGrip"]) fit(n, parts[n], [...walls, "chassis", "head", "cuffL", "cuffR", "clawL", "clawR"]);
  for (const n of ["panelBack", "panelBackLow"]) fits.push(["driverGrip", n]);
  for (const n of ["potCan", "potLeaves"]) for (const o of ["body", "panelFront", "pocketFront", "pocketWallL", "pocketWallR", "bookCoverL", "bookCoverR", "bookSpine"]) fits.push([n, o]);
  onHead.forEach((m, i) => fit("headPart" + i, m, ["panelFront", "panelBack", "panelSideL", "panelSideR", "rimF", "rimB", "rimL", "rimR"]));
  return { turning, folding, things, sprig, bolt, boltZ, shoulder, fits };
}
export const SCREW = 0.05;     // how far a panel's screws sit from its edges
