"""Run: python -m unittest discover tests"""
import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import classify_skills as cl  # noqa: E402
import generate_dashboard as ge  # noqa: E402
import portfolio as po  # noqa: E402
import scan_skills as sc  # noqa: E402
import security_check as se  # noqa: E402
import validate_inventory as va  # noqa: E402
from common import DATA, WEIGHTS, frontmatter, load, sha  # noqa: E402


def record(**kw):
    r = {"id": "skill-x", "key": "k", "name": "x", "asset_type": "Skill", "description": "Does x",
         "scope": "Personal", "source": "Custom", "version": "Unknown", "license": "Unknown",
         "last_updated": "Unknown", "path": "C:/secret/x", "hash": "h1", "evidence": "file",
         "status": "active", "first_seen": "2026-01-01"}
    r.update(kw)
    r.setdefault("raw_description", r["description"])
    return r


def evidence(points):
    return {"dimensions": {k: {"points": points(w), "evidence": "seen"} for k, w in WEIGHTS.items()}}


class Scan(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)

    def skill(self, folder, body="---\nname: demo\ndescription: A demo\n---\n"):
        p = self.root / folder / "SKILL.md"
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(body, encoding="utf-8")
        return p

    def run_scan(self):
        cfg = {"workspaces": [{"path": str(self.root)}], "exclude_dirs": ["node_modules"]}
        return sc.scan(cfg, self.root)[0]

    def test_finds_skills_and_skips_excluded_folders(self):
        self.skill("a")
        self.skill("node_modules/b")
        self.assertEqual([r["name"] for r in self.run_scan()], ["demo"])

    def test_same_name_gets_distinct_stable_ids(self):
        self.skill("a")
        self.skill("b")
        ids = sc.assign_ids(self.run_scan(), {})
        self.assertEqual(len(set(ids.values())), 2)
        self.assertEqual(sc.assign_ids(self.run_scan(), dict(ids)), ids)

    def test_linked_skill_is_read_once_and_not_walked(self):
        real = self.skill("work/demo")
        self.skill("work/demo/nested/deep")
        (self.root / "home" / "skills").mkdir(parents=True)
        try:
            (self.root / "home" / "skills" / "demo").symlink_to(real.parent, target_is_directory=True)
        except OSError:  # Windows without link rights: a junction needs none
            import _winapi
            _winapi.CreateJunction(str(real.parent), str(self.root / "home" / "skills" / "demo"))
        cfg = {"claude_dirs": [{"path": str(self.root / "home"), "scope": "Personal"}]}
        found = sc.scan(cfg, self.root)[0]
        self.assertEqual([r["path"] for r in found], [str(real.resolve())])

    def test_version_inside_metadata(self):
        self.skill("a", '---\nname: demo\ndescription: A\nmetadata:\n  version: "1.2.0"\n---\n')
        self.assertEqual(self.run_scan()[0]["version"], "1.2.0")

    def test_merge_detects_every_change(self):
        one = record()
        records, changes = sc.merge([], [dict(one)], "2026-01-01")
        self.assertEqual(changes, [("added", "skill-x")])
        self.assertEqual(sc.merge(records, [dict(one)], "2026-01-02")[1], [])
        self.assertEqual(sc.merge(records, [record(hash="h2")], "2026-01-02")[1], [("modified", "skill-x")])
        gone, changes = sc.merge(records, [], "2026-01-02")
        self.assertEqual(changes, [("archived", "skill-x")])
        self.assertEqual(len(gone), 1)
        self.assertEqual(sc.merge(gone, [dict(one)], "2026-01-03")[1], [("restored", "skill-x")])

    def test_frontmatter_folded_value(self):
        meta = frontmatter("---\nname: a\ndescription: >\n  one\n  two\n---\nbody")
        self.assertEqual(meta["description"], "one two")


class Classify(unittest.TestCase):
    def test_no_score_without_full_evidence(self):
        a = evidence(lambda w: w)
        del a["dimensions"]["testing"]
        self.assertEqual(cl.score(a)["grade"], "Unrated")

    def test_full_testing_points_need_verified(self):
        with self.assertRaises(ValueError):
            cl.classify([record()], {}, {"skill-x": evidence(lambda w: w)})

    def test_nothing_is_public_by_default(self):
        self.assertEqual(cl.export(cl.classify([record()], {}, {}), {}, preview=True), ([], []))

    def test_edit_after_approval_withdraws_it(self):
        cur = {"skill-x": {"visibility": "candidate"}}
        recs = cl.classify([record()], cur, {})
        ok = {"skill-x": sha(cl.public_record(recs[0]))}
        self.assertEqual(len(cl.export(recs, ok, False)[0]), 1)
        cur["skill-x"]["description"] = "New wording"
        self.assertEqual(cl.export(cl.classify([record()], cur, {}), ok, False), ([], ["skill-x"]))

    def test_private_fields_never_exported(self):
        recs = cl.classify([record()], {"skill-x": {"visibility": "candidate"}}, {})
        out = json.dumps(cl.export(recs, {}, True)[0])
        self.assertNotIn("secret", out)
        self.assertNotIn("hash", out)

    def test_duplicates(self):
        kinds = [d["kind"] for d in cl.duplicates([record(), record(id="b", hash="h2")])]
        self.assertEqual(kinds, ["same-name-different-version"])

    def test_second_export_changes_nothing(self):
        recs = cl.classify([record()], {"skill-x": {"visibility": "candidate", "category": "A"}}, {})
        assets, _ = cl.export(recs, {}, True)
        with tempfile.TemporaryDirectory() as d:
            self.assertTrue(cl.write_public(Path(d), assets, True, "2026-01-01"))
            self.assertFalse(cl.write_public(Path(d), assets, True, "2026-01-02"))
            self.assertEqual(load(Path(d) / "skills.public.json")["updated"], "2026-01-01")
            self.assertEqual(len(load(Path(d) / "history.json")), 1)


class Site(unittest.TestCase):
    def build(self, preview=False):
        recs = cl.classify([record()], {"skill-x": {"visibility": "candidate", "category": "A", "description": "<b>Does x</b>"}}, {})
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        cl.write_public(Path(tmp.name) / "data", cl.export(recs, {}, True)[0], preview, "2026-01-01")
        out = ge.build(Path(tmp.name) / "data", Path(tmp.name) / "out")
        return out, (out / "index.html").read_text(encoding="utf-8")

    def test_page_is_readable_without_javascript(self):
        page = self.build()[1]
        self.assertIn("&lt;b&gt;Does x&lt;/b&gt;", page)
        self.assertNotIn("Private preview", page)

    def test_assets_carry_the_build_fingerprint(self):
        out, page = self.build()
        self.assertEqual(page.count("?v="), 4)
        self.assertNotEqual(page, self.build(preview=True)[1])
        self.assertTrue((out / "404.html").exists())

    def test_build_refuses_to_clear_other_folders(self):
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "keep.txt").write_text("x", encoding="utf-8")
            with self.assertRaises(SystemExit):
                ge.build(DATA, d)

    def test_site_text_needs_approval(self):
        site = {"roadmap": []}
        self.assertEqual(cl.export_site(site, {}, False), (None, ["site-content"]))
        self.assertEqual(cl.export_site(site, {"site-content": sha(site)}, False), (site, []))

    def test_site_text_is_validated(self):
        bad = {"capabilities": [{"name": "A", "projects": ["wf-none"], "skills": []}], "roadmap": [{"name": "R", "status": "Done"}], "knowledge": [{"url": "http://x"}]}
        self.assertEqual(len(va.validate_site(bad, set())), 3)

    def test_portfolio_gives_no_points_without_evidence(self):
        with tempfile.TemporaryDirectory() as d:
            scores, missing = po.audit(d, {"points": 20, "evidence": ""})
        self.assertEqual(scores["Business value"], 0)
        self.assertIn("README", missing)


class Security(unittest.TestCase):
    def found(self, text, terms=()):
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "a.md").write_text(text, encoding="utf-8")
            return [f[2] for f in se.check([d], terms)[0]]

    def test_blocks_secrets_paths_and_terms(self):
        # Built from parts so this file does not trip the scanner itself.
        self.assertEqual(self.found("ghp_" + "a" * 36), ["GitHub token"])
        self.assertEqual(self.found("C:" + "\\Users\\" + "someone\\x"), ["personal path"])
        self.assertEqual(self.found("me" + "@example.com"), ["email address"])
        self.assertEqual(self.found("made for ACME", ["acme"]), ["private term"])
        self.assertEqual(self.found("plain text, ~/.claude/skills"), [])


class PublicData(unittest.TestCase):
    def test_repository_data_is_valid(self):
        self.assertEqual(va.validate(DATA), [])

    def test_repository_has_no_findings(self):
        self.assertEqual(se.check([ROOT])[0], [])

    def test_validator_rejects_bad_grade_and_preview(self):
        recs = cl.classify([record()], {"skill-x": {"visibility": "candidate", "category": "A"}}, {})
        assets, _ = cl.export(recs, {}, True)
        assets[0]["quality"] = {"score": None, "grade": "S"}
        with tempfile.TemporaryDirectory() as d, contextlib.redirect_stdout(io.StringIO()):
            cl.write_public(Path(d), assets, True, "2026-01-01")
            self.assertIn("skill-x: grade does not match score", va.validate(d))


if __name__ == "__main__":
    unittest.main()
