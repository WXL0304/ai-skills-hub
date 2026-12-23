// The English home only. The page is complete without this file; it adds the waveform, the project filter, the rail arrows and the gauge.
"use strict";
(() => {
  // A waveform above the recorded answers. It is decoration: nothing is recorded or played.
  const fields = document.querySelector("#try fieldset");
  if (fields) {
    const NS = "http://www.w3.org/2000/svg", wave = document.createElementNS(NS, "svg"), n = 64;
    wave.setAttribute("class", "rd-wave");
    wave.setAttribute("viewBox", `0 0 ${n * 10 - 5} 40`);
    wave.setAttribute("preserveAspectRatio", "none");
    wave.setAttribute("aria-hidden", "true");
    for (let i = 0; i < n; i++) {
      const h = 6 + 32 * Math.abs(Math.sin(i * .55) * Math.sin(i * .17 + .4)), r = document.createElementNS(NS, "rect");
      for (const [k, v] of Object.entries({ x: i * 10, y: (40 - h) / 2, width: 5, height: h, rx: 2 })) r.setAttribute(k, v);
      wave.append(r);
    }
    fields.before(wave);
    fields.addEventListener("change", () => { wave.classList.remove("talk"); wave.getBoundingClientRect(); wave.classList.add("talk"); });
  }

  const rail = document.getElementById("rail");
  if (rail) {
    const slides = [...rail.querySelectorAll("li")], arrows = [...document.querySelectorAll(".rd-arrows button")], filter = document.getElementById("rail-filter");
    const smooth = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    const ends = () => {
      const [back, next] = arrows;
      back.disabled = rail.scrollLeft < 8;
      next.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8;
    };
    for (const b of arrows) b.addEventListener("click", () => rail.scrollBy({ left: b.dataset.by * rail.clientWidth * .8, behavior: smooth }));
    rail.addEventListener("scroll", ends, { passive: true });
    addEventListener("resize", ends);
    filter.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      for (const x of filter.children) x.setAttribute("aria-pressed", String(x === b));
      for (const s of slides) s.hidden = Boolean(b.dataset.show) && s.dataset.status !== b.dataset.show;
      rail.scrollLeft = 0;
      ends();
    });
    ends();
  }

  const gauge = document.getElementById("gauge");
  if (gauge) {
    const bars = [...document.querySelectorAll(".rd-gauge rect")], [score, clear] = document.querySelectorAll(".rd-out b");
    const show = () => {
      for (const b of bars) b.classList.toggle("on", +b.dataset.line <= +gauge.value);
      score.textContent = gauge.value;
      clear.textContent = bars.filter((b) => b.classList.contains("on")).length;
    };
    gauge.addEventListener("input", show);
    show();   // the browser may have restored an earlier position
  }
})();
