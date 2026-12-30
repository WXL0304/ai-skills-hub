// XL-01, the site's robot guide and desk pet. The page works without it; this script only adds it.
// Order: the dock and the guide panel are plain HTML made here at once; the 3D robot (assets/xl01-*/site/stage.js,
// about 200 KB compressed) is fetched only after the page has finished loading, and never when the visitor has
// put XL-01 away. Answers come from data/guide.json, built from the site's own pages; no AI model is called unless
// the site config names an agent endpoint (see mascot/docs/site.zh.md).
(() => {
  const me = document.currentScript, cfg = me.dataset, zh = cfg.lang === "zh";
  const T = (en, z) => (zh ? z : en);
  const store = {
    get: (s, k) => { try { return s.getItem(k); } catch { return null; } },
    set: (s, k, v) => { try { s.setItem(k, v); } catch { /* blocked storage: forget quietly */ } },
  };
  const LS = (() => { try { return localStorage; } catch { return null; } })(), SS = (() => { try { return sessionStorage; } catch { return null; } })();
  const q = new URLSearchParams(location.search);
  const IDLE = (+q.get("xl01idle") || 60) * 1000;     // no input for this long: back into the cube
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = matchMedia("(max-width: 640px), (pointer: coarse)").matches;
  const el = (tag, attrs = {}, text) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };

  // ---------- dock
  const root = el("div", { class: "xl01", "data-state": "loading" });
  const bubble = el("p", { class: "xl01-bubble", role: "status", "aria-live": "polite" }); bubble.hidden = true;
  const panel = el("div", { role: "dialog", class: "xl01-panel", id: "xl01-panel", "aria-label": T("XL-01 site guide", "XL-01 网站向导") }); panel.hidden = true;
  const petBtn = el("button", { type: "button", class: "xl01-pet", "aria-expanded": "false", "aria-controls": "xl01-panel" });
  const canvas = el("canvas", { "aria-hidden": "true" });
  const label = el("span", { class: "sr" }, T("Open the XL-01 site guide", "打开 XL-01 网站向导"));
  const still = el("span", { class: "xl01-still", "aria-hidden": "true" });       // a drawn closed cube until (or instead of) the 3D robot
  petBtn.append(still, canvas, label);
  const hide = el("button", { type: "button", class: "xl01-hide" }, "×"); hide.setAttribute("aria-label", T("Put XL-01 away", "收起 XL-01"));
  const tab = el("button", { type: "button", class: "xl01-tab" }, "XL-01"); tab.setAttribute("aria-label", T("Bring XL-01 back", "叫回 XL-01"));
  root.append(bubble, panel, petBtn, hide, tab);

  // ---------- panel
  const head = el("div", { class: "xl01-head" });
  head.append(el("p", { class: "xl01-title" }, T("XL-01 · site guide", "XL-01 · 网站向导")));
  const close = el("button", { type: "button", class: "xl01-close" }, "×"); close.setAttribute("aria-label", T("Close", "关闭")); head.append(close);
  const log = el("div", { class: "xl01-log", "aria-live": "polite" });
  const chips = el("div", { class: "xl01-chips" });
  const acts = el("div", { class: "xl01-acts", role: "group", "aria-label": T("Ask XL-01 to", "让 XL-01") });
  const form = el("form", { class: "xl01-form" });
  const input = el("input", { type: "text", name: "q", autocomplete: "off", enterkeyhint: "send", maxlength: "200", placeholder: T("Ask about the projects, skills…", "问问项目、技能、研究…") });
  const send = el("button", { type: "submit" }, T("Ask", "提问"));
  const inLabel = el("label", { class: "sr" }, T("Your question", "你的问题")); input.id = "xl01-q"; inLabel.setAttribute("for", "xl01-q");
  form.append(inLabel, input, send);
  const note = el("p", { class: "xl01-note" });
  panel.append(head, log, chips, form, acts, note);

  let guide = null, robot = null, open = false, lastActive = Date.now();
  const saidState = () => store.get(SS, "xl01.state");
  const first = !store.get(SS, "xl01.seen");
  store.set(SS, "xl01.seen", "1");

  function say(text, who = "bot", links = []) {
    const m = el("div", { class: "xl01-msg " + who }); m.append(el("p", {}, text));
    if (links.length) { const ul = el("ul"); for (const l of links) { const li = el("li"); const a = el("a", { href: link(l.url) }, l.label); li.append(a); ul.append(li); } m.append(ul); }
    log.append(m); log.scrollTop = log.scrollHeight;
  }
  function link(url) { return /^https:\/\//.test(url) ? url : (cfg.home || "./") + url; }
  function pop(text, ms = 4200) { bubble.textContent = text; bubble.hidden = false; clearTimeout(pop.t); pop.t = setTimeout(() => { bubble.hidden = true; if (!robot?.busy) tuck(true); }, ms); }
  // On a phone the robot would stand on the text. So it waits at the edge, inside the page's empty margin, and comes out to
  // say hello on the first visit and whenever it is tapped. Scrolling sends it back.
  function tuck(v) { if (!mobile || (v && open)) return; root.classList.toggle("tucked", v); if (v) bubble.hidden = true; }

  // ---------- answers: from the site's own pages (local), or an agent endpoint if the site config names one
  let answerer = null;       // assets/answers.js: matches a question to an approved fact, in this browser, without an AI model
  let loading = null;
  function prepare() {       // when the panel opens for the first time: the answers and what was learned about them (scripts/xl01_learn.mjs)
    const get = (name) => fetch(new URL(name, new URL(cfg.facts, document.baseURI)).href + new URL(cfg.facts, document.baseURI).search).then((r) => { if (!r.ok) throw new Error(name); return r; });
    const lang = zh ? "zh" : "en";
    return loading ||= Promise.all([fetch(cfg.facts).then((r) => r.json()), import(new URL(cfg.answers, document.baseURI).href)]).then(async ([answers, m]) => {
      const table = answers.table ? await get(answers.table).then((r) => r.arrayBuffer()).then(m.unpack).catch(() => null) : null;
      if (!table) answers = await get(`examples.${lang}.json`).then((r) => r.json());
      const a = m.createAnswerer({ ...guide[lang], answers }, lang, { page: location.pathname, table });
      // Without the table it learns here, in small slices, so that the page never stops
      for (let t = performance.now(); !a.learn();) if (performance.now() - t > 12) { await new Promise((go) => setTimeout(go)); t = performance.now(); }
      answerer = a;
    }).catch(() => { loading = null; });
  }
  async function local(question) {
    await prepare(); const g = guide[zh ? "zh" : "en"];
    return answerer ? answerer.ask(question) : { kind: "unknown", text: g.unknown, links: g.fallback };
  }
  async function ask(question) {
    if (cfg.agent) {
      try {
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
        const r = await fetch(cfg.agent, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: question, lang: zh ? "zh" : "en", page: location.pathname }), signal: ctl.signal });
        clearTimeout(t);
        if (r.ok) { const j = await r.json(); if (typeof j.text === "string") return { text: j.text, links: Array.isArray(j.links) ? j.links.filter((l) => l && typeof l.url === "string" && typeof l.label === "string") : [] }; }
      } catch { /* fall back to the local guide */ }
    }
    return local(question);
  }

  // ---------- what the robot does, through the 3D stage when it is there
  const ACTS = [["wave", T("Wave", "挥手")], ["plant", T("Tend the seedling", "照料盆栽")], ["mend", T("Mend itself", "修自己")], ["book", T("Read a book", "看书")], ["inspect", T("Magnifier", "放大镜")], ["tilt", T("Tilt head", "歪头")], ["cube", T("Fold into the cube", "变回方块")]];
  for (const [k, text] of ACTS) {
    const b = el("button", { type: "button", "data-act": k }, text);
    b.addEventListener("click", () => act(k));
    acts.append(b);
  }
  let wanted = null;         // an action asked for while XL-01 is still loading or folded: it follows once it has unfolded
  function act(k) {
    touch(); wanted = null;
    if (!robot && root.dataset.state === "loading") { wanted = k; start(true); return; }
    if (!robot) return pop(T("The 3D robot is not available here, but the guide works.", "这里显示不了 3D 机器人，向导还能用。"));
    if (k === "cube") { robot.stow(); return; }
    if (robot.state !== "deployed") { wanted = k; if (robot.state === "cube") robot.deploy(); pop(T("Unfolding first…", "先展开…")); return; }
    tuck(false); const r = robot.play(k); if (!r.ok && r.reason === "reduced motion") pop(T("Skipped: your device asks for less motion.", "你的设备设置了减少动态效果，这个动作先不播放。"));
  }
  // Buttons on XL-01's own project page work the same robot
  for (const b of document.querySelectorAll("[data-xl01-act], [data-xl01-ask]")) b.addEventListener("click", () => {
    if (root.classList.contains("away")) put(false);
    if (b.dataset.xl01Act) { tuck(false); act(b.dataset.xl01Act); } else { setOpen(true); input.value = b.textContent; form.requestSubmit(); }
  });

  function setOpen(v) {
    open = v; panel.hidden = !v; petBtn.setAttribute("aria-expanded", String(v)); root.classList.toggle("open", v);
    tuck(!v);
    if (v) { bubble.hidden = true; if (!log.childElementCount && guide) say(guide[zh ? "zh" : "en"].hello); if (!mobile) input.focus(); if (guide) prepare(); }
  }
  petBtn.addEventListener("click", () => {
    touch();
    if (robot) { if (robot.state === "cube") robot.deploy(true); else robot.poke(); }
    setOpen(!open);
  });
  close.addEventListener("click", () => { setOpen(false); petBtn.focus(); });
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") { setOpen(false); petBtn.focus(); } });
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); const v = input.value.trim(); if (!v || !guide) return; input.value = ""; touch();
    say(v, "you"); const a = await ask(v); say(a.text, "bot", a.links);
    if (robot && robot.state === "deployed") robot.face(a.kind === "unknown" ? "curious" : "happy");
  });
  function put(away) {
    store.set(LS, "xl01.away", away ? "1" : ""); root.classList.toggle("away", away);
    if (away) { setOpen(false); robot?.pause(true); tab.focus(); }
    else { tuck(false); start(true); robot?.pause(false); petBtn.focus(); }
  }
  hide.addEventListener("click", () => put(true));
  tab.addEventListener("click", () => put(false));

  // ---------- idle: no input for a minute -> fold into the cube; coming back near it -> unfold and greet
  function touch() { lastActive = Date.now(); }
  for (const ev of ["keydown", "scroll", "touchstart", "click"]) addEventListener(ev, touch, { passive: true, capture: true });
  if (mobile) { tuck(true); let from = scrollY; addEventListener("scroll", () => { if (root.classList.contains("tucked")) from = scrollY; else if (Math.abs(scrollY - from) > 60) tuck(true); }, { passive: true }); }
  let pending = null, moveRaf = 0;
  addEventListener("pointermove", (e) => {
    touch(); if (!robot || mobile) return;
    pending = e; if (moveRaf) return;
    moveRaf = requestAnimationFrame(() => {
      moveRaf = 0; const p = pending; robot.pointer(p.clientX, p.clientY);
      if (robot.state === "cube" && !reduced) { const r = petBtn.getBoundingClientRect(); if (Math.hypot(p.clientX - (r.left + r.width / 2), p.clientY - (r.top + r.height / 2)) < 170) wakeUp(); }
    });
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => robot?.leave());
  let entered = !first;      // the first appearance is the peek out of the box; coming near does not cut it short, a click does
  function wakeUp() {
    if (!entered || !robot || robot.busy || robot.state !== "cube") return;
    robot.deploy(true); pop(guide ? guide[zh ? "zh" : "en"].back : "Hi!");
  }
  setInterval(() => {
    if (!robot || reduced || open || document.hidden) return;
    if (robot.state === "deployed" && Date.now() - lastActive > IDLE) robot.stow();
  }, 1000);
  document.addEventListener("visibilitychange", () => robot?.pause(document.hidden || root.classList.contains("away")));

  // ---------- start: guide data at once (small), the 3D robot after the page has loaded
  fetch(cfg.guide).then((r) => r.json()).then((g) => {
    guide = g; const L = g[zh ? "zh" : "en"]; note.textContent = cfg.agent ? L.note_agent : L.note;
    for (const s of L.suggest) { const b = el("button", { type: "button" }, s); b.addEventListener("click", () => { input.value = s; form.requestSubmit(); }); chips.append(b); }
  }).catch(() => { note.textContent = T("The guide could not load.", "向导内容没有加载成功。"); });

  let started = false;
  function start(now = false) {
    if (started || root.classList.contains("away")) return; started = true;
    const go = () => import(new URL(cfg.stage, document.baseURI).href).then(({ mount }) => {
      const cube = reduced ? false : first ? true : saidState() !== "deployed";
      robot = mount(canvas, { mobile, reduced, cube });
      if (!robot) { root.dataset.state = "still"; if (wanted) act(wanted); return; }
      root.dataset.state = robot.state; root.classList.add("live");
      robot.onState = (s) => { root.dataset.state = s; if (s === "deployed") { touch(); if (wanted) { const k = wanted; wanted = null; setTimeout(() => act(k), 0); } } if (s === "cube" || s === "deployed") store.set(SS, "xl01.state", s); };
      if (first && !reduced) setTimeout(() => { entered = true; robot.enter(); if (scrollY < 80) tuck(false); if (!root.classList.contains("tucked")) pop(guide ? guide[zh ? "zh" : "en"].greet : "Hi! I'm XL-01.", 7000); }, 700);
      else if (wanted) act(wanted);
      if (document.hidden) robot.pause(true);
      window.__xl01 = robot;
    }).catch(() => { root.dataset.state = "still"; });
    // The 3D robot waits for the visitor: the first move, scroll, touch or key starts it, or 6 s of quiet after the
    // page has loaded. So the page itself is ready and answering before any of the robot's work begins.
    let fired = false; const kick = () => { if (fired) return; fired = true; for (const ev of FIRST) removeEventListener(ev, kick, true); ("requestIdleCallback" in window ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 100)); };
    const FIRST = ["pointermove", "pointerdown", "scroll", "touchstart", "keydown", "wheel"];
    const arm = () => { for (const ev of FIRST) addEventListener(ev, kick, { capture: true, passive: true }); setTimeout(kick, 6000); };
    if (now) kick(); else if (document.readyState === "complete") arm(); else addEventListener("load", arm, { once: true });
  }

  document.body.append(root);
  if (store.get(LS, "xl01.away") === "1") root.classList.add("away"); else start();
  window.__xl01dock = { ask, local, setOpen, get guide() { return guide; } };
})();
