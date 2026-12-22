"""One entry point for everyday maintenance (used by the /skills-hub skill).

  python scripts/hub.py scan       read-only scan, then list what changed
  python scripts/hub.py update     scan, classify, and compare the private inventory with data/ (data/ is not written)
  python scripts/hub.py sync       copy the public wording on GitHub into the private files, after a backup
  python scripts/hub.py add        copy approved private records into data/ on a branch: --ids a,b
  python scripts/hub.py audit      validate data, check for secrets and private terms, run the tests
  python scripts/hub.py test       run every skill's tests and record the results
  python scripts/hub.py portfolio  score the registered repositories and list unregistered projects
  python scripts/hub.py cases      write a case study page for each approved project
  python scripts/hub.py releases   record the published GitHub releases for the activity page
  python scripts/hub.py traffic    save private GitHub traffic numbers and write the report
  python scripts/hub.py preview    build the private preview (every candidate) and serve it locally
  python scripts/hub.py report     write the private inventory report
  python scripts/hub.py approve    show what is waiting; add --ids a,b or --all to approve it
  python scripts/hub.py propose    check this branch and show the changes; add --confirm to push it for a pull request
  python scripts/hub.py release    show the next release; add --confirm to tag and publish it
"""
import argparse
import collections
import datetime as dt
import functools
import http.server
import shutil
import subprocess
import sys
import unittest

import classify_skills
import generate_dashboard
import portfolio
import releases
import run_evaluations
import scan_skills
import scorecards
import security_check
import site_check
import traffic
import validate_inventory
from common import DATA, REPO, load, private_dir, save_if_changed, sha, utf8_stdout

PUBLISHED = ["README.md", "LICENSE", "CHANGELOG.md", ".gitignore", "config.example.json", "data", "skills",
             "docs", "content", "SECURITY.md", "scripts", "dashboard", "tests", ".github"]


def git(*args, check=True):
    r = subprocess.run(["git", "-C", str(REPO), *args], capture_output=True, text=True, encoding="utf-8")
    if check and r.returncode:
        sys.exit(f"git {args[0]} failed: {r.stderr.strip()}")
    return r.stdout.strip()


def update():
    scan_skills.main()
    return classify_skills.main([])


def audit():
    print("- data");     bad = validate_inventory.main([])
    print("- security"); bad |= security_check.main([])
    print("- skills");   bad |= run_evaluations.main(["--check"])
    print("- tests")
    suite = unittest.defaultTestLoader.discover(str(REPO / "tests"))
    bad |= not unittest.TextTestRunner(verbosity=1).run(suite).wasSuccessful()
    print("- site");     bad |= site_check.main([generate_dashboard.build(DATA, REPO / "dist")])
    print("Audit passed." if not bad else "Audit FAILED.")
    return int(bad)


def build_preview():
    private = private_dir()
    classify_skills.main(["--preview"])
    if validate_inventory.main([private / "preview-data"]) or security_check.main([private / "preview-data"]):
        sys.exit("The preview data has problems; fix them before showing it.")
    folder = generate_dashboard.build(private / "preview-data", private / "preview-site")
    site_check.main([folder])
    return folder


def serve(folder, port):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(folder))
    print(f"Preview: http://127.0.0.1:{port}  (Ctrl+C to stop)")
    http.server.ThreadingHTTPServer(("127.0.0.1", port), handler).serve_forever()


def pending(records, approvals):
    _, waiting = classify_skills.export(records, approvals, preview=False)
    return waiting + classify_skills.export_site(load(private_dir() / "site.json"), approvals, False)[1]


def approve(ids, everything):
    private = private_dir()
    records = {r["id"]: r for r in load(private / "inventory.json", [])}
    approvals = load(private / "approvals.json", {})
    waiting = pending(records.values(), approvals)
    chosen = waiting if everything else [i for i in ids if i in waiting]
    for i in set(ids) - set(waiting):
        print("not waiting for approval:", i)
    for i in chosen:
        approvals[i] = sha(load(private / "site.json") if i == classify_skills.SITE_ID else classify_skills.public_record(records[i]))
    save_if_changed(private / "approvals.json", dict(sorted(approvals.items())))
    print(f"Approved {len(chosen)}; still waiting: {len(waiting) - len(chosen)}")
    for i in waiting:
        if i not in chosen:
            print("  waiting:", i)


def report():
    private = private_dir()
    records = load(private / "inventory.json", [])
    raw = load(private / "inventory.raw.json", {"limits": []})
    active = [r for r in records if r["status"] == "active"]
    lines = ["# Skill inventory report (private)", "",
             f"Active assets: {len(active)}. Archived: {len(records) - len(active)}.", "",
             "## By type and source", "", "| Type | Source | Count |", "|---|---|---:|"]
    for (t, s), n in sorted(collections.Counter((r["asset_type"], r["source"]) for r in active).items()):
        lines.append(f"| {t} | {s} | {n} |")
    lines += ["", "## Assets", "", "| ID | Name | Category | Test status | Grade | Visibility |", "|---|---|---|---|---|---|"]
    for r in active:
        lines.append(f"| {r['id']} | {r['name']} | {r['category']} | {r['test_status']} | "
                     f"{r['quality']['grade']} | {r['visibility']} |")
    lines += ["", "## Duplicates and overlaps", ""]
    lines += [f"- {d['kind']}: {d['a']} / {d['b']}" for d in load(private / "duplicates.json", [])] or ["- none"]
    lines += ["", "## Access limits", ""] + ([f"- {x}" for x in raw["limits"]] or ["- none"])
    out = private / "reports" / "inventory-report.md"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    print("Report written to", out)


def cases():
    """One Markdown page per approved project, so the case studies can be read on GitHub as well."""
    folder = REPO / "docs" / "projects"
    folder.mkdir(parents=True, exist_ok=True)
    wanted, cards = {}, load(DATA / "scorecards.json")
    for w in load(DATA / "workflows.public.json")["assets"]:
        p = w.get("project")
        if not p:
            continue
        out = [f"# {w['name']}", "", w["description"], ""]
        for title, key in (("Business problem", "problem"), ("Solution", "solution"), ("Architecture", "architecture"), ("Workflow", "workflow"),
                           ("Test results", "results"), ("Business impact", "impact"), ("Limitations", "limitations"), ("Future improvements", "future")):
            if p.get(key):
                out += [f"## {title}", "", *([f"- {x}" for x in p[key]] if isinstance(p[key], list) else [p[key]]), ""]
        out += ["## Technology", "", ", ".join(w["dependencies"]), "", "## Test status", "", f"{w['test_status']}. {w.get('test_note', '')}", ""]
        for label, key in (("Repository", "repo"), ("Demo", "demo")):
            if p.get(key):
                out += [f"{label}: <{p[key]}>", ""]
        card = next((c for c in cards["projects"] if c["id"] == w["id"]), None)
        if card:
            out += [scorecards.section(cards, card), ""]
        wanted[w["id"].removeprefix("wf-") + ".md"] = "\n".join(out)
    for name, text in wanted.items():
        (folder / name).write_text(text, encoding="utf-8", newline="\n")
    print(f"{len(wanted)} case pages in docs/projects/")


def release(confirm):
    log = generate_dashboard.changelog((REPO / "CHANGELOG.md").read_text(encoding="utf-8"))[0]
    tag = f"v{log['version']}"
    if tag in git("tag").split():
        sys.exit(f"{tag} already exists. Add a new version to CHANGELOG.md first.")
    if git("status", "--porcelain") or git("rev-parse", "HEAD") != git("rev-parse", "@{u}"):
        sys.exit("Merge first: the release must match what is on GitHub.")
    if audit():
        sys.exit("Nothing was released.")
    notes = "\n".join(f"- {c}" for c in log["changes"])
    print(f"{tag}\n{notes}")
    if not confirm:
        print("Dry run. Run again with --confirm to create the tag and the GitHub release.")
        return
    git("tag", "-a", tag, "-m", tag)
    git("push", "origin", tag)
    subprocess.run([portfolio.gh(), "release", "create", tag, "--title", tag, "--notes", notes, "--verify-tag"], cwd=REPO, check=True)


def cloud_guard():
    """Cloud-first: stop when this copy lacks something that is already on GitHub main."""
    git("fetch", "-q", "origin", "main")
    behind = int(git("rev-list", "--count", "HEAD..origin/main"))
    if behind:
        sys.exit(f"This copy is {behind} commit(s) behind GitHub. Pull or merge origin/main first; the GitHub version wins. See docs/cloud-first.md.")


def sync():
    """Copy the public wording on GitHub into the private files, which are only a backup and a drafting place."""
    cloud_guard()
    private = private_dir()
    names = ("curation.json", "assessments.json", "approvals.json", "site.json", "sources/workflows.json")
    folder = private / f"backup-{dt.datetime.now():%Y-%m-%d-%H%M%S}-sync"
    for name in names:
        if (private / name).is_file():
            (folder / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(private / name, folder / name)
    cloud = classify_skills.public_assets()
    known = {r["id"] for r in load(private / "inventory.json", [])}
    listed = load(private / "sources" / "workflows.json", {"items": []})
    for r in cloud:
        if r["id"] not in known and r["asset_type"] == "Workflow":
            listed["items"].append({"name": r["id"].removeprefix("wf-").replace("-", " "), "last_updated": r["last_updated"]})
    save_if_changed(private / "sources" / "workflows.json", listed)
    scan_skills.main()
    records = {r["id"]: r for r in load(private / "inventory.raw.json")["records"]}
    curation, assessments, approvals = (load(private / f"{n}.json", {}) for n in ("curation", "assessments", "approvals"))
    before = {r["id"]: r for r in classify_skills.classify([{**r, "raw_description": r["description"]} for r in records.values()], curation, assessments)}
    for r in cloud:
        if r["id"] in before and classify_skills.public_record(before[r["id"]]) != r:
            classify_skills.adopt(r, before[r["id"]], curation, assessments)
        approvals[r["id"]] = sha(r)
    site = load(DATA / "site.json")
    approvals[classify_skills.SITE_ID] = sha(site)
    for name, value in (("curation", curation), ("assessments", assessments), ("approvals", dict(sorted(approvals.items()))), ("site", site)):
        save_if_changed(private / f"{name}.json", value)
    print(f"Backup of the earlier private files: {folder.name}")
    return classify_skills.main([])


def add(ids):
    """Copy the named approved records into data/, on a branch. Every other public record stays as it is on GitHub."""
    cloud_guard()
    private = private_dir()
    local, _ = classify_skills.export(load(private / "inventory.json", []), load(private / "approvals.json", {}), False)
    missing = set(ids) - {r["id"] for r in local}
    if missing or not ids:
        sys.exit("Name records that are approved: " + (", ".join(sorted(missing)) or "--ids a,b"))
    classify_skills.write_public(DATA, classify_skills.propose(classify_skills.public_assets(), local, ids), False, dt.date.today().isoformat())
    print("Copied to data/: " + ", ".join(ids))


def propose(confirm, message=None):
    """Check this branch and push it. The site changes only when its pull request is merged on GitHub."""
    cloud_guard()
    branch = git("branch", "--show-current")
    if branch in ("", "main"):
        sys.exit("Work on a branch: git switch -c <name>. main changes only through a pull request.")
    releases.main()
    cases()
    if audit():
        sys.exit("Nothing was pushed.")
    git("add", "--", *[p for p in PUBLISHED if (REPO / p).exists()])
    print(git("diff", "--cached", "--stat") or "No uncommitted changes.")
    rules = load(DATA / "scorecards.json")["versions"][-1]
    if confirm and not rules["approved"]:
        git("reset", "-q", check=False)
        sys.exit(f"Scoring rules {rules['version']} are not approved yet. Nothing was pushed.")
    if not confirm:
        git("reset", "-q", check=False)
        print("Dry run. Review the changes, then run again with --confirm to commit and push this branch.")
        return
    if git("diff", "--cached", "--name-only"):
        git("commit", "-m", message or "Update public data")
    git("push", "-u", "origin", branch)
    print("Pushed. Open a pull request on GitHub. The site rebuilds from main after it is merged.")


def main():
    utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["scan", "update", "audit", "test", "portfolio", "cases", "releases", "traffic", "preview", "report", "approve", "sync", "add", "propose", "release"])
    ap.add_argument("--ids", default="")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--confirm", action="store_true")
    ap.add_argument("--message", help="propose: commit message")
    ap.add_argument("--port", type=int, default=8787)
    ap.add_argument("--build-only", action="store_true", help="preview: build without serving")
    a = ap.parse_args()
    if a.command == "scan":
        scan_skills.main()
    elif a.command == "update":
        update()
    elif a.command == "audit":
        sys.exit(audit())
    elif a.command == "test":
        sys.exit(run_evaluations.main([]))
    elif a.command == "portfolio":
        portfolio.main()
    elif a.command == "cases":
        cases()
    elif a.command == "releases":
        releases.main()
    elif a.command == "traffic":
        sys.exit(traffic.main([]))
    elif a.command == "release":
        release(a.confirm)
    elif a.command == "preview":
        folder = build_preview()
        print("Built", folder)
        if not a.build_only:
            serve(folder, a.port)
    elif a.command == "report":
        report()
    elif a.command == "approve":
        approve([i for i in a.ids.split(",") if i], a.all)
    elif a.command == "sync":
        sync()
    elif a.command == "add":
        add([i for i in a.ids.split(",") if i])
    elif a.command == "propose":
        propose(a.confirm, a.message)


if __name__ == "__main__":
    main()
