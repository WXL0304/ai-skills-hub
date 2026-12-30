"""Page templates for XLWave Labs. Pure functions: public data in, HTML out (standard library only).

Every page exists in English at / and in Chinese at /zh/. Text comes from the approved data files and is
escaped on the way in. The pages work without JavaScript; app.js adds filters, copy buttons and the theme.
"""
import csv
import inspect
import json
from pathlib import Path
import re
from datetime import date
from html import escape

import pixel
import scorecards as sc
from common import MERGED, REPO

REPO_URL = "https://github.com/WXL0304/ai-skills-hub"
SITE = "https://wxl0304.github.io/"   # this site; old links to it are written as links inside the site
LAB = "XLWave Labs"
NAV = [("", "Overview", "概览"), ("skills/", "Skills", "技能"), ("projects/", "Projects", "项目"), ("workflows/", "Workflows", "工作流"),
       ("research/", "Research", "研究"), ("activity/", "Activity", "动态"), ("about/", "About", "关于")]
POSITION = ("AI Automation, Project Management, and Applied AI Research.", "AI 自动化、项目管理与应用型 AI 研究。")
ZH = {
    "Working prototype": "可运行原型", "Released": "已发布", "In development": "开发中", "Planned": "计划中", "Archived": "已归档", "Next": "下一步", "On hold": "暂缓", "MVP complete": "MVP 已完成",
    "Verified": "已验证", "Partially Tested": "部分测试", "Untested": "未测试", "Failed": "失败", "Blocked": "受阻",
    "Official": "官方", "Custom": "原创", "Third-Party": "第三方", "Unknown": "未知", "Unrated": "未评级", "All rights reserved": "保留所有权利",
    "Release": "版本发布", "New skill": "新技能", "Milestone": "项目里程碑", "Research": "研究文章", "Test result": "测试结果",
    "clarity": "明确性", "reusability": "可复用性", "automation": "自动化", "documentation": "文档", "testing": "测试", "safety": "安全",
}


class Page:
    """Language, link depth and escaping for one page."""

    def __init__(self, lang, path, base, version):
        self.zh, self.base, self.version = lang == "zh", base, version
        self.home = "../" * path.count("/")                 # this language's home page
        self.root = self.home + ("../" if self.zh else "")  # files shared by both languages

    def t(self, en, zh=None):
        return escape((ZH.get(en, en) if zh is None else zh) if self.zh else en)

    def raw(self, o, key):
        return (self.zh and o.get(key + "_zh")) or o.get(key) or ""

    def v(self, o, key):
        return escape(str(self.raw(o, key)))

    def url(self, path):
        return self.home + path or "./"

    def asset(self, name):
        return f"{self.root}assets/{name}?v={self.version}"

    def icon(self, name):
        return f'<svg class="icon" aria-hidden="true"><use href="{self.asset("icons.svg")}#{name}"/></svg>'

    def out(self, url, text, event="", cls=""):
        return f'<a{attr("class", cls)} href="{escape(url)}" rel="noopener"{attr("data-event", event)}>{text}</a>'

    def link(self, url, text, event=""):
        """A link from the data: outside addresses open as such, addresses on this site stay inside it (and in this language)."""
        if url.startswith(SITE):
            url = url[len(SITE):]
        return self.out(url, text, event) if url.startswith("https://") else f'<a href="{escape(self.url(url))}">{text}</a>'


# Small helpers

def attr(name, value):
    return f' {name}="{value}"' if value else ""


def tone(value):
    return value.split()[0].lower()


def slug(w):
    return w["id"].removeprefix("wf-")


def when(o):
    return f'<time datetime="{o["date"]}">{o["date"]}</time>' if o.get("date") else ""


def score_text(p, a):
    q = a["quality"]
    return p.t("Unrated") if q["score"] is None else f"{q['grade']} {q['score']}"


def bullets(items):
    return "<ul>" + "".join(f"<li>{escape(x)}</li>" for x in items) + "</ul>"


def status(p, value):
    return f'<span class="status s-{tone(value)}">{p.t(value)}</span>'


def tested(p, a):
    return f'<span class="t-{tone(a["test_status"])}">{p.t(a["test_status"])}</span>'


def keep(path, name):
    """Where app.js puts the star that saves this item in the visitor's own browser. Without JavaScript there is no star."""
    return f' data-save="{escape(path)}" data-save-name="{escape(name)}"'


def section(title, body, more_link="", ident=""):
    return f'<section{attr("id", ident)}><div class="head"><h2>{title}</h2>{more_link}</div>{body}</section>'


def intro(title, text):
    return f'<div class="intro"><h1>{title}</h1><p>{text}</p></div>'


def more(p, path, en, zh):
    return f'<a class="more" href="{p.url(path)}">{p.t(en, zh)}{p.icon("arrow")}</a>'


def picture(p, media, first=False, alt=None):
    text = p.v(media, "alt") if alt is None else alt
    w, h = media.get("size", (1200, 750))
    return (f'<img src="{p.asset("media/" + p.raw(media, "src"))}" alt="{text}" width="{w}" height="{h}" '
            f'{"fetchpriority" if first else "loading"}="{"high" if first else "lazy"}" decoding="async">')


def clip(p, b, sound=False):
    """A short film beside a still picture of the same name. Silent clips loop on their own unless the reader prefers less motion, and can be paused."""
    src, (w, h) = p.raw(b, "src"), b.get("size", (1200, 750))
    film = (f'<video{"" if sound else " muted loop data-loop"} controls playsinline preload="none" width="{w}" height="{h}" '
            f'poster="{p.asset("media/" + src.replace(".mp4", ".webp"))}" aria-label="{p.v(b, "alt")}"><source src="{p.asset("media/" + src)}" type="video/mp4"></video>')
    return film if sound else f'<div class="loop">{film}<button type="button" data-play="{p.t("Play", "播放")}" data-pause="{p.t("Pause", "暂停")}">{p.t("Play", "播放")}</button></div>'


def count_en(n, word):
    return f"{n} {word}{'' if n == 1 else 's'}"


def count(p, n, en, zh):
    return p.t(count_en(n, en), f"{n} {zh}")


def install_command(a):
    """Only for skills whose source and license are in this repository."""
    folder = REPO / "skills" / a["name"]
    ours = a["source"] == "Custom" and a["license"] == "MIT" and a["source_url"] == f"{REPO_URL}/tree/main/skills/{a['name']}"
    if ours and (folder / "SKILL.md").exists():
        return f"git clone --depth 1 {REPO_URL}.git && mkdir -p ~/.claude/skills && cp -r ai-skills-hub/skills/{a['name']} ~/.claude/skills/"
    return None


# Activity: dated events taken only from published releases, recorded tests, skill versions, notes and milestones

def activity(d):
    names = {a["id"]: a["name"] for a in d["skills"] + d["workflows"]}
    out = []

    def add(kind, date, name, text, url, name_zh=None, text_zh=None):
        out.append({"kind": kind, "date": date, "name": name, "name_zh": name_zh, "text": text, "text_zh": text_zh, "url": url})
    for r in d["releases"]:
        add("Release", r["date"], f"{r['repo']} {r['tag']}", "Published on GitHub.", r["url"], None, "已在 GitHub 发布。")
    for m in reversed(d["site"].get("milestones", [])):    # added at the end of the list, so of one day the last comes first
        add("Milestone", m["date"], m["name"], m["summary"], f"projects/{m['project'].removeprefix('wf-')}/", m.get("name_zh"), m.get("summary_zh"))
    for k in d["site"].get("knowledge", []):
        if k.get("date"):
            add("Research", k["date"], k["name"], k["summary"], k["url"], k.get("name_zh"), k.get("summary_zh"))
    for a in d["skills"]:
        if install_command(a):
            add("New skill", a["last_updated"], f"{a['name']} {a['version']}", a["description"], f"skills/#{a['id']}", None, a.get("description_zh"))
    for e in d["evaluations"]:
        if e["id"] in names:
            add("Test result", e["date"], names[e["id"]], f"{e['passed']} of {e['tests']} automated tests passed.", f"skills/#{e['id']}",
                None, f"{e['tests']} 项自动测试中通过 {e['passed']} 项。")
    return sorted(out, key=lambda x: x["date"], reverse=True)


def feed(p, items, heading="h3"):
    def row(i):
        name = p.v(i, "name")
        link = p.link(i["url"], name, "activity-out")
        return (f'<li data-kind="{i["kind"]}">{when(i)}<span class="kind">{p.t(i["kind"])}</span>'
                f'<div><{heading}>{link}</{heading}><p>{p.v(i, "text")}</p></div></li>')
    return '<ol class="feed">' + "".join(map(row, items)) + "</ol>"


def knowledge(p, items):
    return '<ul class="notes">' + "".join(
        f'<li><h3>{p.link(k["url"], p.v(k, "name"), "research-out")}</h3><p>{p.v(k, "summary")}</p>{when(k)}</li>' for k in items) + "</ul>"


def roadmap(p, items):
    return '<ul class="notes">' + "".join(f'<li>{status(p, r["status"])}<h3>{p.v(r, "name")}</h3><p>{p.v(r, "summary")}</p></li>' for r in items) + "</ul>"


def flow(p, steps, label):
    return f'<ol class="flow" aria-label="{label}">' + "".join(f"<li>{escape(s)}</li>" for s in steps) + "</ol>"


# Overview

def cover(p, d, w, level):
    """The same cover for every project: kind and name on the left, real output on the right. The name is the card's heading and link.
    content/covers.json gives the kind; the picture is made by scripts/covers. A project without them gets its first picture."""
    name, c, lang = slug(w), d["covers"].get(w["id"], {}), "zh" if p.zh else "en"
    shot = f"media/cover-{name}-{lang}.webp"
    if not (REPO / "dashboard" / "assets" / shot).is_file():
        shot = "media/" + p.raw(w["project"]["media"][0], "src")
    title = p.v(w, "name").replace("LinkedIn ", "LinkedIn <br>")   # Chinese lines can break anywhere, so say where
    kind = f'<p class="kind">{p.v(c, "kind")}</p>' if c else ""
    return (f'<figure class="cover shot"><div>{kind}<{level}><a href="{p.url(f"projects/{name}/")}" data-event="project/{name}">{title}</a></{level}></div>'
            f'<img src="{p.asset(shot)}" alt="" width="720" height="720" loading="lazy" decoding="async"></figure>')


def project_card(p, d, w, level="h3", more="", attrs="", star=False):
    pr = w["project"]
    if star:
        attrs += keep(f"projects/{slug(w)}/", p.raw(w, "name"))
    return (f'<article class="project"{attrs}>{cover(p, d, w, level)}<div>{status(p, pr.get("status", "In development"))}'
            f'<p>{p.v(w, "description")}</p><p class="proof">{p.v(pr, "headline")}</p>{more}</div></article>')


# Overview: the one showcase page. A living sky behind it (showcase.js), pixel display type and glass cards.
# Everything below is plain HTML first; the script only adds motion, the typing placeholder and the sky.

TASKS = [("Turn a meeting transcript into minutes, with every number checked", "把会议记录整理成纪要，并核对每个数字", "meeting"),
         ("Check a paperback interior PDF before it goes to print", "付印前检查平装书内页 PDF", "kdp"),
         ("Rank a project's risks, with owners and due dates", "列出项目风险，排好优先级并指定负责人和期限", "risk"),
         ("Research a carbon market with every figure sourced", "研究碳市场，每个数字都有来源", "carbon"),
         ("Turn a report into an animated explainer video", "把一份报告做成动画科普视频", "animation")]


def composer(p):
    prompts = json.dumps([{"text": zh if p.zh else en, "q": q} for en, zh, q in TASKS], ensure_ascii=False)
    chips = "".join(f'<li><a href="{p.url("skills/")}?q={q}">{p.t(en, zh)}</a></li>' for en, zh, q in TASKS[:3])
    return (f'<form class="composer" action="{p.url("skills/")}" method="get" role="search">'
            f'<label class="sr" for="task">{p.t("Describe a task", "描述一个任务")}</label>'
            f'<input id="task" name="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="{p.t(TASKS[0][0], TASKS[0][1])}" data-prompts="{escape(prompts)}">'
            f'<button type="submit" class="send">{p.icon("arrow")}<span class="sr">{p.t("Search the skills", "搜索技能")}</span></button>'
            f'<p class="hint"><kbd>Enter</kbd> {p.t("searches the skills library", "搜索技能库")}</p></form>'
            f'<ul class="tries" aria-label="{p.t("Try a task", "试试这些任务")}">{chips}</ul>')


def try_card(p, d):
    """Recorded answers of the meeting copilot. Radio buttons and CSS switch them, so it works without JavaScript."""
    k, lang = d["lab"]["try"], "zh" if p.zh else "en"
    picks = "".join(f'<input type="radio" name="ask" id="ask{i}"{" checked" if i == 1 else ""}><label for="ask{i}">{escape(x["q"][lang])}</label>'
                    for i, x in enumerate(k["items"], 1))
    kinds = {"answer": ("Approved answer", "已批准的回答"), "fallback": ("Polite delay", "礼貌延后"), "silent": ("Stays silent", "保持安静"), "flaw": ("Right fact, clumsy wording", "事实对，措辞笨拙")}
    answers = "".join(f'<p class="ans a{i} k-{x["kind"]}"><span class="kind">{p.t(*kinds[x["kind"]])}</span>{escape(x["a"][lang])}</p>' for i, x in enumerate(k["items"], 1))
    return (f'<section class="tryband" id="recorded-answers"><div class="wrap"><div class="try"><h2>{escape(k["title"][lang])}</h2>'
            f'<fieldset><legend>{escape(k["label"][lang])}</legend><div class="picks">{picks}</div></fieldset>'
            f'<div class="answers" aria-live="polite">{answers}</div><p class="try-note">{escape(k["caption"][lang])}</p></div></div></section>')


def pet_card(p):
    """The desk pet's project page only: buttons that wake XL-01 in the corner of the page. xl01.js answers them."""
    acts = (("wave", "Wave", "挥手"), ("plant", "Tend the seedling", "照料盆栽"), ("mend", "Mend itself", "修自己"), ("book", "Read a book", "看书"),
            ("inspect", "Magnifier", "放大镜"), ("tilt", "Tilt head", "歪头"), ("cube", "Fold into the cube", "变回方块"))
    asks = (("What is XLWave Labs?", "XLWave Labs 是做什么的？"), ("How was the owl made?", "猫头鹰是怎么做的？"))
    return (f'<section class="tryband" id="try-xl01"><div class="wrap"><div class="try"><h2>{p.t("Try it now", "现在就试")}</h2>'
            f'<p class="try-lead">{p.t("XL-01 is in the bottom-right corner of this page. Give it something to do, or ask it a question.", "XL-01 就在本页右下角。让它做个动作，或者问它一个问题。")}</p>'
            f'<div class="picks" role="group" aria-label="{p.t("Ask XL-01 to", "让 XL-01")}">{"".join(f"""<button type="button" data-xl01-act="{k}">{p.t(en, zh)}</button>""" for k, en, zh in acts)}</div>'
            f'<div class="picks" role="group" aria-label="{p.t("Ask a question", "问一个问题")}">{"".join(f"""<button type="button" class="ask" data-xl01-ask>{p.t(en, zh)}</button>""" for en, zh in asks)}</div>'
            f'<noscript><p class="try-note">{p.t("XL-01 needs JavaScript.", "XL-01 需要启用 JavaScript。")}</p></noscript></div></div></section>')


NEXBOT = "https://community.spline.design/file/615b9422-9985-43f6-8593-d7d7bc3b0be1"


def robot_stage(p, d):
    """The large robot on the home page (redesign.js, nexbot.js). The picture stays on phones and where 3D cannot run."""
    if not (d.get("xl01") or {}).get("stage"):
        return ""
    credit = (f'{p.t("Robot:", "机器人：")} {p.out(NEXBOT, "NEXBOT")} {p.t("by aximoris", "，作者 aximoris")}{p.t(", ", "，")}'
              f'{p.out("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0")}{p.t(", changed", "，有改动")}')
    return (f'<section class="rd-band" id="lab-robot" data-sky="1"><div class="wrap"><div class="rd-stage" id="robot" data-script="{p.asset("nexbot.js")}" data-model="{p.asset("media/nexbot.bin")}">'
            f'<div class="rd-say"><p class="rd-kicker">{p.t("Interactive 3D", "可互动的 3D")}</p><h2>{p.t("Ideas you can try", "看得见，也能试")}</h2>'
            f'<p>{p.t("XLWave Labs turns ideas into working projects. Each one has its own page with how it was built, what does not work yet and a score.", "XLWave Labs 把想法做成能用的项目。每个项目都有自己的页面，写明怎么做的、哪里还不够好，以及得分。")}</p>'
            f'<p class="actions"><a class="button" href="{p.url("projects/")}">{p.t("See the projects", "查看项目")}</a><a class="button quiet" href="{p.url("about/")}">{p.t("About", "关于")}</a></p></div>'
            f'<div class="rd-bot"><img src="{p.asset("media/nexbot.webp")}" width="900" height="900" alt="{p.t("A shiny black 3D robot with dotted eyes", "黑色亮面的 3D 机器人，眼睛由光点组成")}" loading="lazy" decoding="async"><canvas aria-hidden="true"></canvas></div>'
            f'<p class="rd-credit">{credit}</p></div></div></section>')


def carbon_band(p, d):
    k = d["lab"]["carbon"]
    note = k["notes"][0]
    url = p.url(f'carbon/{note["slug"]}/')
    figs = k["figures"] if not p.zh else [{**f, **z} for f, z in zip(k["figures"], k["figures_zh"])]
    cells = "".join(f'<div><strong>{escape(f["value"])}</strong><span>{escape(f["label"])}</span>'
                    f'<a href="{url}#{f["source"]}">{p.t("Source", "来源")}: {escape(f["by"])} [{f["source"]}]</a></div>' for f in figs)
    title = p.t(note["title"], note.get("title_zh"))
    return (f'<section class="sx-carbon" id="carbon" data-sky="1"><div class="wrap"><p class="kicker">{p.t(k["name"], k["name_zh"])}</p>'
            f'<h2><a href="{url}">{title}</a></h2><div class="figs">{cells}</div><p class="fine">{p.t(k["figures_note"], k["figures_note_zh"])}</p>'
            f'<p class="actions"><a class="button" href="{url}">{p.t("Read the note", "阅读笔记（英文）")}</a>'
            f'<a class="button quiet" href="{p.url("research/")}">{p.t("All research", "全部研究")}</a></p>'
            f'<p>{more(p, "projects/carbon-intelligence/", "See the research tool behind it: Carbon Intelligence", "看看研究工具：碳市场情报")}</p></div></section>')


def tour_figure(p, d):
    return (f'<figure class="sx-tour"><div class="film">'
            f'<video controls preload="none" playsinline width="1280" height="720" poster="{p.asset("media/tour.webp")}" data-event="demo/tour">'
            f'<source src="{p.asset("media/tour.mp4")}" type="video/mp4"></video>'
            f'<button type="button" class="bigplay"><span aria-hidden="true">▶</span><span>{p.t("Play the tour", "播放演示")}</span></button></div>'
            f'<figcaption>{p.v(d["site"]["tour"], "text")}</figcaption></figure>')


def official_skills(d):
    return sum(a["asset_type"] == "Skill" and a["source"] == "Official" for a in d["skills"])


def headline_numbers(d):
    """Original and official skills are counted apart, so the official tools in use are never read as my own work."""
    s = d["stats"]
    return [(s["active_workflows"], "projects", "个项目"), (s["custom_skills"], "original skills", "个原创技能"),
            (sum(a["source"] == "Custom" and a["test_status"] == "Verified" for a in d["skills"]), "of them verified by a real run", "个原创技能经实际运行验证"),
            (official_skills(d), "official skills in use", "个在用的官方技能")]


def recent_activity(d, n=6):
    every, recent = activity(d), {}
    for a in every:                    # the newest of each kind first, so the list shows real variety
        recent.setdefault(a["kind"], a)
    recent = sorted(recent.values(), key=lambda x: x["date"], reverse=True)
    return recent + [a for a in every if a not in recent][:n - len(recent)]


STEPS = [("Gather", "收集", "Primary sources first", "先查一手来源", "Government, journals and registries come before commentary.", "政府、期刊和登记机构的资料优先于评论。"),
         ("Check", "核对", "Every figure has a source", "每个数字都有来源", "In a carbon brief, one figure that does not match its source stops the brief.", "碳市场简报里，只要有一个数字与来源不符，这份简报就会停下来。"),
         ("Score", "评分", "Two scores, one pass line", "两项得分，一条及格线", "Performance and delivery are scored out of 100. Each project has its own pass line.", "实际表现和交付质量各按 100 分评分，每个项目有自己的及格线。"),
         ("Approve", "批准", "A person decides", "由人决定", "New pages and releases need a person’s approval.", "新页面和新版本都要经人批准。")]


def word_strip(p, d):
    """The strip of words that scrolls under the hero. The second copy only closes the loop, so it is hidden from screen readers."""
    tests = sum(e["passed"] for e in d["evaluations"])
    words = [("Agentic workflows", "智能体工作流"), ("Carbon markets", "碳市场"), ("Local models", "本地模型"), ("Scored before publishing", "先评分再发布"),
             ("Human approval", "人工批准"), ("Primary sources", "一手来源")] + ([(f"{tests} skill tests passed", f"{tests} 项技能测试通过")] if tests else [])
    items = "".join(f"<li>{p.t(*w)}</li>" for w in words)
    return f'<div class="rd-strip" data-sky="1"><div><ul>{items}</ul><ul aria-hidden="true">{items}</ul></div></div>'


def overview(p, d):
    """The home page, the same in both languages (showcase.css, then redesign.css and redesign.js).
    Every number, project and date comes from the same public data as the other pages."""
    cases, caps, ids = d["cases"], d["site"].get("capabilities", []), capability_ids(d)

    def t(en, zh):      # for headings that hold markup
        return zh if p.zh else en

    def head(kicker, title, text="", side=""):
        return (f'<div class="rd-head"><div><p class="rd-kicker">{kicker}</p><h2>{title}</h2>' + (f"<p>{text}</p>" if text else "") + f"</div>{side}</div>")
    stats = "".join(f'<li><b>{pixel.svg(str(n), cls="pixel num", hidden=True)}<i class="sr">{n} </i></b><span>{p.t(en, zh)}</span></li>' for n, en, zh in headline_numbers(d))
    out = [f'<section class="sx-hero rd-hero" data-sky="0"><canvas id="rd-net" aria-hidden="true"></canvas><div class="wrap">'
           f'<h1>{pixel.svg(LAB, LAB, "pixel title")}<span class="tag" lang="en">Turning Ideas Into Intelligent Systems.</span></h1>'
           f'<p class="rd-what">{t("AI automation <span>you can test and check.</span>", "构建<span>可验证的</span> AI 自动化系统")}</p>'
           f'<p class="lede">{p.t(*POSITION)} {p.t("Every project shows what was tested.", "每个项目都写明测试了什么。")}</p>'
           f'<p class="actions"><a class="button" href="#projects">{p.t("See the projects", "看代表项目")}</a><a class="button quiet" href="#carbon">{p.t("Carbon market research", "碳市场研究")}</a></p>{composer(p)}'
           f'<ul class="rd-stats">{stats}</ul><p class="rd-fine">{p.t("Verified means a real run passed, not only automated tests.", "“经实际运行验证”指真实运行通过，而不只是自动测试。")} '
           f'<a href="{p.url("research/")}#evaluation">{p.t("What each run covered", "每次运行覆盖了什么")}</a></p></div></section>',
           word_strip(p, d), robot_stage(p, d)]
    if cases:
        kinds = list(dict.fromkeys(w["project"].get("status", "In development") for w in cases))
        chips = f'<button type="button" data-show="" aria-pressed="true">{p.t("All", "全部")} {len(cases)}</button>' + "".join(
            f'<button type="button" data-show="{escape(k)}" aria-pressed="false">{p.t(k)}</button>' for k in kinds)
        view = f'<span class="rd-view" aria-hidden="true">{p.t("View project", "查看项目")} →</span>'   # the title link covers the whole card
        slides = "".join(f'<li data-status="{escape(w["project"].get("status", "In development"))}">{project_card(p, d, w, more=view)}</li>' for w in cases)
        # Hidden without the script, when the cards are a plain row that scrolls sideways. The dots are made by redesign.js.
        controls = (f'<div class="rd-flow-bar wrap"><button type="button" class="rd-turn" data-by="-1" aria-label="{p.t("Previous project", "上一个项目")}">←</button>'
                    f'<div class="rd-dots" role="group" aria-label="{p.t("Choose a project", "选择项目")}"></div><span class="rd-count" aria-hidden="true"></span>'
                    f'<button type="button" class="rd-turn" data-by="1" aria-label="{p.t("Next project", "下一个项目")}">→</button>'
                    f'<button type="button" class="rd-play" data-play="{p.t("Play", "播放")}">{p.t("Pause", "暂停")}</button></div>')
        out.append(f'<section class="rd-band" id="projects" data-sky="1"><div class="wrap">'
                   + head(p.t("Projects", "项目"), t("Proof, <span>not promises.</span>", "用结果<span>说话。</span>"),
                          f'{p.t("Real output, a measured result and the limits for each one.", "每个项目都有真实输出、实测结果和局限说明。")} {more(p, "projects/", "All projects", "全部项目")}')
                   + f'<div class="chips" id="rail-filter" role="group" aria-label="{p.t("Filter projects by status", "按状态筛选项目")}">{chips}</div></div>'
                   f'<div class="rd-rail" id="rail" role="region" aria-label="{p.t("Projects, scrolls sideways", "项目，可左右滑动")}" tabindex="0"><ul class="glassy">{slides}</ul></div>{controls}</section>')
    cards = (d.get("scorecards") or {}).get("projects", [])
    results = [sc.evaluate(d["scorecards"], c) for c in cards]
    if results:
        # Without the script this is the command and what it prints; redesign.js replays it, after typing the code that makes the scores
        # It is code, so it is English in both languages
        rows = "".join(f"<li>{escape(sc.printed(c, r))}</li>" for c, r in zip(cards, results))
        code = "\n\n".join(inspect.getsource(f).strip() for f in (sc.weights, sc.performance, sc.evaluate, sc.may_publish))
        steps = "".join(f'<li class="glass"><p class="rd-kicker">{p.t(k, kz)}</p><h3>{p.t(h, hz)}</h3><p>{p.t(x, xz)}</p></li>' for k, kz, h, hz, x, xz in STEPS)
        out.append('<section class="rd-band" id="lab" data-sky="1"><div class="wrap rd-story"><div class="rd-stick">'
                   + head(p.t("Inside the lab", "实验室"), t("Agents run. <br>People <span>approve.</span> <br>Evidence stays.", "智能体执行，<br>由人<span>批准</span>，<br>证据留存。"))
                   + f'<div class="rd-term" id="term"><div class="rd-said" lang="en"><p><span aria-hidden="true">$ </span>python scripts/scorecards.py --check</p><ul>{rows}</ul></div>'
                   f'<pre class="rd-code" lang="en" data-file="scripts/scorecards.py" hidden>{escape(code)}</pre>'
                   f'<button type="button" class="rd-pause" data-play="{p.t("Play", "播放")}" hidden>{p.t("Pause", "暂停")}</button></div>'
                   f'<p class="rd-fine">{p.t("Real code and real scores from this repository.", "代码和得分都来自本仓库。")} '
                   f'<a href="{REPO_URL}/blob/main/docs/scorecards.md" rel="noopener">{p.t("Read the scorecards", "查看评分卡（英文）")}</a></p></div>'
                   f'<ol class="rd-steps">{steps}</ol></div></section>')
    if d["site"].get("tour"):
        out.append(f'<section class="rd-band" id="tour" data-sky="1"><div class="wrap">{tour_figure(p, d)}</div></section>')
    out.append(carbon_band(p, d))
    if caps:
        tiles = ""
        if results:
            lines, start = sorted(r["line"] for r in results), 85
            clear = sum(x <= start for x in lines)
            bars = "".join(f'<rect x="{i * 20}" y="{100 - x}" width="14" height="{x}" rx="3" data-line="{x}"{attr("class", "on" if x <= start else "")}/>' for i, x in enumerate(lines))
            said = t(f"<b>{start}</b> reaches <b>{clear}</b> of {len(lines)} pass lines", f"<b>{start}</b> 分，达到 {len(lines)} 条及格线中的 <b>{clear}</b> 条")
            tiles = (f'<li class="glass rd-gauge"><h3>{p.t("Would it pass?", "能及格吗？")}</h3><p>{p.t("Each bar is one project’s pass line. Move the score to see how many lines it reaches.", "每根柱子是一个项目的及格线。移动分数，看看能达到几条。")}</p>'
                     f'<svg viewBox="0 0 {len(lines) * 20 - 6} 100" preserveAspectRatio="none" aria-hidden="true">{bars}</svg>'
                     f'<input type="range" id="gauge" min="50" max="100" value="{start}" aria-label="{p.t("Score out of 100", "分数，满分 100")}"><p class="rd-out"><output for="gauge">{said}</output></p></li>')
        tiles += "".join(f'<li class="glass"><h3><a href="{p.url("projects/")}#{ids[c["name"]]}">{p.v(c, "name")}</a></h3><p>{p.v(c, "summary")}</p>'
                         f'<p class="num">{count(p, len(c["projects"]), "project", "个项目")} · {count(p, len(c["skills"]), "skill", "个技能")}</p></li>' for c in caps)
        out.append(f'<section class="rd-band" id="capabilities" data-sky="1"><div class="wrap">'
                   + head(p.t("Capabilities", "能力方向"), t("Where the <span>work is.</span>", "工作<span>集中在哪里。</span>"),
                          p.t("A project or skill can count in more than one area.", "同一个项目或技能可能计入多个方向。")) + f'<ul class="rd-tiles">{tiles}</ul></div></section>')
    rows = "".join(f'<li>{when(i)}<span class="kind">{p.t(i["kind"])}</span><h3>{p.link(i["url"], p.v(i, "name"), "activity-out")}</h3><p>{p.v(i, "text")}</p></li>' for i in sorted(recent_activity(d), key=lambda i: i["date"], reverse=True))
    out.append(f'<section class="rd-band" id="evidence" data-sky="2"><div class="wrap">'
               + head(p.t("Evidence", "证据"), t("Dated. <span>Checkable.</span>", "有日期，<span>可核对。</span>"),
                      f'{p.t("Releases, test runs and notes. Nothing here is a plan.", "这里是版本、测试和笔记，没有计划中的内容。")} {more(p, "activity/", "All activity", "全部动态")}') + f'<ol class="rd-line">{rows}</ol></div></section>')
    out.append(f'<section class="rd-band rd-end" data-sky="0"><div class="wrap">{pixel.svg("XLWave", "XLWave", "pixel mark")}'
               f'<p>{p.t("Ideas, built and tested in the open.", "把想法做成系统，并公开测试过程。")}</p>'
               f'<p class="actions"><a class="button" href="{p.url("projects/")}">{p.t("See the projects", "查看项目")}</a><a class="button quiet" href="{p.url("skills/")}">{p.t("Browse the skills", "浏览技能")}</a>'
               f'{p.out(REPO_URL, "GitHub", "github/overview", "button quiet")}</p></div></section>')
    return '<canvas class="sky" aria-hidden="true"></canvas>' + "".join(out)


# Skills

def skill_item(p, a, cats, tests):
    cmd, q = install_command(a), a["quality"]
    rows = [(p.t("How to call it", "调用方式"), f"<code>{escape(a['command'])}</code>" if a["command"].startswith("/") else p.t(a["command"]))]
    rows += [(p.t(en, zh), p.v(a, key)) for en, zh, key in (("Input", "输入", "input"), ("Output", "输出", "output")) if p.raw(a, key) not in ("", "Unknown")]
    if a["dependencies"]:
        rows.append((p.t("Needs", "依赖"), escape(", ".join(a["dependencies"]))))
    rows += [(p.t("Author", "作者"), escape(a["author"])), (p.t("Version", "版本"), p.t(a["version"], re.sub(r"^Bundled with (.+)$", r"随 \1 提供", ZH.get(a["version"], a["version"])))), (p.t("License", "许可"), p.t(a["license"]))]
    if a["id"] in tests:
        e = tests[a["id"]]
        rows.append((p.t("Automated tests", "自动测试"), p.t(f"{e['passed']} of {e['tests']} passed on {e['date']}", f"{e['date']} 通过 {e['passed']}/{e['tests']}")))
    if a.get("test_note"):
        rows.append((p.t("What was run", "运行内容"), p.v(a, "test_note")))
    if q.get("dimensions"):
        rows.append((p.t("Score details", "评分明细"), ", ".join(f"{p.t(k)} {v}" for k, v in q["dimensions"].items())))
    if a["last_updated"] != "Unknown":
        rows.append((p.t("Updated", "更新"), f'<time datetime="{a["last_updated"]}">{a["last_updated"]}</time>'))
    if a["source_url"].startswith("https://"):
        rows.append((p.t("Source", "来源"), p.out(a["source_url"], p.t("View the source", "查看来源"), f"skill-source/{a['name']}")))
    install = "" if not cmd else (
        f'<p class="label">{p.t("Install (macOS, Linux or Git Bash)", "安装（macOS、Linux 或 Git Bash）")}</p><div class="command"><code>{escape(cmd)}</code>'
        f'<button type="button" data-copy="{escape(cmd)}" data-event="copy/{a["name"]}">{p.icon("copy")}<span>{p.t("Copy", "复制")}</span></button></div>')
    tags = "".join(f"<li>{escape(t)}</li>" for t in a["tags"])
    quick = (f'<button type="button" class="quick" data-copy="{escape(cmd)}" data-event="copy-row/{a["name"]}">{p.icon("copy")}<span>{p.t("Copy install", "复制安装")}</span></button>' if cmd
             else f'<code class="call">{escape(a["command"])}</code>' if a["command"].startswith("/") else "")
    words = " ".join([a["name"], a["description"], a.get("description_zh", ""), *a["tags"], *a["use_cases"]]).lower()
    updated = "" if a["last_updated"] == "Unknown" else a["last_updated"]
    return (f'<li id="{a["id"]}" class="skill" data-name="{escape(a["name"])}" data-text="{escape(words)}" data-category="{a["category"]}" data-source="{a["source"]}" '
            f'data-status="{a["test_status"]}" data-score="{-1 if q["score"] is None else q["score"]}" data-updated="{updated}">'
            f'<div class="who"><h2>{escape(a["name"])}</h2><p>{p.v(a, "description")}</p></div>'
            f'<p class="facts"><span class="src-{a["source"].lower()}">{p.t(a["source"])}</span>{tested(p, a)}<span class="cat">{p.v(cats[a["category"]], "name")}</span><span class="score">{score_text(p, a)}</span></p>'
            f'<div class="act"{keep("skills/#" + a["id"], a["name"])}>{quick}</div>'
            f'<details data-event="skill/{a["name"]}"><summary>{p.t("Details", "详情")}<span class="sr"> {escape(a["name"])}</span></summary>'
            f'<div class="more-info">{f"<ul class=tags>{tags}</ul>" if tags else ""}{install}<dl>{"".join(f"<dt>{k}</dt><dd>{v}</dd>" for k, v in rows)}</dl></div></details></li>')


GROUPS = {"Custom": ("Original skills", "原创技能", "Written and tested here. Each one installs with one command.", "在这里编写和测试，每个都能一条命令安装。"),
          "Official": ("Official skills", "官方技能", "Tools I use, credited to their authors.", "我在用的工具，注明原作者。"),
          "Third-Party": ("Third-party skills", "第三方技能", "Credited to their authors.", "注明原作者。")}


def skills_page(p, d):
    cats, tests = {c["id"]: c for c in d["categories"]}, {e["id"]: e for e in d["evaluations"]}
    items = sorted(d["skills"], key=lambda a: (not install_command(a), a["source"] != "Custom", a["name"]))

    def present(key, order):
        return [v for v in order if any(a[key] == v for a in items)]

    def facet(name, key, title, options):
        buttons = "".join(f'<li><button type="button" data-v="{escape(v)}" aria-pressed="false"><span>{t}</span><span class="n">{sum(a[key] == v for a in items)}</span></button></li>'
                          for v, t in options)
        return f'<div class="facet" data-f="{name}" role="group" aria-label="{title}"><h2>{title}</h2><ul>{buttons}</ul></div>'

    def view(name, pressed, label):
        return f'<button type="button" data-view="{name}" aria-pressed="{pressed}">{p.icon(name)}<span class="sr">{label}</span></button>'
    n, skills = len(items), sum(a["asset_type"] == "Skill" for a in items)
    bar = (f'<div class="wb-bar"><div class="wrap"><h1>{p.t("Skills library", "技能库")}</h1>'
           f'<span id="count" class="count" role="status" data-text="{p.t("{n} of {all}", "{n} / {all} 项")}">{p.t(f"{n} of {n}", f"{n} / {n} 项")}</span>'
           f'<label class="search"><span class="sr">{p.t("Search", "搜索")}</span>{p.icon("search")}<input id="q" type="search" autocomplete="off" placeholder="{p.t("Name, task or tag", "名称、用途或标签")}"><kbd aria-hidden="true">/</kbd></label>'
           f'<div id="active" class="active"></div><button id="reset" type="button" class="plain" hidden>{p.t("Clear filters", "清除筛选")}</button>'
           f'<label class="sortby"><span class="sr">{p.t("Sort by", "排序")}</span><select id="sort">'
           + "".join(f'<option value="{v}">{t}</option>' for v, t in [("", p.t("Original first", "原创优先")), ("name", p.t("Name", "名称")), ("score", p.t("Score", "评分")), ("updated", p.t("Last updated", "更新时间"))])
           + f'</select></label><div class="views" role="group" aria-label="{p.t("Layout", "布局")}">{view("list", "true", p.t("List view", "列表视图"))}{view("grid", "false", p.t("Grid view", "网格视图"))}</div></div></div>')
    side = (f'<aside class="side" aria-label="{p.t("Filters", "筛选")}"><button id="filters-toggle" type="button" class="plain" aria-expanded="false" aria-controls="facets">{p.t("Filters", "筛选")}</button>'
            f'<div id="facets">' + facet("source", "source", p.t("Source", "来源"), [(s, p.t(s)) for s in present("source", ["Custom", "Official", "Third-Party"])])
            + facet("status", "test_status", p.t("Verification", "验证状态"), [(s, p.t(s)) for s in present("test_status", ["Verified", "Partially Tested", "Untested", "Failed", "Blocked"])])
            + facet("category", "category", p.t("Category", "分类"), [(c, p.v(cats[c], "name")) for c in present("category", list(cats))])
            + '<p class="note">' + p.t(count_en(skills, "skill") + " and " + count_en(n - skills, "command") + ".", f"{skills} 个技能和 {n - skills} 个命令。") + " "
            + p.t("Official skills link to the original source where one is public.", "官方技能有公开来源的会附上链接。") + "</p></div></aside>")
    groups = []
    for src in present("source", ["Custom", "Official", "Third-Party"]):
        en, zh, a, b = GROUPS[src]
        members = [x for x in items if x["source"] == src]
        groups.append(f'<li class="grp" data-group="{src}"><h2>{p.t(en, zh)} <span class="n">{len(members)}</span></h2><p>{p.t(a, b)}</p></li>' + "".join(skill_item(p, x, cats, tests) for x in members))
    drawer = (f'<aside id="drawer" class="drawer" aria-label="{p.t("Skill details", "技能详情")}" hidden><button id="drawer-close" type="button" class="close">'
              f'<span aria-hidden="true">✕</span><span class="sr">{p.t("Close details", "关闭详情")}</span></button><div id="drawer-body"></div></aside>')
    return (f'{bar}<div class="wrap wb">{side}<div class="results"><ul id="skills" class="skills" data-view="list">{"".join(groups)}</ul>'
            f'<p id="none" class="none" hidden>{p.t("No skill matches. Try fewer words or clear the filters.", "没有匹配的技能。请减少关键词或清除筛选。")}</p></div>{drawer}</div>')


# Search over the whole site. The index is made by site_search.py and ranked in the browser by assets/search.js.

def search_page(p, d):
    lang = "zh" if p.zh else "en"
    kinds = [("", p.t("Everything", "全部")), ("saved", p.t("Saved", "收藏")), ("skill", p.t("Skills", "技能")), ("project", p.t("Projects", "项目")), ("research", p.t("Research", "研究")), ("page", p.t("Pages", "页面"))]
    texts = {"home": p.url("").removeprefix("./"), "index": f"{p.root}data/search.{lang}.json?v={p.version}", "count": p.t("{n} results", "{n} 条结果"),
             "none": p.t("Nothing matches. Try fewer or other words.", "没有匹配的内容。请减少或更换关键词。"),
             "nosaved": p.t("Nothing saved yet. Use the star beside a skill, project or result to save it in this browser.", "还没有收藏。点技能、项目或搜索结果旁的星标，就会保存在这个浏览器里。"),
             "failed": p.t("The search did not load. Reload the page to try again.", "搜索没有加载成功，请刷新页面重试。")}
    data = "".join(f' data-{k}="{escape(v)}"' for k, v in texts.items())
    links = "".join(f'<li><a href="{p.url(u)}">{p.t(en, zh)}</a></li>' for u, en, zh in NAV[1:])
    return (f'<div id="site-search"{data}><div class="wb-bar"><div class="wrap"><h1>{p.t("Search", "搜索")}</h1>'
            f'<label class="search"><span class="sr">{p.t("Search the whole site", "搜索全站")}</span>{p.icon("search")}<input id="q" type="search" autocomplete="off" placeholder="{p.t("Search skills, projects and research", "搜索技能、项目和研究")}"><kbd aria-hidden="true">/</kbd></label>'
            f'{chips("scope", "kind", p.t("Search in", "搜索范围"), kinds)}<span id="count" class="count" role="status"></span></div></div>'
            f'<div class="wrap wb-body"><ul id="hits" class="hits"></ul><p id="none" class="none" hidden></p>'
            f'<noscript><p class="none">{p.t("The search needs JavaScript. These pages work without it:", "搜索需要 JavaScript。以下页面不需要：")}</p><ul class="links">{links}</ul></noscript></div></div>')


# Projects

def capability_ids(d):
    return {c["name"]: f"cap-{i}" for i, c in enumerate(d["site"].get("capabilities", []), 1)}


def chips(ident, key, label, options):
    return f'<div class="chips" id="{ident}" role="group" aria-label="{label}">' + "".join(
        f'<button type="button" aria-pressed="{"true" if not v else "false"}" data-{key}="{v}">{t}</button>' for v, t in options) + "</div>"


# Project evaluation: the method and all results on the Projects page, the full scorecard on each project's own page

def health(p, value):
    kind = {"On track": "released", "Met": "released", "Attention": "working", "Below target": "working", "Waived": "planned"}.get(value, "planned" if value.startswith("Not") else "stopped")
    return f'<span class="status s-{kind}">{p.t(value, sc.STATUS_ZH[value])}</span>'


def grid(p, label, head, rows, cls=""):
    """A table of results. On a phone each row becomes a card: data-label names the value there, and a column with longer
    texts takes the full width. The roles keep it a table for screen readers when the layout changes."""
    size = lambda c: len(re.sub(r"<[^>]+>", "", str(c)))
    long = [any(size(r[i]) > (12 if p.zh else 22) for r in rows) for i in range(len(head))]
    cols = "".join(f'<th scope="col" role="columnheader">{h}</th>' for h in head)
    cell = lambda i, c: f'<td role="cell" data-label="{head[i]}"{attr("class", "long" if long[i] else "")}>{c}</td>'
    return (f'<div class="fit" tabindex="0" role="region" aria-label="{label}"><table class="score{cls}" role="table"><thead role="rowgroup"><tr role="row">{cols}</tr></thead><tbody role="rowgroup">'
            + "".join(f'<tr role="row"><th scope="row" role="rowheader">{r[0]}</th>' + "".join(cell(i, c) for i, c in enumerate(r[1:], 1)) + "</tr>" for r in rows) + "</tbody></table></div>")


def result(d, ident):
    """(card, evaluation) of a project, or (None, None)."""
    c = next((c for c in d["scorecards"]["projects"] if c["id"] == ident), None)
    return (c, sc.evaluate(d["scorecards"], c)) if c else (None, None)


def self_check(p, d):
    """The overview of all projects, then how the evaluation works."""
    data, pages = d["scorecards"], {w["id"]: f"projects/{slug(w)}/#self-check" for w in d["cases"]} | {w["id"]: "projects/{}/#self-check-{}".format(*MERGED[slug(w)]) for w in d["merged"]}
    rows = []
    for c in (c for c in data["projects"] if c["id"] in pages):
        r = sc.evaluate(data, c)
        rows.append((f'<a href="{p.url(pages[c["id"]])}" data-result="{escape(sc.marker(c, r))}">{p.v(c, "name")}</a>', health(p, r["status"]), r["performance"], r["delivery"], r["line"], sc.open_actions(data, c), c["next"]))
    rows += [(f'<a href="{p.url(pages[c["id"]])}">{p.v(c, "name")}</a>', health(p, "Not evaluated"), "—", "—", "—", "—", c["by"]) for c in data.get("waiting", []) if c["id"] in pages]
    rows += [(p.v(c, "name"), health(p, "Not started"), "—", "—", c["line"], "—", "—") for c in data["planned"]]
    head = (p.t("Project", "项目"), p.t("Status", "状态"), p.t("Performance", "实际表现"), p.t("Delivery", "交付质量"), p.t("Pass line", "及格线"), p.t("Open actions", "待办纠正措施"), p.t("Next evaluation", "下次评估"))
    base = data["base"]
    raises = "; ".join(f"+{f['points']} {f['text']}" for f in data["factors"].values()) if not p.zh else "；".join(f"{f['text_zh']} +{f['points']}" for f in data["factors"].values())
    how = [p.t("Performance compares measured values with the project's own targets. A measure without a value or evidence earns nothing and is marked.", "实际表现：把实测值与项目自己的目标值对比。没有实测值或依据的指标不得分，并会标明。"),
           p.t("Delivery checks documentation 15, reproducibility 20, testing 20, business value 20, security 15 and maintainability 10. Business value gives up to 12 for real use and a finished result, 4 for a measured benefit and 4 for feedback from other people.", "交付质量：文档 15、可复现 20、测试 20、业务价值 20、安全 15、可维护 10。业务价值中，实际使用并有完整成果最多 12 分，实测好处 4 分，他人反馈 4 分。"),
           p.t("Gates are conditions that no score can replace. One failed gate blocks the project.", "关键关卡：任何高分都不能代替的条件。有一项不通过，项目就会被拦截。"),
           p.t(f"Each project has its own pass line. Its own rules come first; otherwise the line starts at {base} and rises with risk: {raises}.", f"每个项目有自己的及格线。项目原有规定优先；没有规定时从 {base} 分起算，按风险提高：{raises}。"),
           p.t("Both scores must reach the line and every gate must pass before a new project is published. Projects that were already online stay, with their gaps shown.", "两项得分都达到及格线，并且所有关卡通过，新项目才能发布。此前已上线的项目继续保留，并公开差距。"),
           p.t("Every gap has a cause, a corrective action and a test for when it is done. Then the project is evaluated again.", "每个差距都写明原因、纠正措施和完成标准，完成后重新评估。")]
    baselines = "".join(f'<h4>{p.v(c, "name")}</h4><p>{p.v(c, "goal")}</p>' + grid(p, p.v(c, "name"), (p.t("Measure", "指标"), p.t("Target", "目标值")), [(p.v(m, "text"), p.v(m, "target")) for m in c["metrics"]], " words") for c in data["planned"])
    return section(p.t("Project evaluation", "项目评估"),
                   f'<p>{p.t("Is each project doing what it was meant to do? Two scores out of 100 answer that, together with gates that must pass.", "每个项目是否按预期运行？由两项百分制得分和必须通过的关卡共同判断。")}</p>'
                   f'{grid(p, p.t("Results of all projects", "全部项目的评估结果"), head, rows, " wide")}'
                   f'<h3>{p.t("How it works", "评估方法")}</h3>{bullets(how)}'
                   f'<h3>{p.t("Targets for projects that have not started", "未开始项目的评估基准")}</h3>{baselines}', "", "self-check")


def scorecard(p, d, ident, anchor="self-check", title=None):
    """One project's full scorecard, or why it has none yet."""
    title = title or p.t("Project evaluation", "项目评估")
    data, (c, r) = d["scorecards"], result(d, ident)
    if c is None:
        c = next((c for c in data.get("waiting", []) if c["id"] == ident), None)
        return (f'<section id="{anchor}"><h2>{title}</h2><p class="points">{health(p, "Not evaluated")}</p><p>{p.v(c, "reason")}</p>'
                f'<p><a href="{p.url("projects/")}#self-check">{p.t("How projects are evaluated", "评估方法说明")}</a>{p.t(". First evaluation by ", "。首次评估不晚于 ")}{c["by"]}</p></section>') if c else ""
    w, names = sc.weights(c), {m["id"]: p.v(m, "text") for m in c["metrics"]}
    points = lambda m: f'<span class="nowrap">{w[m["id"]] * sc.share(m):.1f} / {w[m["id"]]:.1f}</span>'.replace(".0", "") if m["id"] in w else "—"
    metrics = [(p.v(m, "text"), p.v(m, "target"), p.v(m, "actual") if m["actual"] else "—", points(m), health(p, sc.metric_status(m)), p.v(m, "evidence")) for m in c["metrics"]]
    gates = "".join(f'<li>{health(p, "Not evaluated" if g["ok"] is None else "Met" if g["ok"] else "Blocked")} <strong>{p.v(g, "text")}</strong>{p.t(". ", "。")}{p.v(g, "proof")}{p.t(".", "。")}</li>' for g in c["gates"])
    actions = [tuple(p.v(a, k) for k in ("issue", "cause", "action", "done_when")) + (p.t("Open", "待完成") if a["status"] == "Open" else p.t("Done", "已完成"),) for a in c["actions"]]
    delivery = [(f'<span class="nowrap">{p.t(a, sc.AREAS_ZH[a])}</span>', f'<span class="nowrap">{got} / {top}</span>', p.v(c["reasons"][a], "text")) for a, got, top, _, _ in sc.areas(data, c)]
    lost = [(p.t(a, sc.AREAS_ZH[a]), f"−{n}", p.v(x, "why"), p.v(x, "fix"), p.v(x, "done")) for a, n, x in sc.deductions(data, c)]
    more = f'<h3>{p.t("Other improvements", "其他改进")}</h3>{bullets([zh if p.zh else en for en, zh in c["improve"]])}' if c["improve"] else ""
    past = [(h["date"], h["performance"], h["delivery"], h["line"], health(p, h["status"]), h["version"]) for h in {h["date"]: h for h in d["scorehistory"] if h["id"] == ident}.values()]   # the last result of each day
    raised = "".join(p.t(f", +{f['points']} because {f['text']}", f"，{f['text_zh']} +{f['points']}") for f in (data["factors"][k] for k in c["raise"]))
    why = p.t("The line of 90 comes from the project's own rules.", "及格线 90 来自项目原有规定。") if c.get("line") else p.t(f"The line starts at {data['base']}{raised}.", f"及格线从 {data['base']} 分起算{raised}。")
    note = p.t(f" {r['missing']} not evaluated yet.", f"其中 {r['missing']} 项尚未评估。") if r["missing"] else ""
    return (f'<section id="{anchor}" data-result="{escape(sc.marker(c, r))}"><h2>{title}</h2>'
            f'<p class="points">{health(p, r["status"])}<span><strong>{r["performance"]}</strong> {p.t("Performance", "实际表现")}</span><span><strong>{r["delivery"]}</strong> {p.t("Delivery", "交付质量")}</span><span><strong>{r["line"]}</strong> {p.t("Pass line", "及格线")}</span></p>'
            f'<p>{p.v(c, "goal")}</p><p>{p.v(c, "rule")}{p.t(" ", "")}{why}</p>'
            f'<h3>{p.t("Performance: target and measured value", "实际表现：目标值与实测值")}</h3><p>{p.t("Points are the weight times the share of the target that was reached.", "得分 = 权重 × 目标达成比例。")}{note}</p>'
            f'{grid(p, p.t("Performance", "实际表现"), (p.t("Measure", "指标"), p.t("Target", "目标值"), p.t("Measured", "实测值"), p.t("Points", "得分"), p.t("Result", "结果"), p.t("Evidence", "依据")), metrics, " words wide")}'
            f'<h3>{p.t("Gates", "关键关卡")}</h3><ul>{gates}</ul>'
            f'<h3>{p.t("Gaps and corrective actions", "差距与纠正措施")}</h3>'
            f'{grid(p, p.t("Corrective actions", "纠正措施"), (p.t("Gap", "差距"), p.t("Cause", "原因"), p.t("Corrective action", "纠正措施"), p.t("Done when", "完成标准"), p.t("Status", "状态")), actions, " words wide") if actions else "<p>" + p.t("None. Every target is met.", "没有差距，所有目标都已达到。") + "</p>"}'
            f'<h3>{p.t("Delivery", "交付质量")}</h3>{grid(p, p.t("Delivery", "交付质量"), (p.t("Area", "维度"), p.t("Score", "得分"), p.t("Reason", "评分理由")), delivery, " words")}'
            f'<h3>{p.t("Points lost and how to win them back", "扣分项与改进方向")}</h3>'
            f'{grid(p, p.t("Points lost", "扣分项"), (p.t("Area", "维度"), p.t("Points", "扣分"), p.t("Why", "扣分原因"), p.t("Improvement", "改进方向"), p.t("Done when", "完成标准")), lost, " words wide")}{more}'
            f'<h3>{p.t("History", "评估记录")}</h3>{grid(p, p.t("History", "评估记录"), (p.t("Date", "日期"), p.t("Performance", "实际表现"), p.t("Delivery", "交付质量"), p.t("Pass line", "及格线"), p.t("Status", "状态"), p.t("Rules", "规则版本")), past)}'
            f'<p><a href="{p.url("projects/")}#self-check">{p.t("How projects are evaluated", "评估方法说明")}</a>{p.t(". Next evaluation: ", "。下次评估：")}{c["next"]}</p></section>')


def published_videos(p, d, w):
    """The project's own videos on YouTube: plain links, so nothing loads from outside this site."""
    v = (result(d, w["id"])[0] or {}).get("videos")
    if not v:
        return ""
    asof = v["asof"]
    rows = [(p.out(sc.YOUTUBE + x["id"], p.v(x, "title"), f"video/{slug(w)}"), x["length"], f'<span class="nowrap">{x["date"]}</span>', x["views"], f'{x["watched"]}%', f'{x["opened"]}%') for x in v["items"]]
    return (f'<section id="videos"><h2>{p.t("Published on YouTube", "已在 YouTube 发布")}</h2><p>{p.v(v, "text")}</p>'
            f'{grid(p, p.t("Published on YouTube", "已在 YouTube 发布"), (p.t("Video", "视频"), p.t("Length", "时长"), p.t("Date", "发布日期"), p.t("Views", "观看次数"), p.t("Watched", "观看比例"), p.t("Cover opened", "封面点击率")), rows, " words wide")}'
            f'<p class="meta">{p.t(f"YouTube Studio records up to {asof}. Videos with few views change quickly.", f"YouTube Studio 记录，截至 {asof}。观看次数少时，比例变化较大。")}</p></section>')


def projects_page(p, d):
    ids, caps, by = capability_ids(d), d["site"].get("capabilities", []), {a["id"]: a for a in d["skills"] + d["workflows"]}

    def listing(title, items):
        return f"<div><h4>{title}</h4>" + (f"<ul>{''.join(items)}</ul>" if items else f'<p>{p.t("None yet", "暂无")}</p>') + "</div>"

    def capability(c):
        pr = [f'<li><a href="{p.url(f"projects/{slug(by[i])}/")}">{p.v(by[i], "name")}</a></li>' for i in c["projects"]]
        sk = [f'<li><a href="{p.url("skills/")}#{i}">{escape(by[i]["name"])}</a></li>' for i in c["skills"]]
        uses = [f"<li>{escape(u)}</li>" for u in p.raw(c, "uses")]
        return (f'<article id="{ids[c["name"]]}" class="cap"><div><h3>{p.v(c, "name")}</h3><p>{p.v(c, "summary")}</p></div>'
                f'{listing(p.t("Projects", "项目"), pr)}{listing(p.t("Skills", "技能"), sk)}{listing(p.t("Business uses", "业务用途"), uses)}</article>')

    def caps_of(w):
        return " ".join(ids[c["name"]] for c in caps if w["id"] in c["projects"])

    def row(w):
        pr, link = w["project"], p.url(f"projects/{slug(w)}/")
        names = ", ".join(p.v(c, "name") for c in caps if w["id"] in c["projects"]) or "—"
        code = p.out(pr["repo"], "GitHub", f"github/{slug(w)}") if pr.get("repo") else "—"
        r = result(d, w["id"])[1]
        return (f'<tr data-caps="{caps_of(w)}" data-status="{escape(pr.get("status", "In development"))}"><th scope="row"><a href="{link}">{p.v(w, "name")}</a></th>'
                f'<td>{status(p, pr.get("status", "In development"))}</td><td>{health(p, r["status"]) if r else "—"}</td><td>{" / ".join(str(r[k]) for k in ("performance", "delivery", "line")) if r else "—"}</td><td class="proof">{p.v(pr, "headline")}</td><td>{names}</td>'
                f'<td>{escape(", ".join(w["dependencies"])) or "—"}</td><td>{code}</td></tr>')
    cases = d["cases"]
    states = [s for s in ["Released", "Working prototype", "In development"] if any(w["project"].get("status", "In development") == s for w in cases)]
    cards = "".join(project_card(p, d, w, "h2", attrs=f' data-caps="{caps_of(w)}" data-status="{escape(w["project"].get("status", "In development"))}"', star=True) for w in cases)
    head = [p.t(en, zh) for en, zh in (("Project", "项目"), ("Stage", "阶段"), ("Evaluation", "评估状态"), ("Performance / delivery / line", "表现 / 交付 / 及格线"), ("Measured result", "实测结果"), ("Capability", "能力方向"), ("Built with", "使用技术"), ("Code", "代码"))]
    table = (f'<div class="compare-wrap"><table class="compare"><caption class="sr">{p.t("All projects side by side", "全部项目对比")}</caption><thead><tr>'
             + "".join(f'<th scope="col">{h}</th>' for h in head) + f'</tr></thead><tbody>{"".join(map(row, cases))}</tbody></table></div>')
    bar = (f'<div class="wb-bar"><div class="wrap"><h1>{p.t("Projects", "项目")}</h1>'
           f'<span id="pcount" class="count" role="status" data-text="{p.t("{n} of {all}", "{n} / {all} 个")}">{p.t(f"{len(cases)} of {len(cases)}", f"{len(cases)} / {len(cases)} 个")}</span>'
           + chips("cap-filter", "cap", p.t("Filter by capability", "按能力筛选"), [("", p.t("All", "全部"))] + [(ids[c["name"]], p.v(c, "name")) for c in caps if c["projects"]])
           + chips("status-filter", "status", p.t("Filter by status", "按状态筛选"), [("", p.t("Any status", "任何状态"))] + [(s, p.t(s)) for s in states])
           + f'<div class="views" role="group" aria-label="{p.t("Layout", "布局")}">'
           f'<button type="button" data-pview="cards" aria-pressed="true">{p.icon("grid")}<span class="sr">{p.t("Cards", "卡片")}</span></button>'
           f'<button type="button" data-pview="table" aria-pressed="false">{p.icon("table")}<span class="sr">{p.t("Compare", "对比")}</span></button></div></div></div>')
    out = [f'<p class="lead">{p.t("Each project has its own page with the problem, the design, real output, test results and limits.", "每个项目都有独立页面，包含问题、设计、真实输出、测试结果和局限。")}</p>',
           f'<div id="project-views" data-view="cards"><div class="cards" id="project-list">{cards}</div>{table}</div>',
           f'<p id="pnone" class="none" hidden>{p.t("No project matches both filters.", "没有同时符合两个筛选条件的项目。")}</p>']
    if caps:
        out.append(f'<details class="capmap"><summary>{p.t("Capability map: projects, skills and business uses for each area", "能力地图：每个方向的项目、技能和业务用途")}</summary>{"".join(map(capability, caps))}</details>')
    out.append(self_check(p, d))
    mvp = [r for r in d["site"].get("roadmap", []) if r["status"] == "MVP complete"]
    if mvp:
        out.append(section(p.t("Completed MVPs", "已完成的 MVP"), roadmap(p, mvp)))
    planned = [r for r in d["site"].get("roadmap", []) if r["status"] == "Planned"]
    if planned:
        out.append(section(p.t("Planned projects", "计划中的项目"), roadmap(p, planned)))
    return bar + f'<div class="wrap wb-body">{"".join(out)}</div>'


def picker(p, b):
    """Buttons that switch between pictures, clips or short texts. Without JavaScript everything is shown in order."""
    def pane(i):
        media = "" if not i.get("src") else clip(p, i, b.get("sound")) if i["src"].endswith(".mp4") else picture(p, i)
        return f'<div class="pane">{media}' + (f'<p>{p.v(i, "text")}</p>' if i.get("text") else "") + "</div>"
    buttons = "".join(f'<button type="button" aria-pressed="{"false" if n else "true"}">{p.v(i, "label")}</button>' for n, i in enumerate(b["items"]))
    return (f'<figure class="picker{" small" if b.get("small") else ""}"><div class="chips" role="group" aria-label="{p.v(b, "label")}">{buttons}</div>'
            f'<div aria-live="polite">{"".join(map(pane, b["items"]))}</div><figcaption>{p.v(b, "caption")}</figcaption></figure>')


def spin(p, b):
    """One picture holding every view of a turntable. Dragging or the slider shows the matching view."""
    w, h = b["size"]
    return (f'<figure class="spin" data-cols="{b["cols"]}" data-frames="{b["frames"]}"><div class="view"><img src="{p.asset("media/" + b["src"])}" alt="{p.v(b, "alt")}" width="{w}" height="{h}" loading="lazy" decoding="async" draggable="false"></div>'
            f'<label><span>{p.v(b, "label")}</span><input type="range" min="0" max="{b["frames"] - 1}" value="0"></label><figcaption>{p.v(b, "caption")}</figcaption></figure>')


def story_block(p, b, name):
    """One block of a long case study. All text is escaped here."""
    kind, items = b["type"], p.raw(b, "items")
    if kind == "text":
        return f'<p>{p.v(b, "text")}</p>'
    if kind == "heading":
        return f'<h3 class="part">{p.v(b, "text")}</h3>'
    if kind == "list":
        return bullets(items)
    if kind == "image":
        return f'<figure>{picture(p, b)}<figcaption>{p.v(b, "caption")}</figcaption></figure>'
    if kind == "clip":
        return f'<figure>{clip(p, b, b.get("sound"))}<figcaption>{p.v(b, "caption")}</figcaption></figure>'
    if kind == "picker":
        return picker(p, b)
    if kind == "spin":
        return spin(p, b)
    if kind == "projects":
        return '<ul class="parts">' + "".join(f'<li><a href="{p.url("projects/" + i + "/")}"><strong>{escape(title)}</strong><span>{escape(does)}</span></a></li>' for i, title, does in items) + "</ul>"
    if kind == "steps":
        start = b.get("start", 1)
        return f'<ol class="howto"{attr("start", str(start) if start > 1 else "")}>' + "".join(
            f'<li><h3>{escape(title)}</h3><p>{escape(do)}</p><p class="tip">{escape(tip)}</p></li>' for title, do, tip in items) + "</ol>"
    if kind == "table":
        head = "".join(f'<th scope="col">{escape(c)}</th>' for c in p.raw(b, "head"))
        rows = "".join("<tr>" + "".join(f"<td>{escape(c)}</td>" for c in row) + "</tr>" for row in p.raw(b, "rows"))
        return f'<div class="fit"><table><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table></div>'
    if kind == "link":
        return f'<p>{p.out(b["url"], p.v(b, "label"), f"story/{name}", "button quiet")}</p>'
    if kind == "links":
        return '<ul class="links">' + "".join(f"<li>{p.out(url, p.t(en, zh))}</li>" for url, en, zh in b["items"]) + "</ul>"
    raise ValueError(f"unknown story block: {kind}")


def number_steps(sections):
    """Give each list of steps in a section the number that follows the list before it. A subheading starts again at 1."""
    for s in sections:
        n = 1
        for b in s["blocks"]:
            if b["type"] == "heading":
                n = 1
            if b["type"] == "steps":
                yield id(b), n
                n += len(b["items"])


def cards(p, d, w):
    """The scorecards a page shows, as (project, anchor, title): its own, then those of projects told on the same page."""
    label = p.t("Project evaluation", "项目评估")
    extra = [m for m in d["merged"] if MERGED[slug(m)][0] == slug(w)]
    if not extra:
        return [(w["id"], "self-check", label)]
    return [(w["id"], "self-check", p.t("Evaluation: the owl", "项目评估：猫头鹰"))] + [(m["id"], "self-check-" + MERGED[slug(m)][1], p.t("Evaluation: the robot", "项目评估：小机器人")) for m in extra]


def story(p, pr, name, evaluations=()):
    """The long case study: (contents list, sections)."""
    starts = dict(number_steps(pr["story"]))
    contents = "".join(f'<li><a href="#{s["id"]}">{p.v(s, "title")}</a></li>' for s in pr["story"]) + "".join(f'<li><a href="#{anchor}">{title}</a></li>' for _, anchor, title in evaluations)
    body = "".join(f'<section id="{s["id"]}"><h2>{p.v(s, "title")}</h2>' + "".join(story_block(p, {**b, "start": starts.get(id(b), 1)}, name) for b in s["blocks"]) + "</section>" for s in pr["story"])
    return f'<nav class="contents" aria-label="{p.t("On this page", "本页内容")}"><strong>{p.t("On this page", "本页内容")}</strong><ol>{contents}</ol></nav>', body


COMMENTS_HOST = "https://giscus.app"


def comments(p, d, name):
    """Comments kept in GitHub Discussions, so only people signed in to GitHub can post. Nothing loads until the reader asks."""
    c = d.get("comments") or {}
    if not (c.get("category_id") or d["preview"]):
        return ""
    note = p.t("Sign in with GitHub to comment. Comments are public and stored in GitHub Discussions.", "登录 GitHub 账户后即可评论。评论公开显示，保存在 GitHub Discussions。")
    data = "".join(attr(f"data-{k.replace('_', '-')}", c.get(k, "")) for k in ("repo", "repo_id", "category", "category_id"))
    return (f'<section id="comments"><h2>{p.t("Comments", "评论")}</h2><p>{note}</p>'
            f'<p><button class="plain" type="button" id="load-comments" data-event="comments/{name}" data-term="{name}"{data}>{p.t("Show comments", "显示评论")}</button></p>'
            f'<noscript><p>{p.out("https://github.com/" + c.get("repo", "") + "/discussions", p.t("Comment on GitHub", "在 GitHub 评论"))}</p></noscript></section>')


# The 3D character project opens on a studio stage: big stretchy letters, owl stickers and a turning box of expressions.
STUDIO = {"3d-character-creation"}
VIDEOS_AFTER = {"3d-character-creation": 3}   # behind the owl's own sections


def studio_hero(p, w, buttons):
    pr = w["project"]
    pills = (f'<a class="pill wide" href="{p.url("projects/")}"><span>{p.t("Projects", "项目")}</span><span>{p.t("Back", "返回")}</span></a>'
             f'<a class="pill" href="#owl">{p.t("The owl", "猫头鹰")}</a><a class="pill" href="#xl01">{p.t("The robot", "小机器人")}</a>'
             f'<a class="pill" href="#result">{p.t("Results", "实测结果")}</a>')
    # The two characters: 24 views each, turned by the pointer, by dragging or with the arrow keys
    figures = "".join(
        f'<div class="figure {kind}"><div class="turn" role="slider" tabindex="0" aria-label="{label}" aria-valuemin="0" aria-valuemax="345" aria-valuenow="0" aria-valuetext="0°"><div class="ground"></div><div class="frame"></div></div>'
        f'<a class="tag" href="#{to}"><strong>{who}</strong><span>{job}</span></a></div>' for kind, to, label, who, job in (
            ("owl", "owl", p.t("Turn the owl", "转动猫头鹰"), p.t("The owl", "猫头鹰"), p.t("Hosts films", "主持视频")),
            ("robot", "xl01", p.t("Turn the robot", "转动小机器人"), p.t("The robot XL-01", "小机器人 XL-01"), p.t("Guides visitors", "给访客带路"))))
    # Background word: each glyph in its own cell, stretched tall; the script stretches it further near the pointer
    word, base, size, tall = ("3D角色创立", 330, 200, 1.6) if p.zh else ("3D CHARACTER", 360, 132, 3.1)
    cell = 1200 / len(word)
    letters = "".join(f'<g class="lt" data-x="{cell * (i + .5):.0f}"><text x="{cell * (i + .5):.0f}" y="{base}" font-size="{size}" textLength="{cell * .94:.0f}" lengthAdjust="spacingAndGlyphs" '
                      f'transform="translate(0 {base}) scale(1 {tall}) translate(0 -{base})">{escape(ch)}</text></g>' for i, ch in enumerate(word) if ch != " ")
    return (f'<div class="stage" id="stage"><div class="pills">{pills}</div>'
            f'<svg class="word{" zh" if p.zh else ""}" viewBox="0 -40 1200 410" data-base="{base}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">{letters}</svg>'
            f'<img class="sticker s1" src="{p.asset("media/character-sticker-happy.webp")}" alt="" width="332" height="295" decoding="async">'
            f'<img class="sticker s2" src="{p.asset("media/character-sticker-wink.webp")}" alt="" width="332" height="318" decoding="async">'
            f'<div class="cast">{figures}</div>'
            f'<div class="sign">{pixel.dots("XLWave", "XLWave")}</div>'
            f'<div class="about">{status(p, pr.get("status", "In development"))}<h1>{p.v(w, "name")}</h1><p>{p.v(w, "description")}</p>{buttons}</div></div>')


def summary(p, d, w):
    """The project in half a minute, right under the title: the problem, up to three measured numbers, who did what, the limits
    and the scores. The texts are in content/summaries.json; the scores come from the scorecard."""
    x, lang = d.get("summaries", {}).get(w["id"]), "zh" if p.zh else "en"
    if not x:
        return ""
    say = lambda v: escape(v if isinstance(v, str) else v[lang])
    numbers = "".join(f'<li><strong>{say(n["value"])}</strong><span>{say(n["label"])}</span></li>' for n in x["numbers"])
    who = [(p.t(en, zh), x[k]) for k, en, zh in (("me", "What I do", "我负责"), ("ai", "What AI does", "AI 负责"), ("limit", "Limits today", "目前局限")) if x.get(k)]
    told = cards(p, d, w)

    def scores(ident, anchor, _):
        r = result(d, ident)[1]
        # A page about two projects names each one, in the words the comparison on that page uses
        who = f'<b>{p.t("The robot", "小机器人") if ident != w["id"] else p.t("The owl", "猫头鹰")}</b>' if len(told) > 1 else ""
        marks = (f'<span>{p.t("Performance", "实际表现")} <b>{r["performance"]}</b></span><span>{p.t("Delivery", "交付质量")} <b>{r["delivery"]}</b></span><span>{p.t("Pass line", "及格线")} <b>{r["line"]}</b></span>'
                 if r else "")
        return f'<p class="brief-score">{who}{health(p, r["status"] if r else "Not evaluated")}{marks}<a href="#{anchor}">{p.t("See how it is scored", "查看评分依据")}</a></p>'

    return (f'<section class="brief" id="summary"><div class="wrap"><h2>{p.t("In 30 seconds", "30 秒看懂")}</h2><p class="brief-why">{say(x["problem"])}</p><ul class="brief-num">{numbers}</ul>'
            f'<dl>{"".join(f"<div><dt>{k}</dt><dd>{say(v)}</dd></div>" for k, v in who)}</dl>'
            f'{"".join(scores(*c) for c in told)}</div></section>')


def project_page(p, d, w):
    pr, name = w["project"], slug(w)
    release = next((r for r in d["releases"] if pr.get("repo", "").endswith("/" + r["repo"])), None)
    buttons = ""
    if pr.get("shop"):
        buttons += p.out(pr["shop"], p.t("See it on Amazon", "在 Amazon 查看"), f"shop/{name}", "button")
    if pr.get("demo"):
        buttons += p.out(pr["demo"], p.t("Open the demo", "打开演示"), f"demo/{name}", "button")
    if pr.get("repo"):
        buttons += p.out(pr["repo"], p.t("View on GitHub", "在 GitHub 查看"), f"github/{name}", "button quiet")
    videos = published_videos(p, d, w)
    if videos:
        buttons += f'<a class="button{" quiet" if buttons else ""}" href="#videos">{p.t("Watch on YouTube", "在 YouTube 观看")}</a>'
    if buttons:
        buttons = f'<p class="actions">{buttons}</p>'
    if pr.get("demo"):
        demo = f'<p>{p.out(pr["demo"], p.t("Open the live demo", "打开在线演示"), f"demo/{name}")}</p>'
    elif not pr.get("repo"):
        demo = ""
    else:
        note = p.t("There is no hosted demo, because this project runs on a local computer. The public repository has a version with invented data that you can run yourself.",
                   "没有在线演示，因为该项目在本地电脑上运行。公开仓库中有使用虚构数据的版本，可自行运行。")
        demo = f'<p>{note} {p.out(pr["repo"], p.t("Get the code", "获取代码"), f"github/{name}")}</p>'
    media = pr.get("media", [])
    shots = "".join(f'<figure>{picture(p, m)}<figcaption>{p.v(m, "alt")}</figcaption></figure>' for m in media[1:])
    layers = '<ol class="layers">' + "".join(f"<li><strong>{escape(a)}</strong><span>{escape(b)}</span></li>" for a, b in p.raw(pr, "layers")) + "</ol>"
    facts = [(p.t("Status", "状态"), p.t(pr.get("status", "In development"))), (p.t("Built with", "使用技术"), escape(", ".join(w["dependencies"]))),
             (p.t("Input", "输入"), p.v(w, "input")), (p.t("Output", "输出"), p.v(w, "output"))]
    if release:
        facts.append((p.t("Public version", "公开版本"), p.out(release["url"], f"{release['tag']} ({release['date']})", f"github/{name}")))
    parts = [(p.t("Business problem", "业务问题"), f'<p>{p.v(pr, "problem")}</p>'), (p.t("Solution", "解决方案"), f'<p>{p.v(pr, "solution")}</p>'),
             (p.t("Architecture", "架构"), f'<p>{p.v(pr, "architecture")}</p>{layers}'),
             (p.t("Workflow", "工作流程"), flow(p, p.raw(pr, "workflow"), p.t("Workflow", "工作流程"))),
             (p.t("Screenshots", "运行截图"), shots), (p.t("Demo", "演示"), demo),
             (p.t("Test results", "测试结果"), bullets(p.raw(pr, "results")) + f'<p class="caption">{p.v(w, "test_note")}</p>'),
             (p.t("Business impact", "业务价值"), f'<p>{p.v(pr, "impact")}</p>'), (p.t("Limitations", "局限"), bullets(p.raw(pr, "limitations"))),
             (p.t("Next steps", "后续改进"), bullets(p.raw(pr, "future")))]
    hero = clip(p, {**media[0], "src": media[0]["clip"], "src_zh": ""}) if media and media[0].get("clip") else picture(p, media[0], True, "") if media else ""
    evaluations = cards(p, d, w)
    contents, body = story(p, pr, name, evaluations) if pr.get("story") else ("", "".join(f"<section><h2>{a}</h2>{b}</section>" for a, b in parts if b))
    if videos:   # right after the first section, unless VIDEOS_AFTER says a later one
        n = VIDEOS_AFTER.get(name, 1)
        body = "</section>".join(body.split("</section>", n)[:n]) + "</section>" + videos + body.split("</section>", n)[n]
        contents = "</li>".join(contents.split("</li>", n)[:n]) + f'</li><li><a href="#videos">{p.t("Published on YouTube", "已在 YouTube 发布")}</a></li>' + contents.split("</li>", n)[n]
    buttons += f'<p class="keep"{keep(f"projects/{name}/", p.raw(w, "name"))}></p>'
    if name in STUDIO:
        top = studio_hero(p, w, buttons)
    else:
        top = (f'<div class="casehero"><div class="wrap"><p class="crumb"><a href="{p.url("projects/")}">{p.t("Projects", "项目")}</a></p>'
               f'<div><div>{status(p, pr.get("status", "In development"))}<h1>{p.v(w, "name")}</h1><p>{p.v(w, "description")}</p>{buttons}</div>{hero}</div></div></div>')
    later = d["cases"][(d["cases"].index(w) + 1) % len(d["cases"])]
    ending = (f'<nav class="next" aria-label="{p.t("More", "更多")}"><a href="{p.url("projects/")}">{p.t("All projects", "全部项目")}</a>'
              f'<a href="{p.url(f"projects/{slug(later)}/")}">{p.t("Next", "下一个")}: {p.v(later, "name")}</a>'
              f'<a href="{p.url("about/")}#contact">{p.t("Get in touch", "联系我")}</a></nav>')
    top += summary(p, d, w)
    if name == "local-meeting-copilot":
        top += try_card(p, d)
    if name == "xl01-site-robot":
        top += pet_card(p)
    return (top +
            f'<div class="wrap case"><aside><dl>{"".join(f"<dt>{k}</dt><dd>{v}</dd>" for k, v in facts)}</dl>{contents}</aside><div{attr("class", "story" if contents else "")}>{body}{"".join(scorecard(p, d, *e) for e in evaluations)}{comments(p, d, name) if contents else ""}{ending}</div></div>')


# Workflows, research, activity, about

def workflows_page(p, d):
    def one(w):
        rows = ((p.t("Input", "输入"), p.v(w, "input")), (p.t("Output", "输出"), p.v(w, "output")), (p.t("Test status", "测试状态"), p.t(w["test_status"])))
        return section(p.v(w, "name"), f'<p>{p.v(w, "description")}</p>{flow(p, p.raw(w["project"], "workflow"), p.v(w, "name"))}'
                       f'<dl class="io">{"".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in rows)}</dl>',
                       f'<a class="more" href="{p.url(f"projects/{slug(w)}/")}">{p.t("Project page", "项目页面")}<span class="sr"> {p.v(w, "name")}</span>{p.icon("arrow")}</a>', slug(w))
    lead = p.t("How each system moves from input to output, and where a person decides.", "每个系统如何从输入走到输出，以及在哪一步由人决定。")
    return f'<div class="wrap">{intro(p.t("Workflows", "工作流"), lead)}{"".join(map(one, d["cases"]))}</div>'


def bars(rows, total):
    def one(label, n):
        return (f'<tr><th scope="row">{label}</th><td><svg aria-hidden="true"><rect class="track" width="100%" height="100%" rx="3"/>'
                f'<rect class="fill" width="{n / max(total, 1) * 100:.1f}%" height="100%" rx="3"/></svg></td><td>{n}</td></tr>')
    return '<table class="bars"><tbody>' + "".join(one(*r) for r in rows) + "</tbody></table>"


def research_page(p, d):
    tests = {e["id"]: e for e in d["evaluations"]}
    skills = [a for a in d["skills"] if a["asset_type"] == "Skill"]
    rows = sorted((a for a in d["skills"] if a["quality"]["score"] is not None or a["id"] in tests), key=lambda a: (-(a["quality"]["score"] or 0), a["name"]))

    def line(a):
        e = tests.get(a["id"])
        passed = f"{e['passed']}/{e['tests']}" if e else "-"
        return (f'<tr><th scope="row"><a href="{p.url("skills/")}#{a["id"]}">{escape(a["name"])}</a></th><td>{tested(p, a)}</td><td>{score_text(p, a)}</td>'
                f'<td>{passed}</td><td>{p.v(a, "test_note") or "-"}</td></tr>')
    head = "".join(f'<th scope="col">{h}</th>' for h in (p.t("Skill", "技能"), p.t("Status", "状态"), p.t("Score", "评分"), p.t("Automated tests", "自动测试"), p.t("What was run", "运行内容")))
    table = (f'<div class="scroll" tabindex="0" role="region" aria-label="{p.t("Test evidence", "测试证据")}"><table><thead><tr>{head}</tr></thead>'
             f'<tbody>{"".join(map(line, rows))}</tbody></table></div>')
    method = "".join(f"<li>{p.t(en, zh)}</li>" for en, zh in (
        ("Verified means a real run passed. The note says what it covered.", "“已验证”表示实际运行通过，说明中写明覆盖范围。"),
        ("A score needs written evidence in all six areas. Without it, an item stays unrated.", "六个方面都有书面依据才会评分，否则保持未评级。"),
        ("Official skills are tools I use, not my own work.", "官方技能是我使用的工具，不是我的原创作品。")))
    by_cat = sorted(((p.v(c, "name"), sum(a["category"] == c["id"] for a in skills)) for c in d["categories"]), key=lambda r: -r[1])
    by_status = [(p.t(s), sum(a["test_status"] == s for a in skills)) for s in ("Verified", "Partially Tested", "Untested")]
    note = f'<p class="caption">{p.t(f"Out of {len(skills)} skills", f"共 {len(skills)} 个技能")}</p>'
    lead = p.t("Sourced notes, repeatable experiments and the evidence behind every label on this site.", "附来源的笔记、可重复的实验，以及本站每个标签背后的证据。")
    return (f'<div class="wrap">{intro(p.t("Research", "研究"), lead)}' + section(p.t("Notes and experiments", "笔记与实验"), knowledge(p, d["site"].get("knowledge", [])))
            + section(p.t("Test evidence", "测试证据"), f'{table}<ul class="method">{method}</ul>', "", "evaluation")
            + section(p.t("What the library covers", "技能库构成"), f'<div class="pair"><div><h3>{p.t("By category", "按分类")}</h3>{note}{bars([r for r in by_cat if r[1]], len(skills))}</div>'
                      f'<div><h3>{p.t("By test status", "按测试状态")}</h3>{note}{bars(by_status, len(skills))}</div></div>') + "</div>")


def activity_page(p, d):
    items = activity(d)
    kinds = [k for k in ("Release", "New skill", "Milestone", "Research", "Test result") if any(a["kind"] == k for a in items)]
    log = "".join(f'<details{" open" if i == 0 else ""}><summary>{c["version"]} <span>{c["date"]}</span></summary>{bullets(c["changes"])}</details>' for i, c in enumerate(d["changelog"]))
    lead = p.t("Releases, tests, skills, research and milestones. Every entry comes from a published release or a dated record.", "版本、测试、技能、研究和里程碑。每一条都来自已发布的版本或有日期的记录。")
    return (f'<div class="wrap">{intro(p.t("Activity", "动态"), lead)}'
            + chips("kind-filter", "kind", p.t("Filter by type", "按类型筛选"), [("", p.t("Everything", "全部"))] + [(k, p.t(k)) for k in kinds]) + feed(p, items, "h2")
            + section(p.t("Roadmap", "路线图"), f'<p>{p.t("Each item shows its current status.", "每一项都标明当前状态。")}</p>{roadmap(p, d["site"].get("roadmap", []))}', "", "roadmap")
            + section(p.t("Changelog of this site", "本站更新日志"), f'<div class="log" lang="en">{log}</div>', "", "changelog") + "</div>")


def about_page(p, d):
    contact = "".join(f'<li>{p.out(x["url"], p.v(x, "name"), "contact-out")}</li>' for x in d["site"].get("links", []) if not x["url"].startswith(SITE))
    lang, lab = ("zh" if p.zh else "en"), d["lab"]
    background = "".join(f'<h3>{title}</h3><ul class="cv">' + "".join(f'<li><strong>{escape(x["name"][lang])}</strong><span>{escape(x["text"][lang])}</span></li>' for x in lab[key]) + "</ul>"
                         for key, title in (("experience", p.t("Experience", "工作经历")), ("education", p.t("Education", "教育背景")), ("certifications", p.t("Certifications", "证书"))) if lab.get(key))
    rules = "".join(f"<li>{p.t(en, zh)}</li>" for en, zh in (
        ("Private and public data are stored apart. Only reviewed files reach this site.", "私有数据与公开数据分开存放，只有审核过的文件才会进入本站。"),
        ("Every public record is approved by its exact wording. An edit needs a new approval.", "每条公开记录都按准确文字批准，修改后需要重新批准。"),
        ("Secrets, personal paths and private terms are blocked automatically before publishing.", "发布前自动拦截密钥、个人路径和隐私词。"),
        ("Demos use invented data. Work for real clients or employers is not shown.", "演示使用虚构数据，不展示真实客户或雇主的工作。")))
    bio = p.t("XLWave Labs is a one-person lab. I am Isaac Wang, and I build AI workflows here with Claude and Python, then test what they can and cannot do. Most of them run on a local computer, so private material stays there.",
              "XLWave Labs 是一个人运营的实验室。我是 Isaac Wang，在这里用 Claude 和 Python 搭建 AI 工作流，并测试它们能做什么、不能做什么。大多数工作流在本地电脑上运行，私密资料不必离开电脑。")
    built = p.t("The projects, the skills and this site were built together with Claude. I set the goals, decide what is published and am responsible for it.",
                "这些项目、技能和本站都是与 Claude 共同完成的。目标和发布内容由我决定并负责。")
    privacy = p.t("This site counts page views and clicks without cookies or visitor IDs, and not at all when your browser asks not to be tracked.", "本站不使用 Cookie 或访客标识，只统计页面浏览和点击次数；浏览器开启“请勿跟踪”时完全不统计。") if d["counting"] else \
        p.t("This site sets no cookies and does not count your visits. Your browser keeps only your settings and the items you save. They stay on your device.", "本站不使用 Cookie，也不统计访问。浏览器只保存你的设置和你收藏的内容，这些都留在你的设备上。")
    commenting = p.t(" Comments load from giscus.app and GitHub only after you choose to show them.", "只有在你点击显示评论后，页面才会连接 giscus.app 和 GitHub。") if (d.get("comments") or {}).get("category_id") or d["preview"] else ""
    return (f'<div class="wrap">{intro(p.t("About XLWave Labs", "关于 XLWave Labs"), p.t(*POSITION))}<div class="prose"><p>{bio}</p>'
            f'<h2>{p.t("How it is reviewed", "如何审核")}</h2><ul>{rules}</ul><h2>{p.t("Built with AI", "使用 AI 开发")}</h2><p>{built}</p>'
            f'<h2 id="background">{p.t("Background", "背景")}</h2>{background}'
            f'<h2>{p.t("Privacy", "隐私")}</h2><p>{privacy}{commenting}</p><h2 id="contact">{p.t("Contact", "联系方式")}</h2><ul class="links">{contact}</ul></div></div>')


# Research notes written in Markdown: content/carbon/<slug>/README.md, with the sources table evidence.csv beside it

def long_date(p, iso):
    d = date.fromisoformat(iso)
    return f"{d.year} 年 {d.month} 月 {d.day} 日" if p.zh else f"{d.day} {d:%B %Y}"


def inline(text, sources):
    """Escape a line of Markdown, then add bold, links and [E1]-style source links."""
    out = escape(text, quote=False)
    out = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", out)
    out = re.sub(r"\[([^\]]+)\]\((https://[^)\s]+)\)", r'<a href="\2">\1</a>', out)
    return re.sub(r"\[(E\d+)\]", lambda m: f'<a class="cite" href="#{m[1]}">[{m[1]}]</a>' if m[1] in sources else m[0], out)


def markdown(text, sources):
    """Enough Markdown for a note: ## headings, paragraphs and - lists. The # title and dateline are left out (the page writes them)."""
    html, para, items = [], [], []

    def flush():
        if para:
            html.append(f"<p>{inline(' '.join(para), sources)}</p>")
            para.clear()
        if items:
            html.append("<ul>" + "".join(f"<li>{inline(i, sources)}</li>" for i in items) + "</ul>")
            items.clear()
    lines = text.splitlines()
    for line in lines[next(i for i, x in enumerate(lines) if x.startswith("## ")):]:
        if line.startswith("## "):
            flush()
            html.append(f"<h2>{inline(line[3:], sources)}</h2>")
        elif line.startswith("- "):
            if para:
                flush()
            items.append(line[2:])
        elif not line.strip():
            flush()
        else:
            para.append(line.strip())
    flush()
    return "".join(html)


def note_page(p, d, n):
    k, folder = d["lab"]["carbon"], REPO / "content" / "carbon" / n["slug"]
    with open(folder / "evidence.csv", encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    sources = {r["id"] for r in rows}
    table = "".join(f'<tr id="{escape(r["id"])}"><th scope="row">{escape(r["id"])}</th><td>{escape(r["claim"])}</td><td>{escape(r["as_of"])}</td>'
                    f'<td>{p.out(r["url"], escape(r["source"]), "source-out")}</td><td>{escape(r["confidence"])}</td></tr>' for r in rows if r["url"].startswith("https://"))
    head = "".join(f'<th scope="col">{h}</th>' for h in ("ID", "Claim", "As of", "Source", "Confidence"))
    english = f'<p class="caption">{p.t("", "本文只有英文版。")}</p>' if p.zh else ""
    return (f'<div class="wrap note"><p class="crumb"><a href="{p.url("research/")}">{p.t("Research", "研究")}</a> / {p.t(k["name"], k["name_zh"])}</p>'
            f'<article lang="en"><h1>{escape(n["title"])}</h1>{english}'
            f'<p class="meta">Research note. Published <time datetime="{n["published"]}">{long_date(Page("en", "", "", ""), n["published"])}</time>. '
            f'Sources checked {long_date(Page("en", "", "", ""), n["checked"])}.</p><p class="disclaimer">{escape(k["disclaimer"])}</p>'
            f'{markdown((folder / "README.md").read_text(encoding="utf-8"), sources)}'
            f'<h2 id="sources">Sources</h2><div class="scroll" tabindex="0" role="region" aria-label="Sources"><table><thead><tr>{head}</tr></thead><tbody>{table}</tbody></table></div>'
            f'<p>Source files: {p.out(n["source"], "the note and its sources table on GitHub", "github/note")}.</p></article>'
            f'<p class="next"><a href="{p.url("research/")}">{p.t("All research", "全部研究")}</a> · <a href="{p.url("about/")}#contact">{p.t("Contact", "联系方式")}</a></p></div>')


# The document around every page

def page_list(d):
    """(path, titles, descriptions, body renderer, share image) for every page."""
    def titles(en, zh):
        return f"{en} | {LAB}", f"{zh} | {LAB}"
    out = [("", (f"{LAB}: Turning Ideas Into Intelligent Systems", f"{LAB}：AI 项目、工作流与技能"),
            ("AI projects, workflows and Claude skills by XLWave Labs, with real output, test results and limits.", "XLWave Labs 的 AI 项目、工作流和 Claude 技能，附真实输出、测试结果和局限。"), overview, "home"),
           ("skills/", titles("Skills library", "技能库"), ("Search original Claude skills and the official skills in use, with licenses, sources and test evidence.", "搜索原创 Claude 技能和在用的官方技能，附许可、来源和测试证据。"), skills_page, "home"),
           ("projects/", titles("Projects", "项目"), ("AI projects for meetings, publishing, video and skill management, each with its design, real output and limits.", "面向会议、出版、视频和技能管理的 AI 项目，附设计、真实输出和局限。"), projects_page, "home"),
           ("workflows/", titles("Workflows", "工作流"), ("Step-by-step diagrams of AI workflows, from input to output, with the points where a person decides.", "AI 工作流从输入到输出的分步图解，以及由人决定的环节。"), workflows_page, "home"),
           ("research/", titles("Research", "研究"), ("Sourced research notes, repeatable AI experiments and the test evidence behind each skill.", "附来源的研究笔记、可重复的 AI 实验，以及每个技能的测试证据。"), research_page, "home"),
           ("activity/", titles("Activity", "动态"), ("Dated releases, test results, skills, research notes and milestones, plus the roadmap.", "带日期的版本、测试结果、技能、研究笔记和里程碑，以及路线图。"), activity_page, "home"),
           ("about/", titles("About", "关于"), ("Who runs XLWave Labs, their background, how the work is reviewed and how to get in touch.", "XLWave Labs 由谁运营、个人背景、如何审核内容，以及联系方式。"), about_page, "home"),
           ("search/", titles("Search", "搜索"), ("Search the skills, projects and research of XLWave Labs in one place, and open the items you saved.", "一处搜索 XLWave Labs 的技能、项目和研究，并查看你收藏的内容。"), search_page, "home")]
    for n in d["lab"]["carbon"]["notes"]:
        out.append((f'carbon/{n["slug"]}/', (f'{n["title"]} | {LAB}', f'{n.get("title_zh") or n["title"]} | {LAB}'), (n["summary"], n.get("summary_zh") or n["summary"]),
                    lambda p, d, n=n: note_page(p, d, n), "home"))
    for w in d["cases"]:
        out.append((f"projects/{slug(w)}/", titles(w["name"], w.get("name_zh") or w["name"]), (w["description"], w.get("description_zh") or w["description"]),
                    lambda p, d, w=w: project_page(p, d, w), slug(w)))
    return out


def structured(p, path, desc, d):
    person = {"@type": "Organization", "name": "XLWave Labs", "url": "https://wxl0304.github.io/", "sameAs": ["https://github.com/WXL0304"]}
    w = next((w for w in d["cases"] if path == f"projects/{slug(w)}/"), None)
    if w:
        data = {"@type": "SoftwareSourceCode", "name": w["name"], "description": w["description"], "programmingLanguage": "Python", "author": person}
        if w["project"].get("repo"):
            data["codeRepository"] = w["project"]["repo"]
    elif not path:
        data = {"@type": "WebSite", "name": LAB, "url": p.base + "/", "description": desc, "publisher": person}
    else:
        return ""
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", **data}, ensure_ascii=False).replace("<", "\\u003c") + "</script>"


def xl01(p, robot):
    """XL-01, the robot guide in the corner (assets/xl01.js). The page works the same without it."""
    if not robot.get("stage"):
        return ""
    return (f'<link rel="stylesheet" href="{p.asset("xl01.css")}">\n'
            f'<script src="{p.asset("xl01.js")}" data-stage="{p.root}assets/{robot["stage"]}" data-guide="{p.root}data/guide.json?v={p.version}" data-answers="{p.asset("answers.js")}" data-facts="{p.root}data/answers.{"zh" if p.zh else "en"}.json?v={p.version}" '
            f'data-home="{p.url("")}" data-lang="{"zh" if p.zh else "en"}"{attr("data-agent", escape(robot.get("agent", "")))} defer></script>\n')


def render(d, page, lang, base, version, analytics=""):
    path, title, desc, body, image = page
    # Cloud-first: a project added in the cloud may not have a bespoke share image yet.
    if not (Path(__file__).resolve().parent.parent / "dashboard" / "assets" / "og" / f"{image}.png").is_file():
        image = "home"
    p = Page(lang, path, base, version)
    i = int(p.zh)
    t, s = escape(title[i]), escape(desc[i])
    other = p.root + path if p.zh else p.home + "zh/" + path
    nav = "".join(f'<a href="{p.url(u)}"{attr("aria-current", "page" if path == u else "true" if u and path.startswith(u) else "")}>{p.t(en, zh)}</a>' for u, en, zh in NAV)
    content = body(p, d)
    showcase = "" if path else f'<link rel="stylesheet" href="{p.asset("showcase.css")}">\n<script src="{p.asset("showcase.js")}" defer></script>\n'
    if not path:   # the home page has its own layout on top of the showcase styles
        showcase += f'<link rel="stylesheet" href="{p.asset("redesign.css")}">\n<script src="{p.asset("redesign.js")}" defer></script>\n'
    if any(path == f"projects/{n}/" for n in STUDIO):
        showcase = f'<link rel="stylesheet" href="{p.asset("studio.css")}">\n<script src="{p.asset("studio.js")}" defer></script>\n'
    if path == "projects/local-meeting-copilot/":
        showcase = f'<link rel="stylesheet" href="{p.asset("try.css")}">\n<script src="{p.asset("try.js")}" defer></script>\n'
    if path == "projects/xl01-site-robot/":
        showcase = f'<link rel="stylesheet" href="{p.asset("try.css")}">\n'
    if path == "search/":
        showcase = f'<script type="module" src="{p.asset("search.js")}"></script>\n'
    robot = d.get("xl01") or {}
    connect = " ".join(x for x in (analytics, robot.get("agent", "")) if x)
    csp = "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'" + (f"; connect-src 'self' {connect}" if connect else "")
    if 'id="load-comments"' in content:
        csp = csp.replace("style-src 'self'; script-src 'self'", f"style-src 'self' {COMMENTS_HOST}; script-src 'self' {COMMENTS_HOST}; frame-src {COMMENTS_HOST}")
    preview = f'<p class="notice wrap">{p.t("Private preview. This content has not been approved for publication.", "私有预览：以下内容尚未批准公开。")}</p>' if d["preview"] else ""
    return f"""<!DOCTYPE html>
<html lang="{'zh-CN' if p.zh else 'en'}"{attr('data-count', escape(analytics))}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{t}</title>
<meta name="description" content="{s}">
<meta http-equiv="Content-Security-Policy" content="{csp}">
<link rel="canonical" href="{base}/{'zh/' if p.zh else ''}{path}">
<link rel="alternate" hreflang="en" href="{base}/{path}">
<link rel="alternate" hreflang="zh" href="{base}/zh/{path}">
<link rel="alternate" hreflang="x-default" href="{base}/{path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{LAB}">
<meta property="og:title" content="{t}">
<meta property="og:description" content="{s}">
<meta property="og:url" content="{base}/{'zh/' if p.zh else ''}{path}">
<meta property="og:image" content="{base}/assets/og/{image}.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0D1726">
<link rel="icon" href="{p.asset('icon.svg')}" type="image/svg+xml">
<link rel="preload" href="{p.root}assets/fonts/space-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{p.root}assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{p.asset('tokens.css')}">
<link rel="stylesheet" href="{p.asset('styles.css')}">
<script src="{p.asset('theme.js')}"></script>
<script src="{p.asset('app.js')}" defer></script>
{showcase}{xl01(p, robot)}{structured(p, path, desc[0], d)}
</head>
<body{attr('class', 'workbench' if path else 'showcase rd')}>
<a class="skip" href="#main">{p.t('Skip to content', '跳到正文')}</a>
<header><div class="wrap"><a class="brand" href="{p.url('')}">{p.icon('mark')}{LAB}</a><nav class="wide" aria-label="{p.t('Main', '主导航')}">{nav}</nav><details class="menu"><summary>{p.t('Menu', '菜单')}</summary><nav aria-label="{p.t('Main', '主导航')}">{nav}<a class="find" href="{p.url('search/')}"{attr("aria-current", "page" if path == "search/" else "")}>{p.t('Search', '搜索')}</a></nav></details>
<div class="tools"><a class="find" href="{p.url('search/')}"{attr("aria-current", "page" if path == "search/" else "")}>{p.icon('search')}<span class="sr">{p.t('Search and saved items', '搜索和收藏')}</span></a><a href="{other}" hreflang="{'en' if p.zh else 'zh'}" lang="{'en' if p.zh else 'zh'}">{'英文' if p.zh else 'Chinese'}</a><button id="theme" type="button">{p.icon('theme')}<span class="sr">{p.t('Switch light or dark theme', '切换浅色或深色主题')}</span></button></div></div></header>
<main id="main">{preview}{content}</main>
<footer><div class="wrap"><p>{LAB}</p><p>{p.t('Updated', '更新于')} <time datetime="{d['updated']}">{d['updated']}</time></p><p>{p.out(REPO_URL, p.t('Source on GitHub', 'GitHub 源代码'), 'github/footer')}</p></div></footer>
</body>
</html>
"""


def sitemap(base, paths, updated, single=()):
    urls = "".join(f"<url><loc>{base}/{z}{x}</loc><lastmod>{updated}</lastmod></url>\n" for x in paths for z in ("", "zh/"))
    urls += "".join(f"<url><loc>{base}/{x}</loc></url>\n" for x in single)   # pages in one language only
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n'
