import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load(name):
    spec = importlib.util.spec_from_file_location(name, ROOT / "scripts" / f"{name}.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


m = load("check_minutes")
EX = ROOT / "examples"
TALK = "You: The price is 400 dollars a month, and the plan comes by Friday.\nThem: We have forty-five guides and two hundred and ten vans."


def minutes(text="", row="| Send plan | Us | Friday | the price is 400 dollars |"):
    return f"# T\n\n{text}\n\n| Action | Owner | Due | Evidence |\n|---|---|---|---|\n{row}\n"


class Minutes(unittest.TestCase):
    def kinds(self, *a, **kw):
        return [x[0] for x in m.check(*a, **kw)]

    def test_numbers_in_words(self):
        self.assertEqual(m.numbers("forty-five"), [45])
        self.assertEqual(m.numbers("two hundred and ten"), [210])
        self.assertEqual(m.numbers("1.5 million and 3,200"), [1500000, 3200])
        self.assertEqual(m.numbers("I'm here, all good"), [])

    def test_supported_minutes_are_clean(self):
        self.assertEqual(m.check(TALK, minutes("They have 45 guides and 210 vans.")), [])

    def test_invented_number_is_found(self):
        self.assertEqual(self.kinds(TALK, minutes("They have 46 guides.")), ["number"])

    def test_action_needs_owner_due_and_real_quote(self):
        self.assertEqual(self.kinds(TALK, minutes(row="| Send plan | | | we agreed |")), ["actions", "actions", "evidence"])

    def test_owner_and_due_must_fit_the_quoted_line(self):
        talk = "You: Hello.\nAna Ruiz: I will share the export by Monday."
        row = "| Share export | {} | {} | I will share the export |"
        self.assertEqual(self.kinds(talk, minutes(row=row.format("Ana", "Monday"))), [])
        self.assertEqual(self.kinds(talk, minutes(row=row.format("Ben", "Friday"))), ["due", "owner"])
        self.assertEqual(self.kinds(talk, minutes(row=row.format("Ana", "not stated"))), [])

    def test_missing_table(self):
        self.assertEqual(self.kinds(TALK, "# T\n\nNothing"), ["actions"])

    def test_conflict_only_for_our_side(self):
        facts = [{"topic": "Price", "keywords": ["price"], "allowed": [450]}]
        self.assertEqual(self.kinds(TALK, minutes(), facts), ["conflict"])
        self.assertEqual(self.kinds(TALK.replace("You:", "Them:"), minutes(), facts), [])

    def test_example_has_one_planned_conflict(self):
        import json
        read = lambda n: (EX / n).read_text(encoding="utf-8")
        found = m.check(read("transcript.txt"), read("minutes.md"), json.loads(read("facts.json")))
        self.assertEqual([f[0] for f in found], ["conflict"])


if __name__ == "__main__":
    unittest.main()
