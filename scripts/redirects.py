"""Pages that send old addresses to the merged site.

The site used to live at wxl0304.github.io/ai-skills-hub/. It now lives at the root, wxl0304.github.io. This
writes one small page for every old address, which forwards to the same page at the root (keeping any #anchor).
The ai-skills-hub repository publishes these pages; the root site itself is built by the wxl0304.github.io repository.

Usage: python scripts/redirects.py [--site dist] [--out redirects]
"""
import argparse
import re
from html import escape
from pathlib import Path

from common import MERGED, REPO, load, utf8_stdout

PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Moved | XLWave Labs</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="{url}">
<meta http-equiv="refresh" content="0; url={url}">
<script>location.replace({js} + location.search + location.hash)</script>
</head>
<body>
<p>This page has moved to <a href="{url}">{url}</a>.</p>
</body>
</html>
"""


def moved(url, folder=""):
    """A page that always forwards to one place, whatever #anchor the old link had."""
    text = PAGE.format(url=escape(url), js='"' + url.replace('"', "") + '"').replace(" + location.search + location.hash", "")
    if folder:
        text = text.replace('lang="en"', 'lang="zh-CN"').replace("<title>Moved |", "<title>页面已移动 |").replace("This page has moved to", "本页已移到").replace("</a>.", "</a>。")
    return text


def build(site, out):
    site, out = Path(site), Path(out)
    base = load(REPO / "dashboard" / "site.config.json")["base_url"]
    paths = re.findall(r"<loc>" + re.escape(base) + r"/(.*?)</loc>", (site / "sitemap.xml").read_text(encoding="utf-8"))
    for path in paths:
        url = f"{base}/{path}"
        target = out / path / "index.html" if not path.endswith(".html") else out / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(PAGE.format(url=escape(url), js='"' + url.replace('"', "") + '"'), encoding="utf-8", newline="\n")
    for old, (page, section) in MERGED.items():
        for folder in ("", "zh/"):
            target = out / folder / "projects" / old / "index.html"
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(moved(f"{base}/{folder}projects/{page}/#{section}", folder), encoding="utf-8", newline="\n")
    (out / "404.html").write_text(PAGE.format(url=base + "/", js=f'"{base}/"'), encoding="utf-8", newline="\n")
    return len(paths)


def main(argv=None):
    utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--site", default=REPO / "dist")
    ap.add_argument("--out", default=REPO / "redirects")
    args = ap.parse_args(argv)
    print(f"{build(args.site, args.out)} forwarding pages written to {args.out}")


if __name__ == "__main__":
    main()
