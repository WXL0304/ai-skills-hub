// Does XL-01 still find the right fact for the questions of the past exams?   node tests/answers/measure.mjs [site folder] [--show] [--talk]
// --talk asks an unrelated question first, as in a real talk: a new question must not be read as part of the last one.
// Each line of exam-N.txt: number|zh or en|single, follow, two, none or talk|question asked before|question|fact id, or two ids joined by +
// These questions are practice now: they were used to improve the answers. A new score needs new questions (docs/visitor-answers.md).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const site = process.argv.slice(2).find((a) => !a.startsWith("--")) || "dist", here = fileURLToPath(new URL(".", import.meta.url));
const { createAnswerer, unpack } = await import(pathToFileURL(join(site, "assets", "answers.js")).href);
const guide = JSON.parse(readFileSync(join(site, "data", "guide.json"), "utf8")), robot = {};
for (const lang of ["zh", "en"]) { // as a visitor's browser does: with the table if there is a fresh one, otherwise by learning from the examples
  const load = (name) => JSON.parse(readFileSync(join(site, "data", name), "utf8")), short = load(`answers.${lang}.json`);
  robot[lang] = createAnswerer({ ...guide[lang], answers: short.table ? short : load(`examples.${lang}.json`) }, lang, { table: short.table ? await unpack(readFileSync(join(site, "data", short.table))) : null });
}

let right = 0, total = 0, invented = 0;
for (const file of readdirSync(here).filter((f) => /^exam-\d+\.txt$/.test(f)).sort()) {
  let ok = 0, n = 0, other = { zh: "", en: "" };
  for (const line of readFileSync(join(here, file), "utf8").trim().split("\n")) {
    const [no, lang, type, before, question, want] = line.split("|"), r = robot[lang];
    r.forget(); if (process.argv.includes("--talk") && other[lang]) r.ask(other[lang]); if (type === "follow") r.ask(before); else if (n % 7 === 0) other[lang] = question;
    const a = r.ask(question), good = type === "none" ? a.kind === "unknown" : type === "talk" ? a.kind === "talk" : a.kind === "answer" && want.split("+").every((id) => a.ids.includes(id));
    n++; if (good) ok++; else if (process.argv.includes("--show")) console.log(`  ${file} ${no} ${question} | expected ${want || type}, got ${a.kind} ${a.ids}`);
    if (type === "none" && a.kind === "answer") invented++;
  }
  console.log(`${file}: ${ok} of ${n}`); right += ok; total += n;
}
console.log(`all: ${right} of ${total} right, ${invented} made up`);
