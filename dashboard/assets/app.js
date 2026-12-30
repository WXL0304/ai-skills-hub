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

// Saved items are a list of addresses in this browser only, newest first. The site sends them nowhere.
const savedItems = () => { try { const x = JSON.parse(store.get("hub-saved")); return Array.isArray(x) ? x.filter((i) => typeof i === "string") : []; } catch { return []; } };
// A short message at the bottom of the screen: a phone shows no button titles.
function notice(text) {
  document.querySelector(".notice")?.remove();
  const n = document.createElement("p");
  n.className = "notice"; n.setAttribute("role", "alert"); n.textContent = text;
  document.body.append(n);
  setTimeout(() => n.remove(), 5000);
}
function saveButton(path, name, words = false) {
  const b = document.createElement("button"), icons = document.querySelector("#theme use").getAttribute("href").split("#")[0];
  const say = (text) => { b.setAttribute("aria-label", text); b.title = text; };
  const show = () => {
    const on = savedItems().includes(path);
    b.setAttribute("aria-pressed", String(on));
    if (words) b.lastElementChild.textContent = zh ? (on ? "已收藏" : "收藏") : on ? "Saved" : "Save";
    say(zh ? `${on ? "取消收藏" : "收藏"}：${name}` : `${on ? "Remove from saved" : "Save"}: ${name}`);
    return on;
  };
  b.type = "button";
  b.className = "save";
  b.innerHTML = '<svg class="icon" aria-hidden="true"><use/></svg>' + (words ? "<span></span>" : "");
  b.querySelector("use").setAttribute("href", `${icons}#star`);
  b.addEventListener("click", () => {
    const now = savedItems(), on = now.includes(path);
    store.set("hub-saved", JSON.stringify(on ? now.filter((x) => x !== path) : [path, ...now]));
    if (show() === on) { const text = zh ? "浏览器不允许保存" : "This browser does not allow saving"; say(text); notice(text); }
  });
  b.refresh = show;
  show();
  return b;
}
// One listener for all stars on the page: the search page draws new ones at every key press.
const refreshStars = () => { for (const b of document.querySelectorAll(".save")) b.refresh(); };
addEventListener("storage", (e) => { if (e.key === "hub-saved") refreshStars(); });
addEventListener("pageshow", refreshStars);
for (const x of document.querySelectorAll("[data-save]")) x.append(saveButton(x.dataset.save, x.dataset.saveName, x.classList.contains("keep")));
globalThis.hubSaved = { savedItems, saveButton };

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
chips("kind-filter", document.querySelectorAll(".feed li"), (d, v) => d.kind === v);

// Tool pages keep their filters in the address, so a filtered view can be shared or reached from the overview.
const params = new URLSearchParams(location.search);
const remember = (pairs) => {
  const u = new URL(location.href);
  for (const [k, v] of Object.entries(pairs)) v ? u.searchParams.set(k, v) : u.searchParams.delete(k);
  history.replaceState(null, "", u.pathname + u.search + u.hash);
};
// "/" jumps to the search box, as in most tools
addEventListener("keydown", (e) => {
  if (e.key === "/" && $("q") && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); $("q").focus(); }
});

if ($("project-views")) {
  const box = $("project-views"), cards = [...document.querySelectorAll("#project-list .project")], rows = [...box.querySelectorAll("tbody tr")];
  const picked = { cap: "", status: "" };
  const apply = () => {
    let n = 0;
    for (const set of [cards, rows]) for (const i of set) {
      i.hidden = (picked.cap && !(i.dataset.caps || "").split(" ").includes(picked.cap)) || (picked.status && i.dataset.status !== picked.status);
      if (set === cards) n += !i.hidden;
    }
    $("project-list").classList.toggle("filtered", Boolean(picked.cap || picked.status));
    $("pcount").textContent = $("pcount").dataset.text.replace("{n}", n).replace("{all}", cards.length);
    $("pnone").hidden = n > 0;
    for (const [id, key] of [["cap-filter", "cap"], ["status-filter", "status"]])
      for (const b of $(id).children) b.setAttribute("aria-pressed", String((b.dataset[key] || "") === picked[key]));
    remember({ cap: picked.cap, status: picked.status });
  };
  for (const [id, key] of [["cap-filter", "cap"], ["status-filter", "status"]]) $(id).addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) { picked[key] = b.dataset[key] || ""; apply(); }
  });
  const view = (v) => {
    box.dataset.view = v;
    for (const b of document.querySelectorAll("[data-pview]")) b.setAttribute("aria-pressed", String(b.dataset.pview === v));
  };
  document.querySelector("[data-pview]").parentElement.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) { view(b.dataset.pview); store.set("hub-pview", b.dataset.pview); }
  });
  if (store.get("hub-pview") === "table") view("table");
  picked.cap = params.get("cap") || (/^cap-\d+$/.test(location.hash.slice(1)) ? location.hash.slice(1) : "");  // the overview links to #cap-N
  picked.status = params.get("status") || "";
  if (picked.cap || picked.status) apply();
}

if ($("skills")) {
  const list = $("skills"), items = [...list.querySelectorAll(".skill")], heads = [...list.querySelectorAll(".grp")];
  const facets = [...document.querySelectorAll(".facet")], picked = Object.fromEntries(facets.map((f) => [f.dataset.f, ""]));
  const name = (a, b) => a.dataset.name.localeCompare(b.dataset.name);
  const sorts = {
    name,
    score: (a, b) => b.dataset.score - a.dataset.score || name(a, b),
    updated: (a, b) => b.dataset.updated.localeCompare(a.dataset.updated) || name(a, b),
  };
  const original = [...list.children];
  const fits = (i, words, skip) => words.every((w) => i.dataset.text.includes(w)) && Object.entries(picked).every(([f, v]) => f === skip || !v || i.dataset[f] === v);
  const apply = () => {
    const words = $("q").value.toLowerCase().split(/\s+/).filter(Boolean);
    let n = 0;
    for (const i of items) { i.hidden = !fits(i, words); n += !i.hidden; }
    for (const h of heads) {
      const k = items.filter((i) => !i.hidden && i.dataset.source === h.dataset.group).length;
      h.querySelector(".n").textContent = k;
      h.hidden = !k || Boolean($("sort").value);
    }
    // Each count says how many would show if that choice were made, given everything else
    for (const f of facets) for (const b of f.querySelectorAll("button")) {
      const k = items.filter((i) => fits(i, words, f.dataset.f) && i.dataset[f.dataset.f] === b.dataset.v).length;
      b.querySelector(".n").textContent = k;
      b.setAttribute("aria-pressed", String(picked[f.dataset.f] === b.dataset.v));
      b.disabled = !k && picked[f.dataset.f] !== b.dataset.v;
    }
    $("active").replaceChildren(...facets.filter((f) => picked[f.dataset.f]).map((f) => {
      const x = document.createElement("button"), label = f.querySelector(`[data-v="${CSS.escape(picked[f.dataset.f])}"] span`).textContent;
      x.type = "button";
      x.textContent = `${f.querySelector("h2").textContent}: ${label} ✕`;
      x.addEventListener("click", () => { picked[f.dataset.f] = ""; apply(); });
      return x;
    }));
    $("count").textContent = $("count").dataset.text.replace("{n}", n).replace("{all}", items.length);
    $("reset").hidden = n === items.length;
    $("none").hidden = n > 0;
    remember({ q: $("q").value.trim(), ...picked, sort: $("sort").value });
  };
  const view = (v) => {
    list.dataset.view = v;
    for (const b of document.querySelectorAll(".views button")) b.setAttribute("aria-pressed", String(b.dataset.view === v));
  };
  const clear = () => {
    $("q").value = "";
    for (const f in picked) picked[f] = "";
    apply();
  };
  const order = () => list.append(...(sorts[$("sort").value] ? [...items].sort(sorts[$("sort").value]) : original));
  for (const f of facets) f.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    picked[f.dataset.f] = picked[f.dataset.f] === b.dataset.v ? "" : b.dataset.v;
    apply();
  });
  $("filters-toggle").addEventListener("click", (e) => {
    const open = e.currentTarget.getAttribute("aria-expanded") !== "true";
    e.currentTarget.setAttribute("aria-expanded", String(open));
  });
  $("q").addEventListener("input", apply);
  $("sort").addEventListener("change", () => { order(); apply(); });
  $("reset").addEventListener("click", () => { clear(); $("q").focus(); });
  document.querySelector(".views").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) { view(b.dataset.view); store.set("hub-view", b.dataset.view); }
  });
  if (store.get("hub-view") === "grid") view("grid");
  $("q").value = params.get("q") || $("q").value;   // the task box on the overview sends ?q=
  for (const f in picked) picked[f] = params.get(f) || "";
  if (sorts[params.get("sort")]) { $("sort").value = params.get("sort"); order(); }
  apply();

  // Details open in a drawer beside the list (a sheet on a phone); the list stays as it is.
  const drawer = $("drawer");
  let current = null;
  const show = (i, focus) => {
    if (current) current.classList.remove("sel");
    current = i;
    i.classList.add("sel");
    i.querySelector("details").open = true;
    const body = document.createElement("div");
    body.append(i.querySelector(".who").cloneNode(true), i.querySelector(".facts").cloneNode(true), i.querySelector(".more-info").cloneNode(true));
    body.querySelector("h2").id = "drawer-title";
    $("drawer-body").replaceChildren(...body.children);
    drawer.setAttribute("aria-labelledby", "drawer-title");
    drawer.hidden = false;
    document.body.classList.add("drawer-open");
    history.replaceState(null, "", location.pathname + location.search + "#" + i.id);
    if (focus) $("drawer-close").focus();
  };
  const hide = () => {
    drawer.hidden = true;
    document.body.classList.remove("drawer-open");
    if (current) { current.classList.remove("sel"); current.querySelector("details").open = false; current.querySelector("summary").focus(); }
    current = null;
    history.replaceState(null, "", location.pathname + location.search);
  };
  list.addEventListener("click", (e) => {
    const i = e.target.closest(".skill");
    if (!i || e.target.closest("a, .quick, .save")) return;
    e.preventDefault();               // a click on the summary would also toggle the details in place
    show(i, e.detail === 0);
  });
  $("drawer-close").addEventListener("click", hide);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !drawer.hidden) hide(); });
  const open = () => {
    const i = items.find((x) => x.id === location.hash.slice(1));
    if (!i) return;
    if (i.hidden) clear();
    show(i);
    i.scrollIntoView({ block: "center" });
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
