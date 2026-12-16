"use strict";

const ZH = {
  skip: "跳到正文", theme: "主题",
  navProjects: "项目", navCapabilities: "能力", navWorkflows: "工作流", navLibrary: "技能", navEvaluation: "评估", navKnowledge: "知识库", navRoadmap: "路线图", navChangelog: "更新日志",
  hProjects: "项目作品集", hCapabilities: "能力地图", hWorkflows: "工作流实验室", hLibrary: "技能库", hEvaluation: "评估实验室", hKnowledge: "知识库",
  title: "面向真实业务的 AI 系统，可追踪、经测试",
  lead: "这里展示我用 Claude 搭建的 AI 项目和技能，以及我使用的官方技能。官方技能均注明原作者；只有实际测试通过的项目才标为已验证。",
  capLead: "每个方向都列出背后的实际工作；积累较少的方向会如实说明。", roadLead: "以下内容均未完成，开始开发后才会标注日期。",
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
  "Business impact": "业务价值", Demo: "演示", Limitations: "局限", "Future improvements": "后续改进", Steps: "步骤",
  "Open the repository": "打开代码仓库", "Open the demo": "打开演示", Projects: "项目", "Business uses": "业务用途", "Automated tests": "自动测试", "What was run": "运行内容", Tested: "测试日期",
  Next: "下一步", Planned: "计划中", "On hold": "暂缓",
  "Growth over time": "增长趋势", Date: "日期", Skills: "技能", Problem: "问题", Solution: "方案", Architecture: "架构", Results: "成果", "Built with": "技术",
  clarity: "明确性", reusability: "可复用性", automation: "自动化", documentation: "文档", testing: "测试", safety: "安全",
};
const state = { lang: "en", skills: [], workflows: [], history: [], categories: {}, site: {}, evaluations: [], changelog: [], updated: "", limit: 12, preview: false };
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
    [t("Use cases"), list(a.use_cases)], [t("Input"), t(pick(a, "input"))], [t("Output"), t(pick(a, "output"))],
    [t("Depends on"), list(a.dependencies)], [t("Author"), a.author], [t("Scope"), t(a.scope)],
    [t("Version"), t(a.version)], [t("License"), t(a.license)], [t("Last updated"), t(a.last_updated)], [t("Tags"), list(a.tags)],
  ];
  if (a.test_note) rows.push([t("Test note"), pick(a, "test_note")]);
  if (q.dimensions) rows.push([t("Score details"), Object.entries(q.dimensions).map(([k, v]) => `${t(k)} ${v}`).join(", ")]);
  if (a.source_url.startsWith("https://")) rows.push([t("Source"), el("a", { href: a.source_url, rel: "noopener" }, t("View original"))]);
  return el("li", { class: "card" },
    el("h3", {}, pick(a, "name")),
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
  $("cards").replaceChildren(...shown.slice(0, state.limit).map(card));
  $("more").hidden = shown.length <= state.limit;
  $("more").textContent = state.lang === "zh" ? `显示全部 ${shown.length} 项` : `Show all ${shown.length}`;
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

const bullets = (items) => el("ul", {}, ...items.map((r) => el("li", {}, r)));
const link = (url, label) => el("a", { href: url, rel: "noopener" }, t(label));
const cases = () => state.workflows.filter((w) => w.project);
function renderProjects() {
  $("project-list").replaceChildren(...cases().map((w) => {
    const p = w.project;
    const rows = [["Problem", pick(p, "problem")], ["Solution", pick(p, "solution")], ["Architecture", pick(p, "architecture")],
      ["Results", bullets(pick(p, "results"))], ["Business impact", pick(p, "impact")]];
    const more = [["Built with", w.dependencies.join(", ")], ["Test note", pick(w, "test_note")],
      ["Limitations", p.limitations && bullets(pick(p, "limitations"))], ["Future improvements", p.future && bullets(pick(p, "future"))]];
    const dl = (list) => el("dl", {}, ...list.filter(([, v]) => v).flatMap(([k, v]) => pair(t(k), v)));
    const links = [p.repo && link(p.repo, "Open the repository"), p.demo && link(p.demo, "Open the demo")].filter(Boolean);
    return el("article", { class: "project", id: w.id }, el("h3", {}, pick(w, "name")), el("p", {}, pick(w, "description")), dl(rows),
      el("details", {}, el("summary", {}, t("Details"), el("span", { class: "sr" }, ` ${w.name}`)), dl(more)),
      links.length ? el("p", { class: "links" }, ...links) : null);
  }));
}
function renderWorkflows() {
  $("workflow-list").replaceChildren(...cases().filter((w) => w.project.workflow).map((w) =>
    el("article", { class: "project" }, el("h3", {}, pick(w, "name")),
      el("ol", { class: "steps" }, ...pick(w.project, "workflow").map((s) => el("li", {}, s))),
      el("p", { class: "meta" }, state.lang === "zh" ? `输入：${pick(w, "input")}。输出：${pick(w, "output")}。` : `Input: ${w.input}. Output: ${w.output}.`))));
}
function renderCapabilities() {
  const byId = new Map(library().map((a) => [a.id, a]));
  const projects = (ids) => el("ul", {}, ...ids.map((i) => el("li", {}, el("a", { href: `#${i}` }, pick(byId.get(i), "name")))));
  const skills = (ids) => ids.map((i) => byId.get(i).name).join(", ");
  $("capability-list").replaceChildren(...(state.site.capabilities || []).map((c) =>
    el("article", { class: "card" }, el("h3", {}, pick(c, "name")), el("p", {}, pick(c, "summary")),
      el("dl", { class: "detail" }, ...(c.projects.length ? pair(t("Projects"), projects(c.projects)) : []),
        ...(c.skills.length ? pair(t("Skills"), skills(c.skills)) : []), ...pair(t("Business uses"), pick(c, "uses").join(state.lang === "zh" ? "、" : ", "))))));
}
function renderEvaluation() {
  const tests = new Map(state.evaluations.map((e) => [e.id, e]));
  const rows = library().filter((a) => a.quality.score !== null || tests.has(a.id)).sort(SORTS.score);
  const head = ["Skill", "Test status", "Score", "Automated tests", "What was run"].map((h) => el("th", { scope: "col" }, h === "Test status" ? (state.lang === "zh" ? ZH.status : h) : t(h)));
  $("evaluation-table").replaceChildren(el("table", {}, el("thead", {}, el("tr", {}, ...head)), el("tbody", {}, ...rows.map((a) => {
    const e = tests.get(a.id);
    return el("tr", {}, el("th", { scope: "row" }, a.name), el("td", a.test_status === "Verified" ? { class: "verified" } : {}, t(a.test_status)),
      el("td", {}, a.quality.score === null ? t("Unrated") : `${a.quality.grade} (${a.quality.score})`),
      el("td", {}, e ? `${e.passed}/${e.tests}` : "-"), el("td", {}, pick(a, "test_note") || "-"));
  }))));
}
function renderLists() {
  $("knowledge-list").replaceChildren(...(state.site.knowledge || []).map((k) =>
    el("li", { class: "card" }, el("h3", {}, el("a", { href: k.url, rel: "noopener" }, pick(k, "name"))), el("p", {}, pick(k, "summary")))));
  $("roadmap-list").replaceChildren(...(state.site.roadmap || []).map((r) =>
    el("li", { class: "card" }, el("h3", {}, pick(r, "name")), el("div", { class: "meta" }, t(r.status)), el("p", {}, pick(r, "summary")))));
  $("changelog-list").replaceChildren(...state.changelog.map((c) =>
    el("li", {}, el("h3", {}, `${c.version} (${c.date})`), bullets(c.changes))));
}

const original = new Map([...document.querySelectorAll("[data-t]")].map((n) => [n, n.textContent]));
function render() {
  document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
  for (const [n, text] of original) n.textContent = state.lang === "zh" ? ZH[n.dataset.t] || text : text;
  $("lang").textContent = state.lang === "zh" ? "English" : "中文";
  renderTiles(); renderFilters(); renderCards(); renderCharts(); renderProjects();
  renderWorkflows(); renderCapabilities(); renderEvaluation(); renderLists();
  if (state.preview) {
    $("notice").hidden = false;
    $("notice").textContent = state.lang === "zh" ? "私有预览：以下内容尚未批准公开。" : "Private preview. This content has not been approved for publication.";
  }
}

async function start() {
  const get = async (f) => {
    const r = await fetch(`data/${f}?v=${document.documentElement.dataset.version || ""}`);
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    return r.json();
  };
  const [skills, workflows, categories, history, site, evaluations, changelog] = await Promise.all(
    ["skills.public.json", "workflows.public.json", "categories.json", "history.json", "site.json", "evaluations.json", "changelog.json"].map(get));
  state.skills = skills.assets;
  state.workflows = workflows.assets;
  state.history = history;
  state.categories = Object.fromEntries(categories.categories.map((c) => [c.id, c]));
  state.updated = [skills.updated, workflows.updated].sort().pop();
  state.lang = store.get("hub-lang") === "zh" ? "zh" : "en";
  state.preview = skills.preview;
  Object.assign(state, { site, evaluations: evaluations.results, changelog });

  for (const id of ["f-type", "f-category", "f-source", "f-grade", "f-status", "sort"]) $(id).addEventListener("change", renderCards);
  $("q").addEventListener("input", renderCards);
  $("more").addEventListener("click", () => { state.limit = Infinity; renderCards(); });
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
  // The sections change height after rendering, so go back to the linked one.
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
start().catch((e) => {
  $("notice").hidden = false;
  $("notice").textContent = `The skills data could not be loaded (${e.message}). Reload the page to try again.`;
});
