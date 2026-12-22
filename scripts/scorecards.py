"""The project self-check: scores, pass lines and the text of each project's section in its repository.

data/scorecards.json holds what was judged and found. Everything that can be calculated is calculated here, so a
page can never show a total that differs from its parts.

Usage: python scripts/scorecards.py [--check]     write the sections in the READMEs, or only check them
"""
import sys

from common import DATA, REPO, load, utf8_stdout

AREAS = {"Documentation": 15, "Reproducibility": 20, "Testing": 20, "Business value": 20, "Security": 15, "Maintainability": 10}
AREAS_ZH = {"Documentation": "文档完整性", "Reproducibility": "可复现性", "Testing": "测试", "Business value": "业务价值", "Security": "安全", "Maintainability": "可维护性"}
START, END = "<!-- self-check:start -->", "<!-- self-check:end -->"
SITE = "https://wxl0304.github.io/"


def line(data, card):
    return data["base"] + sum(data["factors"][f]["points"] for f in card["raise"])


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


def passed(data, card):
    """The total reaches the line and every must-pass check is met: a high total cannot hide a failed one."""
    return total(data, card) >= line(data, card) and all(m["ok"] for m in card["must"])


def improvements(data, card):
    """Lost points first, largest gain first, then what would make the project better without changing the score."""
    lost = sorted((c for a in areas(data, card) for c in a[4]), key=lambda c: -c[2])
    return [(f"{card['missed'][c[0]][0]} (+{c[2]})", f"{card['missed'][c[0]][1]}（+{c[2]}）") for c in lost] + [tuple(i) for i in card["improve"]]


def problems(data):
    out = []
    for kind, checks in data["checklists"].items():
        for area, top in AREAS.items():
            if area != "Business value" and sum(c[2] for c in checks if c[1] == area) != top:
                out.append(f"{kind}: {area} does not add up to {top}")
    for card in data["projects"]:
        keys = {c[0] for c in data["checklists"][card["kind"]]}
        if set(card["missed"]) - keys:
            out.append(f"{card['id']}: unknown check")
        if not 0 <= card["business"]["points"] <= AREAS["Business value"] or not card["must"] or not card["improve"]:
            out.append(f"{card['id']}: incomplete")
    return out


def markdown(data, card):
    got, need, ok = total(data, card), line(data, card), passed(data, card)
    raised = "".join(f", +{data['factors'][f]['points']} because {data['factors'][f]['text']}" for f in card["raise"])
    out = [START, "## Self-check", "", f"**{got} of 100. Pass line: {need}. {'Passed' if ok else 'Below the line'}** (checked {data['updated']}).", "",
           f"{card['why']} The line starts at {data['base']} for every project{raised}.", "",
           "| Area | Score | Met | Missing |", "|---|---:|---|---|"]
    for area, points, top, good, bad in areas(data, card):
        met = card["business"]["text"] if area == "Business value" else ", ".join(f"{c[3]} {c[2]}" for c in good)
        miss = f"More evidence of real use {top - points}" if area == "Business value" else ", ".join(f"{c[3]} {c[2]}" for c in bad)
        out.append(f"| {area} | {points}/{top} | {met or '-'} | {miss or '-'} |")
    out += ["", "Must pass, whatever the total:", ""] + [f"- {'Met' if m['ok'] else 'Not met'}: {m['text']}. {m['proof']}." for m in card["must"]]
    out += ["", "Room to improve:", ""] + [f"- {en}" for en, _ in improvements(data, card)]
    return "\n".join(out + ["", f"[How projects are scored]({SITE}projects/#self-check)", END])


def place(text, block, before=("## Limits", "## License")):
    """Replace the section between the markers, or insert it before the first of these headings."""
    if START in text:
        return text[:text.index(START)] + block + text[text.index(END) + len(END):]
    at = min((text.index(f"\n{h}") for h in before if f"\n{h}" in text), default=len(text))
    return text[:at].rstrip("\n") + f"\n\n{block}\n" + text[at:]


def main(argv=None):
    utf8_stdout()
    data, check, stale = load(DATA / "scorecards.json"), "--check" in (sys.argv[1:] if argv is None else argv), 0
    for card in data["projects"]:
        print(f"{card['name']}: {total(data, card)}/100, line {line(data, card)}, {'passed' if passed(data, card) else 'below'}")
        repo = card.get("repo")
        folder = next((f for f in (REPO.parent / "showcase" / str(repo), REPO.parent / str(repo)) if f.is_dir()), None)
        if not repo or folder is None:
            continue
        raw = (folder / "README.md").read_bytes().decode("utf-8")
        new = place(raw.replace("\r\n", "\n"), markdown(data, card))
        if new != raw.replace("\r\n", "\n"):
            stale += 1
            if not check:
                (folder / "README.md").write_bytes((new.replace("\n", "\r\n") if "\r\n" in raw else new).encode("utf-8"))
    print(f"{stale} README(s) {'out of date' if check else 'updated'}.")
    return int(check and stale > 0)


if __name__ == "__main__":
    sys.exit(main())
