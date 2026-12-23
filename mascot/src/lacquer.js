// The "lacquer" look: smooth painted panels, a glass screen and metal joints under a small painted studio.
// Rust and vines are decoration on the clean paint. The parts, joints and movements are the same as in the toon look.
import * as THREE from "../vendor/three.js";
import { PALETTE } from "./palette.js";

// What the shiny parts mirror: tall lamps either side of the viewer, one above, a warm floor. x counts from the viewer's direction.
function studio() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d");
  const room = g.createLinearGradient(0, 0, 0, 512);
  room.addColorStop(0, "#6f7276"); room.addColorStop(0.5, "#3b3d42"); room.addColorStop(0.56, "#54493e"); room.addColorStop(1, "#8a7458");
  g.fillStyle = room; g.fillRect(0, 0, 1024, 512);
  const lamp = (x, y, w, h, soft) => { g.shadowColor = g.fillStyle = "#ffffff"; g.shadowBlur = soft; for (const at of [768, -256]) g.fillRect(at + x, y, w, h); };
  for (const s of [-1, 1]) { lamp(s * 170 - 50, 70, 100, 190, 14); lamp(s * 380 - 30, 60, 60, 220, 24); }
  lamp(-120, 6, 240, 44, 20);
  const t = new THREE.CanvasTexture(c); t.mapping = 303; t.colorSpace = THREE.SRGBColorSpace; return t;   // 303: three's EquirectangularReflectionMapping
}

// Clean paint with one or two chips at the edges: rust in the middle, a pale worn rim round it, one short run below.
function paint(r) {
  const n = 512, make = () => { const c = document.createElement("canvas"); c.width = c.height = n; return [c, c.getContext("2d")]; };
  const [colour, g] = make(), [rough, h] = make();
  g.fillStyle = PALETTE.shell; g.fillRect(0, 0, n, n);
  h.fillStyle = "rgb(0,30,0)"; h.fillRect(0, 0, n, n);            // green is roughness: smooth paint
  const blob = (ctx, x, y, a, b, seedling) => { ctx.beginPath(); for (let i = 0; i <= 26; i++) { const t = (i % 26) / 26 * Math.PI * 2, k = 1 + 0.22 * Math.sin(t * 3 + seedling) + 0.13 * Math.sin(t * 7 + seedling * 2); ctx.lineTo(x + Math.cos(t) * a * k, y + Math.sin(t) * b * k); } ctx.fill(); };
  const chips = r() < 0.55 ? 1 : 2;
  for (let i = 0; i < chips; i++) {
    const left = r() < 0.5, x = left ? 6 : n - 6, y = 60 + r() * (n - 120), a = 14 + r() * 16, b = 20 + r() * 26, k = r() * 6;
    g.fillStyle = "#FFF1DC"; blob(g, x, y, a + 5, b + 5, k);
    g.fillStyle = "#A8683A"; blob(g, x, y, a, b, k);
    g.fillStyle = "#7E4526"; blob(g, x, y + 3, a * 0.62, b * 0.66, k + 1);
    for (let j = 0; j < 26; j++) { g.fillStyle = r() < 0.5 ? "rgba(214,140,82,.7)" : "rgba(84,42,22,.6)"; const t = r() * 6.28, d = Math.sqrt(r()) * 0.8; g.fillRect(x + Math.cos(t) * a * d, y + Math.sin(t) * b * d, 2 + r() * 3, 2 + r() * 3); }
    const run = g.createLinearGradient(0, y, 0, y + b + 46); run.addColorStop(0, "rgba(168,104,58,.55)"); run.addColorStop(1, "rgba(168,104,58,0)");
    g.fillStyle = run; g.fillRect(left ? x : x - 7, y, 7, b + 46);
    h.fillStyle = "rgb(0,225,0)"; blob(h, x, y, a + 1, b + 1, k);
  }
  const map = new THREE.CanvasTexture(colour); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const roughnessMap = new THREE.CanvasTexture(rough); roughnessMap.anisotropy = 4;
  return { map, roughnessMap };
}

// Flat plates mirror one single tone and look like card. Bending the normals outward a little gives them a soft pressed curve.
// `coat` is how strongly a clear layer on top mirrors the lamps (plain paint is 0.04).
function pressed(m, k, coat) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vBow;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvBow = normalMatrix * (position * vec3(${k.map((v) => v.toFixed(2)).join()}));`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vBow;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(normal + vBow);")
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>\nmaterial.specularColor = vec3(${coat.toFixed(3)} * (1. - roughnessFactor * .8));`);
  };
  return m;
}

// A fine cross pattern pressed into the rubber, by position on the part.
function grip(m, size) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vSpot;
      float weave(vec2 p) { p *= ${size.toFixed(1)}; vec2 c = abs(fract(vec2(p.x + p.y, p.x - p.y)) - .5); return smoothstep(.1, .4, min(c.x, c.y) * 2.); }`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { vec2 at = vSpot.zy + vSpot.xx; float h = weave(at), near = 1. - smoothstep(.2, .7, length(fwidth(at * ${size.toFixed(1)})));
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1); vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) * .0016 * near;
        normal = normalize(abs(det) * normal - grad); }`);
  };
  return m;
}

export function lacquer(rng) {
  const envMap = studio(), std = (o) => new THREE.MeshStandardMaterial({ envMap, ...o });
  const flat = (color) => color === PALETTE.rubber ? grip(std({ color: 0x1b1c1f, roughness: 0.62, envMapIntensity: 1 }), 15)
    : color === PALETTE.joint ? std({ color: 0x8d9198, roughness: 0.24, metalness: 1, envMapIntensity: 1.5 })
    : std({ color, roughness: 0.42, envMapIntensity: 0.7 });
  return {
    shell: (seed) => pressed(std({ ...paint(rng(seed * 977 + 13)), roughness: 1, envMapIntensity: 1.7 }), [0.9, 1.5, 0.9], 0.13),
    flat,
    line: new THREE.MeshBasicMaterial({ color: PALETTE.outline, side: THREE.BackSide }),
    seam: std({ color: 0x3a2f28, roughness: 0.6, envMapIntensity: 0.4 }),
    leaf: (color) => std({ color, roughness: 0.32, envMapIntensity: 0.8, side: THREE.DoubleSide }),
    // glass in front of the lit picture
    screen: (map) => pressed(std({ color: 0x030507, roughness: 0.05, envMapIntensity: 4, emissive: 0xffffff, emissiveMap: map }), [0.75, 0.6, 0], 0.045),
    bezel: std({ color: 0x0b0c0e, roughness: 0.2, metalness: 0.6, envMapIntensity: 1.2 }),
  };
}
