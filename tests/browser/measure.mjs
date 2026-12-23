// Measures for the site design and XL-01 scorecards, on the built site, with the installed Chrome:
//   node tests/browser/measure.mjs [site folder]
// It reports numbers and does not pass or fail: the targets are in data/scorecards.json.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { gzipSync } from "node:zlib";
import { launch, sleep } from "./browser.mjs";

const root = process.argv[2] || "dist", TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".mp4": "video/mp4", ".json": "application/json", ".xml": "text/xml" };
const server = http.createServer(async (req, res) => {
  let path = decodeURIComponent(req.url.split("?")[0]); if (path.endsWith("/")) path += "index.html";
  try { res.writeHead(200, { "content-type": TYPES[extname(path)] || "text/plain" }).end(await readFile(join(root, path))); } catch { res.writeHead(404).end("not found"); }
}).listen(0);
await new Promise((r) => server.on("listening", r));
const site = `http://127.0.0.1:${server.address().port}/`;
const pages = [...readFileSync(join(root, "sitemap.xml"), "utf8").matchAll(/<loc>https?:\/\/[^/]+\/(.*?)<\/loc>/g)].map((m) => m[1]);
const browser = await launch(9334);
const on = async (options, path, work, settle = 300) => { const p = await browser.page(options); try { await p.goto(site + path, settle); return await work(p); } finally { await p.close(); } };
const pool = async (jobs, n = 6) => { const out = []; await Promise.all(Array.from({ length: n }, async () => { while (jobs.length) out.push(...(await jobs.shift()())); })); return out; };

// Buttons lower than 44 px on a phone, and links or buttons that stay under the robot when the page is scrolled to its end.
const low = [], covered = [];
let buttons = 0;
await pool(pages.flatMap((path) => [[375, true], [1280, false]].map(([width, mobile]) => () => on({ width, height: 800, mobile }, path, async (p) => {
  if (mobile) {
    const r = await p.eval(`[...document.querySelectorAll('button, .button, summary, select, input:not([type=hidden]):not([type=radio]), label:has(+ input[type=radio]), .picks label')].filter((e) => !e.closest('.xl01') && e.offsetParent).map((e) => [e.className || e.id || e.tagName, e.textContent.trim().slice(0, 24), Math.round(e.getBoundingClientRect().height * 10) / 10])`);
    buttons += r.length; for (const [k, t, h] of r) if (h < 43.9) low.push({ path, k, t, h });
  }
  await p.eval("window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })"); await sleep(400);
  for (const t of await p.eval(`(() => { const b = document.querySelector('.xl01-pet')?.getBoundingClientRect(); if (!b) return []; /* the stand-alone demo page has no robot */
    return [...document.querySelectorAll('a, button, input, select, summary')].filter((e) => { if (e.closest('.xl01') || !e.offsetParent) return false; const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; return x > b.left && x < b.right && y > b.top && y < b.bottom; }).map((e) => e.textContent.trim().slice(0, 40)); })()`)) covered.push({ path, width, t });
  return [];
}))));
const kinds = {}; for (const l of low) { const k = `${l.k} ${l.h}px`; (kinds[k] ??= { n: 0, example: `${l.path} "${l.t}"` }).n++; }
console.log(`Buttons on a phone: ${buttons} checked on ${pages.length} pages, ${low.length} lower than 44 px`); if (low.length) console.table(kinds);
console.log(`Links or buttons that cannot be moved clear of the robot: ${covered.length}`); if (covered.length) console.table(covered.slice(0, 20));

// Questions to the guide: does an answer lead to the right page?
const asked = JSON.parse(readFileSync(new URL("./questions.json", import.meta.url), "utf8"));
const wrong = [], right = { first: 0, second: 0 };
for (const set of ["first", "second"]) for (const lang of ["en", "zh"]) await on({}, lang === "zh" ? "zh/" : "", async (p) => {
  await p.eval("new Promise((r) => { const t = setInterval(() => { if (window.__xl01dock?.guide) { clearInterval(t); r(); } }, 50); })");
  const sent = await p.eval("performance.getEntriesByType('resource').length");
  for (const [q, want] of asked[set][lang]) {
    const a = await p.eval(`__xl01dock.ask(${JSON.stringify(q)}).then((a) => ({ links: a.links.map((l) => l.url), text: a.text.slice(0, 60) }))`);
    if (a.links.length && a.links.some((u) => want.some((w) => u === w || u.startsWith(w) && !(w === "projects/" && u !== w)))) right[set]++; else wrong.push({ set, q, got: a.links.join(" "), text: a.text });
  }
  console.log(`${set} ${lang}: requests caused by ${asked[set][lang].length} questions: ${await p.eval("performance.getEntriesByType('resource').length") - sent}`);
});
console.log(`Questions that lead to the right page: first set ${right.first} of 20, second set ${right.second} of 20`); if (wrong.length) console.table(wrong);

// Download size and frame rate of the robot
const files = (d) => readdirSync(d).flatMap((f) => { const x = join(d, f); return statSync(x).isDirectory() ? files(x) : [x]; });
const all = files(root).filter((f) => /[\\/]assets[\\/]xl01[-.]/.test(f) || f.endsWith("guide.json"));
console.log(`Robot files, compressed: ${Math.round(all.reduce((n, f) => n + gzipSync(readFileSync(f)).length, 0) / 1024)} KB in ${all.length} files`);
await on({}, "", async (p) => {
  await p.eval("window.dispatchEvent(new Event('scroll'))");
  await p.eval("new Promise((r) => { const end = Date.now() + 25000, t = setInterval(() => { if (window.__xl01?.state === 'deployed' || Date.now() > end) { clearInterval(t); r(); } }, 100); })");
  const gpu = await p.eval("(() => { const g = document.createElement('canvas').getContext('webgl'), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'unknown'; })()");
  const r = await p.eval(`new Promise((done) => { __xl01.play('spin'); const t0 = performance.now(); let last = t0, n = 0, worst = 0, slow = 0; const f = (t) => { const d = t - last; last = t; if (n++) { worst = Math.max(worst, d); if (d > 34) slow++; } t - t0 < 10000 ? requestAnimationFrame(f) : done({ fps: Math.round(n / (t - t0) * 10000) / 10, worst: Math.round(worst), slow }); }; requestAnimationFrame(f); })`);
  console.log(`Frame rate while the robot moves, 10 s: ${r.fps} per second, slowest frame ${r.worst} ms, ${r.slow} slower than 34 ms (${gpu})`);
});
await browser.close(); server.close();
