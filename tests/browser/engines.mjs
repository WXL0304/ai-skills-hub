// Search and saved items in several browsers: node tests/browser/engines.mjs NAME=PATH ...   NAME: chrome, edge (a browser), firefox=DRIVER,BROWSER, webkit=DRIVER,BROWSER
import http from "node:http";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { launch, sleep } from "./browser.mjs";
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json" };
let broken = false;   // when set, the search index cannot be loaded
const server = http.createServer(async (req, res) => {
  let path = decodeURIComponent(req.url.split("?")[0]); if (path.endsWith("/")) path += "index.html";
  try { if (broken && path.includes("/data/search.")) throw new Error("broken on purpose"); res.writeHead(200, { "content-type": TYPES[extname(path)] || "text/plain" }).end(await readFile(join("dist", path))); } catch { res.writeHead(404).end("not found"); }
}).listen(0);
await new Promise((r) => server.on("listening", r));
const site = `http://127.0.0.1:${server.address().port}/`;

async function webdriver(name, driver, browser, port) {
  const p = spawn(driver, [`--port=${port}`], { stdio: "ignore" });
  const call = async (method, path, body) => { const r = await (await fetch(`http://127.0.0.1:${port}${path}`, { method, body: body && JSON.stringify(body), headers: { "content-type": "application/json" } })).json(); if (r.value?.error) throw new Error(`${r.value.error}: ${r.value.message}`); return r.value; };
  for (let i = 0; i < 40; i++) { if (await fetch(`http://127.0.0.1:${port}/status`).catch(() => null)) break; await sleep(250); }
  const options = name === "firefox" ? { "moz:firefoxOptions": { binary: browser, args: ["-headless"] } } : { "webkitgtk:browserOptions": { binary: browser, args: ["--automation"] } };
  const s = await call("POST", "/session", { capabilities: { alwaysMatch: options } }), at = `/session/${s.sessionId}`;
  await call("POST", `${at}/timeouts`, { script: 20000, pageLoad: 60000 });
  return { version: `${s.capabilities.browserName} ${s.capabilities.browserVersion}`, goto: (url) => call("POST", `${at}/url`, { url }),
    eval: (code) => call("POST", `${at}/execute/async`, { script: `const done = arguments[arguments.length - 1]; ${/^(\(|new |!)/.test(code) || !code.includes(";") ? `Promise.resolve(${code}).then(done, (e) => done("ERROR " + e));` : `${code}; done(null);`}`, args: [] }),
    close: async () => { await call("DELETE", at).catch(() => {}); p.kill(); } };
}
async function devtools(path, port) {
  process.env.CHROME_PATH = path;
  const b = await launch(port), p = await b.page();
  return { version: (await (await fetch(`http://127.0.0.1:${port}/json/version`)).json()).Browser, goto: (u) => p.goto(u, 100), eval: p.eval, close: async () => { await p.close(); await b.close(); } };
}

let failed = 0, port = 9500 + (process.pid % 50) * 10;
for (const arg of process.argv.slice(2)) {
  const [name, where] = arg.split("="), [a, b] = where.split(","), w = b ? await webdriver(name, a, b, port++) : await devtools(a, port++), done = [];
  const ok = (test, what) => { done.push(what); if (test === true) console.log(`PASS ${name}: ${what}`); else { failed++; console.log(`FAIL ${name}: ${what} (${test})`); } };
  const ready = () => w.eval("new Promise((r) => { const t = setInterval(() => { if (document.querySelector('#site-search').dataset.ready) { clearInterval(t); r(true); } }, 50); setTimeout(() => r(false), 10000); })");
  const type = (q) => w.eval(`(() => { const q = document.querySelector('#q'); q.value = ${JSON.stringify(q)}; q.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  const hits = () => w.eval("document.querySelectorAll('#hits .hit').length");
  for (const [lang, q, want] of [["", "owl", "projects/3d-character-creation/"], ["zh/", "会议纪要", "skills/#skill-meeting-intelligence"]]) {
    await w.goto(`${site}${lang}search/`); await ready(); await w.eval("localStorage.clear()"); await w.goto(`${site}${lang}search/?again=1`); ok(await ready(), `${lang || "en"} index loads`);
    await type(q); ok(await w.eval(`[...document.querySelectorAll('#hits h2 a')].slice(0, 3).some((a) => a.href.endsWith('${want}'))`), `${lang || "en"} finds the page`);
    await type("<img src=x onerror=document.title='bad'>"); ok(await w.eval("!document.querySelector('#hits img') && document.title !== 'bad'"), `${lang || "en"} markup in a question stays text`);
    for (const odd of ["%%%", "\\\\", "((", "😀", "a".repeat(5000)]) await type(odd);
    await type("zzzzqq"); ok(await w.eval("!document.querySelector('#none').hidden && document.querySelectorAll('#hits .hit').length === 0"), `${lang || "en"} says when nothing matches`);
  }
  await w.goto(`${site}skills/`); await w.eval("document.querySelector('#skill-qmd .save').click()");
  await w.goto(`${site}projects/`); await w.eval("document.querySelector('.project .save').click()");
  await w.goto(`${site}zh/search/?in=saved`); await ready(); ok(await hits() === 2, "items saved on two pages are both listed after a new page load, in the other language");
  await w.eval("document.querySelector('#hits .save').click()"); await w.goto(`${site}projects/`); ok(await w.eval("document.querySelector('.project .save').getAttribute('aria-pressed') === 'false'"), "removing it on the search page removes it on its own page");
  await w.goto(`${site}skills/`); ok(await w.eval("document.querySelector('#skill-qmd .save').getAttribute('aria-pressed') === 'true'"), "the other item is still saved");
  await w.eval("document.querySelector('#skill-qmd .save').click(); document.querySelector('#skill-qmd .save').click()"); ok(await w.eval("JSON.parse(localStorage.getItem('hub-saved')).length === 1"), "saving again does not list it twice");
  await w.eval("localStorage.setItem('hub-saved', '{broken')"); await w.goto(`${site}zh/search/?in=saved`); await ready(); ok(await hits() === 0 && await w.eval("!document.querySelector('#none').hidden"), "damaged saved data reads as an empty list");
  await w.eval("localStorage.setItem('hub-saved', JSON.stringify([5, null, 'projects/gone/', 'skills/#skill-qmd']))"); await w.goto(`${site}zh/search/?in=saved`); await ready(); ok(await hits() === 1, "unknown saved entries are skipped");
  await w.eval("Storage.prototype.setItem = () => { throw new Error('blocked'); }; Storage.prototype.getItem = () => { throw new Error('blocked'); }"); await w.eval("document.querySelector('#hits .save').click()");
  ok(await w.eval("document.querySelector('#hits .save').title.includes('不允许保存')"), "blocked storage is said, and nothing breaks");
  ok(await w.eval("(() => { const n = document.querySelector('.notice'), r = n && n.getBoundingClientRect(); return !!n && n.textContent.includes('不允许保存') && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; })()"), "the message is also on the screen, not only in the button title");
  broken = true; await w.goto(`${site}zh/search/?q=owl`); await sleep(500); ok(await w.eval("document.querySelector('#none').textContent.includes('没有加载成功')"), "a missing index is said"); broken = false;
  await w.goto(`${site}zh/projects/carbon-intelligence/`); ok(await w.eval("!!document.querySelector('h1') && !!document.querySelector('.keep .save')"), "a project page opens and has its star");
  console.log(`${name} (${w.version}): ${done.length} checks`); await w.close();
}
server.close(); console.log(failed ? `${failed} failure(s)` : "All engines passed."); process.exit(failed ? 1 : 0);
