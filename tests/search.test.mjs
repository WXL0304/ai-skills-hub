// The site search on the built site: node --test tests/search.test.mjs (after python scripts/generate_dashboard.py)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createSearch, marked, terms } from "../dashboard/assets/search.js";
const load = (lang) => JSON.parse(readFileSync(new URL(`../dist/data/search.${lang}.json`, import.meta.url), "utf8"));
const index = { en: load("en"), zh: load("zh") }, find = { en: createSearch(index.en), zh: createSearch(index.zh) };

// question, a page that must be among the first three
const ASKED = {
  en: [["check a paperback before upload", "skills/#skill-kdp-quality-control"], ["meeting minutes", "skills/#skill-meeting-intelligence"], ["risk register", "skills/#skill-project-risk-audit"],
    ["owl", "projects/3d-character-creation/"], ["robot guide", "projects/xl01-site-robot/"], ["carbon price data", "projects/carbon-intelligence/"], ["search my notes", "skills/#skill-qmd"],
    ["spreadsheet", "skills/#skill-xlsx"], ["puzzle book for children", "projects/activity-book-production/"], ["answer questions during a call", "projects/local-meeting-copilot/"], ["who runs this lab", "about/"], ["corsia supply", "carbon/corsia-unit-supply/"]],
  zh: [["会议纪要", "skills/#skill-meeting-intelligence"], ["怎么检查图书 PDF", "skills/#skill-kdp-quality-control"], ["风险登记", "skills/#skill-project-risk-audit"], ["猫头鹰", "projects/3d-character-creation/"],
    ["桌宠", "projects/xl01-site-robot/"], ["碳价数据", "projects/carbon-intelligence/"], ["搜索笔记", "skills/#skill-qmd"], ["表格", "skills/#skill-xlsx"], ["儿童图书", "projects/activity-book-production/"],
    ["开会时帮我回答问题", "projects/local-meeting-copilot/"], ["教育背景", "about/"], ["科普动画", "projects/animated-explainer-video/"]],
};
for (const lang of ["en", "zh"]) {
  test(`${lang}: everyday questions find their page`, () => {
    const missed = ASKED[lang].filter(([q, u]) => !find[lang](q).slice(0, 3).some((r) => r.doc.u === u)).map(([q, u]) => `${q} -> ${u}, got ${find[lang](q).slice(0, 3).map((r) => r.doc.u)}`);
    assert.deepEqual(missed, []);
  });
  test(`${lang}: made-up words and empty questions find nothing`, () => { for (const q of ["zzzzqq", "", "   ", "???", "the"]) assert.equal(find[lang](q).length, 0, q); });
  test(`${lang}: every address is used once, and every section has an id that the page has`, () => {
    const all = index[lang].docs.map((d) => d.u); assert.equal(new Set(all).size, all.length);
    for (const d of index[lang].docs) for (const [at] of d.s) if (at) assert.ok(readFileSync(new URL(`../dist/${lang === "zh" ? "zh/" : ""}${d.u}index.html`, import.meta.url), "utf8").includes(`id="${at}"`), `${d.u}#${at}`);
  });
}
// Two sets of 40 questions written by ChatGPT from the public site, in tests/search-exam-*.json. The first set was used to improve the ranking (35 right at first);
// the second was new, and the ranking was not changed after it. They now show whether a change breaks something.
for (const [n, least] of [[1, 38], [2, 37]]) test(`exam ${n}: at least ${least} of 40 answered in the first three`, () => {
  const all = JSON.parse(readFileSync(new URL(`search-exam-${n}.json`, import.meta.url), "utf8"));
  const missed = all.filter(({ lang, q, expect }) => { const got = find[lang](q).map((r) => r.doc.u); return expect.length ? !got.slice(0, 3).some((u) => expect.includes(u)) : got.length > 0; }).map((x) => x.q);
  assert.ok(all.length - missed.length >= least, `missed: ${missed.join("; ")}`);
});
test("a half-typed word already finds the page", () => assert.ok(find.en("spreadsh").some((r) => r.doc.u === "skills/#skill-xlsx")));
test("skills are found in the other language too", () => assert.ok(find.en("会议纪要").slice(0, 3).some((r) => r.doc.u === "skills/#skill-meeting-intelligence")));
test("marks cover the words and lose no text", () => {
  const text = "Checks <b>meetings</b>, 会议纪要。", parts = marked(text, [...terms("meeting"), "会议"]);
  assert.equal(parts.map((x) => x[1]).join(""), text); assert.deepEqual(parts.filter((x) => x[0]).map((x) => x[1]), ["meetings", "会议"]);
});
