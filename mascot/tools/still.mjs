// The pictures the site shows before the 3D robot has loaded, or where it cannot run: the closed box and the standing
// robot, drawn by the same stage (camera, light, size) as the live one, so nothing changes when the robot takes over.
// Run it again whenever the look, the box or the camera changes:  node mascot/tools/still.mjs
import http from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { join, extname, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "../../tests/browser/browser.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), out = join(root, "..", "dashboard", "assets", "media");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css" };
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
  let body; try { body = await readFile(join(root, p)); } catch { res.writeHead(404).end(); return; }
  res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream" }).end(body);
}).listen(0);
await new Promise((r) => server.on("listening", r));
const browser = await launch(9562);
try {
  const p = await browser.page({ width: 900, height: 700 });
  await p.goto(`http://127.0.0.1:${server.address().port}/lab/?manual`, 1500);
  for (const [name, cube] of [["box", true], ["standing", false]]) {
    const url = await p.eval(`(async () => {
      const { mount } = await import("/site/stage.js"), c = document.createElement("canvas");
      c.style.cssText = "position:fixed;left:0;top:0;width:504px;height:564px"; document.body.append(c);      // three times the size on the page
      const get = c.getContext.bind(c); c.getContext = (t, o) => get(t, { ...o, preserveDrawingBuffer: true });
      const m = mount(c, { cube: ${cube}, reduced: true, seed: 1 }); m.pause(true); m.advance(0.1); const u = c.toDataURL("image/webp", 0.86); m.destroy(); c.remove(); return u; })()`);
    const data = Buffer.from(url.split(",")[1], "base64");
    await writeFile(join(out, `xl01-${name}.webp`), data); console.log(`xl01-${name}.webp`, data.length, "bytes");
  }
} finally { await browser.close(); server.close(); }
