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

e = load("check_evidence")
DAY = dt.date(2026, 12, 15)
ROW = dict(id="E1", claim="Supply", figures="44", as_of="2026-09", source="ICAO", url="https://icao.int/x", type="primary",
           accessed="2026-12-15", confidence="high")
NOTE = "# T\n\nAbout 44 million units in 2026 [E1].\n\n## Limits\n\nNone.\n"


def found(note=NOTE, **kw):
    return [t for _, t in e.check(note, [{**ROW, **kw}], DAY, 365)]


class Evidence(unittest.TestCase):
    def test_clean(self):
        self.assertEqual(found(), [])

    def test_figure_without_citation(self):
        self.assertTrue(found(NOTE + "\nPrices rose 12% this year.\n")[0].startswith("figure without a citation"))

    def test_figure_that_differs_from_ledger(self):
        self.assertTrue(found(NOTE.replace("44", "47"))[0].startswith("47 does not match"))

    def test_ledger_rules(self):
        self.assertIn("url must start with https://", found(url="http://x"))
        self.assertIn("a secondary source cannot have high confidence", found(type="secondary"))
        self.assertIn("accessed is in the future", found(accessed="2027-01-01"))
        self.assertTrue(any("days old" in t for t in found(as_of="2024-01")))

    def test_unknown_unused_and_missing_limits(self):
        self.assertIn("cited but not in the ledger", found(NOTE.replace("E1", "E9")))
        self.assertIn("in the ledger but never cited", found(NOTE.replace("E1", "E9")))
        self.assertIn("add a Limits section", found(NOTE.replace("## Limits", "## End")))

    def test_years_dates_and_labels_are_not_claims(self):
        self.assertEqual(e.figures("On 5 March 2026, Article 6.4 and Phase 2 rules changed"), [])

    def test_example_is_clean(self):
        with open(ROOT / "examples" / "evidence.csv", encoding="utf-8", newline="") as f:
            rows = list(csv.DictReader(f))
        self.assertEqual(e.check((ROOT / "examples" / "note.md").read_text(encoding="utf-8"), rows, DAY, 365), [])


if __name__ == "__main__":
    unittest.main()
