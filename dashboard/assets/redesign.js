// The home page only, in both languages. The page is complete without this file; it adds the moving points, the waveform, the typing terminal, the project filter, the rail arrows and the gauge.
"use strict";
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Points that drift behind the hero, joined by a line when they come close, and one slow wave below them.
  // It stops when the hero is off the screen, and is drawn once for readers who prefer less motion.
  const net = document.getElementById("rd-net"), pen = net?.getContext("2d");
  if (pen) {
    const NEAR = 120;
    let w = 0, h = 0, points = [], raf = 0, seen = true;
    const size = () => {
      const scale = Math.min(devicePixelRatio || 1, 1.6), before = w;
      w = net.clientWidth;
      h = net.clientHeight;
      net.width = w * scale;
      net.height = h * scale;
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      if (w !== before) points = Array.from({ length: Math.min(95, Math.floor(w / 13)) }, () => ({
        x: Math.random() * w, y: Math.random() * h, dx: (Math.random() - .5) * .32, dy: (Math.random() - .5) * .32, r: Math.random() * 1.7 + .5 }));
    };
    const draw = (t) => {
      pen.clearRect(0, 0, w, h);
      pen.lineWidth = 1;
      pen.strokeStyle = "#5FC2A4";
      points.forEach((a, i) => {
        for (const b of points.slice(i + 1)) {
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > NEAR) continue;
          pen.globalAlpha = .3 * (1 - d / NEAR);
          pen.beginPath();
          pen.moveTo(a.x, a.y);
          pen.lineTo(b.x, b.y);
          pen.stroke();
        }
      });
      pen.globalAlpha = .28;
      pen.lineWidth = 1.5;
      pen.beginPath();
      for (let x = 0; x <= w + 8; x += 8) pen.lineTo(x, h - 46 + Math.sin(x * .012 + t / 900) * 18 + Math.sin(x * .03 + t / 520) * 6);
      pen.stroke();
      pen.globalAlpha = .85;
      pen.fillStyle = "#A5DCCB";
      for (const p of points) { pen.beginPath(); pen.arc(p.x, p.y, p.r, 0, 7); pen.fill(); }
    };
    const loop = (t) => {
      for (const p of points) {
        p.x += p.dx;
        p.y += p.dy;
        if (p.x < 0 || p.x > w) p.dx *= -1;
        if (p.y < 0 || p.y > h) p.dy *= -1;
      }
      draw(t);
      raf = seen ? requestAnimationFrame(loop) : 0;
    };
    new ResizeObserver(() => { size(); draw(performance.now()); }).observe(net);
    if (!still) new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) raf = requestAnimationFrame(loop); }).observe(net);
  }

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

  // The terminal types the code that calculates the scores, then runs the command, again and again. Both texts come from the page.
  // It waits while it is off the screen or paused. Screen readers and readers who prefer less motion get the plain list.
  const term = document.getElementById("term");
  if (term && !still) {
    const said = term.querySelector(".rd-said"), source = term.querySelector(".rd-code"), pause = term.querySelector(".rd-pause");
    const command = said.querySelector("p").lastChild.data, lines = [...said.querySelectorAll("li")].map((x) => x.textContent), code = source.textContent;
    const make = (tag, cls, text = "") => { const x = document.createElement(tag); x.className = cls; x.textContent = text; return x; };
    const bar = make("div", "rd-bar"), file = make("span", ""), screen = make("pre", "rd-screen"), cursor = make("i", "cur");
    file.setAttribute("aria-hidden", "true");
    screen.setAttribute("aria-hidden", "true");
    said.classList.add("sr");
    pause.hidden = false;
    bar.append(file, pause);
    term.prepend(bar, screen);
    term.classList.add("live");

    let seen = false, paused = false, wake = null;
    const go = () => { if (seen && !paused && wake) { wake(); wake = null; } };
    const wait = async (ms) => {
      await new Promise((r) => setTimeout(r, ms));
      if (!seen || paused) await new Promise((r) => { wake = r; });
    };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(term);
    const words = [pause.textContent, pause.dataset.play];
    pause.addEventListener("click", () => { paused = !paused; pause.textContent = words[+paused]; term.classList.toggle("paused", paused); go(); });

    const type = async (cls, text, step, ms) => {
      const at = make("span", cls);
      cursor.before(at);
      for (let i = 0; i < text.length; i += step) {
        at.textContent = text.slice(0, i + step);
        screen.scrollTop = screen.scrollHeight;
        await wait(ms);
      }
    };
    const clear = (name) => { file.textContent = name; screen.replaceChildren(cursor); };
    const TOKEN = /("""[^]*?"""|f?"[^"\n]*"|#[^\n]*)|\b(def|return|for|in|if|not|and|or|None|bool|int|sum|len)\b|\b(\d[\w.-]*)|\s+|[\w]+|[^]/g;
    (async () => {
      for (;;) {
        clear(source.dataset.file);
        await wait(500);
        for (const [text, quoted, key, number] of code.matchAll(TOKEN)) {
          const cls = quoted ? (/^("""|#)/.test(text) ? "c" : "s") : key ? "k" : number ? "n" : "";
          await type(cls, text, 2, 26);
        }
        await wait(1800);
        clear("bash");
        cursor.before(make("span", "k", "$ "));
        await wait(500);
        await type("", command, 1, 45);
        await wait(500);
        cursor.before("\n");
        for (const l of lines) {
          cursor.before(make("span", "o", l));
          screen.scrollTop = screen.scrollHeight;
          await wait(260);
        }
        cursor.before(make("span", "k", "$ "));
        screen.scrollTop = screen.scrollHeight;
        await wait(4500);
      }
    })();
  }

  const rail = document.getElementById("rail");
  if (rail) {
    const slides = [...rail.querySelectorAll("li")], arrows = [...document.querySelectorAll(".rd-arrows button")], filter = document.getElementById("rail-filter");
    const smooth = still ? "auto" : "smooth";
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
