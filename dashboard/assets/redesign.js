// The home page only, in both languages. The page is complete without this file; it adds the moving points, the robot's stage, the typing terminal, the project carousel with its filter, and the gauge.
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

  // The robot on its stage. It waits for the first move, scroll, touch or key, or 6 s of quiet after the page has loaded,
  // then loads when the stage is near, and rests off the screen. Phones keep the picture.
  const stage = document.getElementById("robot"), setup = document.querySelector("script[data-stage]");
  if (stage && setup && "DecompressionStream" in window && !matchMedia("(max-width: 50rem)").matches) {
    const canvas = stage.querySelector("canvas"), url = (path) => new URL(path, document.baseURI).href;
    let robot = null, asked = false, seen = false;
    const run = () => robot?.pause(!seen || document.hidden);
    const load = () => {
      if (asked) return;
      asked = true;
      import(url(stage.dataset.script))
        .then(({ mount }) => mount(canvas, { three: new URL("../vendor/three.js", url(setup.dataset.stage)).href, model: url(stage.dataset.model), reduced: still }))
        .then((r) => { robot = r; stage.classList.add("live"); run(); })
        .catch(() => { /* the picture stays */ });
    };
    const first = ["pointermove", "pointerdown", "scroll", "touchstart", "keydown", "wheel"];
    const near = () => {
      for (const ev of first) removeEventListener(ev, near, true);
      new IntersectionObserver(([e]) => { if (e.isIntersecting) load(); }, { rootMargin: "300px" }).observe(stage);
    };
    const wait = () => { for (const ev of first) addEventListener(ev, near, { capture: true, passive: true }); setTimeout(near, 6000); };
    if (document.readyState === "complete") wait(); else addEventListener("load", wait, { once: true });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(stage);
    document.addEventListener("visibilitychange", run);
    addEventListener("pointermove", (e) => {
      if (!seen) return;
      const b = stage.getBoundingClientRect();
      stage.style.setProperty("--x", `${e.clientX - b.left}px`);
      stage.style.setProperty("--y", `${e.clientY - b.top}px`);
      robot?.pointer(e.clientX, e.clientY);
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => robot?.leave());
    canvas.addEventListener("click", () => robot?.poke());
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
        await wait(200);
        for (const [text, quoted, key, number] of code.matchAll(TOKEN)) {
          const cls = quoted ? (/^("""|#)/.test(text) ? "c" : "s") : key ? "k" : number ? "n" : "";
          await type(cls, text, 2, 26);
        }
        await wait(500);
        clear("bash");
        cursor.before(make("span", "k", "$ "));
        await wait(200);
        await type("", command, 1, 45);
        await wait(500);
        cursor.before("\n");
        for (const l of lines) {
          cursor.before(make("span", "o", l));
          screen.scrollTop = screen.scrollHeight;
          await wait(140);
        }
        cursor.before(make("span", "k", "$ "));
        screen.scrollTop = screen.scrollHeight;
        await wait(1200);
      }
    })();
  }

  // The project cards as a 3D carousel (the look is in redesign.css). It goes round without an end, by arrows, dots, keys, dragging or a tap on a side card.
  // It moves on by itself until the reader takes over, and waits while the pointer or focus is on it or it is off the screen.
  const rail = document.getElementById("rail");
  if (rail) {
    const slides = [...rail.querySelectorAll("li")], filter = document.getElementById("rail-filter"), bar = document.querySelector(".rd-flow-bar");
    const dots = bar.querySelector(".rd-dots"), count = bar.querySelector(".rd-count"), play = bar.querySelector(".rd-play"), pauseWord = play.textContent;
    const aura = document.createElement("div");
    let shown = slides, at = 0, playing = !still, seen = false, busy = false, from = null, moved = false;

    aura.className = "rd-aura";
    aura.setAttribute("aria-hidden", "true");
    aura.append(new Image(), new Image());
    rail.before(aura);
    for (const s of slides) {
      const shot = s.querySelector(".shot img"), dot = document.createElement("button");
      if (shot) {
        const back = shot.cloneNode();
        back.className = "rd-back";
        s.querySelector(".project").prepend(back);
      }
      dot.type = "button";
      dot.setAttribute("aria-label", s.querySelector("h3").textContent);
      dot.addEventListener("click", () => { take(); go(shown.indexOf(s)); });
      dots.append(dot);
    }

    const mod = (x, n) => ((x % n) + n) % n;
    const place = (pos) => {   // pos may lie between two cards while dragging
      const n = shown.length;
      shown.forEach((s, i) => {
        const d = mod(i - pos + n / 2, n) - n / 2, before = s.style.getPropertyValue("--d");
        // A card that goes round to the other side must not fly across the middle
        const jump = before !== "" && Math.abs(d - before) > n / 2;
        s.classList.toggle("jump", jump);
        s.style.setProperty("--d", d.toFixed(3));
        s.style.setProperty("--a", Math.abs(d).toFixed(3));
        s.classList.toggle("far", Math.abs(d) > 2.6);
        if (jump && !still && Math.abs(d) <= 2.6) s.animate([{ opacity: 0 }, { opacity: 1 }], 400);
      });
    };
    const settle = () => {
      const front = shown[at], src = front.querySelector(".shot img")?.src;
      place(at);
      slides.forEach((s, i) => {
        s.classList.toggle("front", s === front);
        s.querySelector(".project").inert = s !== front;   // only the front card can be focused or read; a side card only comes forward
        const dot = dots.children[i];
        dot.hidden = s.hidden;
        s === front ? dot.setAttribute("aria-current", "true") : dot.removeAttribute("aria-current");
      });
      count.textContent = `${at + 1} / ${shown.length}`;
      bar.classList.toggle("one", shown.length < 2);
      const [a, b] = aura.children, next = a.classList.contains("on") ? b : a;
      if (src) next.src = src;
      for (const x of [a, b]) x.classList.toggle("on", x === next && Boolean(src));
    };
    const go = (i) => { at = mod(i, shown.length); settle(); };
    const say = () => {
      play.textContent = playing ? pauseWord : play.dataset.play;
      rail.setAttribute("aria-live", playing ? "off" : "polite");
    };
    const take = () => { playing = false; say(); };

    play.hidden = still;
    play.addEventListener("click", () => { playing = !playing; say(); });
    for (const b of bar.querySelectorAll(".rd-turn")) b.addEventListener("click", () => { take(); go(at + +b.dataset.by); });
    rail.addEventListener("keydown", (e) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const inside = rail.contains(document.activeElement) && document.activeElement !== rail;
      take();
      go(at + by);
      if (inside) shown[at].querySelector("h3 a").focus({ preventScroll: true });   // the card that had the focus is now at the side
    });

    rail.addEventListener("dragstart", (e) => e.preventDefault());
    rail.addEventListener("pointerdown", (e) => { moved = false; if (e.button === 0 && e.isPrimary && shown.length > 1) from = { x: e.clientX, id: e.pointerId, step: slides[0].offsetWidth * .8 }; });
    rail.addEventListener("pointermove", (e) => {
      if (!from || e.pointerId !== from.id) return;
      const dx = e.clientX - from.x;
      if (!moved && Math.abs(dx) < 8) return;
      if (!moved) { moved = true; take(); rail.setPointerCapture(from.id); rail.classList.add("drag"); }
      place(at - dx / from.step);
    });
    const drop = (e) => {
      if (!from || e.pointerId !== from.id) return;
      const by = -(e.clientX - from.x) / from.step;
      from = null;
      rail.classList.remove("drag");
      if (moved) go(e.type === "pointerup" ? at + (Math.abs(by) < .5 ? (Math.abs(by) > .12 ? Math.sign(by) : 0) : Math.round(by)) : at);
    };
    rail.addEventListener("pointerup", drop);
    rail.addEventListener("pointercancel", drop);
    addEventListener("pointerup", (e) => { if (!moved) drop(e); });   // released outside before it became a drag
    rail.addEventListener("click", (e) => {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; return; }
      const s = e.target.closest("li");
      if (s && s !== shown[at]) { e.preventDefault(); take(); go(shown.indexOf(s)); }
    }, true);

    filter.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      for (const x of filter.children) x.setAttribute("aria-pressed", String(x === b));
      for (const s of slides) {
        s.hidden = Boolean(b.dataset.show) && s.dataset.status !== b.dataset.show;
        s.style.removeProperty("--d");
      }
      shown = slides.filter((s) => !s.hidden);
      go(0);
    });

    const section = document.getElementById("projects");
    const hold = () => { busy = rail.matches(":hover") || bar.matches(":hover") || section.contains(document.activeElement) && document.activeElement.matches(":focus-visible"); };
    for (const type of ["pointerover", "pointerout", "focusin", "focusout"]) section.addEventListener(type, () => setTimeout(hold));
    new IntersectionObserver(([x]) => { seen = x.isIntersecting; }, { threshold: .5 }).observe(rail);
    setInterval(() => { if (playing && seen && !busy && !document.hidden && shown.length > 1) go(at + 1); }, 4500);

    rail.classList.add("rd-flow");
    rail.setAttribute("aria-roledescription", "carousel");
    say();
    settle();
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
