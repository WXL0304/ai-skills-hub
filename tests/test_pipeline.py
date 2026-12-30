"""Run: python -m unittest discover tests"""
import contextlib
import io
import gzip
import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import activity_check  # noqa: E402
import classify_skills as cl  # noqa: E402
import generate_dashboard as ge  # noqa: E402
import portfolio as po  # noqa: E402
import scan_skills as sc  # noqa: E402
import scorecards  # noqa: E402
import security_check as se  # noqa: E402
import site_check  # noqa: E402
import site_pages  # noqa: E402
import traffic as tr  # noqa: E402
import validate_inventory as va  # noqa: E402
from common import DATA, MERGED, REPO, WEIGHTS, frontmatter, load, sha  # noqa: E402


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


    def test_a_local_run_cannot_drop_or_reword_other_public_records(self):
        cloud = [{"id": "a", "name": "cloud"}, {"id": "b", "name": "cloud"}]
        local = [{"id": "a", "name": "old"}, {"id": "c", "name": "new"}]
        self.assertEqual(cl.propose(cloud, local, ["c"]), [*cloud, local[1]])
        self.assertEqual(cl.propose(cloud, local, ["a"]), [local[0], cloud[1]])
        self.assertEqual(cl.differences(cloud, local), ["a", "b", "c"])

    def test_a_synced_record_is_exactly_the_public_one(self):
        cloud = cl.public_assets()
        raw = [{**{k: "Unknown" for k in ("version", "license", "last_updated", "description", "scope")}, "id": a["id"], "name": "old", "asset_type": a["asset_type"], "source": a["source"], "status": "active"} for a in cloud]
        curation, notes = {}, {a["id"]: {"dimensions": {k: {"points": n, "evidence": "x"} for k, n in a["quality"]["dimensions"].items()}} for a in cloud if a["quality"]["score"] is not None}
        notes = {i: {**n, "test_status": "Verified"} for i, n in notes.items()}
        for a, r in zip(cloud, cl.classify(raw, curation, notes)):
            cl.adopt(a, r, curation, notes)
        self.assertEqual(cl.differences(cloud, cl.export(cl.classify(raw, curation, notes), {}, True)[0]), [])

class Site(unittest.TestCase):
    def build(self, preview=False):
        recs = cl.classify([record()], {"skill-x": {"visibility": "candidate", "category": "A", "description": "<b>Does x</b>"}}, {})
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        cl.write_public(Path(tmp.name) / "data", cl.export(recs, {}, True)[0], preview, "2026-01-01")
        out = ge.build(Path(tmp.name) / "data", Path(tmp.name) / "out")
        return out, (out / "index.html").read_text(encoding="utf-8")

    def test_page_is_readable_without_javascript(self):
        out, page = self.build()
        skills = (out / "skills" / "index.html").read_text(encoding="utf-8")   # the overview no longer lists skills
        self.assertIn("&lt;b&gt;Does x&lt;/b&gt;", skills)
        self.assertIn("<form class=\"composer\"", page)
        self.assertNotIn("Private preview", page)

    def test_assets_carry_the_build_fingerprint(self):
        out, page = self.build()
        for tag in re.findall(r'(?:href|src)="(assets/[^"]+)"', page):
            self.assertTrue("?v=" in tag or tag.endswith(".woff2"), tag)
        self.assertTrue((out / "404.html").exists())
        self.assertIn("Private preview", self.build(preview=True)[1])

    def test_published_site_passes_the_static_checks(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(site_check.check(ge.build(DATA, Path(d) / "out")), [])

    def test_robot_guide_links_and_files(self):
        with tempfile.TemporaryDirectory() as d:
            out = ge.build(DATA, Path(d) / "out")
            guide = json.loads((out / "data" / "guide.json").read_text(encoding="utf-8"))
            for lang in ("en", "zh"):
                g = guide[lang]
                links = [l for e in g["entries"] for l in e["links"]] + g["fallback"]
                self.assertTrue(g["entries"] and g["suggest"] and g["note"])
                for l in links:
                    url = l["url"]
                    if url.startswith("https://"):
                        continue
                    path, _, anchor = url.partition("#")
                    page = out / ("zh" if lang == "zh" else "") / path / "index.html"
                    self.assertTrue(page.is_file(), url)
                    if anchor:
                        self.assertIn(f'id="{anchor}"', page.read_text(encoding="utf-8"), url)
            stage = re.search(r'data-stage="\.\./assets/([^"]+)"', (out / "zh" / "index.html").read_text(encoding="utf-8")).group(1)
            folder = (out / "assets" / stage).parent.parent
            for f in folder.rglob("*.js"):   # every module the robot imports is there
                for imp in re.findall(r'from "(\.[^"]+)"', f.read_text(encoding="utf-8")):
                    self.assertTrue((f.parent / imp).resolve().is_file(), f"{f.name} -> {imp}")
            self.assertNotIn("collision", " ".join(p.name for p in folder.rglob("*")))   # Lab-only tools stay out

    def test_visitor_answers(self):
        with tempfile.TemporaryDirectory() as d:
            out = ge.build(DATA, Path(d) / "out")
            for lang in ("en", "zh"):
                facts = json.loads((out / "data" / f"examples.{lang}.json").read_text(encoding="utf-8"))["facts"]
                short = json.loads((out / "data" / f"answers.{lang}.json").read_text(encoding="utf-8"))
                self.assertEqual([(f["id"], f["text"]) for f in short["facts"]], [(f["id"], f["text"]) for f in facts])
                self.assertEqual(bool(short["table"]), (out / "data" / f"table.{lang}.bin").is_file())
                self.assertEqual(len({f["id"] for f in facts}), len(facts))
                for f in facts:
                    self.assertTrue(f["ask"], f["id"])
                    says = f["text"]
                    self.assertNotRegex(re.sub(r"\{[^{}]*\|[^{}]*\}", "", says), r"[{}|]", f["id"])   # every choice is closed and every count filled in
                    self.assertEqual(bool(re.search(r"[\u4e00-\u9fff]", says)), lang == "zh", f["id"])   # one language per answer
                    first = re.sub(r"\{([^{}|]*)\|[^{}]*\}", r"\1", says)   # the owner's rule: at least two sentences
                    self.assertGreaterEqual(len([x for x in re.split(r"[。！？]" if lang == "zh" else r"[.!?](?:\s|$)", first) if x.strip()]), 2, f["id"])
                    for l in f.get("links", []):
                        if not l["url"].startswith("https://"):
                            self.assertTrue((out / ("zh" if lang == "zh" else "") / l["url"].partition("#")[0] / "index.html").is_file(), l["url"])
            r = subprocess.run(["node", "tests/answers/measure.mjs", str(out)], cwd=REPO, capture_output=True, text=True, encoding="utf-8")
            right, total, invented = map(int, re.search(r"all: (\d+) of (\d+) right, (\d+) made up", r.stdout + r.stderr).groups())
            self.assertGreaterEqual(right / total, .95, r.stdout)
            self.assertEqual(invented, 0, r.stdout)

    def test_install_command_only_for_published_mit_skills(self):
        skills = {a["name"]: a for a in load(DATA / "skills.public.json")["assets"]}
        self.assertIn("skills/kdp-quality-control", site_pages.install_command(skills["kdp-quality-control"]))
        self.assertIsNone(site_pages.install_command(skills["pdf"]))
        self.assertIsNone(site_pages.install_command(skills["animation-studio"]))

    def test_activity_uses_only_dated_records(self):
        d = {"skills": [], "workflows": [], "releases": [{"repo": "r", "tag": "v1", "date": "2026-01-02", "url": "https://x"}], "evaluations": [],
             "site": {"knowledge": [{"name": "undated", "summary": "", "url": "https://y"}], "milestones": []}}
        self.assertEqual([a["name"] for a in site_pages.activity(d)], ["r v1"])

    def test_later_milestone_of_one_day_comes_first(self):
        m = [{"date": "2026-01-02", "name": n, "summary": "", "project": "wf-a"} for n in ("first", "second")]
        d = {"skills": [], "workflows": [], "releases": [], "evaluations": [], "site": {"milestones": m}}
        self.assertEqual([a["name"] for a in site_pages.activity(d)], ["second", "first"])

    def test_visible_change_needs_a_new_milestone(self):
        old, new = [{"name": "a"}], [{"name": "a"}, {"name": "b"}]
        self.assertTrue(activity_check.missing(["dashboard/assets/styles.css"], old, old, "Fix"))
        self.assertFalse(activity_check.missing(["dashboard/assets/styles.css"], old, new, "Fix"))
        self.assertFalse(activity_check.missing(["dashboard/assets/styles.css"], old, old, "Fix a typo\n\nActivity: none"))
        self.assertFalse(activity_check.missing(["docs/maintenance.md"], old, old, "Docs"))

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


class ProjectEvaluation(unittest.TestCase):
    """The 15 acceptance cases of the evaluation system, TC-001 to TC-015."""
    TODAY = "2026-12-22"

    def setUp(self):
        self.data = json.loads(json.dumps(load(DATA / "scorecards.json")))
        self.history = load(scorecards.HISTORY)
        self.card = json.loads(json.dumps(self.data["projects"][0]))
        measure = {"text": "a", "text_zh": "a", "target": "10", "target_zh": "10", "actual": "10", "actual_zh": "10", "better": "up", "full": 10, "value": 10, "evidence": "seen", "evidence_zh": "seen"}
        self.card.update(line=80, metrics=[{**measure, "id": "a", "weight": 60}, {**measure, "id": "b", "weight": 40}], actions=[{"metric": "a"}, {"metric": "b"}])

    def result(self, today=TODAY):
        return scorecards.evaluate(self.data, self.card, today)

    def test_tc001_all_targets_met_is_on_track(self):
        r = self.result()
        self.assertEqual((r["status"], r["performance"]), ("On track", 100))

    def test_tc002_a_score_below_the_line_is_a_warning(self):
        self.card["metrics"][0]["value"] = 5
        r = self.result()
        self.assertEqual((r["status"], r["performance"]), ("Attention", 70))

    def test_tc003_a_failed_gate_blocks_a_high_score(self):
        self.card["gates"][0]["ok"], self.card["published"] = False, None
        r = self.result()
        self.assertEqual((r["status"], r["performance"]), ("Blocked", 100))

    def test_tc004_weights_must_add_up_to_100(self):
        self.card["metrics"][0]["weight"] = 50
        with self.assertRaisesRegex(ValueError, "weights do not add up to 100"):
            self.result()

    def test_tc005_a_missing_value_is_not_evaluated(self):
        self.card["metrics"][0]["value"] = None
        self.assertEqual(scorecards.metric_status(self.card["metrics"][0]), "Not evaluated")
        self.assertEqual((self.result()["missing"], self.result()["performance"]), (1, 40))
        self.card["metrics"][1]["value"] = None
        self.assertEqual(self.result()["status"], "Not evaluated")

    def test_tc006_a_value_without_evidence_is_unverified(self):
        self.card["metrics"][0]["evidence"] = ""
        self.assertEqual(self.result()["status"], "Unverified")
        self.assertEqual(self.result()["performance"], 40)

    def test_tc007_a_project_that_has_not_started_has_no_score(self):
        for card in self.data["planned"]:
            r = scorecards.evaluate(self.data, card, self.TODAY)
            self.assertEqual(r["status"], "Not started")
            self.assertNotIn("performance", r)
        self.data["planned"][0]["metrics"][0]["value"] = 1
        self.assertTrue(any("has not started" in e for e in scorecards.problems(self.data)))

    def test_tc008_a_new_project_without_a_scorecard_is_refused(self):
        self.assertIn("wf-new: has no scorecard", scorecards.problems(self.data, projects=["wf-new"]))
        self.assertIn("New idea: is planned but has no evaluation baseline", scorecards.problems(self.data, planned=["New idea"]))
        self.data["projects"].append(scorecards.blank("wf-new"))
        self.assertTrue(any(e.startswith("wf-new") for e in scorecards.problems(self.data)))

    def test_a_waiting_project_needs_a_reason_and_a_date(self):
        waiting = {"id": "wf-new", "name": "New", "name_zh": "新", "by": "2027-01-05", "reason": "x", "reason_zh": "x"}
        self.data["waiting"] = [waiting]
        self.assertEqual([e for e in scorecards.problems(self.data, projects=["wf-new"]) if "wf-new" in e], [])
        self.assertIn("Not evaluated yet. x", scorecards.register(self.data))
        self.data["waiting"] = [{**waiting, "reason": ""}]
        self.assertTrue(any("needs a reason" in e for e in scorecards.problems(self.data)))
        self.data["waiting"] = [{**waiting, "id": self.card["id"]}]
        self.assertTrue(any("no longer waiting" in e for e in scorecards.problems(self.data)))

    def test_tc009_evaluating_again_keeps_the_earlier_result(self):
        self.data["projects"][0].update(evaluated="2027-01-20", next="2027-02-20")
        after = scorecards.record(self.data, self.history)
        self.assertEqual(after[:len(self.history)], self.history)
        self.assertEqual([h["date"] for h in after if h["id"] == self.card["id"]][-2:], ["2026-12-22", "2027-01-20"])

    def test_tc010_an_old_evaluation_is_overdue(self):
        self.assertEqual(self.result("2027-01-22")["status"], "On track")
        self.assertEqual(self.result("2027-01-23")["status"], "Evaluation overdue")

    def test_tc011_changed_rules_need_a_new_version(self):
        self.data["projects"][0]["line"] = 60
        self.assertTrue(any("scoring rules changed" in e for e in scorecards.problems(self.data)))
        self.data["versions"].append({"version": "1.1", "date": self.TODAY, "change": "x", "change_zh": "x", "approved": None, "rules": scorecards.rules(self.data)})
        self.assertFalse(any("scoring rules changed" in e for e in scorecards.problems(self.data)))
        self.assertEqual(scorecards.record(self.data, self.history)[:len(self.history)], self.history)

    def test_tc012_a_page_that_differs_from_the_data_is_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = ge.build(DATA, Path(tmp) / "site")
            self.assertEqual(scorecards.page_problems(out, self.data), [])
            page = out / "zh" / "projects" / "activity-book-production" / "index.html"
            page.write_text(page.read_text(encoding="utf-8").replace("/90/92/", "/99/92/"), encoding="utf-8")
            self.assertEqual(len(scorecards.page_problems(out, self.data)), 1)

    def test_tc013_impossible_values_are_refused(self):
        for value in (-1, 101):
            self.card["metrics"][0].update(value=value, max=100)
            with self.assertRaisesRegex(ValueError, "impossible value"):
                self.result()

    def test_tc014_recording_twice_adds_nothing(self):
        self.assertEqual(scorecards.record(self.data, self.history), self.history)

    def test_tc015_a_published_project_with_a_failed_gate_is_reviewed_again(self):
        self.card["gates"][0]["ok"] = False
        self.assertEqual(self.result()["status"], "Blocked: review again")

    def test_a_target_below_full_marks_is_met_without_full_points(self):
        self.card["metrics"][0].update(value=9, need=9)
        self.assertEqual(scorecards.metric_status(self.card["metrics"][0]), "Met")
        self.assertEqual(self.result()["performance"], 94)

    def test_current_data_is_valid(self):
        projects = [a["id"] for a in load(DATA / "workflows.public.json")["assets"] if a.get("project")]
        self.assertEqual(scorecards.problems(self.data, self.history, projects), [])

    def test_a_new_project_below_its_line_may_not_be_published(self):
        self.card.update(published=None)
        self.assertTrue(scorecards.may_publish(self.data, self.card, self.TODAY))
        self.card["metrics"][0]["value"] = 5
        self.assertFalse(scorecards.may_publish(self.data, self.card, self.TODAY))

    def test_every_missed_target_needs_a_corrective_action(self):
        self.card["metrics"][0]["value"], self.card["actions"] = 5, []
        with self.assertRaisesRegex(ValueError, "needs a corrective action"):
            self.result()

    def test_every_score_has_a_reason_and_every_lost_point_an_improvement(self):
        self.card["reasons"]["Testing"]["text_zh"] = ""
        with self.assertRaisesRegex(ValueError, "Testing needs a reason"):
            self.result()
        self.setUp()
        self.card["business"]["lost"][0]["fix"] = ""
        with self.assertRaisesRegex(ValueError, "a deduction needs"):
            self.result()

    def test_a_published_video_needs_a_link_and_reaches_the_readme(self):
        card = next(c for c in self.data["projects"] if "videos" in c)
        self.assertIn(scorecards.YOUTUBE + card["videos"]["items"][0]["id"], scorecards.section(self.data, card))
        card["videos"]["items"][0]["id"] = "https://example.com"
        self.assertIn("YouTube id", "; ".join(scorecards.card_problems(self.data, card)))

    def test_video_measures_must_match_the_youtube_records(self):
        card = next(c for c in self.data["projects"] if "yt_views" in [m["id"] for m in c["metrics"]])
        self.assertEqual(scorecards.card_problems(self.data, card), [])
        card["videos"]["items"][0]["views"] += 500
        self.assertIn("YouTube records", "; ".join(scorecards.card_problems(self.data, card)))

    def test_section_is_replaced_not_repeated(self):
        once = scorecards.place("# X\n\n## Limits\n\n- a\n", f"{scorecards.START}\nold\n{scorecards.END}")
        twice = scorecards.place(once, f"{scorecards.START}\nnew\n{scorecards.END}")
        self.assertEqual(twice, once.replace("old", "new"))
        self.assertLess(once.index("old"), once.index("## Limits"))


class DeskPet(unittest.TestCase):
    """How XL-01 was modelled and how it behaves are two projects, each with its own page and scorecard."""

    def test_two_pages_that_link_to_each_other(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = ge.build(DATA, Path(tmp) / "site")
            for lang in ("", "zh/"):
                pages = {n: (out / lang / f"projects/{n}/index.html").read_text(encoding="utf-8") for n in ("3d-character-creation", "xl01-site-robot")}
                for name, other in (("3d-character-creation", "xl01-site-robot"), ("xl01-site-robot", "3d-character-creation")):
                    self.assertEqual(pages[name].count("data-result="), 1)
                    self.assertIn(f'data-result="wf-{name}/', pages[name])
                    self.assertIn(f'projects/{other}/"><strong>', pages[name])
                self.assertIn('id="xl01"', pages["3d-character-creation"])   # older links point here
                self.assertIn('data-xl01-act="wave"', pages["xl01-site-robot"])
            self.assertIn("projects/xl01-site-robot/", (out / "sitemap.xml").read_text(encoding="utf-8"))


class Story(unittest.TestCase):
    def test_renders_safely_and_numbers_steps_across_pictures(self):
        step = {"type": "steps", "items": [["<b>A", "do", "why"]], "items_zh": [["甲", "做", "因"]]}
        pr = {"story": [{"id": "how", "title": "How", "title_zh": "怎样", "blocks": [step, {"type": "text", "text": "x", "text_zh": "y"}, dict(step)]}]}
        page = site_pages.Page("en", "projects/x/", "https://example.org", "1")
        contents, body = site_pages.story(page, pr, "x")
        self.assertIn('href="#how"', contents)
        self.assertIn('<ol class="howto" start="2">', body)
        self.assertNotIn("<b>A", body)

    def test_comments_need_a_category_and_load_only_on_request(self):
        page = site_pages.Page("en", "projects/x/", "https://example.org", "1")
        c = {"repo": "a/b", "repo_id": "R", "category": "Announcements", "category_id": ""}
        self.assertEqual(site_pages.comments(page, {"preview": False, "comments": c}, "x"), "")
        html = site_pages.comments(page, {"preview": False, "comments": {**c, "category_id": "C"}}, "x")
        self.assertIn('data-category-id="C"', html)
        self.assertNotIn("<script", html)

    def test_missing_chinese_picture_and_unsafe_link_are_reported(self):
        blocks = [{"type": "text", "text": "x"}, {"type": "list", "items": ["a", "b"], "items_zh": ["甲"]},
                  {"type": "image", "src": "none.webp"}, {"type": "link", "url": "http://example.org", "label": "x", "label_zh": "y"}]
        errors = va.validate_story("w", {"story": [{"id": "a", "title": "T", "title_zh": "题", "blocks": blocks}]})
        self.assertEqual(len(errors), 5, errors)

    def test_clips_and_pickers_work_without_javascript(self):
        page = site_pages.Page("zh", "projects/x/", "https://example.com", "1")
        film = {"src": "a-en.mp4", "src_zh": "a-zh.mp4", "alt": "<x>", "size": [960, 540]}
        loop, sound = site_pages.clip(page, film), site_pages.clip(page, film, True)
        self.assertIn("media/a-zh.mp4", loop)
        self.assertIn(" muted loop data-loop controls", loop)
        self.assertNotIn("muted", sound)
        self.assertNotIn("autoplay", loop + sound)
        self.assertIn("&lt;x&gt;", loop)
        box = site_pages.picker(page, {"label": "L", "caption": "C", "items": [{"label": "1", "text": "first"}, {"label": "2", "text": "second"}]})
        self.assertNotIn("hidden", box)
        self.assertEqual(box.count('aria-pressed="true"'), 1)

    def test_picker_choices_need_both_languages_and_files(self):
        block = {"type": "picker", "label": "L", "label_zh": "标", "caption": "C", "caption_zh": "题", "items": [{"label": "one", "src": "none.mp4", "alt": "x", "alt_zh": "图"}]}
        errors = va.validate_story("w", {"story": [{"id": "a", "title": "T", "title_zh": "题", "blocks": [block]}]})
        self.assertEqual(len(errors), 3, errors)  # no Chinese label, no film, no still picture


class Traffic(unittest.TestCase):
    def test_daily_numbers_survive_the_14_day_window(self):
        old = {"days": {"2026-01-01": {"views": 5, "view_visitors": 2, "clones": 0, "cloners": 0}}}
        new = tr.merge(old, {"2026-01-20": {"views": 1, "view_visitors": 1, "clones": 0, "cloners": 0}})
        self.assertEqual(list(new["days"]), ["2026-01-01", "2026-01-20"])

    def test_partial_days_never_lower_a_saved_number(self):
        old = {"days": {"2026-01-01": {"views": 5, "view_visitors": 2, "clones": 1, "cloners": 1}}}
        self.assertEqual(tr.merge(old, {"2026-01-01": {"views": 3, "view_visitors": 2, "clones": 1, "cloners": 1}})["days"]["2026-01-01"]["views"], 5)

    def test_click_through_rate_needs_views(self):
        self.assertIsNone(tr.rate(3, 0))
        self.assertEqual(tr.rate(1, 4), 25.0)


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

    def test_packed_model_holds_only_its_model(self):
        good = (REPO / "dashboard/assets/media/nexbot.bin").read_bytes()
        with tempfile.TemporaryDirectory() as t:
            f = Path(t) / "assets" / "nexbot.bin"
            f.parent.mkdir()
            f.write_bytes(good)
            self.assertEqual(se.check([f]), ([], 1))
            f.write_bytes(gzip.compress(gzip.decompress(good) + b"extra"))
            self.assertEqual([x[2] for x in se.check([f])[0]], ["unexpected file type"])
            other = f.with_name("other.bin")
            other.write_bytes(good)
            self.assertEqual([x[2] for x in se.check([other])[0]], ["unexpected file type"])

    def test_repository_has_no_findings(self):
        self.assertEqual(se.check([ROOT])[0], [])

    def test_validator_rejects_bad_grade_and_preview(self):
        recs = cl.classify([record()], {"skill-x": {"visibility": "candidate", "category": "A"}}, {})
        assets, _ = cl.export(recs, {}, True)
        assets[0]["quality"] = {"score": None, "grade": "S"}
        with tempfile.TemporaryDirectory() as d, contextlib.redirect_stdout(io.StringIO()):
            cl.write_public(Path(d), assets, True, "2026-01-01")
            self.assertIn("skill-x: grade does not match score", va.validate(d))


class SummaryTest(unittest.TestCase):
    def test_every_public_project_has_a_summary_in_both_languages(self):
        texts = json.loads((REPO / "content" / "summaries.json").read_text(encoding="utf-8"))
        projects = {w["id"] for w in json.loads((REPO / "data" / "workflows.public.json").read_text(encoding="utf-8"))["assets"] if w.get("project") and w["id"].removeprefix("wf-") not in MERGED}
        self.assertEqual(set(texts), projects)
        for ident, x in texts.items():
            self.assertEqual(len(x["numbers"]), 3, ident)
            pairs = [x["problem"], x["limit"], *(x[k] for k in ("me", "ai") if k in x), *(n["label"] for n in x["numbers"])]
            for pair in pairs:
                self.assertTrue(pair["en"] and pair["zh"], ident)
                self.assertNotRegex(pair["en"], "[\u4e00-\u9fff]", ident)


class CoverTest(unittest.TestCase):
    def test_every_public_project_has_the_same_kind_of_cover(self):
        covers = json.loads((REPO / "content" / "covers.json").read_text(encoding="utf-8"))
        projects = {w["id"]: w for w in json.loads((REPO / "data" / "workflows.public.json").read_text(encoding="utf-8"))["assets"] if w.get("project") and w["id"].removeprefix("wf-") not in MERGED}
        self.assertEqual(set(covers), set(projects))
        for ident, c in covers.items():
            w, name = projects[ident], ident.removeprefix("wf-")
            self.assertTrue(c["kind"] and c["kind_zh"], ident)
            for f in (f"media/cover-{name}-en.webp", f"media/cover-{name}-zh.webp", f"og/{name}.png"):
                self.assertTrue((REPO / "dashboard" / "assets" / f).is_file(), f)
            self.assertLessEqual(len(w["description"].split()), 20, ident)
            self.assertLessEqual(len(w["description_zh"]), 42, ident)


if __name__ == "__main__":
    unittest.main()
