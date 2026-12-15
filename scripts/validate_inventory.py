"""Check the public data files against the schema and the project's honesty rules.

Usage: python scripts/validate_inventory.py [data_folder]
"""
import sys
from pathlib import Path

from common import (ASSET_TYPES, DATA, GRADES, PUBLIC_FIELDS, SOURCES, TEST_STATUSES, WEIGHTS,
                    grade, load, utf8_stdout)

REQUIRED = ["id", "name", "asset_type", "description", "category", "tags", "source", "author", "scope",
            "command", "use_cases", "input", "output", "dependencies", "version", "license", "quality",
            "test_status", "last_updated", "documentation", "source_url"]


def validate(folder):
    folder, errors, seen = Path(folder), [], set()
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
            if a["source_url"] != "Unknown" and not a["source_url"].startswith("https://"):
                errors.append(f"{who}: source_url must be https")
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
