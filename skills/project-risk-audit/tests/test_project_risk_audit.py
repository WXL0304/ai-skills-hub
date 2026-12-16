import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts" / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


import csv  # noqa: E402
import datetime as dt  # noqa: E402

c = load("check_register")
DAY = dt.date(2026, 12, 15)
GOOD = dict(id="R1", risk="Late parts", cause="One supplier", effect="Launch moves", probability="4", impact="4", owner="Ana",
            response="reduce", action="Qualify a second supplier", due="2027-01-10", status="open", evidence="Order log")


def found(**kw):
    return [t for _, t in c.check([{**GOOD, **kw}], DAY)[0]]


class Register(unittest.TestCase):
    def test_complete_risk(self):
        self.assertEqual(found(), [])

    def test_gaps(self):
        self.assertEqual(found(owner="TBD"), ["needs one named owner"])
        self.assertEqual(found(evidence=""), ["evidence is missing"])
        self.assertEqual(found(due="soon"), ["due must be a date, YYYY-MM-DD"])
        self.assertEqual(found(due="2026-12-01"), ["overdue since 2026-12-01"])
        self.assertEqual(found(probability="6"), ["probability and impact must be whole numbers from 1 to 5"])

    def test_accepting_a_high_risk_needs_approval(self):
        self.assertEqual(found(response="accept", due="", action=""), ["a high risk is accepted; record who approved that"])
        self.assertEqual(found(response="accept", due="", action="", impact="1"), [])

    def test_closed_risk_is_not_ranked(self):
        self.assertEqual(c.check([{**GOOD, "status": "closed", "due": "2026-01-01"}], DAY), ([], []))

    def test_ranking_and_duplicates(self):
        rows = [GOOD, {**GOOD, "id": "R2", "impact": "5", "risk": "Other"}, {**GOOD, "id": "R3"}]
        out, ranked = c.check(rows, DAY)
        self.assertEqual([r[1] for r in ranked], ["R2", "R1", "R3"])
        self.assertEqual(out, [("R3", "same risk as R1")])

    def test_example_is_complete(self):
        with open(ROOT / "examples" / "register.csv", encoding="utf-8", newline="") as f:
            self.assertEqual(c.check(list(csv.DictReader(f)), DAY)[0], [])


if __name__ == "__main__":
    unittest.main()
