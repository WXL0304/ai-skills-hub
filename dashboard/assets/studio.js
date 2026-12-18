// The 3D character project only. The background word stretches near the pointer; the owl turns toward it, spins slowly
// on its own and can be dragged. The owl is 24 rendered views of the real model. Without scripts it faces the reader.
"use strict";
(() => {
  const stage = document.getElementById("stage");
  if (!stage) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const owl = document.getElementById("owl"), frames = 24, cols = 6, rows = 4;
  const show = (deg) => {
    const n = ((Math.round((deg / 360) * frames) % frames) + frames) % frames;
    owl.style.backgroundPosition = `${(n % cols) * 100 / (cols - 1)}% ${Math.floor(n / cols) * 100 / (rows - 1)}%`;
  };
  const word = stage.querySelector(".word"), letters = [...word.querySelectorAll(".lt")], base = +word.dataset.base;
  const st = { px: null, py: 0, turn: 0, aim: 0, spin: 0, drag: null, k: letters.map(() => 1) };

  // Drag to turn, also with reduced motion
  owl.parentElement.addEventListener("pointerdown", (e) => { st.drag = { x: e.clientX, spin: st.spin }; owl.parentElement.setPointerCapture(e.pointerId); });
  owl.parentElement.addEventListener("pointermove", (e) => { if (st.drag) { st.spin = st.drag.spin + (e.clientX - st.drag.x) * .9; if (still) show(st.spin); } });
  for (const end of ["pointerup", "pointercancel"]) owl.parentElement.addEventListener(end, () => { st.drag = null; });
  show(0);
  if (still) return;

  let last = performance.now(), raf = 0, seen = true;
  const frame = (now) => {
    const dt = Math.min(64, now - last) / 1000;
    last = now;
    const a = 1 - Math.exp(-dt / .105), b = 1 - Math.exp(-dt / .3);
    const box = word.getBoundingClientRect(), unit = box.width / 1200;
    letters.forEach((g, i) => {
      let goal = 1;
      if (st.px !== null) {
        const d = Math.abs(st.px - (box.left + +g.dataset.x * unit)) / innerWidth;
        goal = 1 + .28 * Math.max(0, Math.min(1, (.4 - d) / (.4 - .08)));
      }
      st.k[i] += (goal - st.k[i]) * a;
      g.setAttribute("transform", `translate(0 ${base}) scale(1 ${st.k[i].toFixed(4)}) translate(0 -${base})`);
    });
    // The owl looks toward the pointer (up to a half turn either way) and drifts round at 6° a second
    const r = stage.getBoundingClientRect();
    st.aim = st.px === null ? 0 : (((st.px - r.left) / r.width) * 2 - 1) * -150;
    st.turn += (st.aim - st.turn) * b;
    if (!st.drag) st.spin += dt * 6;
    show(st.spin + st.turn);
    raf = seen && !document.hidden ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => { if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  stage.addEventListener("pointermove", (e) => { st.px = e.clientX; st.py = e.clientY; });
  stage.addEventListener("pointerleave", () => { st.px = null; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(stage);
  document.addEventListener("visibilitychange", wake);
  wake();
})();
