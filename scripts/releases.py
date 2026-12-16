"""Record the published GitHub releases in data/releases.json, for the activity feed and project pages.

Usage: python scripts/releases.py        needs the GitHub CLI; writes only when something changed
"""
import datetime as dt
import json
import subprocess

from common import DATA, load, private_dir, save_if_changed, utf8_stdout
from portfolio import gh


def main():
    utf8_stdout()
    cfg = load(private_dir() / "portfolio.json")
    out = []
    for r in cfg["repositories"]:
        run = subprocess.run([gh(), "api", f"repos/{cfg['github_user']}/{r['name']}/releases"], capture_output=True, text=True, encoding="utf-8")
        if run.returncode:
            raise SystemExit(f"{r['name']}: {run.stderr.strip()}")
        # GitHub gives UTC; the dates on the site follow the same clock as the rest of the records: local time.
        out += [{"repo": r["name"], "tag": x["tag_name"], "date": local_date(x["published_at"]), "url": x["html_url"]} for x in json.loads(run.stdout) if not x["draft"]]
    out.sort(key=lambda x: (x["date"], x["repo"], x["tag"]), reverse=True)
    print(f"{len(out)} releases;", "updated" if save_if_changed(DATA / "releases.json", out) else "no change")
    return 0


def local_date(stamp):
    return dt.datetime.fromisoformat(stamp.replace("Z", "+00:00")).astimezone().date().isoformat()


if __name__ == "__main__":
    main()
