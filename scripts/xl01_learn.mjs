// XL-01 learns its answers here, once, so that a visitor's phone does not have to.   node scripts/xl01_learn.mjs [site folder]
// Run it after a change in content/answers/ or dashboard/assets/answers.js: build the site, run this, build the site again.
// Without it nothing breaks: the build leaves an outdated table out, and the browser then learns by itself, which takes longer.
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = fileURLToPath(new URL("..", import.meta.url)), site = process.argv[2] || join(repo, "dist"), only = process.argv[3];
const { createAnswerer } = await import(pathToFileURL(join(site, "assets", "answers.js")).href);
const guide = JSON.parse(readFileSync(join(site, "data", "guide.json"), "utf8"));
for (const lang of only ? [only] : ["zh", "en"]) {
  const answers = JSON.parse(readFileSync(join(site, "data", `examples.${lang}.json`), "utf8"));
  const { weights, ...rest } = createAnswerer({ ...guide[lang], answers }, lang).pack();
  const file = gzipSync(Buffer.concat([Buffer.from(JSON.stringify({ key: answers.key, ...rest }) + "\n"), new Uint8Array(weights.buffer)]), { level: 9 });
  writeFileSync(join(repo, "content", "answers", `table.${lang}.bin`), file);
  console.log(`${lang}: ${answers.facts.length} facts, ${rest.words.length} words, ${Math.round(file.length / 1024)} KB`);
}
