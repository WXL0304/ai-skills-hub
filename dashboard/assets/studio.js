// The 3D character project only. The background word stretches near the pointer; the owl and the robot turn toward it, spin
// slowly on their own and can be dragged or turned with the arrow keys. Each is 24 rendered views of the real model.
// Without scripts both face the reader.
"use strict";
(() => {
  const stage = document.getElementById("stage");
  if (!stage) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const frames = 24, cols = 6, rows = 4;
  const cast = [...stage.querySelectorAll(".turn")].map((box) => ({ box, frame: box.querySelector(".frame"), n: -1, turn: 0, spin: 0, drag: null, held: false }));
  const show = (c) => {
    const n = ((Math.round(((c.spin + c.turn) / 360) * frames) % frames) + frames) % frames;
    if (n === c.n) return;
    c.n = n;
    c.frame.style.backgroundPosition = `${(n % cols) * 100 / (cols - 1)}% ${Math.floor(n / cols) * 100 / (rows - 1)}%`;
    if (c.held) say(c);
  };
  const say = (c) => { c.box.setAttribute("aria-valuenow", c.n * 15); c.box.setAttribute("aria-valuetext", `${c.n * 15}°`); };
  const word = stage.querySelector(".word"), letters = [...word.querySelectorAll(".lt")], base = +word.dataset.base;
  const st = { px: null, k: letters.map(() => 1) };

  // Drag to turn, also with reduced motion
  for (const c of cast) {
    c.box.addEventListener("pointerdown", (e) => { c.drag = { x: e.clientX, spin: c.spin }; c.box.setPointerCapture(e.pointerId); });
    c.box.addEventListener("pointermove", (e) => { if (c.drag) { c.spin = c.drag.spin + (e.clientX - c.drag.x) * .9; if (still) show(c); } });
    for (const end of ["pointerup", "pointercancel"]) c.box.addEventListener(end, () => { c.drag = null; });
    // With the keyboard: it holds still while it has the focus, and each arrow key shows the next view
    c.box.addEventListener("focus", () => { if (c.box.matches(":focus-visible")) { c.held = true; say(c); } });
    c.box.addEventListener("blur", () => { c.held = false; });
    c.box.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (!step && e.key !== "Home") return;
      e.preventDefault(); c.held = true; c.spin = (step ? (c.n + step) * 360 / frames : 0) - c.turn; show(c); say(c);
    });
    show(c);
  }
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
    // Each looks toward the pointer (up to a half turn either way) and drifts round at 6° a second
    const width = stage.getBoundingClientRect().width;
    for (const c of cast) {
      if (c.held) continue;
      const r = c.box.getBoundingClientRect();
      const aim = st.px === null ? 0 : Math.max(-150, Math.min(150, ((st.px - r.left - r.width / 2) / width) * -300));
      c.turn += (aim - c.turn) * b;
      if (!c.drag) c.spin += dt * 6;
      show(c);
    }
    raf = seen && !document.hidden ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => { if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  stage.addEventListener("pointermove", (e) => { st.px = e.clientX; });
  stage.addEventListener("pointerleave", () => { st.px = null; });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(stage);
  document.addEventListener("visibilitychange", wake);
  wake();
})();
