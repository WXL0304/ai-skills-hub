"""Classify, score and de-duplicate the raw inventory, then export reviewed public data.

Private inputs: inventory.raw.json, curation.json (reviewed wording), assessments.json (score evidence),
approvals.json (what the owner agreed to publish, by content fingerprint).

Usage: python scripts/classify_skills.py            refresh the private inventory and compare it with data/, which GitHub owns
       python scripts/classify_skills.py --preview  export every candidate to <private>/preview-data/
"""
import argparse
import datetime as dt
import itertools
import re

from common import (DATA, MERGED, PUBLIC_FIELDS, UNKNOWN, WEIGHTS, grade, load, private_dir,
                    save_if_changed, sha, utf8_stdout)

# Fallback only: reviewed wording in curation.json always wins.
KEYWORDS = [
    ("A", r"agent|prompt|mcp|workflow|automation|skill"),
    ("B", r"code|debug|test|api|github|deploy|build|security"),
    ("C", r"excel|spreadsheet|sql|chart|data|dashboard|latency"),
    ("D", r"research|market|competitor|due diligence"),
    ("E", r"project|prd|scrum|risk|sop"),
    ("F", r"financ|carbon|esg|invest"),
    ("G", r"image|design|video|slide|presentation|pdf|cover|layout|document"),
    ("H", r"meeting|email|knowledge|file|memory|retrieval"),
]


SITE_ID = "site-content"


def guess_category(record):
    text = f"{record['name']} {record['description']}".lower()
    scored = [(len(re.findall(rx, text)), c) for c, rx in KEYWORDS]
    best = max(scored, key=lambda s: s[0])
    return best[1] if best[0] else UNKNOWN


def score(assessment):
    """A score exists only when every dimension has points and written evidence."""
    dims = (assessment or {}).get("dimensions", {})
    if set(dims) != set(WEIGHTS) or not all(d.get("evidence") for d in dims.values()):
        return {"score": None, "grade": "Unrated"}
    for k, d in dims.items():
        if not 0 <= d["points"] <= WEIGHTS[k]:
            raise ValueError(f"{k}: {d['points']} is outside 0-{WEIGHTS[k]}")
    total = sum(d["points"] for d in dims.values())
    return {"score": total, "grade": grade(total), "dimensions": {k: dims[k]["points"] for k in WEIGHTS}}


def classify(raw, curation, assessments):
    out = []
    for r in raw:
        c, a = curation.get(r["id"], {}), assessments.get(r["id"])
        rec = {"description_zh": "", "category": guess_category(r), "tags": [],
               "author": "Anthropic" if r["source"] == "Official" else UNKNOWN,
               "command": UNKNOWN, "use_cases": [], "input": UNKNOWN, "output": UNKNOWN,
               "dependencies": [], "documentation": UNKNOWN, "source_url": UNKNOWN,
               "visibility": "private", "project": None, **r, **c}
        rec["quality"] = score(a)
        rec["test_status"] = (a or {}).get("test_status", "Untested")
        rec["test_note"] = (a or {}).get("test_note", "")
        if rec["quality"]["score"] is not None and rec["test_status"] != "Verified" \
                and rec["quality"]["dimensions"]["testing"] == WEIGHTS["testing"]:
            raise ValueError(f"{rec['id']}: full testing points need a Verified status")
        out.append(rec)
    return out


def words(text):
    stop = {"the", "and", "for", "use", "when", "with", "this", "that", "from", "into", "not", "any", "user", "asks"}
    return {w for w in re.findall(r"[a-z]{3,}|[一-鿿]{2}", text.lower()) if w not in stop}


def duplicates(records):
    active = [r for r in records if r["status"] == "active"]
    out = []
    for a, b in itertools.combinations(active, 2):
        same_type = a["asset_type"] == b["asset_type"]
        if a["hash"] == b["hash"]:
            kind = "exact-duplicate"
        elif same_type and a["name"].lower() == b["name"].lower():
            kind = "same-name-different-version"
        elif same_type and UNKNOWN not in (a["raw_description"], b["raw_description"]):
            wa, wb = words(a["raw_description"]), words(b["raw_description"])
            if not (wa and wb) or len(wa & wb) / len(wa | wb) < 0.6:
                continue
            kind = "similar-description"
        else:
            continue
        out.append({"kind": kind, "a": a["id"], "b": b["id"]})
    return out


def public_record(r):
    return {k: r[k] for k in PUBLIC_FIELDS if r.get(k) not in (None, "")}


def export(records, approvals, preview):
    """Return (assets, withheld ids). Edited wording loses its approval until it is reviewed again."""
    assets, withheld = [], []
    for r in records:
        if r["status"] != "active" or r["visibility"] != "candidate":
            continue
        pub = public_record(r)
        if preview or approvals.get(r["id"]) == sha(pub):
            assets.append(pub)
        else:
            withheld.append(r["id"])
    return assets, withheld


def export_site(site, approvals, preview):
    """Roadmap, capability and knowledge text follows the same rule as records: approved wording only."""
    if not site or preview:
        return site, []
    return (site, []) if approvals.get(SITE_ID) == sha(site) else (None, [SITE_ID])


def stats(assets):
    skills = [a for a in assets if a["asset_type"] == "Skill"]
    return {"total_skills": len(skills),
            "custom_skills": sum(a["source"] == "Custom" for a in skills),
            "third_party_skills": sum(a["source"] != "Custom" for a in skills),
            "verified_skills": sum(a["test_status"] == "Verified" for a in skills),
            "active_workflows": sum(a["asset_type"] == "Workflow" and a["id"].removeprefix("wf-") not in MERGED for a in assets),
            "skill_categories": len({a["category"] for a in skills})}


def write_public(folder, assets, preview, today):
    """Dates move only when the content moves."""
    changed = False
    for name, keep in (("skills.public.json", lambda a: a["asset_type"] != "Workflow"),
                       ("workflows.public.json", lambda a: a["asset_type"] == "Workflow")):
        chosen = [a for a in assets if keep(a)]
        old = load(folder / name)
        same = old is not None and old["assets"] == chosen and old["preview"] == preview
        changed |= not same
        save_if_changed(folder / name, {"schema_version": 1, "preview": preview,
                                        "updated": old["updated"] if same else today, "assets": chosen})
    now = {"date": today, **stats(assets)}
    history = load(folder / "history.json", [])
    if assets and (not history or {**history[-1], "date": today} != now):
        history = [h for h in history if h["date"] != today] + [now]
    save_if_changed(folder / "history.json", history)
    return changed


def public_assets():
    """Everything that is public now, as it stands in this copy of the repository."""
    return [a for name in ("skills", "workflows") for a in load(DATA / f"{name}.public.json", {"assets": []})["assets"]]


def differences(cloud, local):
    """Ids whose public record is missing on one side or worded differently."""
    a, b = ({r["id"]: r for r in side} for side in (cloud, local))
    return sorted(i for i in a.keys() | b.keys() if a.get(i) != b.get(i))


def adopt(public, record, curation, assessments):
    """Make the private entry of one record produce exactly the public one. Notes that are private stay."""
    entry = curation.setdefault(public["id"], {})
    entry["visibility"] = "candidate"
    own = ("id", "quality", "test_status", "test_note")
    now = public_record(record) if record else {}
    for k in PUBLIC_FIELDS:
        if k not in own and (k in entry or public.get(k) != now.get(k)):
            entry[k] = public.get(k, "")
    note = assessments.setdefault(public["id"], {})
    note.update(test_status=public["test_status"], test_note=public.get("test_note", ""))
    if public["quality"]["score"] is None:
        note.pop("dimensions", None)


def propose(cloud, local, ids):
    """The public records with only the named ones replaced or added. Nothing else can change or disappear."""
    chosen = {r["id"]: r for r in local if r["id"] in ids}
    return [chosen.pop(r["id"], r) for r in cloud] + list(chosen.values())


def main(argv=None):
    utf8_stdout()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--preview", action="store_true")
    args = ap.parse_args(argv)
    private = private_dir()
    raw = load(private / "inventory.raw.json")
    if raw is None:
        raise SystemExit("Run scan_skills.py first.")
    raw = [{**r, "raw_description": r["description"]} for r in raw["records"]]
    records = classify(raw, load(private / "curation.json", {}), load(private / "assessments.json", {}))
    save_if_changed(private / "inventory.json", records)
    save_if_changed(private / "duplicates.json", duplicates(records))
    approvals = load(private / "approvals.json", {})
    assets, withheld = export(records, approvals, args.preview)
    site, site_withheld = export_site(load(private / "site.json"), approvals, args.preview)
    withheld += site_withheld
    if not args.preview:   # cloud-first: a local run never writes data/ (see docs/cloud-first.md)
        differ = differences(public_assets(), assets) + ([SITE_ID] if site and site != load(DATA / "site.json") else [])
        print(f"{len(records)} records classified; {len(withheld)} waiting for approval. data/ was not changed.")
        if differ:
            print("Different from GitHub: " + ", ".join(differ) + ". Run hub.py sync to take the GitHub wording, or hub.py add to propose the local one.")
        return bool(differ)
    folder = private / "preview-data"
    if site:
        save_if_changed(folder / "site.json", site)
    changed = write_public(folder, assets, args.preview, dt.date.today().isoformat())
    print(f"{len(records)} records classified; {len(assets)} exported to the private preview; {len(withheld)} waiting for approval.")
    return changed


if __name__ == "__main__":
    main()
