"""Fail when a pull request changes what visitors see but adds nothing to the activity page.

Usage: python scripts/activity_check.py        compares HEAD with its first parent (in a pull request check: the merge with main)
"""
import json
import re
import subprocess

from common import DATA, REPO, load, utf8_stdout

VISIBLE = ("dashboard/", "content/", "scripts/site_pages.py", "scripts/xl01_guide.py", "data/workflows.public.json", "data/skills.public.json")


def missing(files, before, after, message):
    """True when a visible file changed, no milestone was added, and the commit does not say `Activity: none`."""
    if re.search(r"^Activity: none\b", message, re.M | re.I):
        return False
    return any(f.startswith(VISIBLE) for f in files) and not [m for m in after if m not in before]


def git(*args):
    return subprocess.run(["git", *args], cwd=REPO, capture_output=True, text=True, encoding="utf-8", check=True).stdout


def main():
    utf8_stdout()
    merge = len(git("rev-list", "--parents", "-n", "1", "HEAD").split()) > 2
    files = git("diff", "--name-only", "HEAD^1", "HEAD").splitlines()
    before = json.loads(git("show", "HEAD^1:data/site.json")).get("milestones", [])
    after = load(DATA / "site.json").get("milestones", [])
    if missing(files, before, after, git("log", "-1", "--format=%B", "HEAD^2" if merge else "HEAD")):
        print("Visitors will see this change, but the activity page does not mention it.\n"
              "Add an entry to milestones in data/site.json, or put 'Activity: none' in the last commit message.")
        return 1
    print("activity page: ok")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
