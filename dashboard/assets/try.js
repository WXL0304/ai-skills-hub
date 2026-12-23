// The meeting copilot's project page only. The recorded answers work without this file.
"use strict";
(() => {
  // A waveform above the recorded answers. It is decoration: nothing is recorded or played.
  const fields = document.querySelector(".try fieldset");
  if (fields) {
    const NS = "http://www.w3.org/2000/svg", wave = document.createElementNS(NS, "svg"), n = 64;
    wave.setAttribute("class", "try-wave");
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
})();
