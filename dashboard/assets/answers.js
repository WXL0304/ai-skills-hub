// XL-01's answers, without an AI model. Every fact in content/answers.txt comes with examples of how people ask for it.
// A question is broken into ideas ("how much", "price" and "cost" are one idea) and compared with those examples; rare
// ideas count more than common ones. If the best fact is not close enough, or the question holds something no fact
// explains, the answer is "I don't know", never a near miss. Runs in the browser and in Node; nothing is sent anywhere.
const STOP = {
  en: new Set("a an the this that these those it its is are was were be been am do does did done can could would will shall should may might must have has had having i me my we us our he she they them their there here what which of in on at for from with by as or and but if so just then than any some all each every one ones get got give want need know please about into out up over really actually exactly right now yet still ever also too very more most tell show thing anything something let lets im ive id whats thats theres to s t re ve ll d m not no".split(" ")),
  zh: /请问|一下|时候|可以|能不能|可不可以|是不是|有没有|什么样|什么|这个|那个|这些|那些|哪个|哪些|你们|我们|他们|现在|还是|或者|如果|就是|知道|告诉|想要|需要|一个|到底|具体|有点|一点|目前|其实|真正|的|了|吗|呢|吧|啊|呀|是|在|有|和|跟|与|对|把|被|给|让|会|能|要|想|我|它|这|那|就|都|也|还|很|太|到|从|去|来|个|些|么|啥|嘛|哦|哈|请|看|过|没|不|得|着|为|时|后|里|上|下|中|用|呗|哇|么/g,
};
// These name a subject only faintly: "you" may be the robot, the lab or its owner
const FAINT = new Set(["you", "yourself", "guide", "lab", "page", "library", "design", "layout", "figure", "draft", "你", "你身上", "页面", "这里", "项目", "草稿", "助手", "评论", "comment", "comments"]);
const SPLIT = { en: /[,;?!.]+\s+|[?!;]+|\s+and\s+(?:also\s+)?(?=(?:what|who|how|where|when|which|why|is|are|do|does|did|can|will|has|have)\b)|\s+and\s+/i, zh: /[，,；;？?！!。]+|以及|还有(?!没)|并且|另外/ };
const BOTH = { en: /\band\b|\bor\b|&/i, zh: /和|跟|与|、|还有/ };
const ASKS = { en: /^(?:and |but |so |ok |also )*(?:what|who|how|where|when|which|why|is|are|do|does|did|can|could|will|has|have|any)\b/i, zh: /吗|呢|什么|啥|多少|几|怎么|怎样|如何|谁|哪|多[大长久快]|为什么|是不是|有没有|能不能|准不准/ };
// Signs that a question leans on the one before: "how much is it?", "and the other one?"
const LEANS = { en: /\b(?:it|its|they|them|their|that|those|these|this|one|ones|he|his|him|there)\b(?! (?:site|website|page|lab)\b)|^(?:and|but|so|also|then)\b/i, zh: /它|他(?!人)|她|其中|里面|呢[？?]?$|^(?:那|这)(?!个?(?:网站|网页|页面|实验室|机器人|里))|该/ };
// What to tell about a subject when the question itself is not understood; for the others it is subject.what
const MAIN = { owner: "owner.who", site: "site.what", score: "score.how", weekly: "weekly.issues" };
export const TUNE = { rounds: { zh: 11, en: 20 }, rate: 2.5, off: .15, ctx: 80, here: 4, next: 100, min: .06, odd: .25, near: .45, solo: .88, half: .22, pair: .45, prev: 60, pw: .5, loose: 3, looser: 1, clear: .35, long: .35, gt: 1, gk: 1, nil: .3, wi: 3, we: 1, drop: .4, dt: .2, once: { zh: 5, en: 2 }, lone: 1, tiny: 1e-3, step: .4 };

const stem = (w) => { if (w.length < 4 || /\d/.test(w)) return w; let s = w.replace(/'s$/, ""); s = s.replace(/(sses)$/, "ss").replace(/ies$/, "y").replace(/([^s])s$/, "$1"); s = s.replace(/(ing|ed|ly|er|est)$/, (m) => (s.length - m.length >= 3 ? "" : m)); return s.replace(/(.)\1$/, "$1").replace(/e$/, ""); };

export function createAnswerer(guide, lang, { page = "", table = null } = {}) {
  const A = guide.answers, zh = lang === "zh", W = { ...TUNE, rounds: TUNE.rounds[lang] ?? TUNE.rounds, once: TUNE.once[lang] ?? TUNE.once };
  // ---------- words to ideas
  const idea = new Map(), subject = new Map(); let longest = 1;
  const put = (map, k, v) => { const key = zh ? k : k.replace(/-/g, " "); map.has(key) ? map.get(key).push(v) : map.set(key, [v]); longest = Math.max(longest, zh ? key.length : key.split(" ").length); };
  for (const [c, list] of Object.entries(A.words)) for (const w of list) { put(idea, w, c); if (!zh && !/[- ]/.test(w)) { const s = stem(w); if (s !== w && !idea.has(s)) put(idea, s, c); } }
  for (const [t, d] of Object.entries(A.topics)) for (const w of d.words) put(subject, w, t);

  // The raw spelling too, so that typos and new words still count for something
  function letters(text) {
    const t = text.toLowerCase(), o = [];
    if (zh) { const s = t.replace(/[^\p{L}\p{N}]/gu, ""); for (let i = 0; i < s.length; i++) { o.push("u" + s[i]); if (i) o.push("g" + s.slice(i - 1, i + 1)); } return o; }
    const w = t.match(/[a-z0-9]+/g) || [];
    w.forEach((x, i) => { o.push("g" + x); if (i) o.push("b" + w[i - 1] + "_" + x); if (x.length > 3) for (let k = 0, y = ` ${x} `; k < y.length - 3; k++) o.push("t" + y.slice(k, k + 4)); });
    return o;
  }

  function read(text) {
    const ideas = [], named = new Set(), add = (hit, key) => { for (const c of idea.get(key) || []) ideas.push("=" + c); for (const t of subject.get(key) || []) { if (!FAINT.has(key)) named.add(t); ideas.push("#" + t); } return hit; };
    let s = text.toLowerCase().replace(/[’‘]/g, "'");
    if (zh) {
      let rest = "", i = 0; const flush = () => { const r = rest.replace(STOP.zh, " "); for (const run of r.split(/[^\p{L}\p{N}]+/u)) { if (!run) continue; if (/^[a-z0-9.]+$/.test(run)) ideas.push(run); else if (run.length === 1) ideas.push(run); else for (let k = 0; k < run.length - 1; k++) ideas.push(run.slice(k, k + 2)); } rest = ""; };
      while (i < s.length) {
        let n = Math.min(longest, s.length - i), hit = 0;
        for (; n > 0; n--) { const w = s.slice(i, i + n); if ((idea.has(w) || subject.has(w)) && !(/^[a-z0-9]/.test(w) && /[a-z0-9]/.test(s[i - 1] || " ")) && !(/[a-z0-9]$/.test(w) && /[a-z0-9]/.test(s[i + n] || " "))) { hit = n; break; } }
        if (hit) { flush(); add(1, s.slice(i, i + hit)); i += hit; } else rest += s[i++];
      }
      flush();
    } else {
      const words = s.replace(/\bxl[- ]?01\b/g, "xl01").match(/[a-z0-9'.]*[a-z0-9]/g) || [];
      for (let i = 0; i < words.length;) {
        let hit = 0;
        for (let n = Math.min(longest, words.length - i); n > 0; n--) { const w = words.slice(i, i + n).join(" "); if (idea.has(w) || subject.has(w)) { hit = n; add(1, w); break; } }
        if (!hit) { const w = words[i].replace(/'s$/, ""), t = stem(w); if (idea.has(w) || subject.has(w)) add(1, w); else if (!STOP.en.has(w) && !STOP.en.has(w.replace(/'/g, ""))) { if (idea.has(t) || subject.has(t)) add(1, t); else ideas.push(t); } hit = 1; }
        i += hit;
      }
    }
    return { ideas: new Set(ideas), named };
  }

  // ---------- the facts
  const facts = A.facts;
  const K = facts.length, KIN = { owner: "site", owl: "host", hub: "skills", comment: "post", weekly: "post" }, kin = (t) => KIN[t] || t;
  const ids = new Map(), seen = [];
  function features(q, text, grow) {
    const m = new Map(), put = (x, n) => { let i = ids.get(x); if (i === undefined) { if (!grow) return; ids.set(x, i = ids.size); seen.push(0); } m.set(i, (m.get(i) || 0) + n); };
    for (const x of q.ideas) put("=" + x, W.wi); for (const x of letters(text)) put(x, W.we);
    return m;
  }
  const scale = (m) => { const i = [...m.keys()], v = i.map((x) => (1 + Math.log(m.get(x))) * rare[x]), s = Math.hypot(...v) || 1; return [i, v.map((x) => x / s)]; };
  const rows = table ? [] : facts.flatMap((f, k) => [...f.ask, ...(f.text ? [f.text] : [])].flatMap((t) => {
    const q = read(t), sets = [q]; if (!q.named.size && f.topic !== "none" && f.topic !== "talk") sets.push({ ideas: new Set([...q.ideas, "#" + f.topic]) }); // the same question asked while already on that subject
    return sets.map((x) => { const m = features(x, t, true); for (const i of m.keys()) seen[i]++; return [m, k]; });
  }));
  // Short questions people ask once a subject is on the table ("does it need the internet?"): learned only together with that subject
  if (!table) facts.forEach((f, k) => (f.then || []).forEach((t) => { const q = read(t), own = f.topic !== "none" && f.topic !== "talk", m = features(own ? { ideas: new Set([...q.ideas, "#" + f.topic]) } : q, t, true); for (const i of m.keys()) seen[i]++; rows.push([m, k]); }));
  // What only one example holds says nothing about other questions: leave it out
  const thin = new Map(); for (const [x, i] of ids) if (seen[i] > W.once) thin.set(i, thin.size); else ids.delete(x);
  for (const [x, i] of ids) ids.set(x, thin.get(i));
  for (const row of rows) row[0] = new Map([...row[0]].filter(([i]) => thin.has(i)).map(([i, n]) => [thin.get(i), n]));
  { const s = []; for (const [i, j] of thin) s[j] = seen[i]; seen.length = 0; for (const n of s) seen.push(n); }
  if (table) table.words.forEach((x, i) => ids.set(x, i));
  const rare = table ? table.rare : seen.map((n) => Math.log((1 + rows.length) / (1 + n)) + 1), X = rows.map(([m]) => scale(m));
  // Facts share what they have in common: the subject ("book") and the kind of question ("limits"), so that a way of asking
  // learned on one project also helps on the others
  const names = facts.map((f) => ["#" + f.topic, "." + (f.id.split(".")[1] || f.id)]), many = new Map(); for (const x of names.flat()) many.set(x, (many.get(x) || 0) + 1);
  const groups = [...many].filter(([, n]) => n > W.lone).map(([x]) => x), C = K + groups.length + 1, group = (x) => K + (groups.indexOf(x) + 1 || groups.length + 1) - 1; // the last column stays empty
  const about1 = Int32Array.from(names, ([t]) => group(t)), kind1 = Int32Array.from(names, ([, x]) => group(x));
  const weights = new Float32Array(table ? 0 : ids.size * C), start = new Float32Array(C);
  const odds = (r) => { let top = -1e9, sum = 0; for (const x of r) if (x > top) top = x; for (let k = 0; k < K; k++) { const d = r[k] - top; sum += r[k] = d < -14 ? 0 : Math.exp(d); } for (let k = 0; k < K; k++) r[k] /= sum; return r; };
  // The table that was worked out before (see pack below): one small number for each word and fact
  const recall = ([at, v]) => { const r = Float32Array.from(table.start); at.forEach((i, j) => { const o = i * K, y = v[j] * table.step; for (let k = 0; k < K; k++) r[k] += table.weights[o + k] * y; }); return odds(r); };
  function guess([at, v]) {
    if (table) return recall([at, v]);
    const s = Float32Array.from(start);
    let j = 0; // four at a time: the same sums, in half the time
    for (; j + 3 < at.length; j += 4) { const a = weights.subarray(at[j] * C, at[j] * C + C), b = weights.subarray(at[j + 1] * C, at[j + 1] * C + C), c = weights.subarray(at[j + 2] * C, at[j + 2] * C + C), d = weights.subarray(at[j + 3] * C, at[j + 3] * C + C), p = v[j], q = v[j + 1], r = v[j + 2], t = v[j + 3]; for (let k = 0; k < C; k++) s[k] += a[k] * p + b[k] * q + c[k] * r + d[k] * t; }
    for (; j < at.length; j++) { const o = at[j] * C, y = v[j]; for (let k = 0; k < C; k++) s[k] += weights[o + k] * y; }
    const r = new Float32Array(K); for (let k = 0; k < K; k++) { r[k] = s[k] + W.gt * s[about1[k]] + W.gk * s[kind1[k]]; }
    return odds(r);
  }
  // Learn from the examples which words point to which fact: a plain table of word weights, under a second of arithmetic
  // A generator, so that a page can do it in small slices without a pause (see xl01.js)
  const topics = new Set([...ids].filter(([x]) => x.startsWith("=#")).map(([, i]) => i));
  const busy = new Int32Array(C), pull = new Float32Array(C);
  function* study() { let dice = 7, n = 0; const order = rows.map((_, i) => i);
    for (let e = 0; e < W.rounds; e++) {
    for (let i = order.length - 1; i > 0; i--) { dice = (dice * 16807) % 2147483647; const j = dice % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    for (const a of order) { let [at, v] = X[a]; if (W.drop) { const keep = at.map((i) => (dice = (dice * 16807) % 2147483647) / 2147483647 > (topics.has(i) ? W.dt : W.drop)); at = at.filter((_, j) => keep[j]); v = v.filter((_, j) => keep[j]).map((x) => x / Math.sqrt(1 - W.drop)); } const p = guess([at, v]); p[rows[a][1]] -= 1; const all = new Float32Array(C); all.set(p); for (let k = 0; k < K; k++) { all[about1[k]] += W.gt * p[k]; all[kind1[k]] += W.gk * p[k]; } all[C - 1] = 0;
      let m = 0; const step = W.rate * (1 - e / W.rounds); for (let k = 0; k < C; k++) { const g = all[k] * step; if (g < W.tiny && g > -W.tiny) continue; busy[m] = k; pull[m++] = g; start[k] -= g * .05; }
      for (let j = 0; j < at.length; j++) { const o = at[j] * C, y = v[j]; for (let x = 0; x < m; x++) weights[o + busy[x]] -= pull[x] * y; }  if (++n % 50 === 0) yield; }
  }
  }
  const lesson = study(); let ready = !!table;
  const learn = () => (ready ||= lesson.next().done);
  // What was learned, small enough to send: made once by scripts/xl01_learn.mjs, so that a phone does not have to learn it again
  function pack() {
    while (!learn());
    const F = ids.size, out = new Int8Array(F * K), all = (w, o, k) => w[o + k] + W.gt * w[o + about1[k]] + W.gk * w[o + kind1[k]];
    for (let i = 0; i < F; i++) { const r = Float32Array.from({ length: K }, (_, k) => all(weights, i * C, k)), mid = Float32Array.from(r).sort()[K >> 1]; for (let k = 0; k < K; k++) out[i * K + k] = Math.max(-127, Math.min(127, Math.round((r[k] - mid) / W.step))); }
    return { words: [...ids.keys()], rare: rare.map((x) => +x.toFixed(3)), step: W.step, start: Array.from({ length: K }, (_, k) => +all(start, 0, k).toFixed(3)), weights: out };
  }
  let last = null, lastId = null, lastText = null; const used = [];
  const here = Object.entries(A.topics).find(([, t]) => t.url?.startsWith("projects/") && page.endsWith(t.url))?.[0];

  // A fact whose name extends another's belongs to it: skills.kdpscore to skills.kdp
  const parent = new Map(facts.flatMap((f) => { const p = facts.filter((x) => x !== f && x.topic === "skills" && f.id.startsWith(x.id) && x.id.length > 8).sort((x, y) => y.id.length - x.id.length)[0]; return p ? [[f.id, p.id]] : []; })), longer = new Set(parent.keys()), roots = new Set(parent.values());

  // How likely each fact is. A subject named in the question counts; without one, the subject of the talk so far does.
  function rank(q, context, text) {
    while (!learn());
    const about = q.named.size ? null : context || here, fv = scale(features(about ? { ideas: new Set([...q.ideas, "#" + about]) } : q, text)), p = guess(fv), named = new Set([...q.named].map(kin)); if (named.size > 1) named.delete("site"); const root = context && (parent.get(lastId) || (roots.has(lastId) ? lastId : null)); let sum = 0;
    // A follow-up may leave out what it is about: read it together with the question before
    const joint = W.prev && context && lastText && !named.size && text !== lastText ? (() => { const m = features(q, text); for (const [i, x] of features(read(lastText), lastText)) m.set(i, (m.get(i) || 0) + x * W.pw); return guess(scale(m)); })() : null;
    const lean = LEANS[lang].test(text.trim()), near = lean ? W.ctx : W.loose, with_ = lean ? W.prev : W.looser;
    const same = !named.size || (lean && named.size === 1 && named.has(kin(context))); // "this skill" is still the skill just named
    const r = facts.map((f, k) => { let s = p[k]; const t = kin(f.topic), own = f.topic !== "none" && f.topic !== "talk";
      if (f.topic === "none" && [...q.named].some((x) => x !== "site" && x !== "owner")) s *= W.nil; if (own && named.size) s *= named.has(t) ? 1 : W.off; else if (own && context) s *= f.topic === context ? near : t === kin(context) ? Math.sqrt(near) : 1; else if (own && here === f.topic) s *= W.here;
      if (root && same && f.id !== lastId && !f.id.startsWith(root) && longer.has(f.id)) s *= .02; // the score of another skill
      if (context && lastId && same && f.id !== lastId && f.id.startsWith(lastId)) s *= lean ? W.next : W.loose; // skills.kdp, then skills.kdpscore
      if (joint) s += with_ * joint[k] * (f.topic === context ? 1 : .2);
      sum += s; return { f, s }; });
    for (const x of r) x.s /= sum;
    return r.sort((a, b) => b.s - a.s);
  }
  const known = (q, text) => { let a = 0, b = 0; for (const x of q.ideas) { const w = /^[=#]/.test(x) ? 1 : zh ? .5 : 1; b += w; if (/^[=#]/.test(x) || ids.has("=" + x)) a += w; } return b ? a / b : 0; };
  function find(text, context, min = W.min) {
    const q = read(text); if (!q.ideas.size && !letters(text).length) return null;
    const r = rank(q, context, text), [a, b] = r; let none = 0; for (const x of r) if (x.f.topic === "none") none += x.s;
    if (none > a.s && a.f.topic !== "none") { const n = r.find((x) => x.f.topic === "none"); return { ...n, s: none, sure: n.s }; }
    if (a.s < min + (1 - known(q, text)) * W.odd || (context && q.ideas.size && !known(q, text))) return null; // on a subject already, a word nobody knows is not a question about it
    // Too close to call between two facts on the same subject: say both rather than guess
    const also = b.s > a.s * (text.trim().split(SPLIT[lang]).filter(Boolean).length > 1 || BOTH[lang].test(text) ? W.near : W.solo) && kin(b.f.topic) === kin(a.f.topic) && !["none", "talk"].includes(a.f.topic) && !b.f.id.startsWith("start.") && !a.f.id.startsWith("start.") && (b.s > a.s * W.long || (a.f.text + b.f.text).length < (zh ? 160 : 380)) ? b.f : null; // a long answer stays alone, unless the second is nearly as likely
    return { ...a, also };
  }

  // One wording: of all the ways to say it, one that was not used lately
  function word(text) {
    const parts = text.split(/(\{[^{}]*\|[^{}]*\})/), blocks = parts.filter((p) => p.startsWith("{") && p.includes("|")).map((p) => p.slice(1, -1).split("|"));
    let all = [[]]; for (const b of blocks) all = all.flatMap((x) => b.map((w) => [...x, w]));
    const ways = all.map((c) => { let i = 0; return parts.map((p) => (p.startsWith("{") && p.includes("|") ? c[i++] : p)).join(""); });
    const pick = ways.map((w) => [used.lastIndexOf(w), w]).sort((a, b) => a[0] - b[0])[0][1];
    used.push(pick); if (used.length > 60) used.shift();
    return pick;
  }

  // Two answers about the same thing: the second one says "it"
  // together they stay short: the first two sentences of each
  const brief = (t) => { let n = 0, out = ""; for (const x of t.split(zh ? /(?<=[。！？])/ : /(?<=[.!?]) (?=[A-Z"{])/)) { if (n === 2) break; out += (out && !zh ? " " : "") + x; if (x.length > (zh ? 5 : 12)) n++; } return out; };
  let said = null;
  // "Yes" and "no" fit a yes-or-no question only; asked how, why or how much, the answer starts with what follows
  const open_ = zh ? /什么|怎么|怎样|如何|为何|为啥|多少|多久|多大|多长|哪|几|谁|咋/ : /\b(what|how|why|which|where|who|whose|when)\b/i, shut = zh ? /^(可以|可以的|能|会|有|有的|是|是的|对|都可以|不会|不能|没有|还没有|不是)[，。](?=.{8})/ : /^(Yes|No|Not yet)[,.:] (?=.{20})/;
  const plain = (x) => { const y = x.replace(shut, ""); return y === x || zh ? y : y[0].toUpperCase() + y.slice(1); };
  const say = (found, same, q = "") => { let t = found.map((x) => word(x.text)); if (open_.test(q) && !(t[1] && q.split(SPLIT[lang]).length > 1)) t = t.map(plain); if (t[1]) t = t.map(brief); if (t[1]) for (const [name, it] of zh ? [["这本书", "它"], ["会议助手", "它"]] : [["The book ", "It "]]) if (t[0].startsWith(name) && t[1].startsWith(name)) t[1] = it + t[1].slice(name.length);
    const all = t.join(zh ? "" : " "), again = all === said; said = all; // asked twice with only one way to say it
    return again ? (zh ? (same ? "刚才聊到过，再说一次也没关系。" : "就像刚才说的，") : (same ? "We touched on this a moment ago, and I'm happy to say it again. " : "As I said just now: ")) + all : all; };

  function ask(question) {
    while (!learn());
    const s = question.trim(), whole = read(s), parts = s.split(SPLIT[lang]).filter((p) => p && read(p).ideas.size);
    // Two questions in one sentence: both parts must be understood, and the sentence must not be one known question
    const one = find(s, last); let found = one ? [one.f, one.also].filter(Boolean) : [];
    if (parts.length > 1 && parts.length < 5) {
      const two = []; let topic = [...whole.named].at(-1) || last;
      for (const p of parts) { const r = [...read(p).ideas].some((x) => x[0] !== "#") && find(p, topic, W.half); if (r && !["none", "talk"].includes(r.f.topic) && !two.some((x) => x.f === r.f)) { two.push(r); topic = r.f.topic; } }
      const each = parts.every((p) => ASKS[lang].test(p.trim()));
      if (two.length > 1 && (each || one?.f.topic !== "none") && !(one && !parts.every((p) => ASKS[lang].test(p.trim())) && one.s > W.pair && Math.min(two[0].s, two[1].s) < one.s)) found = two.slice(0, 2).map((r) => r.f);
      else if (!found.length && two.length) found = [two[0].f];
    }
    // "The pass line of the book and of the 3D characters": the same question about two subjects
    const pair = s.split(BOTH[lang]).map((p) => new Set([...read(p).named].map(kin).filter((t) => t !== "site" && t !== "score")));
    if (pair.length === 2 && found.length === 1 && !/\.compare$/.test(found[0].id) && found[0].topic !== "none" && found[0].topic !== "talk") {
      const [a] = pair[0], [b] = pair[1], act = (id) => id.split(".")[1];
      if (a && b && a !== b) { const mine = kin(found[0].topic) === a ? 0 : 1, exact = (i, x) => [...read(s.split(BOTH[lang])[i]).named].includes(x.topic), same = (i) => { const all = facts.filter((x) => kin(x.topic) === [a, b][i] && act(x.id) === act(found[0].id)); return all.find((x) => exact(i, x)) || all[0]; };
        const first = same(mine), more = same(1 - mine); if (more) found = mine ? [more, first] : [first, more]; }
    }
    // Only a subject, such as "robot": tell what it is
    const word1 = subject.get(s.toLowerCase().replace(/[\s?？!！.。,，]+$/, "")), about = word1 && word1.map((t) => facts.find((x) => x.id === (MAIN[t] || t + ".what"))).find(Boolean); if (about) found = [about];
    const f = found[0];
    // The question was not answered, but it named a subject: the next "it" is about that
    const subjectNow = [...whole.named].reverse().find((t) => A.topics[t].url); if (subjectNow && !(f && f.topic !== "none")) { last = subjectNow; lastId = null; lastText = s; }
    if (f?.topic === "talk") return { kind: "talk", ids: [f.id], text: word(f.text), links: [] };
    if (f && f.topic !== "none") {
      const same = s === lastText; last = found.at(-1).topic; lastId = found[0].id; lastText = s;
      const links = found.flatMap((x) => (x.links?.length ? x.links : [{ label: "", url: A.topics[x.topic].url }]));
      return { kind: "answer", ids: found.map((x) => x.id), text: say(found, same, s), links: links.map((l) => ({ label: l.label || guide.titles[l.url] || l.url, url: l.url })).filter((l, i, all) => all.findIndex((x) => x.url === l.url) === i) };
    }
    // Sure of what is asked: say plainly that the site does not publish it, and where to look instead
    const clear = f?.text && one?.f === f && (one.sure ?? one.s) > W.clear;
    // Not sure, but the subject is named: say so, and tell what the subject is about instead
    const id = [...whole.named].reverse().find((t) => A.topics[t].url), main = !clear && id && facts.find((x) => x.id === (MAIN[id] || id + ".what"));
    if (id && !clear) return { kind: "unknown", ids: f ? [f.id] : [], text: guide.unknown_detail + (main ? (zh ? "" : " ") + brief(word(main.text)) : ""), links: [{ label: guide.titles[A.topics[id].url] || A.topics[id].url, url: A.topics[id].url }] };
    return { kind: "unknown", ids: f ? [f.id] : [], text: clear ? word(f.text) : guide.unknown, links: clear && f.links?.length ? f.links.map((l) => ({ label: l.label || guide.titles[l.url] || l.url, url: l.url })) : guide.fallback };
  }
  return { ask, learn, pack, facts, forget() { last = lastId = lastText = null; used.length = 0; said = null; } };
}

// The table made by scripts/xl01_learn.mjs: gzip of one line of JSON and then the numbers
export async function unpack(file) {
  const all = new Uint8Array(await new Response(new Blob([file]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()), end = all.indexOf(10);
  return { ...JSON.parse(new TextDecoder().decode(all.subarray(0, end))), weights: new Int8Array(all.buffer, end + 1) };
}
