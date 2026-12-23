// Mascot Lab: one live XL-01 with every control the brief asks for (9.1). Nothing here touches the website.
import * as THREE from "../vendor/three.js";
import { Pet } from "../src/pet.js";
import { CLIPS, MVP_CLIPS } from "../src/clips.js";
import { MVP } from "../src/expressions.js";
import { REST, LIMITS } from "../src/pose.js";
import { review, loopTest, clipReview, entryReview, obbOf } from "../src/collision.js";
import { routeClip, repairClip } from "../src/route.js";
import { readingReview } from "../src/readcheck.js";
import { DIM } from "../src/rig.js";

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const params = new URLSearchParams(location.search);
const manual = params.has("manual");          // tests step the clock by hand
const stageEl = $("#stage"), canvas = $("#view");

// ---------- renderer (falls back to a static cube without WebGL)
let renderer;
try { if (params.has("nogl")) throw new Error("simulated: no WebGL"); renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: params.has("capture") }); }
catch (e) { $("#nogl").hidden = false; canvas.hidden = true; $("#status").textContent = "WebGL 不可用：已降级"; }
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf1e6d8);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
scene.add(new THREE.HemisphereLight(0xfff6ea, 0xb59a80, 1.25));
const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.position.set(2.5, 5, 4); scene.add(sun);
const floor = new THREE.Mesh(new THREE.CircleGeometry(3.4, 64), new THREE.MeshBasicMaterial({ color: 0xe9d6bf })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
const ringM = new THREE.Mesh(new THREE.RingGeometry(3.38, 3.42, 96), new THREE.MeshBasicMaterial({ color: 0xc9ad8f })); ringM.rotation.x = -Math.PI / 2; ringM.position.y = 0.002; scene.add(ringM);
const shadowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, "rgba(60,40,25,.45)"); r.addColorStop(1, "rgba(60,40,25,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.003; scene.add(shadow);
const pointerMark = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.09, 24), new THREE.MeshBasicMaterial({ color: 0x0d1726 })); pointerMark.rotation.x = -Math.PI / 2; pointerMark.visible = false; scene.add(pointerMark);

let seed = 1;
let pet = new Pet({ seed });
scene.add(pet.object);
const t0 = performance.now();

// ---------- camera: orbit around the robot; fixed six views for checking proportions
const cam = { az: 0.55, el: 0.2, dist: 6.4, target: new THREE.Vector3(0, 1.05, 0), view: "free" };
const VIEWS = { q45: [Math.PI / 4, 0.3], q45b: [Math.PI * 0.75, 0.3], front: [0, 0.02], back: [Math.PI, 0.02], left: [-Math.PI / 2, 0.02], right: [Math.PI / 2, 0.02], top: [0, 1.5], bottom: [0, -1.5] };
function placeCamera() {
  const t = cam.target.clone(); t.x += pet.pos.x; t.z += pet.pos.z;
  const az = cam.view === "free" ? cam.az : VIEWS[cam.view][0] + pet.heading, el = cam.view === "free" ? cam.el : VIEWS[cam.view][1];
  camera.position.set(t.x + Math.sin(az) * Math.cos(el) * cam.dist, t.y + Math.sin(el) * cam.dist, t.z + Math.cos(az) * Math.cos(el) * cam.dist);
  camera.up.set(0, 1, 0); if (Math.abs(el) > 1.4) camera.up.set(-Math.sin(az), 0, -Math.cos(az));
  camera.lookAt(t);
}
for (const b of $$("[data-view]")) b.addEventListener("click", () => { cam.view = b.dataset.view; $$("[data-view]").forEach((x) => x.classList.toggle("on", x === b)); floor.visible = ringM.visible = cam.view !== "bottom"; });

function resize() {
  if (!renderer) return;
  const w = stageEl.clientWidth, h = stageEl.clientHeight;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stageEl);

// ---------- pointer on the stage: orbit by dragging; plain movement is the "visitor pointer" the robot reacts to
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
let drag = null; const ptr = { present: false, x: 0, z: 0, y: 0, hist: [] };
let clock = 0; const script = [];   // simulated clock (s): pointer history and replays use it, so tests are repeatable
function floorPoint(e) {
  const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera); const hit = new THREE.Vector3(); return ray.ray.intersectPlane(ground, hit) ? hit : null;
}
canvas.addEventListener("pointerdown", (e) => {
  ray.setFromCamera(ndc, camera);
  const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
  if (ray.intersectObject(pet.object, true).some((h) => h.object.visible)) { poke(); return; }
  drag = { x: e.clientX, y: e.clientY, az: cam.az, el: cam.el }; canvas.setPointerCapture(e.pointerId); canvas.classList.add("dragging");
  if (cam.view !== "free") $('[data-view="free"]').click();
});
canvas.addEventListener("pointermove", (e) => {
  if (drag) { cam.az = drag.az - (e.clientX - drag.x) * 0.008; cam.el = Math.max(-1.45, Math.min(1.45, drag.el + (e.clientY - drag.y) * 0.006)); return; }
  const p = floorPoint(e); if (p) feedPointer(p.x, p.z, clock);
});
for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => { drag = null; canvas.classList.remove("dragging"); });
canvas.addEventListener("pointerleave", () => { ptr.present = false; pointerMark.visible = false; pet.lookAt(null); });
canvas.addEventListener("wheel", (e) => { e.preventDefault(); cam.dist = Math.max(2.5, Math.min(14, cam.dist * (1 + Math.sign(e.deltaY) * 0.08))); }, { passive: false });

function feedPointer(x, z, t) {
  ptr.present = true; ptr.x = x; ptr.z = z; ptr.hist.push({ x, z, t }); while (ptr.hist.length && t - ptr.hist[0].t > 0.15) ptr.hist.shift();
  pointerMark.visible = true; pointerMark.position.set(x, 0.004, z);
}
function pointerSnapshot(now) {
  if (!ptr.present) return { present: false };
  const h = ptr.hist.filter((q) => now - q.t < 0.15), a = h[0], b = h[h.length - 1];
  const dist = Math.hypot(ptr.x - pet.pos.x, ptr.z - pet.pos.z);
  let speed = 0, approaching = false;
  if (a && b && b.t > a.t) {
    speed = Math.hypot(b.x - a.x, b.z - a.z) / (b.t - a.t);
    approaching = Math.hypot(a.x - pet.pos.x, a.z - pet.pos.z) - dist > 0.05;
  }
  return { present: true, x: ptr.x, z: ptr.z, dist, speed, approaching };
}
function poke() {
  if (pet.transform.state === "cube") { pet.requestTransform("deploy"); return; }
  if (pet.behavior.asleep || pet.face.name === "sleeping") { pet.wake(); return; }
  pet.play("tilt");
}

// ---------- tabs
for (const b of $$("[role=tab]")) b.addEventListener("click", () => {
  $$("[role=tab]").forEach((x) => x.setAttribute("aria-selected", x === b)); $$(".tab").forEach((t) => (t.hidden = t.id !== "tab-" + b.dataset.tab));
});

// ---------- clips
const speedIn = $("#clipSpeed");
speedIn.addEventListener("input", () => ($("#clipSpeedOut").value = (+speedIn.value).toFixed(2) + "×"));
for (const name of MVP_CLIPS) {
  const b = document.createElement("button"); b.textContent = CLIPS[name].label[1] + " · " + CLIPS[name].label[0];
  b.addEventListener("click", () => pet.play(name, { speed: +speedIn.value, force: true })); $("#clipButtons").append(b);
}
{ const b = document.createElement("button"); b.textContent = "变形臂·放大镜 · Morph Arm（P2）"; b.addEventListener("click", () => pet.play("inspect", { speed: +speedIn.value, force: true })); $("#clipButtons").append(b); }
{ const b = document.createElement("button"); b.textContent = "旋转舞 · Spin dance（加分项）"; b.addEventListener("click", () => pet.play("spin", { speed: +speedIn.value, force: true })); $("#clipButtons").append(b); }
for (const n of ["plant", "mend"]) { const b = document.createElement("button"); b.textContent = CLIPS[n].label[1] + " · " + CLIPS[n].label[0]; b.addEventListener("click", () => pet.play(n, { speed: +speedIn.value, force: true })); $("#clipButtons").append(b); }
$("#stopClips").addEventListener("click", () => { pet.motion.stopAll(); pet.target = null; });
$("#driveDemo").addEventListener("click", () => { const pts = [[1.2, 0.8], [1.2, -1], [-1.2, -1], [-1.2, 0.8], [0, 0]]; let i = 0; pet.goTo(...pts[0], 0.5); const step = setInterval(() => { if (!pet.target) { if (++i >= pts.length) clearInterval(step); else pet.goTo(...pts[i], 0.5); } }, 100); });

// ---------- face
for (const name of MVP) { const b = document.createElement("button"); b.textContent = name[0].toUpperCase() + name.slice(1); b.addEventListener("click", () => pet.setExpression(name)); $("#faceButtons").append(b); }
$("#faceIntensity").addEventListener("input", (e) => { pet.face.intensity = +e.target.value; $("#faceIntensityOut").value = (+e.target.value).toFixed(2); });
for (const id of ["gazeX", "gazeY"]) $("#" + id).addEventListener("input", () => { pet.face.gaze = { x: +$("#gazeX").value, y: +$("#gazeY").value }; });
$("#blink").addEventListener("click", () => pet.face.blink());
$("#faceReset").addEventListener("click", () => { pet.setExpression("neutral"); pet.face.intensity = 1; $("#faceIntensity").value = 1; });

// ---------- joints
const JOINTS = [
  ["headYaw", "头 yaw（M02）", -2 * Math.PI, 2 * Math.PI], ["headPitch", "头 pitch ±20°"], ["headRoll", "头 roll ±15°"], ["baseYaw", "底盘 yaw（M08）", -2 * Math.PI, 2 * Math.PI],
  ["pocket", "翻斗舱（M07）0–60°"], ["bodyLean", "机身前后倾", -0.3, 0.3],
  ["rHx", "右手爪 外/内 (m)", -1.2, 1.2], ["rHy", "右手爪 上/下 (m)", -1.0, 1.2], ["rHz", "右手爪 前/后 (m)", -0.6, 1.4], ["rHpitch", "右手爪 俯仰", -3.2, 3.2], ["rHyaw", "右手爪 偏转", -3.2, 3.2], ["rHroll", "右手爪 侧倾", -3.2, 3.2], ["rHspin", "右夹爪 自转", -3.2, 3.2], ["rClaw", "右夹爪开合"], ["rExitYaw", "右软管出口 前摆", -1.6, 1.6], ["rExitPitch", "右软管出口 下摆", -1.6, 1.6], ["rBend", "右软管弯曲度"],
  ["rTool", "右手工具 夹爪↔放大镜"],
  ["lHx", "左手爪 外/内 (m)", -1.2, 1.2], ["lHy", "左手爪 上/下 (m)", -1.0, 1.2], ["lHz", "左手爪 前/后 (m)", -0.6, 1.4], ["lHpitch", "左手爪 俯仰", -3.2, 3.2], ["lHyaw", "左手爪 偏转", -3.2, 3.2], ["lHroll", "左手爪 侧倾", -3.2, 3.2], ["lHspin", "左夹爪 自转", -3.2, 3.2], ["lClaw", "左夹爪开合"], ["lExitYaw", "左软管出口 前摆", -1.6, 1.6], ["lExitPitch", "左软管出口 下摆", -1.6, 1.6], ["lBend", "左软管弯曲度"],
];
const jointInputs = {};
for (const [ch, label, lo, hi] of JOINTS) {
  const [a, b] = LIMITS[ch] || [lo, hi];
  const row = document.createElement("label"); row.className = "joint";
  row.innerHTML = `<span></span><input type="range" step="0.01"><output></output>`;
  row.querySelector("span").textContent = label;
  const input = row.querySelector("input"); input.min = a; input.max = b; input.value = REST[ch];
  input.addEventListener("input", () => { pet.manual[ch] = +input.value; row.classList.add("held"); });
  jointInputs[ch] = { input, row, out: row.querySelector("output") };
  $("#jointSliders").append(row);
}
function spinChannel(ch) { const start = pet.pose[ch], t0 = performance.now(); const tick = () => { const k = Math.min(1, (performance.now() - t0) / 2500); pet.manual[ch] = start + k * Math.PI * 2; jointInputs[ch].row.classList.add("held"); if (k < 1) requestAnimationFrame(tick); else { delete pet.manual[ch]; jointInputs[ch].row.classList.remove("held"); } }; tick(); }
$("#spinHead").addEventListener("click", () => spinChannel("headYaw"));
$("#spinBase").addEventListener("click", () => spinChannel("baseYaw"));
$("#release").addEventListener("click", () => { pet.manual = {}; Object.values(jointInputs).forEach((j) => j.row.classList.remove("held")); });

// ---------- transform
for (const b of $$("[data-morph]")) b.addEventListener("click", () => pet.requestTransform(b.dataset.morph));
$("#enter").addEventListener("click", () => { if (pet.transform.state !== "cube") pet.transform.scrub(1); pet.enter(); });
$("#morphScrub").addEventListener("input", (e) => pet.transform.scrub(+e.target.value));
// frame-by-frame: one frame of the normal 3.0 s run at 60 fps
for (const b of $$("[data-frame]")) b.addEventListener("click", () => pet.transform.scrub(pet.transform.p + (+b.dataset.frame) / (60 * 3.0)));
$("#collide").addEventListener("click", () => {
  const r = review(pet), c = r.closure, mm = (v) => Math.round(v * 1000) + " mm";
  const rows = r.overlaps.map((o) => `<tr><td>${o.pair}</td><td>${Math.round(o.from * 100)}–${Math.round(o.to * 100)}%</td></tr>`).join("");
  $("#morphReport").innerHTML = `<p>检查 ${r.checked} 组部件，采样 ${r.steps + 1} 个进度点。</p>` + (r.overlaps.length ? `<p class="bad">发现 ${r.overlaps.length} 处重叠：</p><table><tr><th>部件</th><th>进度区间</th></tr>${rows}</table>` : `<p class="ok">未发现重叠。</p>`)
    + `<p class="${c.ok ? "ok" : "bad"}">方盒闭合：履带离外壁 侧 ${mm(c.trackClear.side)} · 前 ${mm(c.trackClear.front)} · 后 ${mm(c.trackClear.back)}；前裙板与机身前面差 ${mm(c.frontFlush)}，后 ${mm(c.backFlush)}；侧挡板前面差 ${mm(c.shroudFrontFlush)}；落地 ${mm(c.onGround)}；外形 宽 ${c.width} × 深 ${c.depth} × 高 ${c.height} m</p>`;
  window.__lastReview = r;
});
$("#loop20").addEventListener("click", () => {
  const r = loopTest(pet, 20); window.__lastLoop = r;
  $("#morphReport").innerHTML = `<p class="${r.passed === r.rounds && r.sameEndPose ? "ok" : "bad"}">连续 ${r.rounds} 次：${r.passed} 次通过（到达立方体、回到展开、数值有效），结束姿态与开始一致：${r.sameEndPose ? "是" : "否"}。</p><p class="hint">这是逻辑层检查；外观穿模以碰撞审查和录像为准。</p>`;
});

// ---------- behaviour
$("#auto").addEventListener("change", (e) => { pet.autonomous = e.target.checked; });
$("#mode").addEventListener("change", (e) => pet.behavior.setMode(e.target.value));
$("#applySeed").addEventListener("click", () => resetPet(+$("#seed").value || 1));
$("#replay").addEventListener("click", () => replay());
// Scripted visitor: a fast approach, then the pointer rests. Fixed seed, simulated clock: same result every run.
function replay() {
  resetPet(+$("#seed").value || 1); pet.autonomous = true; $("#auto").checked = true;
  script.length = 0; ptr.present = false; ptr.hist.length = 0;
  for (let i = 0; i <= 10; i++) script.push([clock + 0.5 + i * 0.03, 3 - i * 0.2, 1.2 - i * 0.08]);   // fast: about 7 m/s toward the robot
  for (let t = 1.0; t < 14; t += 0.2) script.push([clock + t, 1.0, 0.4]);                          // then the pointer rests
}
function resetPet(s) {
  scene.remove(pet.object); seed = s; pet = new Pet({ seed }); pet.reduced = $("#reduced").checked; scene.add(pet.object); pet.on(onEvent);
  $("#decisions").innerHTML = ""; $("#events").innerHTML = ""; $("#auto").checked = false; pet.behavior.setMode($("#mode").value);
}

// ---------- environment
$("#reduced").addEventListener("change", (e) => { pet.reduced = e.target.checked; });
if (matchMedia("(prefers-reduced-motion: reduce)").matches) { $("#reduced").checked = true; pet.reduced = true; }
$("#mobile").addEventListener("change", (e) => { stageEl.classList.toggle("mobile", e.target.checked); resize(); });
let paused = false;
$("#pause").addEventListener("click", (e) => { paused = !paused; e.target.textContent = paused ? "继续" : "暂停"; e.target.classList.toggle("on", paused); });
$("#reset").addEventListener("click", () => resetPet(seed));
$("#close").addEventListener("click", () => { pet.object.visible = shadow.visible = false; paused = true; $("#reopen").hidden = false; });
$("#reopen").addEventListener("click", () => { pet.object.visible = shadow.visible = true; paused = false; $("#reopen").hidden = true; $("#pause").textContent = "暂停"; });

function onEvent(type, detail) {
  const li = document.createElement("li"); li.textContent = `${pet.time.toFixed(1)}s ${type}: ${detail}`;
  if (type === "decide") $("#decisions").prepend(li.cloneNode(true));
  $("#events").prepend(li);
  for (const list of [$("#decisions"), $("#events")]) while (list.children.length > 80) list.lastChild.remove();
}
pet.on(onEvent);

// ---------- loop: stops when the tab is hidden; reduced motion keeps it running but calm
let last = performance.now(), frames = 0, fpsT = last, fps = 0, frameMs = 0;
function step(dt) {
  clock += dt;
  while (script.length && script[0][0] <= clock) { const [t, x, z] = script.shift(); feedPointer(x, z, t); }
  const p = pointerSnapshot(clock);
  if (p.present && p.dist > 0.3) pet.lookAt({ x: p.x, z: p.z, y: 0 }); else if (!p.present) pet.lookAt(null);
  pet.update(dt, { pointer: p });
  shadow.position.set(pet.pos.x, 0.003, pet.pos.z);
}
function render() { if (!renderer) return; placeCamera(); renderer.render(scene, camera); }
function ui() {
  const s = pet.status();
  $("#hud").textContent = `状态 ${s.state}${s.p > 0 && s.p < 1 ? " " + Math.round(s.p * 100) + "%" : ""} · 阶段 ${s.phase}\n表情 ${s.face} · 动作 ${s.clips.join(", ") || "待机"}\n履带 L ${s.trackSpeed?.L.toFixed(2)} R ${s.trackSpeed?.R.toFixed(2)} m/s`;
  $("#morphScrub").value = s.p; $("#morphOut").value = Math.round(s.p * 100) + "%"; $("#morphPhase").textContent = s.phase;
  const m = s.mood;
  $("#mood").innerHTML = ["fear", "energy", "interest", "perform"].map((k) => `<span>${{ fear: "恐惧", energy: "活力", interest: "兴趣", perform: "表现冲动" }[k]}</span><meter min="0" max="1" value="${m[k]}"></meter><span>${m[k].toFixed(2)}</span>`).join("") + `<span>睡眠</span><span>${s.asleep ? "是（点机器人唤醒）" : "否"}</span><span></span>`;
  for (const [ch, j] of Object.entries(jointInputs)) { j.out.value = (+pet.pose[ch]).toFixed(2); if (!(ch in pet.manual) && document.activeElement !== j.input) j.input.value = pet.pose[ch]; }
  if (renderer) {
    const info = renderer.info.render, res = performance.getEntriesByType("resource").reduce((a, r) => a + (r.transferSize || r.encodedBodySize || 0), 0);
    $("#perf").innerHTML = `<dt>FPS</dt><dd>${fps.toFixed(0)}</dd><dt>帧时间</dt><dd>${frameMs.toFixed(1)} ms</dd><dt>Draw calls</dt><dd>${info.calls}</dd><dt>三角形</dt><dd>${info.triangles.toLocaleString()}</dd><dt>已加载资源</dt><dd>${(res / 1024).toFixed(0)} KB</dd><dt>首帧耗时</dt><dd>${firstFrame ? firstFrame.toFixed(0) + " ms" : "…"}</dd><dt>WebGL</dt><dd>${renderer.capabilities.isWebGL2 ? "WebGL2" : "WebGL1"}</dd>`;
  }
  $("#status").textContent = paused ? "已暂停" : document.hidden ? "后台：已停止" : `${fps.toFixed(0)} fps`;
}
let firstFrame = 0;
function loop(now) {
  if (document.hidden) { last = now; requestAnimationFrame(loop); return; }
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const a = performance.now();
  if (!paused) step(dt);
  render();
  frameMs = frameMs * 0.9 + (performance.now() - a) * 0.1;
  if (!firstFrame) firstFrame = performance.now() - t0;
  frames++; if (now - fpsT > 500) { fps = (frames * 1000) / (now - fpsT); frames = 0; fpsT = now; ui(); }
  requestAnimationFrame(loop);
}
resize();
if (!manual) requestAnimationFrame(loop);
else { step(0.016); render(); ui(); }

// Hooks for automated tests (the Lab only).
window.__lab = { get pet() { return pet; }, replay, get clock() { return clock; }, THREE, cam, scene, step: (dt = 1 / 60, n = 1) => { for (let i = 0; i < n; i++) step(dt); render(); ui(); }, render, review: () => review(pet), loopTest: (n) => loopTest(pet, n), clipReview: (n) => clipReview(pet, n), entryReview: () => entryReview(pet), routeClip: (n, step) => routeClip(pet, n, step), repairClip: (n) => repairClip(pet, n), readingReview: () => readingReview(pet), hits: (as, bs) => { pet.rig.root.updateMatrixWorld(true); let n = 0; for (const a of as) for (const b of bs) if (obbOf(pet.rig.parts[a]).intersectsOBB(obbOf(pet.rig.parts[b]))) n++; return n; }, feedPointer, resetPet, DIM, setView: (v) => { cam.view = v; floor.visible = ringM.visible = v !== "bottom"; } };
