"""Static checks on the built site: links, anchors, titles, descriptions, headings, picture text and page weight.

Usage: python scripts/site_check.py [folder]      default: dist/
"""
import posixpath
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

import scorecards
from common import DATA, REPO, load, utf8_stdout

MAX_HTML, MAX_IMAGE = 200_000, 150_000   # bytes


class Reader(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.links, self.headings, self.problems, self.meta = [], [], [], [], {}
        self.title, self.canonical, self.in_title = "", "", False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.append(a["id"])
        for k in ("href", "src", "poster"):
            if a.get(k):
                self.links.append(a[k])
        if re.fullmatch(r"h[1-6]", tag):
            self.headings.append(int(tag[1]))
        if tag == "img" and "alt" not in a:
            self.problems.append("picture without alt")
        if tag == "img" and not (a.get("width") and a.get("height")):
            self.problems.append("picture without a size")
        if tag == "meta":
            self.meta[a.get("name") or a.get("property")] = a.get("content", "")
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a["href"]
        self.in_title = tag == "title"

    def handle_data(self, data):
        if self.in_title:
            self.title += data

    def handle_endtag(self, tag):
        self.in_title = False


def check(folder):
    folder, problems, pages = Path(folder), [], {}
    base = load(REPO / "dashboard" / "site.config.json")["base_url"]
    for f in sorted(folder.rglob("index.html")):
        r = Reader()
        text = f.read_text(encoding="utf-8")
        if 'http-equiv="refresh"' in text:   # an old address that forwards
            continue
        r.feed(text)
        pages[f.relative_to(folder).as_posix()] = r
    seen = {}
    for name, r in pages.items():
        add = lambda text: problems.append(f"{name}: {text}")
        for p in r.problems:
            add(p)
        if not r.title or r.title in seen:
            add(f"title is empty or repeated: {r.title!r}")
        seen[r.title] = name
        if not 10 <= len(r.meta.get("description", "")) <= 170:
            add("description should have 10 to 170 characters")
        if r.headings.count(1) != 1:
            add(f"{r.headings.count(1)} main headings")
        if any(b - a > 1 for a, b in zip(r.headings, r.headings[1:])):
            add("a heading level is skipped")
        if len(set(r.ids)) != len(r.ids):
            add("an id is used twice")
        if r.canonical != f"{base}/{name.removesuffix('index.html')}":
            add(f"wrong canonical address {r.canonical}")
        image = r.meta.get("og:image", "").removeprefix(base + "/")
        if not (folder / image).is_file():
            add("share image is missing")
        if (folder / name).stat().st_size > MAX_HTML:
            add("page is larger than 200 KB")
        for link in r.links:
            if re.match(r"(https?:|data:|mailto:)", link):
                continue
            path, _, anchor = link.partition("#")
            path = path.partition("?")[0]
            target = posixpath.normpath(posixpath.join(posixpath.dirname(name), path)) if path else name
            if path.endswith("/") or target == ".":
                target = posixpath.normpath(posixpath.join(target, "index.html"))
            if not (folder / target).is_file():
                add(f"broken link {link}")
            elif anchor and target in pages and anchor not in pages[target].ids:
                add(f"missing anchor {link}")
    for f in folder.rglob("*"):
        if f.suffix in (".webp", ".png", ".jpg") and f.stat().st_size > MAX_IMAGE:
            problems.append(f"{f.relative_to(folder).as_posix()}: larger than 150 KB")
    return problems


def main(argv=None):
    utf8_stdout()
    argv = sys.argv[1:] if argv is None else argv
    folder = Path(argv[0] if argv else REPO / "dist")
    problems = check(folder) + scorecards.page_problems(folder, load(DATA / "scorecards.json"))
    for p in problems:
        print("PROBLEM", p)
    print(f"Site check: {len(problems)} problem(s).")
    return int(bool(problems))


if __name__ == "__main__":
    sys.exit(main())
