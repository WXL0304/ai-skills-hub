"""Assemble the static site: dashboard/ plus the public data files.

The build writes the main content into the HTML, so search engines and readers without JavaScript see it,
and adds a content fingerprint to every asset address, so a browser never mixes two releases.

Usage: python scripts/generate_dashboard.py [--data FOLDER] [--out FOLDER]
"""
import argparse
import re
import shutil
from html import escape
from pathlib import Path

from classify_skills import stats
from common import DATA, REPO, dumps, load, sha, utf8_stdout

ASSETS = ["styles.css", "theme.js", "app.js", "icon.svg"]


def changelog(text):
    out = []
    for part in re.split(r"(?m)^## ", text)[1:]:
        head, _, body = part.partition("\n")
        m = re.match(r"(\S+) \((\d{4}-\d{2}-\d{2})\)", head)
        if m:
            out.append({"version": m.group(1), "date": m.group(2), "changes": re.findall(r"(?m)^- (.+)$", body)})
    return out


def tag(name, text, cls=""):
    return f"<{name}{f' class={chr(34)}{cls}{chr(34)}' if cls else ''}>{escape(str(text))}</{name}>"


def prerender(skills, workflows, site, log):
    """Plain first-paint content; app.js replaces it with the interactive version."""
    s = stats(skills + workflows)
    tiles = {"Total skills": s["total_skills"], "Custom skills": s["custom_skills"], "Verified skills": s["verified_skills"],
             "Active workflows": s["active_workflows"]}
    def item(name, title, *texts, cls="card"):
        return f'<{name} class="{cls}">' + tag("h3", title) + "".join(tag("p", t) for t in texts if t) + f"</{name}>"
    cases = [w for w in workflows if w.get("project")]
    return {
        "tiles": "".join(f"<div>{tag('dt', k)}{tag('dd', v)}</div>" for k, v in tiles.items()),
        "project-list": "".join(item("article", w["name"], w["description"], w["project"]["problem"], w["project"]["solution"],
                                     *w["project"]["results"], cls="project") for w in cases),
        "capability-list": "".join(item("article", c["name"], c["summary"]) for c in site.get("capabilities", [])),
        "cards": "".join(item("li", a["name"], a["description"], f"{a['source']}. {a['test_status']}.") for a in skills),
        "knowledge-list": "".join(f'<li class="card"><h3><a href="{escape(k["url"])}">{escape(k["name"])}</a></h3>{tag("p", k["summary"])}</li>'
                                  for k in site.get("knowledge", [])),
        "roadmap-list": "".join(item("li", r["name"], r["status"], r["summary"]) for r in site.get("roadmap", [])),
        "changelog-list": "".join(item("li", f"{c['version']} ({c['date']})", *c["changes"]) for c in log),
    }


def build(data, out):
    data, out = Path(data), Path(out)
    if out.exists():
        if any(out.iterdir()) and not (out / "index.html").exists():
            raise SystemExit(f"{out} is not a previous build; choose an empty folder.")
        shutil.rmtree(out)
    (out / "data").mkdir(parents=True)
    log = changelog((REPO / "CHANGELOG.md").read_text(encoding="utf-8"))
    skills, workflows = load(data / "skills.public.json"), load(data / "workflows.public.json")
    public = {"skills.public.json": skills, "workflows.public.json": workflows, "history.json": load(data / "history.json"),
              "categories.json": load(DATA / "categories.json"), "site.json": load(data / "site.json", {}),
              "evaluations.json": load(DATA / "evaluations.json", {"results": []}), "changelog.json": log}
    for name, value in public.items():
        (out / "data" / name).write_text(dumps(value), encoding="utf-8", newline="\n")
    for f in (REPO / "dashboard").iterdir():
        shutil.copyfile(f, out / f.name)
    version = sha("".join(sha(f.read_bytes()) for f in sorted(out.rglob("*")) if f.is_file()))[:10]
    page = (out / "index.html").read_text(encoding="utf-8")
    for name in ASSETS:
        page, n = re.subn(rf'(["=]){re.escape(name)}"', rf'\g<1>{name}?v={version}"', page)
        if n != 1:
            raise SystemExit(f"index.html should use {name} once, found {n}")
    page = page.replace('<html lang="en">', f'<html lang="en" data-version="{version}">')
    for name, content in prerender(skills["assets"], workflows["assets"], public["site.json"], log).items():
        page, n = re.subn(rf'(<(\w+) id="{name}"[^>]*>)(</\2>)', lambda m: m.group(1) + content + m.group(3), page)
        if n != 1:
            raise SystemExit(f"index.html has no empty element with id {name}")
    (out / "index.html").write_text(page, encoding="utf-8", newline="\n")
    return out


def main(argv=None):
    utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", default=DATA)
    ap.add_argument("--out", default=REPO / "dist")
    args = ap.parse_args(argv)
    print("Site written to", build(args.data, args.out))


if __name__ == "__main__":
    main()
