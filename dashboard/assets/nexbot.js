// The large robot on the home page (loaded by redesign.js, never before the visitor does something).
// Model: NEXBOT by aximoris, CC BY 4.0, https://community.spline.design/file/615b9422-9985-43f6-8593-d7d7bc3b0be1
// Changed here: packed by scripts/pack_robot.py, lower legs left out, new materials, light, eyes and movement.
// three.js is the copy XL-01 already uses, so the page fetches it once. Nothing here talks to another site.
const DEG = Math.PI / 180, ease = (from, to, dt, time) => from + (to - from) * (1 - Math.exp(-dt / time));
const limit = (v, a) => Math.max(-a, Math.min(a, v));

export async function mount(canvas, { three, model, mobile = false, reduced = false }) {
  const THREE = await import(three);
  const file = await fetch(model);
  if (!file.ok) throw new Error("robot model: " + file.status);
  const data = await new Response(file.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const size = new DataView(data).getUint32(0, true), base = 4 + size;
  const { nodes, meshes } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size)));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, .1, 40);

  // A small studio, painted: two tall lamps at the sides, one above and a faint one below. The shiny shell mirrors it.
  const studio = document.createElement("canvas"); studio.width = 1024; studio.height = 512;
  const g = studio.getContext("2d");
  g.fillStyle = "#020304"; g.fillRect(0, 0, 1024, 512);
  // x counts from the direction of the viewer (768 in the picture), which wraps round at its right edge.
  const lamp = (x, y, w, h, c, soft) => { g.shadowColor = g.fillStyle = c; g.shadowBlur = soft; for (const at of [768, -256]) g.fillRect(at + x, y, w, h); };
  for (const side of [-1, 1]) {
    lamp(side * 185 - 60, 90, 120, 220, "#ffffff", 8);           // either side of the viewer
    lamp(side * 375 - 30, 60, 60, 260, "#c4d0dd", 24);           // behind, for the edges
  }
  lamp(-60, 392, 120, 60, "#6d7884", 34);                        // below
  const sky = new THREE.CanvasTexture(studio);
  sky.mapping = 303;                                             // three's EquirectangularReflectionMapping
  sky.colorSpace = THREE.SRGBColorSpace;
  const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(-3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0x5fc2a4, 1.6); rim.position.set(4, 3, -4); scene.add(rim);

  const shell = new THREE.MeshStandardMaterial({ envMap: sky, color: 0x050607, roughness: .06, metalness: 0, envMapIntensity: 8 });
  const joint = new THREE.MeshStandardMaterial({ envMap: sky, color: 0x0b0d10, roughness: .3, metalness: .9, envMapIntensity: 1.2 });
  const limb = new THREE.MeshStandardMaterial({ envMap: sky, color: 0x07080a, roughness: .3, metalness: .25, envMapIntensity: 1.5 });
  // The chest is woven: a scale pattern pressed into the surface, by its position on the model.
  const weave = limb.clone(); weave.roughness = .36; weave.envMapIntensity = 1.7;
  weave.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vSpot;
      float scales(vec2 p) { p *= vec2(22., 40.); p.x += .5 * mod(floor(p.y), 2.); vec2 c = fract(p) - .5; return smoothstep(.62, .2, abs(c.x) + abs(c.y) * .7) * (.6 - c.y * .5); }`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      { float h = scales(vSpot.xy), near = 1. - smoothstep(.25, .8, length(fwidth(vSpot.xy * vec2(22., 40.))));
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1); vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) * .0035 * near;
        normal = normalize(abs(det) * normal - grad); }`);
  };

  // three's geometry classes are not in XL-01's copy by name, but every shape in it is built from them.
  const Geometry = Object.getPrototypeOf(THREE.PlaneGeometry), Attribute = Object.getPrototypeOf(new THREE.PlaneGeometry().attributes.position.constructor);
  const shapes = meshes.map((m) => {
    const s = new Geometry();
    const pos = new Float32Array(m.v * 3), from = new Int16Array(data, base + m.p, m.v * 4);
    for (let i = 0; i < m.v; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = from[i * 4 + k] / 32767;
    const nor = new Float32Array(m.v * 3), way = new Int8Array(data, base + m.n, m.v * 4);
    for (let i = 0; i < m.v; i++) for (let k = 0; k < 3; k++) nor[i * 3 + k] = way[i * 4 + k] / 127;
    s.setAttribute("position", new Attribute(pos, 3)); s.setAttribute("normal", new Attribute(nor, 3));
    s.setIndex(new Attribute(new Uint16Array(data, base + m.i, m.f), 1));
    return s;
  });
  const all = [], named = {};
  for (const n of nodes) {
    const o = new THREE.Group();
    if (n.m) { new THREE.Matrix4().fromArray(n.m).decompose(o.position, o.quaternion, o.scale); }
    if (n.mesh !== undefined) {
      const m = meshes[n.mesh], part = new THREE.Mesh(shapes[n.mesh], n.name === "Head 2" ? shell : n.name === "Body" ? weave : /^(Cube [2-5]|Hand)$/.test(n.name) ? limb : joint);
      part.position.fromArray(m.mid); part.scale.setScalar(m.half); o.add(part); o.userData.part = part;
    }
    o.userData.rest = o.rotation.clone();
    (named[n.name] ||= []).push(o); all.push(o);
    (n.up < 0 ? scene : all[n.up]).add(o);
  }
  const [bot] = named.Bot, [top] = named["Top part"], [head] = named.Head, arms = named["Hand LEFT"], fore = named.forearm;

  // Eyes: two patches of dots laid on the visor.
  scene.updateMatrixWorld(true);
  const visor = named["Head 2"][0].userData.part, box = new THREE.Box3().setFromObject(visor), dots = [];
  const wide = box.max.x - box.min.x, tall = box.max.y - box.min.y, cx = (box.min.x + box.max.x) / 2, eyeY = box.min.y + tall * .56;
  const ray = new THREE.Raycaster(), ahead = new THREE.Vector3(0, 0, -1), inHead = head.matrixWorld.clone().invert();
  for (const side of [-1, 1]) for (let row = 0; row < 5; row++) for (let col = 0; col < 7; col++) {
    const x = (col - 3 + (row % 2) * .5) * wide * .031, y = (2 - row) * tall * .026;
    if ((x / (wide * .108)) ** 2 + (y / (tall * .068)) ** 2 > 1) continue;
    ray.set(new THREE.Vector3(cx + side * wide * .25 + x, eyeY + y, box.max.z + 1), ahead);
    const hit = ray.intersectObject(visor)[0];
    if (hit) dots.push(hit.point.clone().add(hit.face.normal.clone().multiplyScalar(.004)).applyMatrix4(inHead), hit.face.normal.clone());
  }
  const unit = 1 / head.matrixWorld.getMaxScaleOnAxis(), glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyes = new THREE.InstancedMesh(new THREE.CircleGeometry(wide * .0085 * unit, 12), glow, dots.length / 2), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1);
  const lids = (open) => { for (let i = 0; i < dots.length; i += 2) eyes.setMatrixAt(i / 2, m4.compose(dots[i], q.setFromUnitVectors(z, dots[i + 1]), new THREE.Vector3(1, 1.35 * open, 1))); eyes.instanceMatrix.needsUpdate = true; };
  lids(1); eyes.frustumCulled = false; head.add(eyes);

  let w = 0, h = 0;
  function resize() {
    const r = canvas.getBoundingClientRect(); if (r.width === w && r.height === h) return;
    w = r.width; h = r.height; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(mobile ? 1.5 : 2, devicePixelRatio || 1)); renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // From the hips to above the head; further away when the space is narrow, so the arms stay in.
    const seenTall = Math.max(2.55, 2.3 / camera.aspect), dist = seenTall / 2 / Math.tan(camera.fov / 2 * DEG);
    camera.position.set(0, 2.02, dist); camera.lookAt(0, 1.93, 0); camera.updateProjectionMatrix();
  }

  // It looks at the pointer: the head first, then the body; the arms swing a little behind.
  const aim = { x: 0, y: 0 }, now = { hx: 0, hy: 0, bx: 0, by: 0, swing: 0 };
  let nod = 9, blink = 0, nextBlink = 2, t = 0, prev = 0, raf = 0, running = false;
  function draw(dt) {
    resize(); if (!w || !h) return;
    t += dt; nod += dt;
    now.hx = ease(now.hx, aim.x, dt, .14); now.hy = ease(now.hy, aim.y, dt, .14);
    now.bx = ease(now.bx, aim.x, dt, .5); now.by = ease(now.by, aim.y, dt, .5); now.swing = ease(now.swing, now.hx - now.bx, dt, .25);
    const calm = reduced ? 0 : 1, breath = Math.sin(t * 1.5) * calm, bow = nod < 1.1 ? Math.sin(nod / 1.1 * Math.PI * 2) ** 2 : 0;
    head.rotation.set(-now.hy * 26 * DEG + bow * 15 * DEG, now.hx * 42 * DEG, -now.swing * 5 * DEG);
    top.rotation.set(-now.by * 5 * DEG, now.bx * 15 * DEG, 0);
    bot.rotation.y = now.bx * 7 * DEG; top.scale.setScalar(1 + breath * .003);
    arms.forEach((a, i) => {
      const s = i ? 1 : -1, r = a.userData.rest;
      a.rotation.set(r.x + (now.swing * s * -14 + breath * 1.2 - now.by * 6) * DEG, r.y, r.z + (breath * .8 + 1.5) * DEG);
      fore[i].rotation.x = fore[i].userData.rest.x - (Math.abs(now.bx) * 10 + breath * 1.5 + bow * 22) * DEG;
    });
    if (calm) { if (t > nextBlink) { blink = .16; nextBlink = t + 2.5 + Math.random() * 3.5; } if (blink > 0) { blink -= dt; lids(blink > 0 ? Math.max(.08, Math.abs(blink - .08) / .08) : 1); } }
    renderer.render(scene, camera);
  }
  function frame(time) { raf = 0; if (!running) return; draw(prev ? Math.min((time - prev) / 1000, .1) : 1 / 60); prev = time; if (!reduced) raf = requestAnimationFrame(frame); }
  const wake = () => { if (running && !raf) raf = requestAnimationFrame(frame); };
  addEventListener("resize", wake);
  draw(1 / 60);

  return {
    pointer(x, y) {
      const r = canvas.getBoundingClientRect();
      aim.x = limit((x - r.left - r.width / 2) / (innerWidth * .5), 1); aim.y = limit(-(y - r.top - r.height * .27) / (innerHeight * .6), 1);
      if (reduced) { Object.assign(now, { hx: aim.x, hy: aim.y, bx: aim.x, by: aim.y }); wake(); }
    },
    leave() { aim.x = aim.y = 0; wake(); },
    poke() { if (!reduced) nod = 0; },
    pause(p) { running = !p; prev = 0; if (p) { cancelAnimationFrame(raf); raf = 0; } else wake(); },
  };
}
