// Flex arm (XL-01 permanent arm structure, 2026-12-21): a corrugated, telescoping tube that leaves a fixed shoulder
// socket and ends in a beige cuff with a claw. There is no rigid upper arm and no elbow: the claw is placed where it
// has to be (by a clip, a contact on a prop, or the transform) and the tube follows a cubic spline from the socket to
// the back of the cuff. The tube reels in and out through the socket collar, so its length is free.
// Every later action (tools, wiping glass, planting, carrying page elements) drives the same hand pose.
import * as THREE from "../vendor/three.js";
import { PALETTE } from "./palette.js";

export const FLEX = {
  mouth: 0.03,                 // socket mouth, outward from the socket centre
  ring: { R: 0.036, r: 0.0125, pitch: 0.022, max: 170 },   // one corrugation; max rings = about 3.7 m of tube
  tubeR: 0.049,                // outer radius of the tube (collision)
  cuff: { r: 0.054, from: 0.08, to: 0.2 },                // cuff along the hand's +y (the claw points along −y)
  pivot: 0.06,                 // claw/tool turret pivot on the hand's y axis
  tip: 0.055,                  // finger tips, below the grip point
};

const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1);
const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);

export function buildFlexArm({ side, s, parent, at, mats, outline, outlines, group, parts }) {
  const joint = mats.flat(PALETTE.joint), rubber = mats.flat(PALETTE.rubber), dark = mats.flat("#2A2A2E");
  const root = group("arm" + side, parent, at.x, at.y, at.z);
  // socket collar: a short drum on the side of the body with a dark mouth; the tube runs through it
  const socket = group("socket" + side, root);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.086, 0.06, 24), joint); collar.rotation.z = Math.PI / 2; socket.add(collar); outline(collar, 0.008);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.058, 24), dark); mouth.position.x = s * 0.0305; mouth.rotation.y = s * Math.PI / 2; socket.add(mouth);
  // tube: instanced corrugation rings over a dark core
  const tube = group("tube" + side, root);
  const ringGeo = new THREE.TorusGeometry(FLEX.ring.R, FLEX.ring.r, 6, 16);
  const rings = new THREE.InstancedMesh(ringGeo, rubber, FLEX.ring.max); rings.name = "tubeRings" + side; rings.frustumCulled = false; tube.add(rings);
  let ringLines = null;
  if (outlines) {
    const g = ringGeo.clone(), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * 0.005, p.getY(i) + n.getY(i) * 0.005, p.getZ(i) + n.getZ(i) * 0.005);
    ringLines = new THREE.InstancedMesh(g, mats.line, FLEX.ring.max); ringLines.frustumCulled = false; tube.add(ringLines);
  }
  const core = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, FLEX.ring.pitch * 1.6, 10), dark, FLEX.ring.max); core.frustumCulled = false; tube.add(core);
  // hand: origin = grip point between the fingers, claw pointing along −y
  const hand = group("hand" + side, root);
  const C = FLEX.cuff;
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(C.r, C.r, C.to - C.from, 20), mats.shell(40 + (s > 0 ? 1 : 0))); cuff.name = "cuff" + side;
  cuff.position.y = (C.from + C.to) / 2; hand.add(cuff); outline(cuff, 0.006);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(C.r - 0.004, 0.008, 6, 20), joint); rim.rotation.x = Math.PI / 2; rim.position.y = C.from + 0.004; hand.add(rim);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, C.r - 0.006, 0.02, 18), joint); cap.position.y = C.to + 0.008; hand.add(cap);
  const bore = new THREE.Mesh(new THREE.CircleGeometry(C.r - 0.01, 20), dark); bore.rotation.x = Math.PI / 2; bore.position.y = C.from + 0.001; hand.add(bore);
  // turret: carries the claw (out) and, on the right hand, the magnifier (stored inside the cuff); a half turn swaps them
  const turret = group("turret" + side, hand, 0, FLEX.pivot, 0);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.03, 16), joint); hub.position.y = 0.006; turret.add(hub);
  const claw = group("claw" + side, turret);
  const fingers = [];
  for (const f of [-1, 1]) {
    const pivot = new THREE.Group(); claw.add(pivot);
    const finger = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.015, 8, 16, Math.PI * 0.95), joint);
    finger.rotation.set(0, f > 0 ? 0 : Math.PI, -Math.PI / 2 - 0.05); finger.position.set(0, -0.045, 0); pivot.add(finger); outline(finger, 0.005);
    fingers.push({ pivot, f });
  }
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const clawVol = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.036), hidden); clawVol.position.y = -0.058; clawVol.name = "clawVol" + side; claw.add(clawVol);
  let tool = null;
  if (side === "R") {
    tool = group("toolR", turret); tool.rotation.x = Math.PI;     // stored: pointing up into the cuff
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 10), joint); stem.position.y = -0.03; tool.add(stem);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.008, 10, 28), mats.flat(PALETTE.amber)); ring.position.y = -0.088; tool.add(ring); outline(ring, 0.003);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.032, 28), new THREE.MeshBasicMaterial({ color: 0xcff3ff, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
    lens.position.y = -0.088; tool.add(lens);
    const glint = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.003, 6, 16, 1.1), new THREE.MeshBasicMaterial({ color: 0xffffff })); glint.position.set(0, -0.088, 0.002); glint.rotation.z = 0.6; tool.add(glint);
  }
  parts["cuff" + side] = cuff; parts["claw" + side] = clawVol;
  return { side, s, root, socket, tube, rings, ringLines, core, hand, cuff, turret, claw, fingers, tool, pts: [], length: 0 };
}

// Cubic spline from the socket mouth (leaving along `exitDir`) to the back of the cuff (arriving along the cuff axis).
// All in the arm root's frame. Places the rings by arc length from the hand end, so the corrugation stays fixed to the
// cuff and the tube reels in at the socket. Returns the tube length.
const P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const N = 64, tab = new Float32Array(N + 1), pts = Array.from({ length: N + 1 }, () => new THREE.Vector3());
function bez(t, out) {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return out.set(a * P[0].x + b * P[1].x + c * P[2].x + d * P[3].x, a * P[0].y + b * P[1].y + c * P[2].y + d * P[3].y, a * P[0].z + b * P[1].z + c * P[2].z + d * P[3].z);
}
export function shapeTube(arm, exitDir, bend) {
  const s = arm.s, F = FLEX;
  P[0].set(s * F.mouth, 0, 0);
  arm.hand.updateMatrix();
  P[3].set(0, F.cuff.to + 0.018, 0).applyMatrix4(arm.hand.matrix);
  const back = _v.set(0, 1, 0).applyQuaternion(arm.hand.quaternion);
  const dist = P[0].distanceTo(P[3]), L = bend * Math.min(0.55, Math.max(0.02, dist * 0.42));
  P[1].copy(exitDir).multiplyScalar(L).add(P[0]);
  P[2].copy(back).multiplyScalar(L).add(P[3]);
  tab[0] = 0; bez(0, pts[0]);
  for (let i = 1; i <= N; i++) { bez(i / N, pts[i]); tab[i] = tab[i - 1] + pts[i].distanceTo(pts[i - 1]); }
  const len = tab[N];
  const at = (sArc, pos, tan) => {           // position and tangent at arc length sArc
    let i = 1; while (i < N && tab[i] < sArc) i++;
    const f = (sArc - tab[i - 1]) / (tab[i] - tab[i - 1] || 1);
    pos.lerpVectors(pts[i - 1], pts[i], f); tan.subVectors(pts[i], pts[i - 1]).normalize();
  };
  const pitch = Math.max(F.ring.pitch, len / (F.ring.max - 1));
  const n = Math.min(F.ring.max, Math.floor(len / pitch) + 1);
  const pos = new THREE.Vector3(), tan = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    at(len - i * pitch, pos, tan);
    _q.setFromUnitVectors(Z, tan); _m.compose(pos, _q, _one); arm.rings.setMatrixAt(i, _m); arm.ringLines?.setMatrixAt(i, _m);
    _q.setFromUnitVectors(Y, tan); _m.compose(pos, _q, _one); arm.core.setMatrixAt(i, _m);
  }
  arm.rings.count = arm.core.count = n; if (arm.ringLines) arm.ringLines.count = n;
  arm.rings.instanceMatrix.needsUpdate = arm.core.instanceMatrix.needsUpdate = true; if (arm.ringLines) arm.ringLines.instanceMatrix.needsUpdate = true;
  // collision samples along the visible tube (outside the collar)
  arm.pts.length = 0;
  for (let sArc = 0.05; sArc < len; sArc += 0.035) { const p = new THREE.Vector3(); at(sArc, p, tan); arm.pts.push(p); }
  arm.length = len;
  return len;
}
