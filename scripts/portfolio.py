"""Audit the repositories in the portfolio and write a private quality report.

Files are checked locally. If the GitHub CLI is signed in, the public state is read too; nothing is changed.
Business value is never guessed: it needs points and evidence in <private>/portfolio.json.

Usage: python scripts/portfolio.py
"""
import datetime as dt
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import scorecards
import security_check
from common import DATA, load, private_dir, utf8_stdout
from scorecards import AREAS as RUBRIC


def gh():
    return shutil.which("gh") or next((p for p in [r"C:\Program Files\GitHub CLI\gh.exe"] if Path(p).exists()), None)


def api(path):
    tool = gh()
    if not tool:
        return None
    r = subprocess.run([tool, "api", path], capture_output=True, text=True, encoding="utf-8")
    return json.loads(r.stdout) if r.returncode == 0 else None


def tests_pass(repo):
    r = subprocess.run([sys.executable, "-B", "-m", "unittest", "discover", "tests"], cwd=repo, capture_output=True, timeout=600)
    return r.returncode == 0


def has_tag(repo):
    r = subprocess.run(["git", "-C", str(repo), "tag"], capture_output=True, text=True)
    return bool(r.stdout.strip())


def audit(repo, value, terms=(), allow=None):
    """Each check is worth fixed points, so two runs on the same files give the same score."""
    repo = Path(repo)
    readme = (repo / "README.md").read_text(encoding="utf-8") if (repo / "README.md").exists() else ""
    flows = "\n".join(f.read_text(encoding="utf-8") for f in (repo / ".github" / "workflows").glob("*.yml"))
    has = lambda *names: any((repo / n).exists() for n in names)
    head = lambda rx: bool(re.search(rf"(?im)^#+ .*({rx})", readme))
    tested = has("tests") and tests_pass(repo)
    checks = [
        ("Documentation", 5, "README", bool(readme)),
        ("Documentation", 4, "quick start in README", head("quick start|run it")),
        ("Documentation", 3, "architecture or method described", has("docs/architecture.md") or head("how it works|architecture|method")),
        ("Documentation", 3, "limits stated", head("limit|does not")),
        ("Reproducibility", 5, "requirements stated", bool(re.search(r"(?i)python 3\.\d+", readme))),
        ("Reproducibility", 5, "sample data included", has("examples", "data")),
        ("Reproducibility", 10, "tests pass from these files alone", tested),
        ("Testing", 6, "tests exist", has("tests")),
        ("Testing", 8, "tests pass", tested),
        ("Testing", 6, "tests run on GitHub", "unittest" in flows),
        ("Security", 7, "no secrets, personal paths or private terms", not security_check.check([repo], terms, allow)[0]),
        ("Security", 3, "license", has("LICENSE")),
        ("Security", 2, "security policy", has("SECURITY.md")),
        ("Security", 3, "workflows use read-only permissions by default", "contents: read" in flows),
        ("Maintainability", 3, "changelog", has("CHANGELOG.md")),
        ("Maintainability", 3, "versioned release", has_tag(repo)),
        ("Maintainability", 2, "contributing notes", has("CONTRIBUTING.md", "docs/contributing.md")),
        ("Maintainability", 2, ".gitignore", has(".gitignore")),
    ]
    scores = {k: sum(p for area, p, _, ok in checks if area == k and ok) for k in RUBRIC}
    scores["Business value"] = min(value["points"], 20) if value and value.get("evidence") else 0
    missing = [text for _, _, text, ok in checks if not ok]
    if not value or not value.get("evidence"):
        missing.append("evidence of business value")
    return scores, missing


def discover(roots, known, depth=3):
    """Project folders that have their own notes but are not registered yet. Names only; files are not opened."""
    found = []

    def look(folder, level):
        for p in sorted(folder.iterdir()):
            if not p.is_dir() or p.name.startswith((".", "_")) or p.name in known:
                continue
            if any((p / n).exists() for n in ("README.md", "项目记录.md", "SKILL.md", "package.json", "requirements.txt")):
                found.append(str(p))
            elif level < depth:
                look(p, level + 1)
    for r in roots:
        look(Path(r), 1)
    return found


def main():
    utf8_stdout()
    private = private_dir()
    cfg = load(private / "portfolio.json")
    if cfg is None:
        raise SystemExit(f"Missing {private / 'portfolio.json'}; see docs/user-guide.md.")
    denylist = load(private / "denylist.json", {"terms": []})
    terms, allow = denylist["terms"], denylist.get("allow")
    today = dt.date.today().isoformat()
    lines = [f"# Portfolio quality report, {today} (private)", "", "| Repository | " + " | ".join(f"{k} /{v}" for k, v in RUBRIC.items()) + " | Total |",
             "|---|" + "---:|" * (len(RUBRIC) + 1)]
    notes, public = [], load(DATA / "scorecards.json")
    shown = {c["repo"]: scorecards.total(public, c) for c in public["projects"] if c.get("repo")}
    for item in cfg["repositories"]:
        scores, missing = audit(item["path"], item.get("business_value"), terms, allow)
        lines.append(f"| {item['name']} | " + " | ".join(str(scores[k]) for k in RUBRIC) + f" | {sum(scores.values())} |")
        print(f"{item['name']}: {sum(scores.values())}/100")
        if shown.get(item["name"], sum(scores.values())) != sum(scores.values()):
            print(f"  The published scorecard says {shown.get(item['name'])}; update data/scorecards.json.")
        notes += ["", f"## {item['name']}", ""] + [f"- Missing: {m}" for m in missing]
        notes += [f"- Business value evidence: {item['business_value']['evidence']}"] if item.get("business_value") else []
    lines += notes + ["", "## On GitHub", ""]
    repos = api(f"users/{cfg['github_user']}/repos?per_page=100")
    if repos is None:
        lines.append("- Not read: the GitHub CLI is missing or signed out.")
    for r in repos or []:
        commits = api(f"repos/{r['full_name']}/commits?per_page=1")  # the size field lags behind for new repositories
        gaps = [k for k, ok in (("description", r["description"]), ("topics", r["topics"]), ("license", r["license"]), ("content", commits)) if not ok]
        runs = (api(f"repos/{r['full_name']}/actions/runs?per_page=1") or {}).get("workflow_runs") or [{}]
        lines.append(f"- {r['name']}: last push {r['pushed_at'][:10]}, last workflow {runs[0].get('conclusion') or 'none'}; missing: {', '.join(gaps) or 'nothing'}")
    new = discover(cfg.get("project_roots", []), set(cfg.get("known_folders", [])))
    lines += ["", "## Unregistered project folders", ""] + ([f"- {p}" for p in new] or ["- none"])
    out = private / "reports" / f"portfolio-quality_{today}.md"
    out.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    print("Report written to", out)


if __name__ == "__main__":
    main()
