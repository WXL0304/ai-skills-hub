"""The index behind the search page: every page as one document, cut at its headings (standard library only).

The method follows qmd (https://github.com/tobi/qmd, MIT, by Tobi Lutke): documents cut at their headings, keyword ranking
with extra weight for titles, a widened query, and reciprocal rank fusion of the lists. None of its code is used, and no AI
model runs. The ranking itself is in dashboard/assets/search.js. Output: data/search.en.json and data/search.zh.json.
"""
import re
from html.parser import HTMLParser

import site_pages as sp
import xl01_guide

SKIP = {"script", "style", "svg", "button", "video", "select", "nav", "form"}
VOID = {"img", "br", "hr", "input", "source", "meta", "link", "wbr", "use", "rect"}
BLOCK = {"p", "li", "div", "td", "th", "dt", "dd", "h1", "h2", "h3", "h4", "section", "figure", "figcaption", "summary", "tr", "span"}
# Ideas in words.txt that name a kind of question, not a subject: widening a search with them would match everything.
ASKING = {"when", "how", "why", "who", "where", "count", "make", "use", "result", "like", "guess", "unknown", "good", "team", "you", "work-ok", "stop"}


class Sections(HTMLParser):
    """Text of a page body, cut at each h2. A section is [anchor, heading, text]."""

    def __init__(self):
        super().__init__()
        self.out, self.stack, self.off, self.head = [["", "", []]], [], 0, False

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            return
        a = dict(attrs)
        hidden = tag in SKIP or "sr" in (a.get("class") or "").split() or a.get("aria-hidden") == "true"
        self.stack.append((tag, a.get("id"), hidden))
        self.off += hidden
        if tag == "h2" and not self.off:
            anchor = a.get("id") or next((i for t, i, _ in reversed(self.stack[:-1]) if t == "section" and i), "")
            self.out.append([anchor, "", []])
            self.head = True
        if tag in BLOCK:
            self.out[-1][2].append(" ")

    def handle_endtag(self, tag):
        while self.stack:
            t, _, hidden = self.stack.pop()
            self.off -= hidden
            if t == tag:
                break
        if tag == "h2":
            self.head = False
        if tag in BLOCK:
            self.out[-1][2].append(" ")

    def handle_data(self, data):
        if self.off:
            return
        if self.head:
            self.out[-1][1] += data
        else:
            self.out[-1][2].append(data)


def tidy(text):
    return re.sub(r"\s+", " ", text).strip()


def sections(html):
    r = Sections()
    r.feed(html)
    r.close()
    out = [[a, tidy(h), tidy("".join(t))] for a, h, t in r.out]
    return [s for s in out if s[1] or s[2]]


def index(d, lang):
    zh = lang == "zh"
    title = lambda page: page[1][int(zh)].split(" | ")[0]
    docs = []
    for page in sp.page_list(d):
        path = page[0]
        kind = "project" if path.startswith("projects/") and path != "projects/" else "research" if path.startswith("carbon/") else "page" if path and path != "search/" else ""
        if kind:
            p = sp.Page(lang, path, "", "")
            docs.append({"u": path, "k": kind, "t": title(page), "d": page[2][int(zh)], "s": sections(page[3](p, d))})
    p = sp.Page(lang, "", "", "")
    for n in d["site"].get("knowledge", []):   # notes kept elsewhere; those on this site are pages above
        if not n["url"].startswith(sp.SITE):
            docs.append({"u": n["url"], "k": "research", "t": p.raw(n, "name"), "d": p.raw(n, "summary"), "s": []})
    for a in d["skills"]:
        rows = [", ".join(a["tags"] + a["use_cases"])] + [p.raw(a, k) for k in ("input", "output", "test_note") if p.raw(a, k) != "Unknown"]
        other = a["description"] if zh else a.get("description_zh", "")   # found in either language, shown in this one
        docs.append({"u": f"skills/#{a['id']}", "k": "skill", "t": a["name"], "d": p.raw(a, "description"), "s": [["", "", ". ".join(x for x in rows if x)]], "x": other})
    words = []
    for line in xl01_guide._lines("words.txt"):
        name, _, both = line.partition(": ")
        if name not in ASKING:
            words.append([w.replace("-", " ") for side in both.split(" | ") for w in side.split()])
    subjects = []
    for line in xl01_guide._lines("subjects.txt"):
        name, _, both = line.partition(": ")
        url = name.partition(" -> ")[2]
        if url.startswith("projects/") and url != "projects/":
            subjects.append([url, [w.replace("-", " ") for side in both.split(" | ") for w in side.split()]])
    return {"docs": docs, "words": words, "subjects": subjects}
