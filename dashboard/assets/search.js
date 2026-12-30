// The search page. It ranks the site's pages in the visitor's browser; no search service is asked and no AI model runs.
// The question is kept in the address (?q=), so reloading or sharing that address shows it to the site host.
// The method follows qmd (https://github.com/tobi/qmd, MIT, by Tobi Lutke), written again without its code: BM25 with extra
// weight for titles, the question widened with words that mean the same, and reciprocal rank fusion of the lists.
const STOP = new Set("a an the this that these those it its is are was were be been do does did can could would will what which who how why when where of in on at for from with by as or and but if so then than any some all me my i you your we our they their there here to about into out up over please show find tell get have has".split(" "));
const STOP_ZH = /请问|怎么样|怎么|如何|为什么|什么样|什么|哪些|哪个|哪里|有没有|是不是|能不能|可不可以|可以|一下|这个|那个|你们|我们|帮我|我想|想要|需要|关于|的|了|吗|呢|吧|啊|和|与|是|我|你|它/g;   // no 会, 能 or 要: they are also parts of words such as 会议 and 纪要
const HAN = /\p{Script=Han}/u;
const FIELD = { title: 4, about: 1.5, body: 1 };   // a word in a title says more than one in the text

const stem = (w) => (w.length < 4 || /\d/.test(w) ? w : w.replace(/ies$/, "y").replace(/([^s])s$/, "$1").replace(/(ing|ed)$/, (m, _, at) => (at >= 3 ? "" : m)).replace(/([^l])\1$/, "$1").replace(/e$/, ""));
// Chinese has no spaces between words, so neighbouring pairs of characters stand in for words.
export function terms(text, question = false) {
  let s = text.toLowerCase(); if (question) s = s.replace(STOP_ZH, " ");
  const out = [];
  for (const run of s.match(/\p{Script=Han}+|[a-z0-9]+/gu) || []) {
    if (!HAN.test(run)) { if (!STOP.has(run)) out.push(stem(run)); } else {
      if (run.length === 1 || !question) for (const c of run) out.push(c);
      for (let i = 0; i < run.length - 1; i++) out.push(run.slice(i, i + 2));
    }
  }
  return out;
}

// One ranked list: BM25 over units of text. A unit belongs to a page, and a page counts with its best unit.
function ranker(units, vocabulary) {
  const post = new Map(), size = [];
  units.forEach(({ parts }, n) => {
    const tf = new Map(); let len = 0;
    for (const [text, w] of parts) for (const t of terms(text || "")) { tf.set(t, (tf.get(t) || 0) + w); len++; }
    size.push(len);
    for (const [t, f] of tf) { if (!post.has(t)) post.set(t, []); post.get(t).push([n, f]); vocabulary.add(t); }
  });
  const mean = size.reduce((x, y) => x + y, 0) / units.length;
  // Best first. A page must hold more than half of the words when `strict`. A Latin word that is nowhere on the site counts double: the question is about something else.
  return (list, strict, prefix = "") => {
    const uniq = [...new Set(list)], score = new Map(), held = new Map(); let all = 0;
    for (const t of uniq) {
      let found = post.get(t) || [];
      if (t === prefix) {                            // the last word may still be half typed
        const best = new Map(found);
        for (const [k, v] of post) if (k !== t && k.startsWith(t)) for (const [n, f] of v) best.set(n, Math.max(best.get(n) || 0, f * .6));
        found = [...best];
      }
      all += found.length || HAN.test(t) || vocabulary.has(t) ? 1 : 2;
      const idf = Math.log(1 + (units.length - found.length + .5) / (found.length + .5));
      for (const [n, f] of found) {
        score.set(n, (score.get(n) || 0) + idf * f * 2.2 / (f + 1.2 * (.25 + .75 * size[n] / mean)));
        held.set(n, (held.get(n) || 0) + 1);
      }
    }
    const best = new Map();
    for (const [n, s] of score) {
      const share = held.get(n) / all, page = units[n].page;
      if (strict && !(share > .5 || (uniq.length < 3 && all < 4))) continue;
      best.set(page, Math.max(best.get(page) || 0, s * share));
    }
    return [...best].sort((x, y) => y[1] - x[1]).map(([page]) => page);
  };
}

export function createSearch({ docs, words, subjects }) {
  const vocabulary = new Set();
  const whole = ranker(docs.map((d, page) => ({ page, parts: [[d.t, FIELD.title], [d.d, FIELD.about], [d.x, FIELD.body], ...d.s.flatMap(([, h, x]) => [[h, FIELD.about], [x, FIELD.body]])] })), vocabulary);
  const part = ranker(docs.flatMap((d, page) => [{ page, parts: [[d.t, FIELD.title], [d.d, FIELD.about], [d.x, FIELD.body]] }, ...d.s.map(([, h, x]) => ({ page, parts: [[d.t, FIELD.about], [h, FIELD.title], [x, FIELD.body]] }))]), vocabulary);
  const holds = (q, w) => (HAN.test(w) ? q.includes(w) : ` ${q.replace(/[^a-z0-9]+/g, " ")} `.includes(` ${w} `));

  return function search(question) {
    const q = question.toLowerCase().trim(), own = terms(q, true);
    if (!own.length) return [];
    const last = q.match(/[a-z0-9]{2,}$/)?.[0], prefix = last && stem(last);
    const direct = whole(own, true, prefix), focus = part(own, true, prefix);
    // When no page holds the words themselves, other words may stand in for them only if they cover most of the question.
    const groups = words.filter((g) => g.some((w) => holds(q, w)));
    const covered = groups.flat().filter((w) => holds(q, w)).flatMap((w) => terms(w, true));
    const enough = direct.length || own.filter((t) => covered.includes(t)).length / own.length > .5;
    const wide = enough ? groups.flat().filter((w) => !holds(q, w)).flatMap((w) => terms(w, true)) : [];
    const about = subjects.filter(([, list]) => list.some((w) => holds(q, w))).map(([u]) => docs.findIndex((d) => d.u === u)).filter((n) => n >= 0);
    const lists = [[direct, 2], [focus, 2], [wide.length ? whole(wide, false).slice(0, 8) : [], 1], [about, 1]];
    const total = new Map(), top = new Map();
    for (const [list, w] of lists) list.forEach((n, r) => { total.set(n, (total.get(n) || 0) + w / (61 + r)); top.set(n, Math.min(top.get(n) ?? 99, r)); });
    const marks = [...new Set([...own, ...wide])];
    return [...total].map(([n, s]) => [n, s + (top.get(n) === 0 ? .05 : top.get(n) < 3 ? .02 : 0)]).sort((x, y) => y[1] - x[1]).map(([n]) => ({ doc: docs[n], ...passage(docs[n], own, marks) }));
  };
}

// The section that answers best, and the part of it around the words.
function passage(doc, own, marks) {
  const has = (text, list) => { const t = new Set(terms(text)); return list.filter((x) => t.has(x)).length; };
  let best = null, most = 0;
  for (const s of doc.s) { const n = has(s[1], own) * 2 + has(s[2], own) + has(s[2], marks) * .1; if (n > most) { most = n; best = s; } }
  if (!best || has(doc.d, own) >= has(best[2], own)) return { at: "", heading: "", text: doc.d, marks };
  const pieces = best[2].match(/[^。！？.!?]+(?:[。！？]|[.!?]+(?=\s|$)|[.!?])?/g) || [best[2]];
  let from = 0, top = -1;
  pieces.forEach((x, i) => { const n = has(x, own); if (n > top) { top = n; from = i; } });
  let text = ""; for (let i = from; i < pieces.length && text.length < 90; i++) text += pieces[i];
  text = text.trim(); if (text.length > 220) text = text.slice(0, 220) + "…";
  return { at: best[0], heading: best[1], text, marks };
}

// Cuts a text into plain and marked parts, for highlighting without writing HTML.
export function marked(text, marks) {
  const set = new Set(marks), on = new Uint8Array(text.length);
  for (const m of text.toLowerCase().matchAll(/[a-z0-9]+/g)) if (set.has(stem(m[0]))) on.fill(1, m.index, m.index + m[0].length);
  for (let i = 0; i < text.length; i++) { if (HAN.test(text[i]) && set.has(text[i])) on[i] = 1; if (set.has(text.slice(i, i + 2)) && HAN.test(text[i])) on.fill(1, i, i + 2); }
  const out = []; for (let i = 0; i < text.length; i++) { if (!i || on[i] !== on[i - 1]) out.push([Boolean(on[i]), ""]); out.at(-1)[1] += text[i]; }
  return out;
}

const box = globalThis.document?.getElementById("site-search");
if (box) {
  const $ = (id) => document.getElementById(id), T = box.dataset, home = T.home;
  const params = new URLSearchParams(location.search), { savedItems, saveButton } = globalThis.hubSaved;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const names = Object.fromEntries([...$("scope").children].map((b) => [b.dataset.kind, b.textContent]));
  let scope = names[params.get("in")] ? params.get("in") : "", find = null, docs = [];
  $("q").value = params.get("q") || "";

  function row({ doc, at = "", heading = "", text = doc.d, marks = [] }) {
    const li = el("li", "hit"), body = el("div"), h = el("h2"), a = el("a", "", doc.t), out = /^https:/.test(doc.u);
    a.href = out ? doc.u : home + doc.u + (at && !doc.u.includes("#") ? "#" + at : ""); if (out) a.rel = "noopener";
    h.append(a); body.append(el("p", "kind", names[doc.k] + (heading ? ` · ${heading}` : "")), h);
    const p = el("p"); for (const [on, part] of marked(text, marks)) p.append(on ? el("mark", "", part) : part);
    body.append(p); li.append(body, saveButton(doc.u, doc.t)); return li;
  }
  function draw() {
    const q = $("q").value.trim(), kept = savedItems();
    for (const b of $("scope").children) b.setAttribute("aria-pressed", String(b.dataset.kind === scope));
    const u = new URL(location.href); for (const [k, v] of [["q", q], ["in", scope]]) v ? u.searchParams.set(k, v) : u.searchParams.delete(k);
    history.replaceState(null, "", u.pathname + u.search);
    if (!find) return;
    let list = q ? find(q) : scope === "saved" ? kept.map((x) => docs.find((d) => d.u === x)).filter(Boolean).map((doc) => ({ doc })) : docs.map((doc) => ({ doc }));
    list = list.filter(({ doc }) => !scope || (scope === "saved" ? kept.includes(doc.u) : doc.k === scope));
    $("hits").replaceChildren(...list.map(row));
    $("count").textContent = T.count.replace("{n}", list.length);
    $("none").hidden = list.length > 0;
    $("none").textContent = scope === "saved" && !q ? T.nosaved : T.none;
  }
  $("scope").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { scope = b.dataset.kind; draw(); } });
  $("q").addEventListener("input", draw);
  // Taking an item off the saved list keeps its row until the next look, so a slip can be undone at once.
  addEventListener("storage", (e) => { if (e.key === "hub-saved") draw(); });
  fetch(T.index).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((x) => { docs = x.docs; find = createSearch(x); draw(); box.dataset.ready = "1"; })
    .catch(() => { $("none").hidden = false; $("none").textContent = T.failed; });
  if (!params.has("q") && !scope && matchMedia("(pointer: fine)").matches) $("q").focus();
}
