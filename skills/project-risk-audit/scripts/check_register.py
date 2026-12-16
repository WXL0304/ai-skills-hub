"""Validate and rank a project risk register (standard library only, read-only).

Usage: python check_register.py register.csv [--today YYYY-MM-DD]

Exit code: 0 complete, 1 findings, 2 bad input. Scores rank attention; they are not probabilities.
"""
import argparse
import csv
import datetime as dt
import sys

FIELDS = ["id", "risk", "cause", "effect", "probability", "impact", "owner", "response", "action", "due", "status", "evidence"]
RESPONSES = {"avoid", "reduce", "transfer", "accept"}
STATUSES = {"open", "in progress", "closed"}
VAGUE = {"tbd", "n/a", "na", "unknown", "none", "team", "everyone", "?", "-"}


def level(score):
    return "high" if score >= 15 else "medium" if score >= 8 else "low"


def check(rows, today):
    out, ranked, seen, risks = [], [], set(), {}
    for n, r in enumerate(rows, 2):
        who = (r.get("id") or "").strip() or f"line {n}"
        r = {k: (r.get(k) or "").strip() for k in FIELDS}
        if who in seen:
            out.append((who, "duplicate id"))
        seen.add(who)
        for k in ("risk", "cause", "effect", "evidence"):
            if not r[k] or r[k].lower() in VAGUE:
                out.append((who, f"{k} is missing"))
        key = " ".join(r["risk"].lower().split())
        if key and key in risks:
            out.append((who, f"same risk as {risks[key]}"))
        risks.setdefault(key, who)
        try:
            p, i = int(r["probability"]), int(r["impact"])
            if not (1 <= p <= 5 and 1 <= i <= 5):
                raise ValueError
        except ValueError:
            out.append((who, "probability and impact must be whole numbers from 1 to 5"))
            continue
        score, status = p * i, r["status"].lower()
        if status not in STATUSES:
            out.append((who, f"status must be one of: {', '.join(sorted(STATUSES))}"))
        if r["response"].lower() not in RESPONSES:
            out.append((who, f"response must be one of: {', '.join(sorted(RESPONSES))}"))
        if status == "closed":
            continue
        ranked.append((score, who, r["risk"], r["owner"], r["due"]))
        if not r["owner"] or r["owner"].lower() in VAGUE:
            out.append((who, "needs one named owner"))
        if r["response"].lower() == "accept":
            if level(score) == "high":
                out.append((who, "a high risk is accepted; record who approved that"))
            continue
        if not r["action"] or r["action"].lower() in VAGUE:
            out.append((who, "has no action"))
        try:
            due = dt.date.fromisoformat(r["due"])
            if due < today:
                out.append((who, f"overdue since {due}"))
        except ValueError:
            out.append((who, "due must be a date, YYYY-MM-DD"))
    return out, sorted(ranked, key=lambda x: (-x[0], x[1]))


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("register")
    ap.add_argument("--today", type=dt.date.fromisoformat, default=dt.date.today())
    a = ap.parse_args(argv)
    try:
        with open(a.register, encoding="utf-8-sig", newline="") as f:
            reader = csv.DictReader(f)
            missing = [k for k in FIELDS if k not in (reader.fieldnames or [])]
            if missing:
                raise ValueError(f"missing columns: {', '.join(missing)}")
            rows = list(reader)
        if not rows:
            raise ValueError("the register is empty")
    except (OSError, ValueError, csv.Error) as e:
        print(f"Could not read the register: {e}", file=sys.stderr)
        return 2
    found, ranked = check(rows, a.today)
    print("Open risks, highest first:")
    for score, who, risk, owner, due in ranked:
        print(f"  {score:2} {level(score):6} {who}: {risk} (owner: {owner or 'none'}; due: {due or 'none'})")
    for who, text in found:
        print(f"FIX {who}: {text}")
    print(f"{len(found)} finding(s)." if found else "Register is complete.")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
