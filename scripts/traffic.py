"""Private traffic history. GitHub keeps daily numbers for 14 days only, so this saves them before they disappear.

  python scripts/traffic.py                         save today's numbers for every public repository, then write the report
  python scripts/traffic.py --import github.csv     add days by hand: repo,date,views,view_visitors,clones,cloners
  python scripts/traffic.py --events clicks.csv     add website numbers: date,path,event,count,referrer (event is yes or no)

Everything is written to <private>/traffic/ and is never published.
"""
import argparse
import csv
import datetime as dt
import json
import subprocess

from common import load, private_dir, save_if_changed, utf8_stdout
from portfolio import gh

KEYS = ("views", "view_visitors", "clones", "cloners")


def api(path):
    r = subprocess.run([gh(), "api", path], capture_output=True, text=True, encoding="utf-8")
    if r.returncode:
        raise RuntimeError(r.stderr.strip() or "GitHub did not answer")
    return json.loads(r.stdout)


def merge(record, days):
    """Keep every saved day. Today's numbers are still growing, so a day never goes down."""
    merged = {d: dict(v) for d, v in record.get("days", {}).items()}
    for day, new in days.items():
        old = merged.get(day, {})
        merged[day] = {k: max(int(new.get(k) or 0), old.get(k, 0)) for k in KEYS}
    return {**record, "days": dict(sorted(merged.items()))}


def rate(clicks, views):
    return round(clicks / views * 100, 1) if views else None


def fetch(user, repo):
    days = {}
    for kind, a, b in (("views", "views", "view_visitors"), ("clones", "clones", "cloners")):
        for x in api(f"repos/{user}/{repo}/traffic/{kind}")[kind]:
            days.setdefault(x["timestamp"][:10], {}).update({a: x["count"], b: x["uniques"]})
    return days, api(f"repos/{user}/{repo}/traffic/popular/referrers"), api(f"repos/{user}/{repo}/traffic/popular/paths")


def snapshot(folder, user, today):
    failed = []
    for r in api(f"users/{user}/repos?per_page=100&type=owner"):
        path = folder / f"{r['name']}.json"
        record = load(path, {"days": {}, "snapshots": {}})
        record["snapshots"][today] = {"stars": r["stargazers_count"], "forks": r["forks_count"]}
        try:
            days, referrers, paths = fetch(user, r["name"])
            record = merge(record, days)
            record["snapshots"][today] |= {"referrers": referrers, "paths": paths}
        except RuntimeError as e:   # traffic needs push access; the manual import covers the gap
            failed.append(f"{r['name']}: {e}")
        save_if_changed(path, record)
    return failed


def import_days(folder, file):
    n = 0
    with open(file, encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            dt.date.fromisoformat(row["date"])
            path = folder / f"{row['repo']}.json"
            save_if_changed(path, merge(load(path, {"days": {}, "snapshots": {}}), {row["date"]: row}))
            n += 1
    return n


def import_events(folder, file):
    """Website numbers replace the same day, page and referrer, so importing a file twice changes nothing."""
    saved = {(e["date"], e["path"], e["event"], e["referrer"]): e for e in load(folder / "website" / "events.json", [])}
    with open(file, encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            dt.date.fromisoformat(row["date"])
            e = {"date": row["date"], "path": row["path"], "event": row["event"].strip().lower() in ("yes", "true", "1"), "referrer": (row.get("referrer") or "").split("?")[0], "count": int(row["count"])}
            saved[(e["date"], e["path"], e["event"], e["referrer"])] = e
    save_if_changed(folder / "website" / "events.json", [saved[k] for k in sorted(saved)])
    return len(saved)


def report(folder, today, failed):
    out = [f"# Traffic report, {today} (private)", "",
           "Source: GitHub traffic API, saved daily. Days are UTC. A visitor is counted once per day by GitHub, so daily visitors cannot be added up to a number of people.",
           "Stars and forks are not views. Your own visits may be included.", "",
           "| Repository | First saved day | Views | Busiest day, visitors | Clones | Stars | Forks |", "|---|---|---:|---:|---:|---:|---:|"]
    refs, pages = {}, []
    for path in sorted(folder.glob("*.json")):
        r = load(path)
        days, snap = r["days"], r["snapshots"].get(max(r["snapshots"], default=""), {})
        total = lambda k: sum(d[k] for d in days.values())
        out.append(f"| {path.stem} | {min(days, default='none yet')} | {total('views')} | {max((d['view_visitors'] for d in days.values()), default=0)} | {total('clones')} | {snap.get('stars', '-')} | {snap.get('forks', '-')} |")
        for x in snap.get("referrers", []):
            refs[x["referrer"]] = refs.get(x["referrer"], 0) + x["count"]
        pages += [(x["count"], x["path"]) for x in snap.get("paths", [])]
    out += ["", "## Where visits came from, last 14 days", ""] + ([f"- {k}: {v} views" for k, v in sorted(refs.items(), key=lambda x: -x[1])] or ["- no data yet"])
    out += ["", "## Popular pages on GitHub, last 14 days", ""] + ([f"- {p}: {n} views" for n, p in sorted(pages, reverse=True)[:10]] or ["- no data yet"])
    events = load(folder / "website" / "events.json", [])
    out += ["", "## Website", ""]
    if events:
        first, last = min(e["date"] for e in events), max(e["date"] for e in events)
        total = lambda test: sum(e["count"] for e in events if test(e))
        views = total(lambda e: not e["event"])
        out += [f"Source: imported website counts, {first} to {last}. Counts are page loads and clicks, not people.", "", "| Measure | Count | Share of page views |", "|---|---:|---:|", f"| Page views | {views} | |"]
        for label, prefix in (("Project clicks", "project/"), ("Skill details opened", "skill/"), ("Demo clicks", "demo/"), ("GitHub clicks", "github/"), ("Install commands copied", "copy/")):
            n = total(lambda e: e["event"] and e["path"].startswith(prefix))
            out.append(f"| {label} | {n} | {'-' if rate(n, views) is None else f'{rate(n, views)}%'} |")
        by = {}
        for e in events:
            if e["referrer"] and not e["event"]:
                by[e["referrer"]] = by.get(e["referrer"], 0) + e["count"]
        out += ["", "Referrers:", ""] + ([f"- {k}: {v}" for k, v in sorted(by.items(), key=lambda x: -x[1])] or ["- none recorded"])
    else:
        out.append("No website numbers yet. Click counting is off until a counting service is chosen; see docs/analytics.md.")
    if failed:
        out += ["", "## Could not be read", ""] + [f"- {f}" for f in failed]
    (folder / "report.md").write_text("\n".join(out) + "\n", encoding="utf-8", newline="\n")


def main(argv=None):
    utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--import", dest="days")
    ap.add_argument("--events")
    a = ap.parse_args(argv)
    folder, today, failed = private_dir() / "traffic", dt.date.today().isoformat(), []
    folder.mkdir(parents=True, exist_ok=True)
    if a.days:
        print(import_days(folder, a.days), "days imported")
    if a.events:
        print(import_events(folder, a.events), "website rows saved")
    if not (a.days or a.events):
        failed = snapshot(folder, load(private_dir() / "portfolio.json")["github_user"], today)
    report(folder, today, failed)
    print("Report:", folder / "report.md", *failed, sep="\n  ")
    return int(bool(failed))


if __name__ == "__main__":
    raise SystemExit(main())
