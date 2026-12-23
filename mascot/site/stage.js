// XL-01 on the website: one small live robot in the page corner. Loaded only after the page has finished loading
// (see dashboard/assets/xl01.js, which owns the dock, the guide panel and the idle timer). Nothing here talks to a server.
// The robot never drives around on the site: it stays on its spot, turns its head to the pointer and plays its clips.
import * as THREE from "../vendor/three.js";
import { Pet } from "../src/pet.js";

const PX_PER_M = 250;          // how far the page pointer is from the robot, for its behaviour (startle, wave)
const SITE_CLIPS = ["wave", "tilt", "observe", "peek", "celebrate", "spin", "inspect", "book", "plant", "mend"];

export function mount(canvas, { mobile = false, reduced = false, cube = true, look = "patched", seed = (Date.now() % 100000) + 1 } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: "low-power" }); }
  catch (e) { return null; }
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  const aged = look === "patched";                               // the aged look also gets light from its room
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0xb59a80, aged ? 1.25 : 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, aged ? 2.6 : 2.2); sun.position.set(2.5, 5, 4); scene.add(sun);
  const shadowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, "rgba(40,30,20,.35)"); r.addColorStop(1, "rgba(40,30,20,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.5), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.003; scene.add(shadow);

  const pet = new Pet({ seed, outlines: true, look, detail: 256 });
  pet.reduced = reduced; pet.autonomous = !reduced; pet.bounds = 0.25;
  pet.behavior.setMode(reduced ? "quiet" : "balanced");
  scene.add(pet.object);
  // On the site the robot stays put: walking decisions become looking around, and now and then it reads.
  const think = pet.behavior.update.bind(pet.behavior);
  pet.behavior.update = (dt, w) => {
    const d = think(dt, w);
    if (d && (d.do === "wander" || d.do === "approach")) return pet.rand() < 0.1 ? { do: "book", why: "reads a little" } : { do: pet.rand() < 0.5 ? "observe" : "tilt", why: d.why };
    return d;
  };
  if (cube) pet.transform.scrub(1);

  const cam = { az: -0.32, el: 0.14, dist: aged ? 5.9 : 5.4, target: new THREE.Vector3(0, aged ? 1.07 : 1.0, 0.12) };
  camera.position.set(Math.sin(cam.az) * Math.cos(cam.el) * cam.dist, cam.target.y + Math.sin(cam.el) * cam.dist, Math.cos(cam.az) * Math.cos(cam.el) * cam.dist);
  camera.lookAt(cam.target);

  let w = 0, h = 0;
  function resize() {
    const r = canvas.getBoundingClientRect(); if (r.width === w && r.height === h) return; w = r.width; h = r.height;
    renderer.setPixelRatio(Math.min(mobile ? 1.5 : 2, devicePixelRatio || 1)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true;
  }

  // The visitor's pointer, in page pixels, seen from the robot.
  const ptr = { present: false, hist: [] };
  function pointer(x, y, t = performance.now() / 1000) {
    const r = canvas.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.4;
    ptr.present = true; ptr.dx = x - cx; ptr.dy = y - cy; ptr.hist.push({ d: Math.hypot(ptr.dx, ptr.dy), x, y, t });
    while (ptr.hist.length && t - ptr.hist[0].t > 0.15) ptr.hist.shift();
    const m = r.height / 2.6;    // pixels per metre at the robot
    pet.lookAt({ x: ptr.dx / m, z: 1.6, y: 1.1 - ptr.dy / m });
    wake();
  }
  function leave() { ptr.present = false; pet.lookAt(null); }
  function snapshot(t) {
    if (!ptr.present) return { present: false };
    const a = ptr.hist[0], b = ptr.hist[ptr.hist.length - 1], dist = Math.hypot(ptr.dx, ptr.dy) / PX_PER_M;
    let speed = 0, approaching = false;
    if (a && b && b.t > a.t && t - b.t < 0.3) { speed = Math.hypot(b.x - a.x, b.y - a.y) / PX_PER_M / (b.t - a.t); approaching = (a.d - b.d) / PX_PER_M > 0.05; }
    return { present: true, x: ptr.dx / PX_PER_M, z: 1.2, dist, speed, approaching };
  }

  // Clicking the robot itself (the canvas is small, so any click on it counts).
  function poke() {
    if (pet.transform.state === "cube") return deploy();
    if (pet.behavior.asleep || pet.face.name === "sleeping") { pet.wake(); return; }
    if (!pet.motion.playing.length) pet.play(pet.rand() < 0.5 ? "tilt" : "wave");
  }

  let onState = () => {}, last = pet.transform.state, greet = false;
  function deploy(withGreeting = false) { const ok = pet.transform.state !== "deployed" && pet.requestTransform("deploy"); if (ok) greet = greet || withGreeting; wake(); return ok; }
  // The first appearance: out of the closed box only the eyes come up, look around, and then it unfolds and greets.
  function enter() { const ok = pet.enter(); if (ok) greet = true; wake(); return ok || deploy(true); }
  function stow() { if (pet.transform.state === "cube" || pet.transform.state === "stowing") return false; const ok = pet.requestTransform("sleep"); wake(); return ok; }
  function play(name) { if (!SITE_CLIPS.includes(name)) return { ok: false, reason: "unknown" }; if (pet.transform.state !== "deployed") return { ok: false, reason: "not deployed" }; const r = pet.play(name, { force: true }); wake(); return r; }
  function face(name, back = 1.6) { pet.setExpression(name); wake(); if (back) setTimeout(() => pet.face.name === name && pet.setExpression("neutral"), back * 1000); }

  // Loop: runs while something moves; a resting cube is drawn once and then left alone.
  let raf = 0, prev = 0, dirty = true, acc = 0, running = true;
  const step = mobile ? 1 / 30 : 0;
  function busy() { return pet.transform.busy || !!pet.entry || pet.transform.state !== "cube" || pet.motion.playing.length > 0; }
  function frame(now) {
    raf = 0; if (!running) return;
    const dt = prev ? Math.max(0, Math.min((now - prev) / 1000, 0.1)) : 1 / 60; prev = now;
    acc += dt; if (step && acc < step - 0.002) { raf = requestAnimationFrame(frame); return; }
    const t = now / 1000, tick = step ? acc : dt; acc = 0;
    resize();
    if (busy() || dirty) {
      pet.update(tick, { pointer: snapshot(t) });
      // keep it on its spot: no driving; a startle's step back is eased home afterwards
      pet.target = null;
      if (!pet.motion.playing.length) { pet.pos.multiplyScalar(Math.exp(-tick * 2)); pet.heading *= Math.exp(-tick * 2); }
      renderer.render(scene, camera); dirty = false;
    }
    const s = pet.transform.state;
    if (s !== last) {
      last = s; onState(s);
      if (s === "deployed" && greet) { greet = false; pet.setExpression("happy"); pet.play("wave", { force: true }); setTimeout(() => pet.face.name === "happy" && pet.setExpression("neutral"), 2400); }
    }
    if (busy()) raf = requestAnimationFrame(frame); else prev = 0;
  }
  function wake() { dirty = true; if (!raf && running) raf = requestAnimationFrame(frame); }
  function pause(p) { running = !p; if (p) { cancelAnimationFrame(raf); raf = 0; prev = 0; } else wake(); }
  addEventListener("resize", wake);
  wake();

  return {
    pet, pointer, leave, poke, enter, deploy, stow, play, face, pause, wake,
    get state() { return pet.transform.state; },
    get busy() { return pet.motion.playing.length > 0 || pet.transform.busy || !!pet.entry; },
    set onState(fn) { onState = fn; },
    // test hook: step the robot by a fixed clock without the page's frame timer
    advance(seconds, dt = 1 / 30) { const was = running; running = true; let t = performance.now(); prev = t; for (let k = 0; k < seconds / dt; k++) { cancelAnimationFrame(raf); raf = 0; dirty = true; t += dt * 1000; frame(t); } prev = 0; running = was; if (!was) { cancelAnimationFrame(raf); raf = 0; } },
    destroy() { pause(true); removeEventListener("resize", wake); renderer.dispose(); },
  };
}
