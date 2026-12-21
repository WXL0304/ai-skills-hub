// Plan the flex-arm tube routes for the book clip and write them to tools/book-tube.json (read by genbook.py).
//   python3 mascot/tools/genbook.py && node mascot/tools/route-book.mjs && python3 mascot/tools/genbook.py
import http from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "../../tests/browser/browser.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  let body; try { body = await readFile(join(root, p)); } catch { res.writeHead(404).end(); return; }
  res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" }).end(body);
}).listen(0);
await new Promise((r) => server.on("listening", r));
const browser = await launch(9561);
try {
  const p = await browser.page({ width: 900, height: 600 });
  await p.goto(`http://127.0.0.1:${server.address().port}/lab/?manual`, 1500);
  // --repair: keep the plan, add samples where a tube still touches something (run genbook.py first)
  const file = join(root, "tools", "book-tube.json");
  let out;
  if (process.argv.includes("--repair")) {
    out = JSON.parse(await readFile(file, "utf8"));
    const add = await p.eval(`(() => { __lab.resetPet(1); return __lab.repairClip("book"); })()`);
    for (const s of ["L", "R"]) { out[s] = [...out[s].filter((r) => !add[s].some((a) => Math.abs(a[0] - r[0]) < 0.05)), ...add[s]].sort((a, b) => a[0] - b[0]); }
    console.log("repaired", add.L.length + add.R.length, "frames");
  } else out = await p.eval(`(() => { __lab.resetPet(1); return __lab.routeClip("book", 0.1); })()`);
  await writeFile(file, JSON.stringify(out));
  const worst = (a) => Math.max(...a.map((r) => r[4]));
  console.log("routed", out.L.length, "samples; worst cost L", worst(out.L), "R", worst(out.R), p.errors);
} finally { await browser.close(); server.close(); }
