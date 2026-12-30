"""Assemble the static site: pages from site_pages.py, files from dashboard/, plus the public data files.

The build adds a content fingerprint to every asset address, so a browser never mixes two releases.

Usage: python scripts/generate_dashboard.py [--data FOLDER] [--out FOLDER]
"""
import argparse
import json
import re
import shutil
from pathlib import Path

import redirects
import site_pages
import site_search
import xl01_guide
from classify_skills import stats
from common import DATA, MERGED, REPO, dumps, load, sha, utf8_stdout


def changelog(text):
    out = []
    for part in re.split(r"(?m)^## ", text)[1:]:
        head, _, body = part.partition("\n")
        m = re.match(r"(\S+) \((\d{4}-\d{2}-\d{2})\)", head)
        if m:
            out.append({"version": m.group(1), "date": m.group(2), "changes": re.findall(r"(?m)^- (.+)$", body)})
    return out


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="\n")


# XL-01, the robot guide: its run-time files from mascot/ (no build step, plain ES modules), in a folder named by
# their content, so a page never loads half of one release and half of another.
ROBOT = ["src/" + n for n in ("behavior.js", "clips.js", "expressions.js", "face.js", "flexarm.js", "motion.js", "patched.js", "palette.js", "pet.js", "pose.js", "rig.js", "transform.js")] \
    + ["vendor/three.js", "vendor/rounded-box.js", "vendor/THREE-LICENSE.txt", "site/stage.js"]


def copy_robot(assets):
    src = REPO / "mascot"
    tag = sha("".join(sha((src / f).read_bytes()) for f in ROBOT))[:10]
    for f in ROBOT:
        (assets / f"xl01-{tag}" / f).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src / f, assets / f"xl01-{tag}" / f)
    return f"xl01-{tag}/site/stage.js"


def build(data, out):
    data, out = Path(data), Path(out)
    if out.exists():
        if any(out.iterdir()) and not (out / "index.html").exists():
            raise SystemExit(f"{out} is not a previous build; choose an empty folder.")
        shutil.rmtree(out)
    config = load(REPO / "dashboard" / "site.config.json")
    skills, workflows = load(data / "skills.public.json"), load(data / "workflows.public.json")
    public = {"skills.public.json": skills, "workflows.public.json": workflows, "history.json": load(data / "history.json"),
              "categories.json": load(DATA / "categories.json"), "site.json": load(data / "site.json", {}),
              "evaluations.json": load(DATA / "evaluations.json", {"results": []}), "releases.json": load(DATA / "releases.json", []),
              "scorecards.json": load(DATA / "scorecards.json"), "scorecard_history.json": load(DATA / "scorecard_history.json", []),
              "changelog.json": changelog((REPO / "CHANGELOG.md").read_text(encoding="utf-8"))}
    for name, value in public.items():
        write(out / "data" / name, dumps(value))
    shutil.copytree(REPO / "dashboard" / "assets", out / "assets")
    shutil.copytree(REPO / "dashboard" / "demos", out / "demos")
    robot = copy_robot(out / "assets")
    version = sha("".join(sha(f.read_bytes()) for f in sorted((out / "assets").rglob("*")) if f.is_file()))[:10]
    releases, site = public["releases.json"], public["site.json"]
    order = site.get("featured", [])
    cases = sorted((w for w in workflows["assets"] if w.get("project") and site_pages.slug(w) not in MERGED), key=lambda w: order.index(w["id"]) if w["id"] in order else len(order))
    d = {"skills": skills["assets"], "workflows": workflows["assets"], "cases": cases, "site": site, "releases": releases, "comments": config.get("comments"), "counting": bool(config["analytics_endpoint"]),
         "merged": [w for w in workflows["assets"] if site_pages.slug(w) in MERGED], "scorecards": public["scorecards.json"], "scorehistory": public["scorecard_history.json"], "evaluations": public["evaluations.json"]["results"], "lab": load(REPO / "content" / "lab.json"), "summaries": load(REPO / "content" / "summaries.json"), "covers": load(REPO / "content" / "covers.json", {}), "changelog": public["changelog.json"], "categories": public["categories.json"]["categories"],
         "preview": skills["preview"] or workflows["preview"], "stats": stats(skills["assets"] + workflows["assets"]),
         "updated": max([skills["updated"], workflows["updated"]] + [r["date"] for r in releases])}
    d["xl01"] = {"stage": robot, "agent": config.get("agent_endpoint", "")}
    write(out / "data" / "guide.json", dumps(xl01_guide.guide(d)))
    for lang in ("en", "zh"):   # what XL-01 knows; loaded only when a visitor opens its panel
        xl01_guide.write_answers(d, lang, out / "data", write, dumps)
        write(out / "data" / f"search.{lang}.json", json.dumps(site_search.index(d, lang), ensure_ascii=False, separators=(",", ":")) + "\n")
    pages = site_pages.page_list(d)
    for page in pages:
        for lang, folder in (("en", out), ("zh", out / "zh")):
            write(folder / page[0] / "index.html", site_pages.render(d, page, lang, config["base_url"], version, config["analytics_endpoint"]))
    for old, (page, section) in MERGED.items():
        for folder in ("", "zh/"):
            write(out / folder / "projects" / old / "index.html", redirects.moved(f"{config['base_url']}/{folder}projects/{page}/#{section}", folder))
    write(out / "sitemap.xml", site_pages.sitemap(config["base_url"], [p[0] for p in pages], d["updated"], ["demos/explainer.html"]))
    shutil.copyfile(REPO / "dashboard" / "404.html", out / "404.html")
    write(out / "robots.txt", f"User-agent: *\nAllow: /\nSitemap: {config['base_url']}/sitemap.xml\n")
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
