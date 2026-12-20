// The overview page only. Adds motion to a page that is already complete without it:
// a WebGL sky that re-tiles between sections, pixel type that assembles and steps aside, a typing placeholder and glass cards.
"use strict";
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a);

  // Header: clear over the hero, frosted once the page moves
  const header = document.querySelector("header");
  const frost = () => header.classList.toggle("scrolled", scrollY > 24);
  addEventListener("scroll", frost, { passive: true });
  frost();

  /* ---------------- Sky ---------------- */
  const canvas = document.querySelector(".sky");
  const gl = canvas && canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  const sky = { from: 0, to: 0, mix: 1, start: 0 };
  let draw = () => {};
  if (gl) {
    const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    const fs = `precision mediump float;
uniform vec2 R;uniform float T,F,G,M,C;
const vec3 INK=vec3(.051,.090,.149),DEEP=vec3(.090,.239,.220),ACC=vec3(.212,.561,.463),BRI=vec3(.373,.761,.643),BLUE=vec3(.663,.718,.788),IND=vec3(.13,.16,.30);
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 scene(float m,vec2 uv,vec2 cell){
  float a=R.x/R.y;
  if(m<.5){
    float v=n(cell*.09+vec2(T*.04,-T*.03))*.65+n(cell*.23-T*.06)*.35;
    vec2 q=(cell*C/R-vec2(.5,.68))*vec2(a,1.);
    float glow=exp(-dot(q,q)*3.);
    vec3 c=mix(INK*.75,mix(IND,BLUE*.42,glow),v*v*(.55+glow));
    c+=DEEP*glow*.5;
    float s=h(cell+floor(T*.35+h(cell)*9.));
    if(s>.985)c=mix(c,BRI,.55*(.5+.5*sin(T*2.+h(cell)*6.3)));
    return c;
  }
  if(m<1.5){
    vec2 r=mat2(.8,-.6,.6,.8)*(uv*vec2(a,1.))*3.2+vec2(T*.025,0.);
    vec2 id=floor(r);float t=h(id);
    vec2 f=fract(r);float tri=step(f.x,f.y);
    float k=h(id+tri*7.);
    vec3 c=mix(INK,DEEP,.25+.75*k);
    c=mix(c,ACC*.55,pow(n(r*.5+T*.05),3.)*.7);
    c*=.7+.35*(1.-abs(f.x-f.y));
    return c*.85;
  }
  float y=uv.y*3.;float w=0.;
  for(int i=0;i<4;i++){float fi=float(i);w+=smoothstep(.05,0.,abs(y-1.5-.5*sin(uv.x*a*2.4+T*.18+fi*1.3)*cos(uv.x*1.7-T*.11+fi)-fi*.12+.18))*(.55-fi*.1);}
  vec3 c=mix(INK*.8,IND,uv.y*.8);
  return c+BRI*w*.45+ACC*w*w*.4;
}
void main(){
  vec2 px=gl_FragCoord.xy,cell=floor(px/C),uv=px/R;
  float rows=ceil(R.y/C);
  float th=cell.y/rows*.72+h(cell*1.7)*.28;
  float m=G>th?M:F;
  vec2 cuv=(cell+.5)*C/R;
  vec3 c=scene(m,m<.5?cuv:uv,cell);
  vec2 f=fract(px/C);
  float edge=smoothstep(0.,.09,f.x)*smoothstep(0.,.09,f.y)*smoothstep(1.,.91,f.x)*smoothstep(1.,.91,f.y);
  float tile=m<.5?1.:.4+.6*step(abs(G-th),.06)*(1.-step(1.,G));
  c*=mix(1.,.45+.55*edge,tile);
  c*=.92+.08*(1.-f.y)*tile;
  vec2 v=uv-.5;c*=1.-dot(v,v)*.9;
  gl_FragColor=vec4(c,1.);
}`;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const u = Object.fromEntries(["R", "T", "F", "G", "M", "C"].map((k) => [k, gl.getUniformLocation(prog, k)]));
      const scale = Math.min(devicePixelRatio || 1, 2) * .75;
      const size = () => {
        canvas.width = Math.round(innerWidth * scale);
        canvas.height = Math.round(innerHeight * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
      };
      size();
      const t0 = performance.now();
      draw = (now = performance.now()) => {
        const t = still ? 7 : (now - t0) / 1000;
        if (sky.mix < 1) sky.mix = still ? 1 : Math.min(1, (now - sky.start) / 1200);
        gl.uniform2f(u.R, canvas.width, canvas.height);
        gl.uniform1f(u.T, t);
        gl.uniform1f(u.F, sky.from);
        gl.uniform1f(u.M, sky.to);
        gl.uniform1f(u.G, sky.mix < 1 ? sky.mix * 1.15 : 2);
        gl.uniform1f(u.C, Math.round(30 * scale));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      let raf = 0;
      const loop = (now) => { draw(now); raf = still && sky.mix >= 1 ? 0 : requestAnimationFrame(loop); };
      const wake = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(loop); };
      addEventListener("resize", () => { size(); draw(); wake(); });
      document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); });
      sky.go = (mode) => {
        if (mode === sky.to) return;
        sky.from = sky.mix < .5 ? sky.from : sky.to;
        sky.to = mode;
        sky.mix = 0;
        sky.start = performance.now();
        wake();
      };
      wake();
      canvas.style.background = "none";
    }
  }
  // The section that crosses the middle of the screen chooses the sky
  const sections = $$("[data-sky]");
  const pick = () => {
    const mid = innerHeight * .55;
    const s = sections.find((x) => { const r = x.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    if (s && sky.go) sky.go(+s.dataset.sky);
  };
  addEventListener("scroll", pick, { passive: true });

  /* ---------------- Pixel type ---------------- */
  const word = (svg) => {
    const rects = $$("rect", svg).map((r) => ({ r, x: +r.getAttribute("x"), y: +r.getAttribute("y"), g: +r.dataset.g, s: Math.random() }));
    return { svg, rects, glyphs: Math.max(...rects.map((p) => p.g)) + 1 };
  };
  const place = (w, f) => { for (const p of w.rects) { const t = f(p); p.r.style.transform = t ? `translate(${t[0]}px, ${t[1]}px)` : ""; } };
  const assemble = (w, spread = 60) => {
    if (still) return;
    w.svg.classList.add("wait");
    place(w, () => [rand(-spread, spread), rand(-spread, spread)]);
    w.svg.getBoundingClientRect();
    requestAnimationFrame(() => {
      w.svg.classList.remove("wait");
      w.svg.classList.add("move");
      for (const p of w.rects) p.r.style.transitionDelay = `${(p.s * .5 + p.g * .03).toFixed(2)}s`;
      place(w, () => null);
      setTimeout(() => { for (const p of w.rects) p.r.style.transitionDelay = ""; }, 1800);
    });
  };

  const title = document.querySelector(".pixel.title");
  if (title) {
    const w = word(title);
    assemble(w, 40);
    if (!still) {
      // Pointer repel and scroll scatter share one transform per square
      let pointer = null, frame = 0;
      const hero = title.closest("section");
      const update = () => {
        frame = 0;
        const box = title.getBoundingClientRect(), unit = box.width / title.viewBox.baseVal.width;
        const away = Math.min(1, Math.max(0, scrollY / (hero.offsetHeight * .6)));
        place(w, (p) => {
          let dx = 0, dy = 0;
          if (away > 0) { const k = away * (40 + p.s * 60); dx += (p.g - w.glyphs / 2) * k * .25; dy -= k * (1 + (p.g % 3) * .4); }
          if (pointer) {
            const cx = (p.x + .5) * unit, cy = (p.y + .5) * unit, ex = cx - pointer[0], ey = cy - pointer[1], d = Math.hypot(ex, ey), r = unit * 4;
            if (d < r) { const push = (1 - d / r) * unit * 1.3; dx += (ex / (d || 1)) * push / unit; dy += (ey / (d || 1)) * push / unit; }
          }
          return dx || dy ? [dx, dy] : null;
        });
        title.style.opacity = String(1 - away * .85);
      };
      const ask = () => { if (!frame) frame = requestAnimationFrame(update); };
      setTimeout(() => {
        hero.addEventListener("pointermove", (e) => { const b = title.getBoundingClientRect(); pointer = [e.clientX - b.left, e.clientY - b.top]; ask(); });
        hero.addEventListener("pointerleave", () => { pointer = null; ask(); });
        addEventListener("scroll", ask, { passive: true });
      }, 1600);
      // Now and then a few squares catch the accent
      setInterval(() => {
        if (document.hidden) return;
        const lit = Array.from({ length: 5 }, () => w.rects[Math.floor(Math.random() * w.rects.length)].r);
        lit.forEach((r) => r.classList.add("lit"));
        setTimeout(() => lit.forEach((r) => r.classList.remove("lit")), 700);
      }, 2200);
    }
  }
  // Section titles, numbers and the closing wordmark assemble when they are reached
  const later = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { later.unobserve(e.target); assemble(word(e.target), e.target.classList.contains("mark") ? 120 : 30); }
  }, { threshold: .6 });
  if (!still) for (const s of $$(".pixel:not(.title)")) { s.classList.add("wait"); later.observe(s); }

  /* ---------------- Composer ---------------- */
  const form = document.querySelector(".composer"), input = form && form.querySelector("input");
  if (input) {
    const prompts = JSON.parse(input.dataset.prompts || "[]");
    let n = 0, shown = prompts[0];
    const ready = () => form.classList.toggle("ready", input.value.trim() !== "");
    input.addEventListener("input", ready);
    form.addEventListener("submit", (e) => {
      if (input.value.trim()) return;           // the reader's own words go to the skills search as typed
      e.preventDefault();                       // an empty box sends the example on screen
      location.href = `${form.getAttribute("action")}?q=${encodeURIComponent(shown.q)}`;
    });
    if (!still && prompts.length) {
      const type = async () => {
        for (;;) {
          shown = prompts[n++ % prompts.length];
          for (let i = 1; i <= shown.text.length; i++) { input.placeholder = shown.text.slice(0, i); await new Promise((r) => setTimeout(r, 38)); }
          await new Promise((r) => setTimeout(r, 2200));
          for (let i = shown.text.length; i > 0; i -= 2) { input.placeholder = shown.text.slice(0, i); await new Promise((r) => setTimeout(r, 14)); }
        }
      };
      type();
    }
  }

  /* ---------------- Glass cards ---------------- */
  const cards = $$(".glassy .project, .glass");
  for (const c of cards) {
    c.addEventListener("pointermove", (e) => {
      const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      c.style.setProperty("--mx", `${x * 100}%`);
      c.style.setProperty("--my", `${y * 100}%`);
      if (!still) { c.style.setProperty("--ry", `${(x - .5) * 5}deg`); c.style.setProperty("--rx", `${(.5 - y) * 5}deg`); }
    });
    c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
  }
  if (!still) {
    const rise = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) {
        rise.unobserve(e.target);
        const i = [...e.target.parentElement.children].indexOf(e.target);
        setTimeout(() => e.target.classList.add("in"), (i % 4) * 110);
      }
    }, { threshold: .15 });
    for (const c of cards) { c.classList.add("rise"); rise.observe(c); }
  }
  pick();

  // Tour: one big button over the poster; the player's own controls take over once it runs
  for (const b of $$(".bigplay")) {
    const v = b.parentElement.querySelector("video");
    b.addEventListener("click", () => { v.play(); v.focus(); });
    v.addEventListener("play", () => { b.hidden = true; });
  }
})();
