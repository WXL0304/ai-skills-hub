// Procedural blockout of XL-01 V3.1 (brief stage P1): every part from section 3 is its own addressable node
// with a clear pivot. No external model file; a later GLB must keep the same node names (see NODE_CONTRACT).
import * as THREE from "../vendor/three.js";
import { RoundedBoxGeometry } from "../vendor/rounded-box.js";
import { PALETTE } from "./palette.js";
import { FACE_W, FACE_H } from "./face.js";

// Model units: metres. The robot faces +z, y is up, ground at y = 0.
export const DIM = {
  track: { len: 1.0, h: 0.46, w: 0.26, x: 0.38 },
  chassis: { w: 0.46, h: 0.22, d: 0.62, y: 0.19 },
  body: { w: 1.0, h: 0.94, d: 0.8, y: 0.46, lid: 0.06 },     // core + lid = 1.0 tall: front view close to 1:1
  head: { w: 0.96, h: 0.62, d: 0.7, gap: 0.02 },
  face: { w: 0.8, h: 0.44 },
  pocket: { w: 0.8, h: 0.56, depth: 0.24, y: 0.06 },  // top seam at about 1/3 from the top, as in V3.1
  arm: { r: 0.065, upper: 0.25, fore: 0.24, shoulderY: 0.8 },
  cube: { size: 1.5, tile: 0.04 },
};

export const NODE_CONTRACT = ["root", "base", "chassis", "trackL", "trackR", "upper", "body", "lidL", "lidR", "pocket", "headMount", "headTilt", "head", "face",
  "armL", "armR", "shoulderL", "shoulderR", "elbowL", "elbowR", "foreL", "foreR", "wristL", "wristR", "clawL", "clawR", "tiles", "vines", "props"];

const toonRamp = (() => { const t = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 185, 185, 185, 255, 255, 255, 255, 255]), 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Worn ivory: speckles, scratches and rust at the face edges (RoundedBoxGeometry maps every face to 0..1).
function shellTexture(seed) {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), r = rng(seed);
  g.fillStyle = PALETTE.shell; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < 0.6 ? "255,250,240" : "170,130,90"},${0.03 + r() * 0.04})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
  g.strokeStyle = "rgba(120,90,60,0.25)"; g.lineWidth = 1;
  for (let i = 0; i < 5; i++) { const x = r() * 256, y = r() * 256, a = -0.6 + r() * 0.3, l = 20 + r() * 40; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 14; i++) { // rust collects at edges and corners
    const side = Math.floor(r() * 4), t = r() < 0.5 ? r() * 40 : 256 - r() * 40, d = r() * 6;
    const x = side === 0 ? d : side === 1 ? 256 - d : t, y = side === 2 ? d : side === 3 ? 256 - d : t;
    g.fillStyle = `rgba(181,121,73,${0.3 + r() * 0.35})`; g.beginPath(); g.ellipse(x, y, 2 + r() * 6, 1.5 + r() * 3, r() * 3, 0, Math.PI * 2); g.fill();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return tex;
}

export function buildRobot(opts = {}) {
  const outlines = opts.outlines !== false;
  const mats = {
    shell: (seed) => new THREE.MeshToonMaterial({ map: shellTexture(seed), gradientMap: toonRamp }),
    flat: (color) => new THREE.MeshToonMaterial({ color, gradientMap: toonRamp }),
    line: new THREE.MeshBasicMaterial({ color: PALETTE.outline, side: THREE.BackSide }),
    seam: new THREE.MeshBasicMaterial({ color: PALETTE.outline }),
  };
  const rubber = mats.flat(PALETTE.rubber), joint = mats.flat(PALETTE.joint), cavity = mats.flat(PALETTE.cavity);
  const leaf = new THREE.MeshToonMaterial({ color: PALETTE.leaf, gradientMap: toonRamp, side: THREE.DoubleSide });
  const leafDark = new THREE.MeshToonMaterial({ color: PALETTE.leafDark, gradientMap: toonRamp, side: THREE.DoubleSide });
  const vineMat = mats.flat(PALETTE.vine);
  let seed = 7;
  const nodes = {}, parts = {};
  const group = (name, parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); parent?.add(g); nodes[name] = g; return g; };
  const outline = (mesh, t = 0.012) => {
    if (!outlines) return mesh;
    const geo = mesh.geometry.clone(), pos = geo.attributes.position, nor = geo.attributes.normal;
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) + nor.getX(i) * t, pos.getY(i) + nor.getY(i) * t, pos.getZ(i) + nor.getZ(i) * t);
    const o = new THREE.Mesh(geo, mats.line); o.name = mesh.name + ":outline"; o.userData.outline = true; mesh.add(o); return mesh;
  };
  const box = (name, parent, w, h, d, r, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat || mats.shell(seed++)); m.name = name; m.position.set(x, y, z); parent.add(m); return outline(m);
  };
  const seam = (parent, x1, y1, x2, y2, z, w = 0.012) => { // thin dark line on a front face
    const len = Math.hypot(x2 - x1, y2 - y1), m = new THREE.Mesh(new THREE.BoxGeometry(len, w, 0.006), mats.seam);
    m.position.set((x1 + x2) / 2, (y1 + y2) / 2, z); m.rotation.z = Math.atan2(y2 - y1, x2 - x1); parent.add(m); return m;
  };

  const root = group("root", null);
  // ---- base: chassis block + two tracks, turns as one under the body (M08)
  const base = group("base", root);
  const D = DIM;
  parts.chassis = box("chassis", group("chassis", base, 0, D.chassis.y + D.chassis.h / 2, 0), D.chassis.w, D.chassis.h, D.chassis.d, 0.04);
  const tracks = {};
  for (const [side, s] of [["L", -1], ["R", 1]]) {
    // pivot on the bottom outer edge: the track tips outward onto its side, then slides in under the body
    const pivot = group("trackPivot" + side, base, s * (D.track.x + D.track.w / 2), 0, 0);
    const t = buildTrack(D.track, rubber, mats, outline, seed++);
    t.group.name = "track" + side; t.group.position.set(-s * D.track.w / 2, D.track.h / 2, 0); pivot.add(t.group); nodes["track" + side] = t.group;
    tracks[side] = { pivot, ...t, s };
    parts["track" + side] = t.body;
  }

  // ---- upper body on a hidden suspension
  const upper = group("upper", root, 0, D.body.y, 0);
  const body = group("body", upper);
  const coreH = D.body.h;
  parts.body = box("bodyCore", body, D.body.w, coreH, D.body.d, 0.07, null, 0, coreH / 2, 0);
  // front details: pocket seam with handle notch + the diagonal seam (V3.1 front)
  const fz = D.body.d / 2 + 0.002, P = D.pocket;
  seam(body, -0.42, P.y + P.h + 0.03, 0.42, P.y + P.h + 0.03, fz);
  seam(body, 0.12, P.y + P.h + 0.03, 0.44, 0.86, fz);
  // cavity behind the pocket front (seen when the pocket tilts out)
  const cav = new THREE.Mesh(new RoundedBoxGeometry(P.w - 0.02, P.h - 0.02, 0.02, 2, 0.02), cavity); cav.position.set(0, P.y + P.h / 2, D.body.d / 2 - 0.004); body.add(cav);
  // M07 tilt-out pocket: hinge at the bottom front edge
  const pocket = group("pocket", body, 0, P.y, D.body.d / 2);
  parts.pocketFront = box("pocketFront", pocket, P.w, P.h, 0.04, 0.02, null, 0, P.h / 2, 0.005);
  seam(parts.pocketFront, -P.w / 2 + 0.06, -P.h / 2 + 0.05, P.w / 2 - 0.08, P.h / 2 - 0.06, 0.022);
  const notch = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.035, 0.02, 2, 0.01), cavity); notch.position.set(0, P.h / 2 - 0.035, 0.02); parts.pocketFront.add(notch);
  const tray = new THREE.Group(); tray.name = "pocketTray"; pocket.add(tray);
  const wall = (x) => { // side wall: a wedge, deep at the bottom, so the open pocket reads as a bin
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-P.depth, 0); sh.lineTo(-0.04, P.h * 0.92); sh.lineTo(0, P.h * 0.92); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false }); g.rotateY(-Math.PI / 2);   // wedge reaches back into the body
    const m = new THREE.Mesh(g, mats.shell(seed++)); m.position.set(x + 0.0125, 0, -0.015); tray.add(m); return m;
  };
  wall(-P.w / 2 + 0.03); wall(P.w / 2 - 0.03);
  parts.pocketTray = new THREE.Mesh(new THREE.BoxGeometry(P.w - 0.04, 0.025, P.depth), cavity); parts.pocketTray.position.set(0, 0.012, -P.depth / 2); tray.add(parts.pocketTray);
  // collision volume: the wedge as three stacked boxes (deep at the bottom, thin at the top)
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  for (let i = 0; i < 4; i++) {
    const y0 = (P.h * 0.92 * i) / 4, y1 = (P.h * 0.92 * (i + 1)) / 4, dep = P.depth - (P.depth - 0.04) * (y0 / (P.h * 0.92));
    const v = new THREE.Mesh(new THREE.BoxGeometry(P.w - 0.06, y1 - y0, dep), hidden); v.position.set(0, (y0 + y1) / 2, -dep / 2 + 0.01); v.name = "pocketVolume" + i; tray.add(v); parts["pocketVolume" + i] = v;
  }
  // M03 lids: two top plates. They slide outward until clear of the head, then fold down outside the body sides.
  for (const [side, s] of [["L", -1], ["R", 1]]) {
    const slide = group("lid" + side, body, 0, coreH, 0);
    const fold = group("lidFold" + side, slide);
    parts["lid" + side] = box("lidPlate" + side, fold, D.body.w / 2 - 0.012, D.body.lid, D.body.d - 0.02, 0.028, null, s * (D.body.w / 4 - 0.006), D.body.lid / 2 - 0.004, 0);
  }
  // M02 head mount: yaw ring hidden under the head (no neck), then tilt, then the head
  const headMount = group("headMount", body, 0, coreH + D.body.lid, 0);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 24), joint); ring.position.y = 0.0; headMount.add(ring);
  const headTilt = group("headTilt", headMount, 0, D.head.gap + 0.05, 0);
  const head = group("head", headTilt, 0, D.head.h / 2 - 0.05, 0);
  parts.head = box("headShell", head, D.head.w, D.head.h, D.head.d, 0.14);
  seam(parts.head, -0.05, D.head.h / 2 + 0.002, 0.06, D.head.h / 2 + 0.002, 0.0); // tiny top seam, as drawn
  // M01 face screen (canvas texture, unlit so it glows)
  const faceCanvas = document.createElement("canvas"); faceCanvas.width = FACE_W; faceCanvas.height = FACE_H;
  const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace;
  const fw = D.face.w, fh = D.face.h, shape = roundedRect(fw, fh, 0.09);
  const fgeo = new THREE.ShapeGeometry(shape, 8); const uv = fgeo.attributes.uv, fp = fgeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, fp.getX(i) / fw + 0.5, fp.getY(i) / fh + 0.5);
  const face = new THREE.Mesh(fgeo, new THREE.MeshBasicMaterial({ map: faceTex })); face.name = "face"; face.position.set(0, -0.01, D.head.d / 2 + 0.004); head.add(face); nodes.face = face;
  const bezel = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(fw + 0.03, fh + 0.03, 0.105), 8), mats.seam); bezel.position.set(0, -0.01, D.head.d / 2 + 0.002); head.add(bezel);

  // ---- arms (M05/M06): tuck -> shoulder -> elbow -> forearm (extends) -> wrist -> claw
  const arms = {};
  for (const [side, s] of [["L", -1], ["R", 1]]) {
    const A = D.arm;
    const tuck = group("arm" + side, body, s * (D.body.w / 2 + 0.02), A.shoulderY, 0.02);
    const shoulder = group("shoulder" + side, tuck);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 20), joint); disc.rotation.z = Math.PI / 2; disc.position.x = -s * 0.005; shoulder.add(disc); outline(disc, 0.008);
    const upperArm = box("upperArm" + side, shoulder, A.r * 2, A.upper, A.r * 2, A.r * 0.9, null, s * 0.045, -A.upper / 2 - 0.03, 0);
    const elbow = group("elbow" + side, shoulder, s * 0.045, -A.upper - 0.05, 0);
    const ej = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), joint); elbow.add(ej);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.3, 14), joint); sleeve.position.y = -0.15; elbow.add(sleeve); // telescoping inner tube, seen when extended
    const fore = group("fore" + side, elbow);
    const foreArm = box("foreArm" + side, fore, A.r * 2, A.fore, A.r * 2, A.r * 0.9, null, 0, -A.fore / 2 - 0.035, 0);
    const wrist = group("wrist" + side, fore, 0, -A.fore - 0.06, 0);
    const wj = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.05, 16), joint); wrist.add(wj);
    const claw = group("claw" + side, wrist, 0, -0.03, 0);
    const fingers = [];
    for (const f of [-1, 1]) { // two C-shaped fingers
      const pivot = new THREE.Group(); pivot.position.set(0, 0, 0); claw.add(pivot);
      const finger = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.02, 8, 16, Math.PI * 0.95), joint);
      finger.rotation.set(0, f > 0 ? 0 : Math.PI, -Math.PI / 2 - 0.05); finger.position.set(0, -0.055, 0); pivot.add(finger); outline(finger, 0.006);
      fingers.push({ pivot, f });
    }
    const grip = group("grip" + side, claw, 0, -0.07, 0);
    let tool = null;
    if (side === "R") { // Morph Arm: a magnifier folded inside the wrist, swapped in for the claw
      tool = group("toolR", wrist, 0, -0.03, 0); tool.scale.setScalar(0.001); tool.visible = false;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 10), joint); stem.position.y = -0.035; tool.add(stem);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 10, 32), mats.flat(PALETTE.amber)); ring.position.y = -0.155; tool.add(ring); outline(ring, 0.006);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.08, 32), new THREE.MeshBasicMaterial({ color: 0xcff3ff, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
      lens.position.y = -0.155; tool.add(lens);
      const glint = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.006, 6, 16, 1.1), new THREE.MeshBasicMaterial({ color: 0xffffff })); glint.position.set(0, -0.155, 0.002); glint.rotation.z = 0.6; tool.add(glint);
    }
    arms[side] = { tuck, shoulder, elbow, fore, wrist, claw, fingers, grip, tool, s, upperArm, foreArm };
    parts["upperArm" + side] = upperArm; parts["foreArm" + side] = foreArm;
  }

  // ---- M12 vines: root nodes on the head (left top) and body (left side); leaves sway on their own pivots
  const vines = group("vines", root);
  const leafGeo = leafGeometry();
  const leaves = [];
  const vine = (parent, pts, n, sd) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.011, 6, false), vineMat); parent.add(tube);
    const r = rng(sd);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, p = curve.getPoint(t), tan = curve.getTangent(t);
      const piv = new THREE.Group(); piv.position.copy(p); parent.add(piv);
      const side = i % 2 ? 1 : -1;
      const m = new THREE.Mesh(leafGeo, r() < 0.35 ? leafDark : leaf); const sc = 0.75 + r() * 0.5; m.scale.setScalar(sc);
      piv.lookAt(piv.getWorldPosition(new THREE.Vector3()).add(tan)); m.rotation.set(0.4 * side, side * (1.2 + r() * 0.5), r() * 0.6 - 0.3); piv.add(m); outline(m, 0.004);
      leaves.push({ piv, phase: r() * 6.28, amp: 0.12 + r() * 0.12, base: piv.rotation.clone() });
    }
    return tube;
  };
  const H = D.head, hw = H.w / 2, hh = H.h / 2, hd = H.d / 2;
  vine(parts.head, [[-0.05, hh + 0.01, -hd + 0.05], [-0.22, hh + 0.012, -0.05], [-0.36, hh - 0.02, 0.16], [-hw - 0.012, 0.12, hd - 0.12], [-hw - 0.012, -0.1, hd - 0.1], [-hw + 0.02, -hh + 0.02, hd - 0.04]], 11, 3);
  const bw = D.body.w / 2, bd = D.body.d / 2;
  vine(body, [[-bw + 0.24, coreH + 0.01, bd - 0.05], [-bw + 0.12, coreH - 0.05, bd + 0.012], [-bw + 0.06, 0.7, bd + 0.014], [-bw + 0.1, 0.45, bd + 0.014], [-bw + 0.035, 0.2, bd + 0.012], [-bw - 0.01, 0.05, bd - 0.1]], 12, 5);
  vine(body, [[-bw - 0.012, coreH - 0.1, bd - 0.1], [-bw - 0.012, 0.6, bd - 0.25], [-bw - 0.012, 0.3, bd - 0.2], [-bw - 0.012, 0.1, -0.1]], 6, 9);

  // ---- M11 shell tiles for the cube: stored inside the body/head, pushed out, then slid into a 3x3 grid on 5 faces
  const tilesG = group("tiles", root);
  const tiles = buildTiles(D, mats, outline, () => seed++, tilesG, body, head, leaf, leafDark, vineMat, leafGeo);
  // status light on the cube (front right, as drawn)
  // ---- props (Pocket Engine): the book lives in the pocket until grabbed
  const props = group("props", root);
  const book = new THREE.Group(); book.name = "book";
  const cover = box("bookCover", book, 0.2, 0.26, 0.06, 0.012, mats.flat(PALETTE.book));
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.05), mats.flat("#F7F0DF")); pages.position.x = 0.012; cover.add(pages);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.065), mats.flat(PALETTE.amber)); strap.position.set(0.09, 0, 0); cover.add(strap);
  book.position.set(0.12, 0.15, -0.1); book.rotation.set(-0.15, 0, 0); tray.add(book);
  const bookHome = { parent: tray, position: book.position.clone(), quaternion: book.quaternion.clone() };

  return { root, nodes, parts, tracks, arms, leaves, tiles, faceCanvas, faceTex, book, bookHome, mats };
}

function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
function stadium(len, r) { // centred stadium outline in the (z, y) plane, as a Shape in (x=z, y)
  const s = new THREE.Shape(), c = len / 2 - r;
  s.moveTo(-c, -r); s.lineTo(c, -r); s.absarc(c, 0, r, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-c, r); s.absarc(-c, 0, r, Math.PI / 2, Math.PI * 1.5, false); return s;
}
function leafGeometry() {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.035, 0.03, 0, 0.085); s.quadraticCurveTo(-0.035, 0.03, 0, 0);
  const g = new THREE.ShapeGeometry(s, 6); g.translate(0, 0.006, 0); return g;
}

// Continuous track loop: rubber band (extruded stadium ring) + tread blocks that travel along the loop.
function buildTrack(T, rubber, mats, outline, seed) {
  const g = new THREE.Group(), R = T.h / 2, c = T.len / 2 - R;
  const ring = stadium(T.len, R); ring.holes.push(holeFrom(stadium(T.len - 0.14, R - 0.07)));
  const band = new THREE.ExtrudeGeometry(ring, { depth: T.w, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 18 });
  band.translate(0, 0, -T.w / 2); band.rotateY(Math.PI / 2); band.computeVertexNormals();
  const body = new THREE.Mesh(band, rubber); body.name = "trackBand"; g.add(body); outline(body, 0.01);
  // side plates: ivory stadium with a dark oval inset (as in V3.1), both sides
  for (const sx of [-1, 1]) {
    const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(stadium(T.len - 0.16, R - 0.08), { depth: 0.02, bevelEnabled: false, curveSegments: 16 }), mats.shell(seed + sx + 10));
    plate.geometry.rotateY(Math.PI / 2); plate.position.x = sx * (T.w / 2 + 0.004) - (sx < 0 ? 0.02 : 0); g.add(plate); outline(plate, 0.006);
    const inset = new THREE.Mesh(new THREE.ShapeGeometry(stadium(T.len - 0.36, R - 0.15), 12), rubber); inset.geometry.rotateY(sx * Math.PI / 2);
    inset.position.x = sx * (T.w / 2 + 0.026); g.add(inset);
  }
  // treads: N blocks along the outer loop, shifted by `offset` metres each frame
  const N = 26, perim = 2 * (2 * c) + 2 * Math.PI * R;
  const tread = new THREE.InstancedMesh(new THREE.BoxGeometry(T.w + 0.02, 0.035, 0.055), rubber, N); g.add(tread);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const place = (offset) => {
    for (let i = 0; i < N; i++) {
      let s = (((i / N) * perim + offset) % perim + perim) % perim, z, y, a;
      if (s < 2 * c) { z = c - s; y = R; a = 0; }                                       // top, moving back
      else if ((s -= 2 * c) < Math.PI * R) { const t = s / R; z = -c - Math.sin(t) * R; y = Math.cos(t) * R; a = t; } // rear curve
      else if ((s -= Math.PI * R) < 2 * c) { z = -c + s; y = -R; a = Math.PI; }          // bottom, moving forward
      else { s -= 2 * c; const t = s / R; z = c + Math.sin(t) * R; y = -Math.cos(t) * R; a = Math.PI + t; } // front curve
      v.set(0, y * 1.04, z * 1.0); e.set(-a, 0, 0); q.setFromEuler(e); m.compose(v, q, one); tread.setMatrixAt(i, m);
    }
    tread.instanceMatrix.needsUpdate = true;
  };
  place(0);
  return { group: g, body, place, perim };
}
function holeFrom(shape) { const p = new THREE.Path(); p.setFromPoints(shape.getPoints(18).reverse()); return p; }

function buildTiles(D, mats, outline, nextSeed, parent, body, head, leaf, leafDark, vineMat, leafGeo) {
  const C = D.cube.size, half = C / 2, T = D.cube.tile, face = half - T / 2, cell = C / 3, size = cell - 0.012;
  const list = [];
  const geo = new RoundedBoxGeometry(size, size, T, 2, 0.012);
  const faces = [ // normal axis, sign
    ["z", 1], ["z", -1], ["x", 1], ["x", -1], ["y", 1],
  ];
  const bodyH = D.body.h, bodyTopLocal = bodyH; // body-local y from 0 (bottom) to bodyH
  for (const [ax, sg] of faces) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const m = new THREE.Mesh(geo, mats.shell(nextSeed())); outline(m, 0.006); parent.add(m);
    // final position in root space (cube sits on the ground, centred)
    const fin = new THREE.Vector3(), rot = new THREE.Euler();
    if (ax === "z") { fin.set(i * cell, half + j * cell, sg * face); rot.set(0, sg > 0 ? 0 : Math.PI, 0); }
    if (ax === "x") { fin.set(sg * face, half + j * cell, i * cell); rot.set(0, sg * Math.PI / 2, 0); }
    if (ax === "y") { fin.set(i * cell, C - T / 2, j * cell); rot.set(-Math.PI / 2, 0, 0); }
    // stored position: inside the body (sides low band, front/back high band) or inside the head (top tiles)
    let home, store = new THREE.Vector3();
    const lat = (v, lim) => Math.max(-lim, Math.min(lim, v));
    if (ax === "y") { home = "head"; store.set(lat(i * 0.2, 0.2), D.head.h / 2 - 0.05, lat(j * 0.1, 0.1)); }
    else if (ax === "x") { home = "body"; store.set(sg * (D.body.w / 2 - 0.022), 0.2, lat(i * 0.15, 0.15)); }
    else { home = "head"; store.set(lat(i * 0.195, 0.195), 0.06, sg * (D.head.d / 2 - 0.06)); }
    m.rotation.copy(rot); m.userData = { ax, sg, fin, store, home, rot };
    list.push(m);
  }
  const lamp = list.find((t) => t.userData.ax === "z" && t.userData.sg > 0 && t.userData.fin.x > 0.1 && t.userData.fin.y > C - cell);
  if (lamp) { const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 16), mats.seam); dot.rotation.x = Math.PI / 2; dot.position.set(0.08, 0.06, T / 2 + 0.004); lamp.add(dot); }
  // vines that live on the cube faces (front-left column, right side) travel with their tiles
  const r = rng(11);
  for (const t of list) {
    const u = t.userData;
    if ((u.ax === "z" && u.sg > 0 && Math.abs(u.fin.x + cell) < 0.01) || (u.ax === "x" && u.sg > 0 && Math.abs(u.fin.z - cell) < 0.01) || (u.ax === "y" && Math.abs(u.fin.x + cell) < 0.01 && u.fin.z > 0.1)) {
      const pts = [[-0.2, 0.25, 0.03], [0.05, 0.05, 0.035], [-0.12, -0.1, 0.035], [0.1, -0.26, 0.03]].map((p) => new THREE.Vector3(...p));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.01, 5, false), vineMat); t.add(tube);
      for (let i = 0; i < 4; i++) { const lm = new THREE.Mesh(leafGeo, r() < 0.4 ? leafDark : leaf); lm.position.copy(pts[i]); lm.position.z += 0.01; lm.rotation.z = r() * 6.28; t.add(lm); }
    }
  }
  return list;
}
