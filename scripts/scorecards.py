"""Project evaluation: is each project doing what it was meant to do?

data/scorecards.json holds each project's goal, targets, measured values, evidence, gates and corrective actions.
Everything that can be calculated is calculated here, so a page can never show a result that differs from its data.
Two scores are kept apart: performance (targets against measured values) and delivery (how well the work is documented,
tested and secured). data/scorecard_history.json keeps every evaluation.

Usage: python scripts/scorecards.py            write the README sections and docs/scorecards.md
       python scripts/scorecards.py --check    only check that they are up to date
       python scripts/scorecards.py --check --zh   the same, with the scores printed in Chinese
       python scripts/scorecards.py --record   add today's evaluation to the history, once for each change
       python scripts/scorecards.py --due      fail when an evaluation is overdue
       python scripts/scorecards.py --new ID   print an empty scorecard for a new project
"""
import datetime as dt
import re
import sys

from common import DATA, REPO, dumps, load, save_if_changed, sha, utf8_stdout

AREAS = {"Documentation": 15, "Reproducibility": 20, "Testing": 20, "Business value": 20, "Security": 15, "Maintainability": 10}
AREAS_ZH = {"Documentation": "文档完整性", "Reproducibility": "可复现性", "Testing": "测试", "Business value": "业务价值", "Security": "安全", "Maintainability": "可维护性"}
YOUTUBE = "https://youtu.be/"
START, END = "<!-- self-check:start -->", "<!-- self-check:end -->"
SITE = "https://wxl0304.github.io/"
HISTORY = DATA / "scorecard_history.json"
STATUS_ZH = {"On track": "符合预期", "Attention": "需要关注", "Blocked": "已拦截", "Blocked: review again": "已拦截，需重新评审", "Unverified": "缺少依据",
             "Not evaluated": "尚未评估", "Evaluation overdue": "评估已过期", "Not started": "尚未开始", "Met": "达标", "Below target": "未达标", "Waived": "已免去"}


# Delivery: the 100-point project check

def line(data, card):
    """A line set by the project's own rules wins; otherwise the shared base plus the risks that apply."""
    return card.get("line") or data["base"] + sum(data["factors"][f]["points"] for f in card["raise"])


def areas(data, card):
    """[(area, points, maximum, checks that passed, checks that did not)]; a check is (key, area, points, en, zh)."""
    out = []
    for area, top in AREAS.items():
        checks = [c for c in data["checklists"][card["kind"]] if c[1] == area]
        good = [c for c in checks if c[0] not in card["missed"]]
        points = card["business"]["points"] if area == "Business value" else sum(c[2] for c in good)
        out.append((area, points, top, good, [c for c in checks if c[0] in card["missed"]]))
    return out


def total(data, card):
    return sum(a[1] for a in areas(data, card))


def deductions(data, card):
    """[(area, points lost, {why, fix, done})], in the order of the areas, largest loss first."""
    out = []
    for area, _, _, _, bad in areas(data, card):
        lost = card["business"]["lost"] if area == "Business value" else [{"points": c[2], **card["missed"][c[0]]} for c in bad]
        out += [(area, x["points"], x) for x in sorted(lost, key=lambda x: -x["points"])]
    return out


def open_actions(data, card):
    """Corrective actions still open, plus delivery points still to win back."""
    return sum(a["status"] == "Open" for a in card["actions"]) + len(deductions(data, card))


# Performance: targets against measured values

def share(m):
    """How much of the target was reached, from 0 to 1. Without a value or evidence nothing is earned."""
    if m.get("value") is None or not m.get("evidence"):
        return 0
    if m["better"] == "down":
        return 1 if m["value"] <= m["full"] else m["full"] / m["value"]
    return min(1, m["value"] / m["full"])


def metric_status(m):
    if m.get("waived"):
        return "Waived"
    if m.get("value") is None:
        return "Not evaluated"
    if not m.get("evidence"):
        return "Unverified"
    met = m["value"] >= m["need"] if "need" in m else share(m) == 1   # need: the target, where full marks lie above it
    return "Met" if met else "Below target"


def audience(items):
    """Views for each video, the share of a video that was watched, and how often a shown cover was opened (both in percent)."""
    seconds = lambda v: int(v["length"].split(":")[0]) * 60 + int(v["length"].split(":")[1])
    offered, shown = sum(v["views"] * seconds(v) for v in items), sum(v["shown"] for v in items)
    return {"yt_views": sum(v["views"] for v in items) / len(items), "yt_watched": sum(v["views"] * seconds(v) * v["watched"] for v in items) / max(offered, 1),
            "yt_opened": sum(v["shown"] * v["opened"] for v in items) / max(shown, 1)}


def weights(card):
    """{metric: weight}, adding up to 100. A waived metric has none; metrics without weights count the same."""
    active = [m for m in card["metrics"] if not m.get("waived")]
    whole = sum(m.get("weight", 1) for m in active)
    return {m["id"]: 100 * m.get("weight", 1) / whole for m in active}


def performance(card):
    w = weights(card)
    return int(sum(w[m["id"]] * share(m) for m in card["metrics"] if m["id"] in w) + 1e-6)   # never rounded up


def evaluate(data, card, today=None):
    """The one result shown everywhere. Invalid data is refused, never scored."""
    if "metrics" not in card or not any("value" in m for m in card["metrics"]):
        return {"status": "Not started", "line": card.get("line")}
    bad = card_problems(data, card)
    if bad:
        raise ValueError("; ".join(bad))
    today = str(today or dt.date.today())
    states = [metric_status(m) for m in card["metrics"]]
    got, made, need = performance(card), total(data, card), line(data, card)
    if any(g["ok"] is False for g in card["gates"]):
        status = "Blocked: review again" if card.get("published") else "Blocked"
    elif card["next"] < today:
        status = "Evaluation overdue"
    elif all(s in ("Not evaluated", "Waived") for s in states) or any(g["ok"] is None for g in card["gates"]):
        status = "Not evaluated"
    elif "Unverified" in states or any(not g["proof"] for g in card["gates"]):
        status = "Unverified"
    else:
        status = "On track" if min(got, made) >= need else "Attention"
    return {"status": status, "performance": got, "delivery": made, "line": need, "missing": states.count("Not evaluated"), "measured": len(states) - states.count("Not evaluated") - states.count("Waived")}


def printed(card, r, zh=False):
    """The line this script prints for one project. The home page shows the same lines."""
    if zh:
        return f"{card['name_zh']}：{STATUS_ZH[r['status']]}；实际表现 {r['performance']}，交付质量 {r['delivery']}，及格线 {r['line']}"
    return f"{card['name']}: {r['status']}; performance {r['performance']}, delivery {r['delivery']}, line {r['line']}"


def may_publish(data, card, today=None):
    """Only a project that is on track may go online. Projects online before the rule stay, with their gaps shown."""
    return bool(card.get("published") and card["published"] < data["rule_date"]) or evaluate(data, card, today)["status"] == "On track"


# Checks

def metric_problems(who, metrics):
    out, ids = [], [m["id"] for m in metrics]
    given = [m["weight"] for m in metrics if "weight" in m]
    if not metrics:
        return [f"{who}: no metrics"]
    if len(set(ids)) != len(ids):
        out.append(f"{who}: a metric is used twice")
    if given and (len(given) != len(metrics) or sum(given) != 100 or min(given) <= 0):
        out.append(f"{who}: weights do not add up to 100")
    for m in metrics:
        if not all(m.get(k) for k in ("text", "text_zh", "target", "target_zh")):
            out.append(f"{who}: {m['id']} needs a text and a target in both languages")
        v = m.get("value")
        if v is not None and (v < 0 or m["better"] not in ("up", "down") or m.get("full") is None or (m["better"] == "up" and m["full"] <= 0) or v > m.get("max", v)):
            out.append(f"{who}: {m['id']} has an impossible value")
    return out


def card_problems(data, card):
    who, keys = card.get("id", card["name"]), {c[0] for c in data["checklists"][card["kind"]]}
    out = metric_problems(who, card["metrics"])
    if set(card["missed"]) - keys:
        out.append(f"{who}: unknown check")
    if card["business"]["points"] < 0 or card["business"]["points"] + sum(x["points"] for x in card["business"]["lost"]) != AREAS["Business value"]:
        out.append(f"{who}: business value points and deductions do not add up to {AREAS['Business value']}")
    out += [f"{who}: {area} needs a reason for its score in both languages" for area in AREAS if not all(card["reasons"].get(area, {}).get(k) for k in ("text", "text_zh"))]
    out += [f"{who}: a deduction needs a cause, an improvement and a finish test in both languages" for x in [*card["missed"].values(), *card["business"]["lost"]]
            if not all(x.get(k + z) for k in ("why", "fix", "done") for z in ("", "_zh"))]
    if not all(card.get(k) for k in ("goal", "rule", "gates", "evaluated", "next")):
        out.append(f"{who}: needs a goal, the origin of its rules, gates and evaluation dates")
    if "videos" in card:
        items = card["videos"]["items"]
        if not items or len({v["id"] for v in items}) != len(items) or any(not re.fullmatch(r"[\w-]{11}", v["id"]) or not all(v.get(k) for k in ("date", "length", "title", "title_zh")) for v in items):
            out.append(f"{who}: every published video needs its own YouTube id, a date, a length and a title in both languages")
        real = audience(items)
        out += [f"{who}: {m['id']} is {m['value']} but the YouTube records of its videos give {real[m['id']]:.1f}" for m in card["metrics"] if m["id"] in real and m["value"] != round(real[m["id"]], 1)]
    fixed = {a["metric"] for a in card["actions"]}
    out += [f"{who}: {m['id']} missed its target and needs a corrective action" for m in card["metrics"] if metric_status(m) in ("Below target", "Not evaluated", "Unverified") and m["id"] not in fixed]
    return out


def rules(data):
    """A fingerprint of everything that decides a score, but not the measured values."""
    pick = lambda c: [c.get("id", c["name"]), c.get("line"), c.get("raise"), [[m.get(k) for k in ("id", "text", "target", "better", "full", "need", "max", "weight")] for m in c["metrics"]], [g["text"] for g in c.get("gates", [])]]
    return sha([data["base"], data["business_rule"], data["factors"], data["checklists"], AREAS, [pick(c) for c in data["projects"] + data["planned"]]])[:12]


def snapshot(data, card, today=None):
    r = evaluate(data, card, today)
    return {"id": card["id"], "date": card["evaluated"], "version": data["versions"][-1]["version"], **{k: r[k] for k in ("performance", "delivery", "line", "status")},
            "values": {m["id"]: m.get("value") for m in card["metrics"]}}


def record(data, history):
    """Add an evaluation only when it differs from the project's last one. Older entries are never changed."""
    added = []
    for card in data["projects"]:
        entry = snapshot(data, card, card["evaluated"])
        if entry != next((h for h in reversed(history) if h["id"] == card["id"]), None):
            added.append(entry)
    return history + added


def problems(data, history=None, projects=None, planned=None):
    """projects and planned: the ids and names that need a scorecard before they may exist."""
    out = []
    for kind, checks in data["checklists"].items():
        for area, top in AREAS.items():
            if area != "Business value" and sum(c[2] for c in checks if c[1] == area) != top:
                out.append(f"{kind}: {area} does not add up to {top}")
    for card in data["projects"]:
        bad = card_problems(data, card)
        out += bad
        if not bad and not may_publish(data, card, card["evaluated"]):
            out.append(f"{card['id']}: is below its line and may not be published yet")
    for card in data["planned"]:
        out += metric_problems(card["name"], card["metrics"])
        if any("value" in m for m in card["metrics"]):
            out.append(f"{card['name']}: has not started, so it cannot have results")
    waiting = {c["id"] for c in data.get("waiting", [])}
    out += [f"{c['id']}: waits for its first evaluation and needs a reason in both languages and a date" for c in data.get("waiting", []) if not all(c.get(k) for k in ("name", "name_zh", "reason", "reason_zh", "by"))]
    out += [f"{i}: has a scorecard, so it is no longer waiting" for i in sorted(waiting & {c["id"] for c in data["projects"]})]
    out += [f"{i}: has no scorecard" for i in sorted(set(projects or []) - {c["id"] for c in data["projects"]} - waiting)]
    out += [f"{n}: is planned but has no evaluation baseline" for n in sorted(set(planned or []) - {c["name"] for c in data["planned"]})]
    if data["versions"][-1]["rules"] != rules(data):
        out.append("the scoring rules changed: add a new entry to versions, with the reason, and have it approved")
    if history is not None and record(data, history) != history:
        out.append("the latest evaluation is not in the history: run scorecards.py --record")
    return out


def marker(card, r):
    return f'{card["id"]}/{r["performance"]}/{r["delivery"]}/{r["line"]}/{r["status"]}'


def page_problems(folder, data):
    """Every project page and the overview show exactly what the data says."""
    out = []
    for lang in ("", "zh/"):
        for card in data["projects"]:
            want = marker(card, evaluate(data, card))
            for page in (f"{lang}projects/index.html", f"{lang}projects/{card['id'].removeprefix('wf-')}/index.html"):
                f = folder / page
                shown = re.findall(rf'data-result="({re.escape(card["id"])}/[^"]*)"', f.read_text(encoding="utf-8")) if f.is_file() else []
                if not shown or set(shown) != {want}:
                    out.append(f"{page}: shows {shown or 'no result'} but the data says {want}")
    return out


# Markdown for the READMEs and docs/scorecards.md

def markdown(data, card, heading="##"):
    r, w = evaluate(data, card), weights(card)
    cell = lambda t: str(t).replace("|", "/")
    out = [f"{heading} Project evaluation", "", f"**{r['status']}. Performance {r['performance']}, delivery {r['delivery']}, pass line {r['line']}** (each out of 100, evaluated {card['evaluated']}, next {card['next']}).", "",
           f"Goal: {card['goal']}", "", card["rule"], "", "| Measure | Weight | Target | Measured | Points | Result | Evidence |", "|---|---:|---|---|---:|---|---|"]
    for m in card["metrics"]:
        x = w.get(m["id"])
        out.append(f"| {cell(m['text'])} | {f'{x:.0f}' if x else '-'} | {cell(m['target'])} | {cell(m['actual'] or '-')} | {f'{x * share(m):.1f}' if x else '-'} | {metric_status(m)} | {cell(m['evidence'])} |")
    out += ["", "Gates, which no score can replace:", ""] + [f"- {'Not evaluated' if g['ok'] is None else 'Met' if g['ok'] else 'Not met'}: {g['text']}. {g['proof']}." for g in card["gates"]]
    out += (["", "| Gap | Cause | Corrective action | Done when | Status |", "|---|---|---|---|---|"] if card["actions"] else ["", "Gaps: none. Every target is met."]) + ["| " + " | ".join(cell(a[k]) for k in ("issue", "cause", "action", "done_when", "status")) + " |" for a in card["actions"]]
    out += ["", f"Delivery, {r['delivery']} of 100:", "", "| Area | Score | Reason |", "|---|---:|---|"]
    for area, points, top, _, _ in areas(data, card):
        out.append(f"| {area} | {points}/{top} | {cell(card['reasons'][area]['text'])} |")
    out += ["", "Where points were lost, and how to win them back:", "", "| Area | Points | Why | Improvement | Done when |", "|---|---:|---|---|---|"]
    out += [f"| {area} | -{points} | " + " | ".join(cell(x[k]) for k in ("why", "fix", "done")) + " |" for area, points, x in deductions(data, card)]
    return "\n".join(out)


def published_videos(card):
    v = card.get("videos")
    return ["## Published on YouTube", "", v["text"].replace(" shown above", ""), "", f"YouTube Studio records up to {v['asof']}:", ""] + [f"- [{x['title']}]({YOUTUBE}{x['id']}) ({x['length']}, {x['date']}): {x['views']} views, {x['watched']}% watched, cover opened {x['opened']}% of the time" for x in v["items"]] + [""] if v else []


def section(data, card):
    return "\n".join([START, *published_videos(card), markdown(data, card), "", f"[How projects are evaluated]({SITE}projects/#self-check)", END])


def register(data):
    """docs/scorecards.md: every scorecard and every open corrective action in one file."""
    out = ["# Project scorecards", "", "Written by `scripts/scorecards.py` from `data/scorecards.json`. See the [evaluation process](project-evaluation.md).", "",
           "| Project | Status | Performance | Delivery | Pass line | Open actions | Next evaluation |", "|---|---|---:|---:|---:|---:|---|"]
    for c in data["projects"]:
        r = evaluate(data, c)
        out.append(f"| {c['name']} | {r['status']} | {r['performance']} | {r['delivery']} | {r['line']} | {open_actions(data, c)} | {c['next']} |")
    out += [f"| {c['name']} | Not evaluated | - | - | - | - | {c['by']} |" for c in data.get("waiting", [])]
    out += [f"| {c['name']} | Not started | - | - | {c['line']} | - | - |" for c in data["planned"]]
    for c in data["projects"]:
        out += ["", f"## {c['name']}", "", markdown(data, c, "###")]
    for c in data.get("waiting", []):
        out += ["", f"## {c['name']}", "", f"Not evaluated yet. {c['reason']} First evaluation by {c['by']}."]
    for c in data["planned"]:
        out += ["", f"## {c['name']}", "", f"Not started, so there is no score. Pass line {c['line']}. Goal: {c['goal']}", "", "| Measure | Target |", "|---|---|"] + [f"| {m['text']} | {m['target']} |" for m in c["metrics"]]
    return "\n".join(out) + "\n"


def place(text, block, before=("## Limits", "## License")):
    """Replace the section between the markers, or insert it before the first of these headings."""
    if START in text:
        return text[:text.index(START)] + block + text[text.index(END) + len(END):]
    at = min((text.index(f"\n{h}") for h in before if f"\n{h}" in text), default=len(text))
    return text[:at].rstrip("\n") + f"\n\n{block}\n" + text[at:]


def blank(ident):
    """An unfinished scorecard. It fails the checks until every field is filled in."""
    return {"id": ident, "name": "", "name_zh": "", "kind": "repo", "raise": [], "missed": {}, "reasons": {}, "business": {"points": 0, "lost": []}, "improve": [],
            "goal": "", "goal_zh": "", "rule": "", "rule_zh": "", "metrics": [], "gates": [], "actions": [], "published": None, "evaluated": "", "next": ""}


def main(argv=None):
    utf8_stdout()
    args = sys.argv[1:] if argv is None else argv
    if "--new" in args:
        print(dumps(blank(args[args.index("--new") + 1])))
        return 0
    data, check, stale = load(DATA / "scorecards.json"), "--check" in args, 0
    if "--record" in args:
        old = load(HISTORY, [])
        new = record(data, old)
        save_if_changed(HISTORY, new)
        print(f"{len(new) - len(old)} evaluation(s) added to the history.")
        return 0
    if "--due" in args:
        late = [c["name"] for c in data["projects"] if evaluate(data, c)["status"] == "Evaluation overdue"]
        late += [c["name"] for c in data.get("waiting", []) if c["by"] < str(dt.date.today())]
        print("Overdue: " + ", ".join(late) if late else "No evaluation is overdue.")
        return int(bool(late))
    files = [(REPO / "docs" / "scorecards.md", lambda old: register(data))]
    for card in data["projects"]:
        r = evaluate(data, card)
        print(printed(card, r, "--zh" in args))
        repo = card.get("repo")
        folder = next((f for f in (REPO.parent / "showcase" / str(repo), REPO.parent / str(repo)) if f.is_dir()), None)
        if repo and folder:
            files.append((folder / "README.md", lambda old, card=card: place(old, section(data, card))))
    for path, make in files:
        raw = path.read_bytes().decode("utf-8") if path.exists() else ""
        old = raw.replace("\r\n", "\n")
        new = make(old)
        if new != old:
            stale += 1
            if not check:
                path.write_bytes((new.replace("\n", "\r\n") if "\r\n" in raw else new).encode("utf-8"))
    print(f"{stale} file(s) {'out of date' if check else 'updated'}.")
    return int(check and stale > 0)


if __name__ == "__main__":
    sys.exit(main())
