"""Run the automated tests of every skill in skills/ and record the results in data/evaluations.json.

Usage: python scripts/run_evaluations.py [--check]     --check compares with the recorded results, writes nothing
"""
import argparse
import datetime as dt
import re
import subprocess
import sys

from common import DATA, REPO, load, save_if_changed, utf8_stdout


def run(folder):
    """Each skill runs in its own process, so one cannot affect another."""
    r = subprocess.run([sys.executable, "-B", "-m", "unittest", "discover", "tests"], cwd=folder,
                       capture_output=True, text=True, encoding="utf-8", timeout=300)
    total = re.search(r"Ran (\d+) test", r.stderr)
    total = int(total.group(1)) if total else 0
    bad = sum(int(n) for n in re.findall(r"(?:failures|errors)=(\d+)", r.stderr))
    if r.returncode and not bad:
        bad = max(total, 1)
    return {"tests": max(total, bad), "passed": max(total - bad, 0)}


def evaluate(root=REPO / "skills"):
    return [{"id": f"skill-{p.name}", **run(p)} for p in sorted(root.iterdir()) if (p / "tests").is_dir()]


def main(argv=None):
    utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    old = {r["id"]: r for r in load(DATA / "evaluations.json", {"results": []})["results"]}
    today, results, bad = dt.date.today().isoformat(), [], False
    for r in evaluate():
        before = old.get(r["id"], {})
        same = all(before.get(k) == r[k] for k in ("tests", "passed"))
        results.append({**r, "date": before["date"] if same else today})
        bad |= r["passed"] != r["tests"] or (a.check and not same)
        print(f"{r['id']}: {r['passed']} of {r['tests']} passed" + ("" if same or not a.check else " (differs from the record)"))
    if not a.check:
        save_if_changed(DATA / "evaluations.json", {"schema_version": 1, "results": results})
    return int(bad)


if __name__ == "__main__":
    sys.exit(main())
