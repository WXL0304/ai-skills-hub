// Browser checks on the built site, using the installed Chrome. No packages are needed for the first part.
//   node tests/browser/quality.mjs [site folder]               layout, errors, links, filters, keyboard, no JavaScript
//   node tests/browser/quality.mjs [site folder] --lighthouse  the same, then Lighthouse (LIGHTHOUSE=path to its cli, or npx)
import http from "node:http";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { launch } from "./browser.mjs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const args = process.argv.slice(2), root = args.find((a) => !a.startsWith("--")) || "dist", BASE = "/";
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".mp4": "video/mp4", ".json": "application/json", ".xml": "text/xml" };

const server = http.createServer(async (req, res) => {
  let path = decodeURIComponent(req.url.split("?")[0]);
  if (path.endsWith("/")) path += "index.html";
  try {
    if (!path.startsWith(BASE)) throw new Error("outside the site");
    let body = await readFile(join(root, path.slice(BASE.length)));
    const head = { "content-type": TYPES[extname(path)] || "text/plain", "cache-control": "max-age=600" };
    if (/\.(html|css|js|svg|json|xml)$/.test(path)) { body = gzipSync(body); head["content-encoding"] = "gzip"; } // as GitHub Pages does
    res.writeHead(200, head).end(body);
  } catch { res.writeHead(404, { "content-type": "text/html" }).end("not found"); }
}).listen(0);
await new Promise((r) => server.on("listening", r));
const site = `http://127.0.0.1:${server.address().port}${BASE}`;
const pages = [...readFileSync(join(root, "sitemap.xml"), "utf8").matchAll(/<loc>https?:\/\/[^/]+\/(.*?)<\/loc>/g)].map((m) => m[1]);
let views = 0;   // checks after the page views are listed one by one
const failures = [], ok = (test, name) => { if (!test) { failures.push(name); console.log("FAIL", name); } else if (views === pages.length * 5) console.log("PASS", name); };
const browser = await launch();
const on = async (options, path, work, settle = 250) => { const p = await browser.page(options); try { await p.goto(site + path, settle); await work(p); } finally { await p.close(); } };
// Waits for a condition instead of a fixed time: on a busy CI machine timers and animations can be seconds late.
const until = (p, test, limit = 30000) => p.eval(`new Promise((r) => { const end = Date.now() + ${limit}, t = setInterval(() => { const done = Boolean(${test}); if (done || Date.now() > end) { clearInterval(t); r(done); } }, 100); })`);

for (const path of pages) for (const [width, dark] of [[1280, false], [1280, true], [768, false], [375, false], [320, true]]) {
  await on({ width, height: 800, mobile: width < 700, dark }, path, async (p) => {
    const name = `${path || "home"} ${width}${dark ? " dark" : ""}`;
    ok(await p.eval(`document.documentElement.scrollWidth <= ${width}`), `${name}: sideways overflow`);
    ok(!p.errors.length, `${name}: console errors ${p.errors.join(" | ")}`);
    ok(!p.bad.length, `${name}: failed requests ${p.bad.join(" | ")}`);
    views++;
  });
}
console.log(`${views} page views checked (${pages.length} pages, 5 settings)`);

await on({}, "skills/", async (p) => {
  const shown = () => p.eval("[...document.querySelectorAll('.skill')].filter(x => x.offsetParent).length");   // what is on screen, not only the property
  const all = await shown();
  await p.eval("q.value='print rules'; q.dispatchEvent(new Event('input'))"); ok(await shown() >= 1 && await shown() < all, "search narrows the list");
  await p.eval("q.value='zzzz'; q.dispatchEvent(new Event('input'))"); ok(await shown() === 0 && await p.eval("!none.hidden"), "empty result has a message");
  await p.eval("reset.click()"); ok(await shown() === all, "clear shows everything");
  for (const [f, v] of [["source", "Custom"], ["status", "Verified"], ["category", "G"]]) {
    await p.eval(`document.querySelector('[data-f=${f}] [data-v=${v}]').click()`);
    ok(await shown() > 0 && await shown() < all, `${f} filter`);
  }
  ok(await p.eval("location.search.includes('source=Custom')"), "filters are kept in the address");
  ok(await p.eval("document.querySelectorAll('#active button').length") === 3, "chosen filters are listed");
  await p.eval("reset.click(); sort.value='score'; sort.dispatchEvent(new Event('change'))");
  ok(await p.eval("(() => { const s = [...document.querySelectorAll('.skill')].map(x => +x.dataset.score); return s.every((v, i) => !i || s[i - 1] >= v); })()"), "sort by score");
  await p.eval("document.querySelector('[data-view=list]').click()"); ok(await p.eval("skills.dataset.view === 'list'"), "list view");
  ok(await p.eval("document.querySelectorAll('.command [data-copy]').length") === await p.eval("document.querySelectorAll('.command').length"), "install commands have a copy button");
  ok(await p.eval("document.querySelectorAll('.quick[data-copy]').length") === await p.eval("document.querySelectorAll('.skill .command').length"), "each original skill can be copied from its row");
  await p.eval("reset.click(); document.querySelector('#skill-project-risk-audit').click()");
  ok(await p.eval("!drawer.hidden && document.querySelector('#drawer h2').textContent === 'project-risk-audit'"), "a row opens the details drawer");
  await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  ok(await p.eval("drawer.hidden"), "Escape closes the drawer");
});
// Search over the whole site, and items saved in the visitor's browser
for (const [lang, q, at] of [["", "owl", "projects/3d-character-creation/"], ["zh/", "会议纪要", "skills/#skill-meeting-intelligence"]]) await on({}, lang + "search/", async (p) => {
  const name = `search ${lang || "en"}`, hits = () => p.eval("document.querySelectorAll('#hits .hit').length"), star = (n) => p.eval(`document.querySelectorAll('#hits .save')[${n}].click()`);
  ok(await until(p, "document.querySelector('#site-search').dataset.ready"), `${name}: the index loads`);
  const all = await hits(); ok(all > 40, `${name}: everything is listed at first`);
  await p.eval(`q.value='${q}'; q.dispatchEvent(new Event('input'))`);
  ok(await p.eval(`[...document.querySelectorAll('#hits h2 a')].slice(0, 3).some((a) => a.getAttribute('href').includes('${at}'))`), `${name}: finds the page`);
  ok(await hits() < all && await p.eval("document.querySelectorAll('#hits mark').length > 0 && location.search.includes('q=')"), `${name}: narrows, marks the words and keeps the question in the address`);
  await p.eval("q.value='zzzzqq'; q.dispatchEvent(new Event('input'))"); ok(await hits() === 0 && await p.eval("!none.hidden"), `${name}: says when nothing matches`);
  await p.eval("q.value=''; q.dispatchEvent(new Event('input'))"); await star(0); await star(2);
  const first = await p.eval("document.querySelectorAll('#hits h2')[2].textContent");
  await p.eval("document.querySelector('[data-kind=saved]').click()");
  ok(await hits() === 2 && await p.eval("document.querySelector('#hits h2').textContent") === first, `${name}: saved items are listed, newest first`);
  await star(0); await p.eval("document.querySelector('[data-kind=saved]').click()"); ok(await hits() === 1, `${name}: an item can be taken off the list`);
  await p.eval("localStorage.removeItem('hub-saved')"); ok(!p.errors.length, `${name}: errors ${p.errors.join(" | ")}`);
});
await on({}, "skills/", async (p) => {
  ok(await p.eval("document.querySelectorAll('.skill .save').length === document.querySelectorAll('.skill').length"), "every skill has a star");
  await p.eval("document.querySelector('#skill-qmd .save').click()");
  ok(await p.eval("drawer.hidden && document.querySelector('#skill-qmd .save').getAttribute('aria-pressed') === 'true' && JSON.parse(localStorage.getItem('hub-saved'))[0] === 'skills/#skill-qmd'"), "the star saves a skill and does not open its details");
});
await on({}, "zh/search/?in=saved", async (p) => {
  await until(p, "document.querySelector('#site-search').dataset.ready");
  ok(await p.eval("document.querySelectorAll('#hits .hit').length === 1 && document.querySelector('#hits a').getAttribute('href') === '../skills/#skill-qmd'"), "a skill saved on the English page is in the saved list of the Chinese page");
  await p.eval("localStorage.removeItem('hub-saved')");
});
await on({}, "search/", async (p) => {
  await until(p, "document.querySelector('#site-search').dataset.ready");
  ok(await p.eval("(() => { let n = 0; const add = window.addEventListener; window.addEventListener = function (...a) { n++; return add.apply(this, a); }; for (const x of ['o', 'ow', 'owl', 'ow', 'o', '']) { q.value = x; q.dispatchEvent(new Event('input')); } window.addEventListener = add; return n; })()") === 0, "typing in the search leaves no listeners behind");
  await p.eval("localStorage.setItem('hub-saved', JSON.stringify(['about/'])); dispatchEvent(new StorageEvent('storage', { key: 'hub-saved' }))");
  ok(await p.eval("document.querySelectorAll('.save[aria-pressed=true]').length") === 1, "saving in another tab shows here too");
  await p.eval("localStorage.removeItem('hub-saved')");
});
await on({}, "skills/?q=risk", async (p) => ok(await p.eval("q.value === 'risk' && [...document.querySelectorAll('.skill')].filter(x => !x.hidden).length >= 1"), "the overview task box fills the search"));
await on({}, "skills/#skill-kdp-quality-control", async (p) => ok(await p.eval("document.querySelector('#skill-kdp-quality-control details').open && !drawer.hidden"), "a link to a skill opens it"));
for (const lang of ["", "zh/"]) {
  await on({}, lang, async (p) => {
    await p.eval("document.querySelector('#robot').scrollIntoView({ block: 'center', behavior: 'instant' })");
    ok(await p.eval("new Promise((r) => { const end = Date.now() + 20000, t = setInterval(() => { const live = document.querySelector('#robot').classList.contains('live'); if (live || Date.now() > end) { clearInterval(t); r(live || !document.createElement('canvas').getContext('webgl2')); } }, 100); })"), `home ${lang || "en"}: the 3D robot comes on its stage`);
    ok(await p.eval("document.querySelector('.rd-credit').textContent.includes('aximoris') && !!document.querySelector('.rd-credit a[href*=\"creativecommons.org/licenses/by/4.0\"]')"), `home ${lang || "en"}: the robot's author and licence are named`);
    ok(!p.errors.length, `home ${lang || "en"}: errors with the robot running ${p.errors.join(" | ")}`);
  }, 900);
  await on({ width: 375, mobile: true }, lang, async (p) => {
    await p.eval("document.querySelector('#robot').scrollIntoView({ block: 'center', behavior: 'instant' })");
    await sleep(1500);
    ok(await p.eval("!performance.getEntriesByType('resource').some((r) => r.name.includes('nexbot.bin')) && document.querySelector('.rd-bot img').naturalWidth > 0"), `home ${lang || "en"}: phones get the robot's picture, not the 3D files`);
  }, 900);
  await on({}, lang + "projects/local-meeting-copilot/", async (p) => {
    await p.eval("document.querySelector('#ask2').click()");
    ok(await p.eval("(() => { const shown = [...document.querySelectorAll('.ans')].filter((a) => getComputedStyle(a).display !== 'none'); return shown.length === 1 && shown[0].classList.contains('a2') && !!document.querySelector('.try-wave'); })()"), `meeting copilot ${lang || "en"}: choosing a question shows its recorded answer`);
  }, 900);
}
// A phone shows whole tables and keeps the robot off the text; every project starts with its summary
await Promise.all(pages.filter((x) => /^(zh\/)?projects\/./.test(x)).map((path) => on({ width: 375, mobile: true }, path, async (p) => {
  ok(await p.eval("document.querySelectorAll('#summary .brief-num li').length === 3 && !!document.querySelector('#summary dl')"), `${path}: the summary has three numbers and the limits`);
  ok(await p.eval("[...document.querySelectorAll('.score')].every((t) => t.scrollWidth <= t.parentElement.clientWidth + 1)"), `${path}: no result table is wider than a phone`);
})));
await on({ width: 375, height: 812, mobile: true }, "zh/", async (p) => {
  const edge = () => p.eval("innerWidth - document.querySelector('.xl01').getBoundingClientRect().left");
  ok(await edge() <= 24, "phone: XL-01 waits inside the page's margin");
  ok(await p.eval("[...document.querySelectorAll('.rd-hero .actions a')].every((a) => a.getBoundingClientRect().bottom < innerHeight && !!document.querySelector(a.getAttribute('href')))"), "phone: both ways in are on the first screen and lead somewhere");
  await p.eval("document.querySelector('.xl01-pet').click()");
  ok(await until(p, "!document.querySelector('.xl01-panel').hidden && document.querySelector('.xl01-panel').getBoundingClientRect().right <= innerWidth"), "phone: a tap brings XL-01 out and opens the guide");
  await p.eval("document.querySelector('.xl01-close').click()"); ok(await until(p, "innerWidth - document.querySelector('.xl01').getBoundingClientRect().left <= 24"), "phone: closing the guide sends XL-01 back to the edge");
});
// The project carousel on the home page
for (const lang of ["", "zh/"]) for (const mobile of [false, true]) await on({ width: mobile ? 375 : 1280, mobile }, lang, async (p) => {
  const name = `home ${lang || "en"}${mobile ? " phone" : ""}: carousel`;
  const front = () => p.eval("(() => { const f = [...document.querySelectorAll('#rail li')].filter((x) => !x.querySelector('.project').inert); return f.length === 1 && f[0].classList.contains('front') ? [...document.querySelectorAll('#rail li:not([hidden])')].indexOf(f[0]) : -1; })()");
  const total = await p.eval("document.querySelectorAll('#rail li').length");
  await p.eval("document.querySelector('#rail').scrollIntoView({ block: 'center', behavior: 'instant' }); document.querySelector('.rd-play').click()");
  ok(await front() === 0, `${name} opens on the first project, and only that one can be focused`);
  await p.eval("document.querySelector('.rd-turn').click()"); ok(await front() === total - 1, `${name} goes round without an end`);
  await p.eval("document.querySelectorAll('.rd-turn')[1].click()"); ok(await front() === 0, `${name} next`);
  await p.eval("document.querySelectorAll('#rail li')[1].click()"); ok(await front() === 1 && await p.eval("location.hash === '' && !!document.querySelector('#rail')"), `${name}: a side card comes forward and does not open`);
  await p.eval("document.querySelector('#rail').focus({ preventScroll: true })");
  await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39 }); ok(await front() === 2, `${name}: arrow keys`);
  await sleep(900);
  const at = await p.eval("(() => { const r = document.querySelector('#rail .front').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + 100, w: r.width }; })()");
  const mouse = (type, x) => p.send("Input.dispatchMouseEvent", { type, x, y: at.y, button: "left", buttons: 1, clickCount: 1 });
  await mouse("mousePressed", at.x); for (const f of [.1, .25, .4]) await mouse("mouseMoved", at.x - at.w * f); await mouse("mouseReleased", at.x - at.w * .4);
  const card = await front(); ok(card === 3 && await p.eval("!!document.querySelector('#rail')"), `${name}: dragging moves one card and opens nothing (front card ${card}, expected 3)`);
  for (const [i, n] of await p.eval("[...document.querySelectorAll('#rail-filter button')].map((b, i) => [i, [...document.querySelectorAll('#rail li')].filter((s) => !b.dataset.show || s.dataset.status === b.dataset.show).length])")) {
    await p.eval(`document.querySelectorAll('#rail-filter button')[${i}].click()`);
    ok(await front() === 0 && await p.eval("document.querySelectorAll('#rail li:not([hidden])').length") === n, `${name}: filter ${i}`);
  }
  ok(!p.errors.length, `${name}: errors ${p.errors.join(" | ")}`);
}, 900);
await on({}, "", async (p) => {
  await p.eval("document.querySelector('#rail').scrollIntoView({ block: 'center', behavior: 'instant' })");
  ok(await until(p, "!document.querySelector('#rail li').classList.contains('front')"), "the carousel moves on by itself");
  await p.eval("document.querySelector('.rd-play').click(); window.was = document.querySelector('#rail .front')");
  await sleep(5000); ok(await p.eval("window.was === document.querySelector('#rail .front')"), "the carousel can be paused");
}, 900);
await on({ reduced: true }, "", async (p) => ok(await p.eval("document.querySelector('.rd-play').hidden"), "reduced motion: the carousel does not move by itself"));
await on({}, "#wf-local-meeting-copilot", async (p) => ok((await p.eval("location.pathname")).endsWith("/projects/local-meeting-copilot/"), "version 2 project links still work"), 900);
await on({}, "projects/", async (p) => {
  await p.eval("document.querySelector('[data-cap=cap-2]').click()");
  ok(await p.eval("[...document.querySelectorAll('.project')].filter(x => x.offsetParent).length") === 1, "capability filter");
  await p.eval("document.querySelector('[data-pview=table]').click()");
  ok(await p.eval("[...document.querySelectorAll('.compare tbody tr')].filter(x => x.offsetParent).length") === 1, "the compare table follows the filter");
});
await on({}, "projects/#cap-1", async (p) => ok(await p.eval("document.querySelector('[data-cap=cap-1]').getAttribute('aria-pressed')") === "true", "a capability link from the overview filters the projects"));
await on({}, "activity/", async (p) => {
  await p.eval("document.querySelector('[data-kind=Release]').click()");
  ok(await p.eval("[...document.querySelectorAll('.feed li')].every(x => x.hidden === (x.dataset.kind !== 'Release'))"), "activity filter");
});
await on({}, "skills/", async (p) => {   // the overview is always dark, so the switch lives on the tool pages
  const before = await p.eval("getComputedStyle(document.body).backgroundColor");
  await p.eval("theme.click()"); ok(before !== await p.eval("getComputedStyle(document.body).backgroundColor"), "theme switch");
});
await on({}, "", async (p) => {
  await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  ok(await p.eval("document.activeElement.className") === "skip", "the first Tab stop is the skip link");
});
await on({ reduced: true }, "", async (p) => ok(await p.eval("parseFloat(getComputedStyle(document.querySelector('.shot img')).transitionDuration) === 0"), "reduced motion stops the picture effect"));
// XL-01, the robot guide in the corner: cube first, unfolds and greets, answers from the site, folds up when left alone.
const robotReady = "new Promise((r) => { const t = setInterval(() => { if (window.__xl01 || document.querySelector('.xl01')?.dataset.state === 'still') { clearInterval(t); r(true); } }, 50); setTimeout(() => r(false), 15000); })";
// Without a GPU the robot is drawn in software and its moves take longer, so wait for the state itself, with a limit.
const robotState = async (p, want, ms = 25000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await p.eval("__xl01.state") === want) return true; return false; };
await on({}, "zh/?xl01idle=4", async (p) => {
  ok(await p.eval(robotReady), "XL-01: the 3D robot loads after the page");
  ok(await p.eval("__xl01.state === 'cube' || __xl01.state === 'deploying'"), "XL-01: the first page starts from the cube");
  ok(await p.eval("new Promise((r) => { const end = Date.now() + 15000, t = setInterval(() => { const b = document.querySelector('.xl01-bubble'), said = !b.hidden && b.textContent.includes('XL-01'); if (said || Date.now() > end) { clearInterval(t); r(said); } }, 50); })"), "XL-01: it says hello");
  ok(await robotState(p, "deployed", 45000), "XL-01: it peeks out and unfolds by itself");
  await p.eval("document.querySelector('.xl01-pet').click()");
  ok(await p.eval("!document.querySelector('.xl01-panel').hidden && document.activeElement.id === 'xl01-q'"), "XL-01: clicking it opens the guide");
  await p.eval("xl01q = document.querySelector('#xl01-q'); xl01q.value = '碳市场'; document.querySelector('.xl01-form').requestSubmit()");
  await until(p, "document.querySelectorAll('.xl01-msg.bot a').length"); // the first answer waits until the robot has learnt the facts
  ok(await p.eval("[...document.querySelectorAll('.xl01-msg.bot a')].some((a) => a.getAttribute('href').startsWith('./carbon/'))"), "XL-01: an answer links into the site, in the same language");
  await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  ok(await p.eval("document.querySelector('.xl01-panel').hidden"), "XL-01: Escape closes the guide");
  // Now and then it picks up its book first (38 s), and it puts the book back before it folds.
  ok(await robotState(p, "cube", 75000), "XL-01: left alone, it folds back into the cube");
  ok(await p.eval("sessionStorage.getItem('xl01.state')") === "cube", "XL-01: the cube is remembered for the next page");
  await p.eval("document.querySelector('.xl01-pet').click()");
  ok(await robotState(p, "deployed"), "XL-01: clicking the cube unfolds it");
}, 300);
await on({}, "skills/", async (p) => {
  await p.eval(robotReady);
  const answers = await p.eval("Promise.all(['who are you', 'which skills can I install', 'zzzz qqq'].map((q) => __xl01dock.ask(q))).then((a) => JSON.stringify(a))");
  const [who, skills, none] = JSON.parse(answers);
  ok(who.text.includes("XL-01") && skills.links.some((l) => l.url === "skills/") && none.links.length >= 3, "XL-01: answers, and a fallback with links when it does not know");
  await p.eval("document.querySelector('.xl01-hide').click()");
  ok(await p.eval("document.querySelector('.xl01').classList.contains('away') && !document.querySelector('.xl01-tab').hidden"), "XL-01: it can be put away");
});
await on({}, "projects/", async (p) => {
  ok(await p.eval("document.querySelector('.xl01').classList.contains('away') && !window.__xl01"), "XL-01: put away stays put away, and the 3D robot is not even downloaded");
  await p.eval("document.querySelector('.xl01-tab').click()"); ok(await p.eval(robotReady), "XL-01: it can be brought back");
  await p.eval("localStorage.removeItem('xl01.away')");
}, 1500);
await on({ reduced: true }, "", async (p) => {
  await p.eval(robotReady);
  ok(await p.eval("__xl01.state") === "deployed", "XL-01: with reduced motion it starts unfolded and does not animate the change");
});
{ // With scripts off, the page can only be judged from its source and its picture, so read the DOM through the protocol.
  const p = await browser.page({ js: false });
  await p.goto(site + "skills/", 300);
  const { root: doc } = await p.send("DOM.getDocument", { depth: 1 });
  const { nodeIds } = await p.send("DOM.querySelectorAll", { nodeId: doc.nodeId, selector: ".skill h2" });
  ok(nodeIds.length > 30, "skills are readable without JavaScript");
  await p.close();
}
await browser.close();

if (args.includes("--lighthouse")) {
  const goal = { performance: 90, accessibility: 95, "best-practices": 90, seo: 90 }, rows = [];
  const cli = process.env.LIGHTHOUSE ? [process.execPath, process.env.LIGHTHOUSE] : ["npx", "-y", "lighthouse@13.8.0"];
  for (const path of ["", "skills/", "projects/", "projects/local-meeting-copilot/", "research/", "activity/", "zh/"]) for (const form of ["mobile", "desktop"]) {
    const out = join(mkdtempSync(join(tmpdir(), "lh-")), "r.json");
    await new Promise((done) => spawn(cli[0], [...cli.slice(1), site + path, "--quiet", "--output=json", `--output-path=${out}`, "--chrome-flags=--headless=new --no-sandbox", ...(form === "desktop" ? ["--preset=desktop"] : [])], { stdio: "ignore", shell: cli[0] === "npx" && process.platform === "win32" }).on("close", done));
    let r;
    try { r = JSON.parse(readFileSync(out, "utf8")); } catch { ok(false, `Lighthouse gave no result for ${path || "home"} ${form}`); continue; }
    const score = Object.fromEntries(Object.keys(goal).map((k) => [k, Math.round(r.categories[k].score * 100)]));
    for (const k in goal) if (score[k] < goal[k]) ok(false, `${path || "home"} ${form} ${k} ${score[k]}, goal ${goal[k]}`);
    const weak = Object.values(r.audits).filter((a) => a.score !== null && a.score < 0.9 && !["metric", "informative"].includes(a.scoreDisplayMode)).map((a) => a.id);
    rows.push({ page: path || "home", form, ...score, lcp_ms: Math.round(r.audits["largest-contentful-paint"].numericValue), cls: +r.audits["cumulative-layout-shift"].numericValue.toFixed(3), kb: Math.round(r.audits["total-byte-weight"].numericValue / 1024), weak: weak.join(" ") });
  }
  console.table(rows);
  if (process.env.RESULTS) writeFileSync(process.env.RESULTS, JSON.stringify(rows, null, 1));
}
server.close();
console.log(failures.length ? `${failures.length} failure(s)` : "All browser checks passed.");
process.exit(failures.length ? 1 : 0);
