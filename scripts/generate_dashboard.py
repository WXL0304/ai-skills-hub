"""Assemble the static site: dashboard/ plus the public data files.

Usage: python scripts/generate_dashboard.py [--data FOLDER] [--out FOLDER]
"""
import argparse
import shutil
from pathlib import Path

from common import DATA, REPO, utf8_stdout

FILES = ["skills.public.json", "workflows.public.json", "history.json"]


def build(data, out):
    data, out = Path(data), Path(out)
    (out / "data").mkdir(parents=True, exist_ok=True)
    for f in (REPO / "dashboard").iterdir():
        shutil.copyfile(f, out / f.name)
    for name in FILES:
        shutil.copyfile(data / name, out / "data" / name)
    shutil.copyfile(DATA / "categories.json", out / "data" / "categories.json")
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
