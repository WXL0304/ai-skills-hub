// Makes the project covers' pictures from panels.html, and the 1200 x 630 share pictures from the built site's own cover text.
// Usage: node scripts/covers/render.mjs    (needs Chrome and Python with Pillow; CHROME_PATH if it is not in the usual place)
// Writes dashboard/assets/media/cover-<project>-<en|zh>.webp and dashboard/assets/og/<project>.png
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "../../tests/browser/browser.mjs";

const here = (p) => fileURLToPath(new URL(p, import.meta.url)), assets = here("../../dashboard/assets/");
const covers = JSON.parse(readFileSync(here("../../content/covers.json")));
const projects = JSON.parse(readFileSync(here("../../data/workflows.public.json"))).assets;
const chrome = await launch(9341);
const photo = async (page, clip, format, quality) => Buffer.from((await page.send("Page.captureScreenshot", { format, quality, clip: { ...clip, scale: 1 }, captureBeyondViewport: true })).data, "base64");

for (const lang of ["en", "zh"]) {
  const page = await chrome.page({ width: 720, height: 720 });
  await page.goto(`${pathToFileURL(here("panels.html"))}?lang=${lang}`);
  await page.eval("Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]).then(() => 1)");
  for (const { id, y } of await page.eval("[...document.querySelectorAll('section')].map((s) => ({ id: s.id, y: s.getBoundingClientRect().top }))"))
    writeFileSync(`${assets}media/cover-${id}-${lang}.webp`, await photo(page, { x: 0, y, width: 720, height: 720 }, "webp", 82));
  await page.close();
}

const page = await chrome.page({ width: 1200, height: 630 });
await page.goto(String(pathToFileURL(here("share.html"))));
for (const [id, c] of Object.entries(covers)) {
  const w = projects.find((x) => x.id === id), name = id.slice(3);
  await page.eval(`show(${JSON.stringify({ kind: c.kind, name: w.name, text: w.description, proof: w.project.headline, picture: `../../dashboard/assets/media/cover-${name}-en.webp` })})`);
  writeFileSync(`${assets}og/${name}.png`, await photo(page, { x: 0, y: 0, width: 1200, height: 630 }, "png"));
}
await chrome.close();
// 256 colours keep every share picture under the site's limit of 150 KB
execFileSync("python3", ["-c", "import sys\nfrom PIL import Image\nfor f in sys.argv[1:]: Image.open(f).convert('RGB').quantize(256, method=0).save(f, optimize=True)",
  ...Object.keys(covers).map((id) => `${assets}og/${id.slice(3)}.png`)]);
