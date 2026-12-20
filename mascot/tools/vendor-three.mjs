// Rebuild mascot/vendor/three.js: only the parts of three.js that XL-01 uses, minified, as one ES module.
// The site stays free of npm at run time; this script is run by hand when the three.js version changes.
//   mkdir /tmp/v && cd /tmp/v && npm i three@0.187.0 esbuild@0.28.2
//   node <repo>/mascot/tools/vendor-three.mjs        (run from that folder, so it finds three and esbuild)
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), mascot = join(here, "..");
const require = createRequire(join(process.cwd(), "x.js"));
const esbuild = require("esbuild"), version = JSON.parse(readFileSync(join(process.cwd(), "node_modules/three/package.json"), "utf8")).version;
const names = new Set();
const scan = (dir) => { for (const f of readdirSync(dir)) if (f.endsWith(".js") && f !== "three.js") {
  const s = readFileSync(join(dir, f), "utf8");
  for (const m of s.matchAll(/THREE\.([A-Z][A-Za-z0-9]+)/g)) names.add(m[1]);
  for (const m of s.matchAll(/import\s*\{([^}]+)\}\s*from\s*["']\.\/three\.js["']/g)) m[1].split(",").map((x) => x.trim()).filter(Boolean).forEach((x) => names.add(x));
} };
for (const d of ["src", "lab", "vendor"]) scan(join(mascot, d));
const entry = `export { ${[...names].sort().join(", ")} } from "three";\n`;
const out = await esbuild.build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: "js" }, bundle: true, minify: true, format: "esm", write: false, legalComments: "eof", target: "es2020" });
const banner = `/* three.js r${version.split(".")[1]} (${version}), MIT licence, see THREE-LICENSE.txt. Subset for XL-01: ${[...names].sort().join(" ")} */\n`;
writeFileSync(join(mascot, "vendor", "three.js"), banner + out.outputFiles[0].text);
console.log(`vendor/three.js: three ${version}, ${names.size} exports, ${out.outputFiles[0].text.length} bytes`);
