"use strict";
// Adds filters, copy buttons, the theme switch and optional click counting to pages that already work without it.
const $ = (id) => document.getElementById(id);
const zh = document.documentElement.lang === "zh-CN";
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage can be blocked */ } },
};

// Click counting is off until site.config.json names an endpoint. It sends the page or event name only:
// no cookie, no visitor id, and nothing at all when the browser asks not to be tracked.
const endpoint = document.documentElement.dataset.count;
const mayCount = endpoint && navigator.doNotTrack !== "1" && !navigator.globalPrivacyControl;
function count(path, event) {
  if (!mayCount) return;
  const q = new URLSearchParams({ p: path, t: event ? path : document.title, ...(event ? { e: "true" } : { r: document.referrer.split("?")[0] }) });
  fetch(`${endpoint}?${q}`, { mode: "no-cors", keepalive: true, credentials: "omit", referrerPolicy: "no-referrer" }).catch(() => {});
}
count(location.pathname);
document.addEventListener("click", (e) => {
  const hit = e.target.closest("a[data-event], button[data-event]");
  if (hit) count(hit.dataset.event, true);
});
document.addEventListener("play", (e) => e.target.dataset?.event && count(e.target.dataset.event, true), true);
document.addEventListener("toggle", (e) => e.target.open && e.target.dataset?.event && count(e.target.dataset.event, true), true);

$("theme").addEventListener("click", () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
  store.set("hub-theme", root.dataset.theme);
});

document.addEventListener("click", async (e) => {
  const button = e.target.closest("[data-copy]");
  if (!button) return;
  const label = button.querySelector("span"), before = label.dataset.label ||= label.textContent;
  try {
    await navigator.clipboard.writeText(button.dataset.copy);
    label.textContent = zh ? "已复制" : "Copied";
  } catch {
    getSelection().selectAllChildren(button.previousElementSibling);
    label.textContent = zh ? "请按 Ctrl+C" : "Press Ctrl+C";
  }
  setTimeout(() => { label.textContent = before; }, 2000);
});

// Comments come from giscus.app, which stores them in GitHub Discussions. The reader starts it, or returns from the GitHub sign-in.
const comments = $("load-comments");
if (comments) {
  const load = () => {
    const s = document.createElement("script"), d = comments.dataset, theme = document.documentElement.dataset.theme;
    s.src = "https://giscus.app/client.js";
    s.crossOrigin = "anonymous";
    Object.assign(s.dataset, { repo: d.repo, repoId: d.repoId, category: d.category, categoryId: d.categoryId, mapping: "specific", term: d.term, strict: "1",
      reactionsEnabled: "1", inputPosition: "top", theme: theme || "preferred_color_scheme", lang: zh ? "zh-CN" : "en" });
    s.onerror = () => { comments.hidden = false; comments.textContent = zh ? "评论加载失败，点击重试" : "Comments did not load. Try again"; };
    comments.hidden = true;
    comments.parentElement.after(s);
  };
  if (!comments.dataset.categoryId) comments.disabled = true;
  comments.addEventListener("click", load);
  if (comments.dataset.categoryId && new URLSearchParams(location.search).has("giscus")) load();
}

// Silent clips play while they are on screen. Readers who prefer less motion start them with the button.
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const seen = new IntersectionObserver((entries) => {
  for (const { target: v, isIntersecting } of entries) isIntersecting && !v.dataset.stopped ? v.play().catch(() => {}) : v.pause();
}, { threshold: .25 });
for (const v of document.querySelectorAll("video[data-loop]")) {
  const b = v.nextElementSibling, label = () => { b.textContent = v.paused ? b.dataset.play : b.dataset.pause; };
  v.controls = false;
  if (still) v.dataset.stopped = "1";
  v.addEventListener("play", label);
  v.addEventListener("pause", label);
  b.addEventListener("click", () => {
    if (v.paused) { delete v.dataset.stopped; v.play().catch(() => {}); } else { v.dataset.stopped = "1"; v.pause(); }
  });
  seen.observe(v);
}

for (const box of document.querySelectorAll(".picker")) {
  const buttons = [...box.querySelectorAll(".chips button")], panes = [...box.querySelectorAll(".pane")];
  const show = (n) => panes.forEach((x, i) => {
    x.hidden = i !== n;
    buttons[i].setAttribute("aria-pressed", String(i === n));
    if (i !== n) x.querySelector("video")?.pause();
  });
  buttons.forEach((b, n) => b.addEventListener("click", () => show(n)));
  show(0);
}

for (const box of document.querySelectorAll(".spin")) {
  const view = box.querySelector(".view"), img = view.firstElementChild, slider = box.querySelector("input");
  const cols = +box.dataset.cols, frames = +box.dataset.frames, rows = Math.ceil(frames / cols);
  const draw = () => { img.style.transform = `translate(${-(slider.value % cols) * 100 / cols}%, ${-Math.floor(slider.value / cols) * 100 / rows}%)`; };
  let from = null;
  slider.addEventListener("input", draw);
  view.addEventListener("pointerdown", (e) => { from = { x: e.clientX, n: +slider.value }; view.setPointerCapture(e.pointerId); });
  view.addEventListener("pointermove", (e) => {
    if (!from) return;
    const n = from.n + Math.round((e.clientX - from.x) / view.clientWidth * frames);
    slider.value = ((n % frames) + frames) % frames;
    draw();
  });
  for (const end of ["pointerup", "pointercancel"]) view.addEventListener(end, () => { from = null; });
  draw(); // the browser may have restored an earlier position
}

function chips(id, items, matches, after) {
  $(id)?.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    for (const x of $(id).children) x.setAttribute("aria-pressed", String(x === b));
    const value = b.dataset.cap ?? b.dataset.kind;
    for (const i of items) i.hidden = Boolean(value) && !matches(i.dataset, value);
    after?.(Boolean(value));
  });
}
chips("cap-filter", document.querySelectorAll("#project-list .project"), (d, v) => (d.caps || "").split(" ").includes(v),
  (on) => $("project-list").classList.toggle("filtered", on));
chips("kind-filter", document.querySelectorAll(".feed li"), (d, v) => d.kind === v);

if ($("skills")) {
  const list = $("skills"), items = [...list.children], fields = ["category", "source", "status"];
  const name = (a, b) => a.dataset.name.localeCompare(b.dataset.name);
  const sorts = {
    name,
    score: (a, b) => b.dataset.score - a.dataset.score || name(a, b),
    updated: (a, b) => b.dataset.updated.localeCompare(a.dataset.updated) || name(a, b),
  };
  const apply = () => {
    const words = $("q").value.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    for (const i of items) {
      i.hidden = !words.every((w) => i.dataset.text.includes(w)) || fields.some((f) => $("f-" + f).value && $("f-" + f).value !== i.dataset[f]);
      n += !i.hidden;
    }
    $("count").textContent = $("count").dataset.text.replace("{n}", n).replace("{all}", items.length);
    $("reset").hidden = n === items.length;
    $("none").hidden = n > 0;
  };
  const view = (v) => {
    list.dataset.view = v;
    for (const b of document.querySelectorAll(".views button")) b.setAttribute("aria-pressed", String(b.dataset.view === v));
  };
  const clear = () => {
    $("q").value = "";
    for (const f of fields) $("f-" + f).value = "";
    apply();
  };
  $("q").addEventListener("input", apply);
  for (const f of fields) $("f-" + f).addEventListener("change", apply);
  $("sort").addEventListener("change", () => list.append(...(sorts[$("sort").value] ? [...items].sort(sorts[$("sort").value]) : items)));
  $("reset").addEventListener("click", () => { clear(); $("q").focus(); });
  document.querySelector(".views").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) { view(b.dataset.view); store.set("hub-view", b.dataset.view); }
  });
  if (store.get("hub-view") === "list") view("list");
  const asked = new URLSearchParams(location.search).get("q"); // from the task box on the overview
  if (asked) $("q").value = asked;
  apply(); // the browser may have restored earlier filter values
  const open = () => {
    const i = items.find((x) => x.id === location.hash.slice(1));
    if (!i) return;
    if (i.hidden) clear();
    i.querySelector("details").open = true;
    i.scrollIntoView();
  };
  addEventListener("hashchange", open);
  open();
}

// Links published before version 3 pointed at sections of one long page.
const old = location.hash.slice(1);
if (document.querySelector(".sx-hero") && old && !$(old)) {
  const pages = { workflows: "workflows/", evaluation: "research/#evaluation", knowledge: "research/", roadmap: "activity/#roadmap", changelog: "activity/#changelog" };
  if (old.startsWith("wf-")) location.replace(`projects/${old.slice(3)}/`);
  else if (/^(skill|cmd)-/.test(old)) location.replace(`skills/#${old}`);
  else if (pages[old]) location.replace(pages[old]);
}
