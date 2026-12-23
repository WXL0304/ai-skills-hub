"""Check the public data files against the schema and the project's honesty rules.

Usage: python scripts/validate_inventory.py [data_folder]
"""
import sys
from pathlib import Path

import scorecards
from common import (ASSET_TYPES, DATA, GRADES, PUBLIC_FIELDS, REPO, SOURCES, TEST_STATUSES, WEIGHTS,
                    grade, load, utf8_stdout)

ROADMAP = ["Next", "Planned", "On hold", "MVP complete"]
PROJECT_STATUSES = ["Released", "Working prototype", "MVP complete", "In development", "Planned", "Archived"]
REQUIRED = ["id", "name", "asset_type", "description", "category", "tags", "source", "author", "scope",
            "command", "use_cases", "input", "output", "dependencies", "version", "license", "quality",
            "test_status", "last_updated", "documentation", "source_url"]


def validate(folder):
    folder, errors, seen, projects = Path(folder), [], set(), []
    categories = {c["id"] for c in load(DATA / "categories.json")["categories"]}
    for name in ("skills.public.json", "workflows.public.json"):
        doc = load(folder / name)
        if doc is None:
            errors.append(f"{name}: missing")
            continue
        if folder.resolve() == DATA.resolve() and doc["preview"]:
            errors.append(f"{name}: preview data must not be in the repository")
        for a in doc["assets"]:
            who = a.get("id", "?")
            errors += [f"{who}: missing {f}" for f in REQUIRED if f not in a]
            errors += [f"{who}: field {f} is not public" for f in a if f not in PUBLIC_FIELDS]
            if any(f not in a for f in REQUIRED):
                continue
            if who in seen:
                errors.append(f"{who}: duplicate id")
            seen.add(who)
            for field, allowed in (("asset_type", ASSET_TYPES), ("source", SOURCES),
                                   ("test_status", TEST_STATUSES), ("category", categories)):
                if a[field] not in allowed:
                    errors.append(f"{who}: {field} {a[field]!r} is not allowed")
            if (a["asset_type"] == "Workflow") != (name == "workflows.public.json"):
                errors.append(f"{who}: is in the wrong file")
            q = a["quality"]
            if q["grade"] not in GRADES or q["grade"] != grade(q["score"]):
                errors.append(f"{who}: grade does not match score")
            if q["score"] is not None and q["score"] != sum(q["dimensions"][k] for k in WEIGHTS):
                errors.append(f"{who}: score does not match its dimensions")
            if a["test_status"] != "Untested" and not a.get("test_note"):
                errors.append(f"{who}: {a['test_status']} needs a test note")
            errors += [f"{who}: {k} needs a Chinese version" for k in ("description", "input", "output", "test_note")
                       if a.get(k) not in (None, "", "Unknown") and not a.get(k + "_zh")]
            if a["source_url"] != "Unknown" and not a["source_url"].startswith("https://"):
                errors.append(f"{who}: source_url must be https")
            if a.get("project"):
                projects.append(who)
                errors += validate_project(who, a["project"])
    site = load(folder / "site.json", {})
    planned = [r["name"] for r in site.get("roadmap", []) if r["status"] == "Planned"]
    errors += [f"scorecards.json: {e}" for e in scorecards.problems(load(DATA / "scorecards.json"), load(scorecards.HISTORY, []), projects, planned)]
    return errors + validate_site(site, seen)


def validate_project(who, p):
    """A public project page needs a true status, a problem, results, limits and described pictures."""
    errors = [f"{who}: project needs {k}" for k in ("problem", "solution", "results", "limitations", "impact", "headline", "workflow", "layers", "media") if not p.get(k)]
    if p.get("status") not in PROJECT_STATUSES:
        errors.append(f"{who}: project status {p.get('status')!r} is not allowed")
    for m in p.get("media", []):
        if not (REPO / "dashboard" / "assets" / "media" / m["src"]).is_file():
            errors.append(f"{who}: picture {m['src']} is missing")
        if not m.get("alt"):
            errors.append(f"{who}: picture {m['src']} needs a description")
    return errors + validate_story(who, p)


def validate_story(who, p):
    """A long case study is written in both languages, its pictures exist and its links use https."""
    errors, seen = [], set()
    if p.get("shop") and not p["shop"].startswith("https://"):
        errors.append(f"{who}: shop must be https")
    for s in p.get("story", []):
        where = f"{who}: story section {s['id']}"
        if s["id"] in seen:
            errors.append(f"{where} is used twice")
        seen.add(s["id"])
        for b in [s, *s["blocks"], *(i for b in s["blocks"] if b["type"] == "picker" for i in b["items"])]:
            for k in ("title", "text", "alt", "caption", "label", "head", "rows", "items"):
                if k in b and not (k == "items" and b["type"] in ("links", "picker")) and (not b.get(k + "_zh") or (isinstance(b[k], list) and len(b[k]) != len(b[k + "_zh"]))):
                    errors.append(f"{where}: {k} has no matching Chinese text")
            for src in filter(None, (b.get("src"), b.get("src_zh"))):
                for name in {src, src.replace(".mp4", ".webp")}:
                    if not (REPO / "dashboard" / "assets" / "media" / name).is_file():
                        errors.append(f"{where}: picture {name} is missing")
            if b.get("src") and not b.get("alt"):
                errors.append(f"{where}: {b['src']} needs a description")
            for url in [b["url"]] if b.get("url") else [i[0] for i in b["items"]] if b.get("type") == "links" else []:
                if not url.startswith("https://"):
                    errors.append(f"{where}: {url} must be https")
    return errors


def links(value):
    if isinstance(value, dict):
        for k, v in value.items():
            if k in ("url", "demo", "repo") and v:
                yield v
            else:
                yield from links(v)
    elif isinstance(value, list):
        for v in value:
            yield from links(v)


def validate_site(site, known):
    errors = [f"site.json: {u} must be https" for u in links(site) if not u.startswith("https://")]
    for c in site.get("capabilities", []):
        errors += [f"site.json: {c['name']} points to {i}, which is not public"
                   for i in c["projects"] + c["skills"] if i not in known]
    errors += [f"site.json: milestone {m['name']} points to {m['project']}, which is not public" for m in site.get("milestones", []) if m["project"] not in known]
    errors += [f"site.json: roadmap item {r['name']} has status {r['status']!r}"
               for r in site.get("roadmap", []) if r["status"] not in ROADMAP]
    return errors


def main(argv=None):
    utf8_stdout()
    argv = sys.argv[1:] if argv is None else argv
    errors = validate(argv[0] if argv else DATA)
    for e in errors:
        print("ERROR", e)
    print("Inventory valid." if not errors else f"{len(errors)} error(s).")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
