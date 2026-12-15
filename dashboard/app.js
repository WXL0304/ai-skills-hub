"use strict";

const ZH = {
  skip: "跳到正文", navLibrary: "技能库", navAnalytics: "统计", navProjects: "项目", navMethod: "评估方法", theme: "主题",
  preview: "私有预览：以下记录尚未批准公开。", title: "可追踪、经测试的 AI 技能",
  lead: "这里列出我的工作环境中可用的 Claude 技能，以及我用它们搭建的工作流。官方技能均注明原作者；只有实际测试通过的项目才标为已验证。",
  search: "搜索", type: "类型", category: "分类", source: "来源", grade: "质量等级", status: "测试状态", sort: "排序", reset: "清除筛选", updated: "最近更新",
  m1: "技能、命令和工作流分开统计。", m2: "六个维度都有书面依据才会评分，否则保持未评级。",
  m3: "“已验证”表示实际运行通过，测试说明会写明覆盖范围。", m4: "官方技能是我使用的工具，不是我的原创作品。",
  "Total skills": "技能总数", "Custom skills": "自定义技能", "Third-party skills": "第三方技能", "Verified skills": "已验证技能",
  "Active workflows": "活跃工作流", "Skill categories": "技能分类", "Latest update": "最近更新",
  All: "全部", Name: "名称", Score: "评分", "Last updated": "更新时间", Details: "详情", Command: "命令", Skill: "技能", Workflow: "工作流",
  Official: "官方", Custom: "自定义", "Third-Party": "第三方", Unrated: "未评级", Unknown: "未知",
  Verified: "已验证", "Partially Tested": "部分测试", Untested: "未测试", Failed: "失败", Blocked: "受阻",
  "How to call it": "调用方式", "Use cases": "应用场景", Input: "输入", Output: "输出", "Depends on": "依赖", Author: "作者", Scope: "范围",
  Version: "版本", License: "许可", Tags: "标签", "Test note": "测试说明", "Score details": "评分明细", Source: "来源", "View original": "查看原始来源",
  Account: "账户", Bundled: "内置", Project: "项目", Personal: "个人", Plugin: "插件",
  "Skills by category": "技能分类分布", "Skills by source": "技能来源分布", "Skills by grade": "质量等级分布", "Test coverage": "测试覆盖",
  "Growth over time": "增长趋势", Date: "日期", Skills: "技能", Problem: "问题", Solution: "方案", Architecture: "架构", Results: "成果", "Built with": "技术",
  clarity: "明确性", reusability: "可复用性", automation: "自动化", documentation: "文档", testing: "测试", safety: "安全",
};
const state = { lang: "en", skills: [], workflows: [], history: [], categories: {}, updated: "" };
const $ = (id) => document.getElementById(id);
const t = (s) => (state.lang === "zh" && ZH[s]) || s;
const pick = (o, k) => (state.lang === "zh" && o[k + "_zh"]) || o[k];
const catName = (id) => (state.categories[id] ? pick(state.categories[id], "name") : t("Unknown"));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage can be blocked */ } },
};

// All content goes in as text nodes, so data can never inject markup.
function el(tag, props = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k === "class" ? (n.className = v) : n.setAttribute(k, v);
  n.append(...children.filter((c) => c !== null && c !== undefined));
  return n;
}
const pair = (k, v) => [el("dt", {}, k), el("dd", {}, v)];

function counts() {
  const skills = state.skills.filter((s) => s.asset_type === "Skill");
  return {
    "Total skills": skills.length,
    "Custom skills": skills.filter((s) => s.source === "Custom").length,
    "Third-party skills": skills.filter((s) => s.source !== "Custom").length,
    "Verified skills": skills.filter((s) => s.test_status === "Verified").length,
    "Active workflows": state.workflows.length,
    "Skill categories": new Set(skills.map((s) => s.category)).size,
  };
}

function renderTiles() {
  const tiles = Object.entries(counts()).map(([k, v]) => el("div", {}, ...pair(t(k), String(v))));
  tiles.push(el("div", { class: "date" }, ...pair(t("Latest update"), state.updated || "-")));
  $("tiles").replaceChildren(...tiles);
  $("updated").textContent = state.updated || "-";
}

function fill(select, options) {
  const keep = select.value;
  select.replaceChildren(...options.map(([v, label]) => el("option", { value: v }, label)));
  if (options.some(([v]) => v === keep)) select.value = keep;
}
function renderFilters() {
  const all = library();
  const opts = (key, order) => {
    const present = [...new Set(all.map(key))];
    present.sort((a, b) => (order ? order.indexOf(a) - order.indexOf(b) : a.localeCompare(b)));
    return present;
  };
  const any = ["", t("All")];
  fill($("f-type"), [any, ...opts((a) => a.asset_type).map((v) => [v, t(v)])]);
  fill($("f-category"), [any, ...opts((a) => a.category).map((v) => [v, catName(v)])]);
  fill($("f-source"), [any, ...opts((a) => a.source).map((v) => [v, t(v)])]);
  fill($("f-grade"), [any, ...opts((a) => a.quality.grade, ["S", "A", "B", "C", "Unrated"]).map((v) => [v, t(v)])]);
  fill($("f-status"), [any, ...opts((a) => a.test_status, ["Verified", "Partially Tested", "Untested", "Failed", "Blocked"]).map((v) => [v, t(v)])]);
  fill($("sort"), [["name", t("Name")], ["score", t("Score")], ["updated", t("Last updated")]]);
}
const library = () => [...state.skills, ...state.workflows];

function matches(a) {
  const f = { type: a.asset_type, category: a.category, source: a.source, grade: a.quality.grade, status: a.test_status };
  if (Object.entries(f).some(([k, v]) => $("f-" + k).value && $("f-" + k).value !== v)) return false;
  const text = [a.name, a.description, a.description_zh, ...a.tags, ...a.use_cases].join(" ").toLowerCase();
  return $("q").value.toLowerCase().split(/\s+/).every((w) => text.includes(w));
}
const known = (v) => (v && v !== "Unknown" ? v : "");
const SORTS = {
  name: (a, b) => a.name.localeCompare(b.name),
  score: (a, b) => (b.quality.score ?? -1) - (a.quality.score ?? -1) || a.name.localeCompare(b.name),
  updated: (a, b) => known(b.last_updated).localeCompare(known(a.last_updated)) || a.name.localeCompare(b.name),
};

function card(a) {
  const q = a.quality;
  const gradeText = q.score === null ? t("Unrated") : `${q.grade} (${q.score}/100)`;
  const list = (v) => (v.length ? v.join(", ") : "-");
  const rows = [
    [t("How to call it"), a.command.startsWith("/") ? el("code", {}, a.command) : t(a.command)],
    [t("Use cases"), list(a.use_cases)], [t("Input"), t(a.input)], [t("Output"), t(a.output)],
    [t("Depends on"), list(a.dependencies)], [t("Author"), a.author], [t("Scope"), t(a.scope)],
    [t("Version"), t(a.version)], [t("License"), t(a.license)], [t("Last updated"), t(a.last_updated)], [t("Tags"), list(a.tags)],
  ];
  if (a.test_note) rows.push([t("Test note"), a.test_note]);
  if (q.dimensions) rows.push([t("Score details"), Object.entries(q.dimensions).map(([k, v]) => `${t(k)} ${v}`).join(", ")]);
  if (a.source_url.startsWith("https://")) rows.push([t("Source"), el("a", { href: a.source_url, rel: "noopener" }, t("View original"))]);
  return el("li", { class: "card" },
    el("h3", {}, a.name),
    el("div", { class: "meta" }, `${t(a.asset_type)}, ${catName(a.category)}`),
    el("p", {}, pick(a, "description")),
    el("div", { class: "facts" }, el("span", {}, t(a.source)),
      el("span", a.test_status === "Verified" ? { class: "verified" } : {}, t(a.test_status)), el("span", {}, gradeText)),
    el("details", {}, el("summary", {}, t("Details"), el("span", { class: "sr" }, ` ${a.name}`)),
      el("dl", { class: "detail" }, ...rows.flatMap(([k, v]) => pair(k, v)))));
}

function renderCards() {
  const all = library();
  const shown = all.filter(matches).sort(SORTS[$("sort").value] || SORTS.name);
  $("cards").replaceChildren(...shown.map(card));
  $("count").textContent = state.lang === "zh" ? `显示 ${shown.length} / ${all.length} 项` : `Showing ${shown.length} of ${all.length}`;
  $("reset").hidden = shown.length === all.length;
}

const SVG = "http://www.w3.org/2000/svg";
function bar(value, max) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("aria-hidden", "true");
  for (const [cls, w] of [["track", 100], ["fill", max ? (value / max) * 100 : 0]]) {
    const r = document.createElementNS(SVG, "rect");
    for (const [k, v] of Object.entries({ class: cls, width: w + "%", height: "100%", rx: 3 })) r.setAttribute(k, v);
    svg.append(r);
  }
  return svg;
}
// Each chart is a real table, so the numbers are readable without the bars.
function chart(title, note, rows, max) {
  return el("div", { class: "chart" }, el("h3", {}, t(title)), el("p", {}, note),
    el("table", {}, el("tbody", {}, ...rows.map(([label, v]) =>
      el("tr", { title: `${label}: ${v}` }, el("th", { scope: "row" }, label),
        el("td", {}, el("div", { class: "row" }, bar(v, max), el("span", {}, String(v)))))))));
}
function renderCharts() {
  const skills = state.skills.filter((s) => s.asset_type === "Skill");
  const zh = state.lang === "zh";
  const group = (key, order) => {
    const m = new Map((order || []).map((k) => [k, 0]));
    for (const s of skills) m.set(key(s), (m.get(key(s)) || 0) + 1);
    const rows = [...m];
    return order ? rows : rows.sort((a, b) => b[1] - a[1]);
  };
  const n = skills.length;
  const tested = skills.filter((s) => s.test_status !== "Untested" && s.test_status !== "Blocked").length;
  const rated = skills.filter((s) => s.quality.score !== null).length;
  const ofAll = zh ? `共 ${n} 个技能` : `Out of ${n} skills`;
  const out = [
    chart("Skills by category", ofAll, group((s) => s.category).map(([k, v]) => [catName(k), v]), n),
    chart("Skills by source", ofAll, group((s) => s.source).map(([k, v]) => [t(k), v]), n),
    chart("Skills by grade", zh ? `${n} 个技能中有 ${rated} 个已评分` : `${rated} of ${n} skills have a score`,
      group((s) => s.quality.grade, ["S", "A", "B", "C", "Unrated"]).map(([k, v]) => [t(k), v]), n),
    chart("Test coverage", zh ? `${n} 个技能中有 ${tested} 个做过测试` : `${tested} of ${n} skills have been tested`,
      group((s) => s.test_status, ["Verified", "Partially Tested", "Untested"]).map(([k, v]) => [t(k), v]), n),
  ];
  const h = state.history;
  if (h.length > 1) {
    out.push(chart("Growth over time", zh ? "每次发布时的技能数" : "Skills at each published update", h.slice(-12).map((p) => [p.date, p.total_skills]),
      Math.max(...h.map((p) => p.total_skills))));
  } else {
    const since = h.length ? h[0].date : "-";
    out.push(el("div", { class: "chart" }, el("h3", {}, t("Growth over time")),
      el("p", {}, zh ? `记录始于 ${since}。有第二次更新后会显示趋势。` : `Tracking began on ${since}. A trend appears after the second update.`)));
  }
  $("charts").replaceChildren(...out);
}

function renderProjects() {
  $("project-list").replaceChildren(...state.workflows.filter((w) => w.project).map((w) => {
    const p = w.project;
    return el("article", { class: "project" }, el("h3", {}, w.name), el("p", {}, pick(w, "description")),
      el("dl", {}, ...pair(t("Problem"), pick(p, "problem")), ...pair(t("Solution"), pick(p, "solution")),
        ...pair(t("Architecture"), p.architecture),
        ...pair(t("Results"), el("ul", {}, ...p.results.map((r) => el("li", {}, r)))),
        ...pair(t("Built with"), w.dependencies.join(", "))));
  }));
}

const original = new Map([...document.querySelectorAll("[data-t]")].map((n) => [n, n.textContent]));
function render() {
  document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
  for (const [n, text] of original) n.textContent = state.lang === "zh" ? ZH[n.dataset.t] || text : text;
  $("lang").textContent = state.lang === "zh" ? "English" : "中文";
  renderTiles(); renderFilters(); renderCards(); renderCharts(); renderProjects();
}

async function start() {
  const get = async (f) => {
    const r = await fetch(`data/${f}`);
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    return r.json();
  };
  const [skills, workflows, categories, history] = await Promise.all(
    ["skills.public.json", "workflows.public.json", "categories.json", "history.json"].map(get));
  state.skills = skills.assets;
  state.workflows = workflows.assets;
  state.history = history;
  state.categories = Object.fromEntries(categories.categories.map((c) => [c.id, c]));
  state.updated = [skills.updated, workflows.updated].sort().pop();
  state.lang = store.get("hub-lang") === "zh" ? "zh" : "en";
  $("preview").hidden = !skills.preview;

  for (const id of ["f-type", "f-category", "f-source", "f-grade", "f-status", "sort"]) $(id).addEventListener("change", renderCards);
  $("q").addEventListener("input", renderCards);
  $("reset").addEventListener("click", () => {
    $("q").value = "";
    for (const id of ["f-type", "f-category", "f-source", "f-grade", "f-status"]) $(id).value = "";
    renderCards();
    $("q").focus();
  });
  $("lang").addEventListener("click", () => {
    state.lang = state.lang === "zh" ? "en" : "zh";
    store.set("hub-lang", state.lang);
    render();
  });
  $("theme").addEventListener("click", () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    store.set("hub-theme", root.dataset.theme);
  });
  render();
}
start().catch((e) => {
  $("error").hidden = false;
  $("error").textContent = `The skills data could not be loaded (${e.message}). Reload the page to try again.`;
});
