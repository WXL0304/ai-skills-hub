"""What XL-01, the site's robot guide, can answer: built from the same public data as the pages (standard library only).

Every answer is a sentence already on the site (a page or project description, a skill summary, the counts on the
Overview) plus links into the site. Nothing here is invented for the robot. Output: data/guide.json, {"en": ..., "zh": ...}.
"""
import gzip
import hashlib
import json
import re
import shutil
from pathlib import Path

import site_pages as sp

MASCOT_URL = sp.REPO_URL + "/tree/main/mascot"


# Everyday words for a topic. A visitor asks about "the owl", not about "3D character creation".
TOPICS = {
    "activity-book-production": ["book", "books", "puzzle", "amazon", "kdp", "children", "书", "绘本", "图书", "谜题", "亚马逊", "儿童"],
    "local-meeting-copilot": ["meeting", "meetings", "call", "会议", "开会"],
    "3d-character-creation": ["owl", "character", "blender", "3d model", "3d modelling", "猫头鹰", "角色", "建模"],
    "xl01-site-robot": ["desk pet", "3d robot", "mascot", "桌宠", "桌面宠物", "吉祥物"],
    "3d-host-explainer-video": ["host", "presenter", "主持人"],
    "animated-explainer-video": ["explainer", "explainer video", "animation", "animated", "科普", "科普视频", "动画"],
    "carbon-intelligence": ["carbon price", "carbon data", "carbon market data", "market data", "supply", "碳价", "碳市场数据", "碳价格"],
    "skills-hub-maintenance": ["maintenance", "privacy", "隐私"],
    "linkedin-weekly": ["linkedin column", "weekly column", "领英", "周报", "专栏"],
    "website-design": ["design", "website design", "layout", "colour", "color", "设计", "网页设计", "配色"],
}


ANSWERS = Path(__file__).resolve().parent.parent / "content" / "answers"
ENGINE = ANSWERS.parent.parent / "dashboard" / "assets" / "answers.js"


def _lines(name):
    return [x for x in (ANSWERS / name).read_text(encoding="utf-8").splitlines() if x.strip() and not x.startswith("# ")]


def answers(d, lang):
    """content/answers/ for one language, with the counts filled in from the site's data. See docs/visitor-answers.md."""
    s = d["stats"]
    counts = {"projects": s["active_workflows"], "custom": s["custom_skills"], "official": s["total_skills"] - s["custom_skills"],
              "verified": sum(x["source"] == "Custom" and x["test_status"] == "Verified" for x in d["skills"])}
    side = int(lang == "zh")
    facts, topic = [], ""
    for x in _lines("facts.txt"):
        if x.startswith("## "):
            topic = x[3:].strip()
        elif x.startswith("= "):
            facts.append({"id": x[2:].strip(), "topic": topic})
        elif x.startswith(lang + "? "):
            facts[-1]["ask"] = [q.strip() for q in x[4:].split(";") if q.strip()]
        elif x.startswith(lang + "+ "):
            facts[-1]["then"] = [q.strip() for q in x[4:].split(";") if q.strip()]
        elif x.startswith(lang + ": "):
            facts[-1]["text"] = re.sub(r"\{(projects|custom|official|verified)\}", lambda m: str(counts[m[1]]), x[4:].strip())
        elif x.startswith("link: "):
            facts[-1]["links"] = [{"label": "GitHub: " + u.split("/")[4] if u.count("/") > 3 and "github.com" in u else "", "url": u} for u in x[6:].split()]
    words, topics = {}, {}
    for x in _lines("words.txt"):
        name, _, both = x.partition(": ")
        words[name] = both.split(" | ")[side].split()
    for x in _lines("subjects.txt"):
        name, _, both = x.partition(": ")
        name, _, url = name.partition(" -> ")
        topics[name] = {"url": url, "words": both.split(" | ")[side].split()}
    return {"key": answers_key(), "words": words, "topics": topics, "facts": facts}


def answers_key():
    """Names the state of the answers and of the program that learns them: a table made from another state is not used."""
    files = [ANSWERS / n for n in ("facts.txt", "words.txt", "subjects.txt")] + [ENGINE]
    return hashlib.sha256(b"".join(f.read_bytes().replace(b"\r\n", b"\n") for f in files)).hexdigest()[:16]


def write_answers(d, lang, folder, write, dumps):
    """answers.<lang>.json is what a visitor loads: the answers, and the table learned from the examples (scripts/xl01_learn.mjs).
    examples.<lang>.json also holds the examples, for a browser that cannot read the table or when the table is out of date."""
    full, table = answers(d, lang), ANSWERS / f"table.{lang}.bin"
    write(folder / f"examples.{lang}.json", dumps(full))
    fresh = table.exists() and json.loads(gzip.decompress(table.read_bytes()).split(b"\n", 1)[0])["key"] == full["key"]
    if fresh:
        shutil.copyfile(table, folder / table.name)
    else:
        print(f"Note: content/answers/{table.name} is out of date; XL-01 starts slower. Run node scripts/xl01_learn.mjs, then build again.")
    write(folder / f"answers.{lang}.json", dumps({**full, "table": table.name if fresh else "", "facts": [{k: v for k, v in f.items() if k not in ("ask", "then")} for f in full["facts"]]}))


def _skill_words(a):
    words = {a["name"], a["name"].replace("-", " ")}
    return [w for w in words if len(w) >= 3]


def guide(d):
    out = {}
    s = d["stats"]
    verified = sum(a["source"] == "Custom" and a["test_status"] == "Verified" for a in d["skills"])
    pages = {path: (title, desc) for path, title, desc, *_ in sp.page_list(d)}
    for lang in ("en", "zh"):
        zh = lang == "zh"
        T = (lambda en, z: z if zh else en)
        V = (lambda o, k: (zh and o.get(k + "_zh")) or o.get(k) or "")
        title = lambda path: pages[path][0][int(zh)].split(" | ")[0]
        desc = lambda path: pages[path][1][int(zh)]
        link = lambda path, label=None: {"label": label or title(path), "url": path}
        cases = d["cases"]
        e = []
        add = lambda keys, text, links=(): e.append({"keys": [k for k in keys if k], "text": text, "links": list(links)})
        add(["xl-01", "xl01", "who are you", "your name", "what are you", "robot", "你是谁", "你叫", "机器人", "你是什么"],
            T("I'm XL-01, the robot guide of XLWave Labs. I can point you to the projects, skills, research and news on this site. "
              "For now I answer only from what is on these pages; I'm not connected to an AI model.",
              "我是 XL-01，XLWave Labs 的机器人向导。我可以带你去看网站上的项目、技能、研究和动态。"
              "现在我只用网站上已有的内容回答，还没有连接大模型。"),
            [link("projects/xl01-site-robot/", T("What I can do", "我会做什么")), link("projects/3d-character-creation/#xl01", T("How I was made", "我是怎么做出来的")), {"label": T("My code on GitHub", "我的代码（GitHub）"), "url": MASCOT_URL}])
        add(["xlwave", "this site", "what is this", "lab", "about you", "这个网站", "这是什么", "实验室", "做什么"],
            (sp.POSITION[1] if zh else sp.POSITION[0]) + " " + T(f"There are {s['active_workflows']} projects, {s['custom_skills']} original skills ({verified} verified by a real run) and {s['total_skills'] - s['custom_skills']} official skills in use.",
                f"这里有 {s['active_workflows']} 个项目、{s['custom_skills']} 个原创技能（其中 {verified} 个经实际运行验证），以及 {s['total_skills'] - s['custom_skills']} 个在用的官方技能。"),
            [link(""), link("about/")])
        add(["skill", "skills", "claude skill", "install", "技能", "安装"],
            desc("skills/") + " " + T(f"{s['custom_skills']} original, {s['total_skills'] - s['custom_skills']} official.", f"原创 {s['custom_skills']} 个，官方 {s['total_skills'] - s['custom_skills']} 个。"),
            [link("skills/")])
        add(["project", "projects", "portfolio", "work", "项目", "作品"],
            desc("projects/"), [link("projects/")] + [link(f"projects/{sp.slug(w)}/", V(w, "name")) for w in cases[:3]])
        add(["workflow", "workflows", "流程", "工作流"], desc("workflows/"), [link("workflows/")])
        add(["research", "experiment", "evidence", "test result", "研究", "实验", "证据", "测试"], desc("research/"), [link("research/")])
        add(["activity", "news", "release", "roadmap", "latest", "new", "update", "动态", "最新", "版本", "路线图", "更新"], desc("activity/"), [link("activity/")])
        add(["about", "who runs", "author", "isaac", "background", "关于", "作者", "背景", "谁做的"], desc("about/"), [link("about/")])
        add(["contact", "linkedin", "github", "reach", "联系", "联系方式"],
            T("The About page lists where to find XLWave Labs.", "“关于”页列出了可以找到 XLWave Labs 的地方。"),
            [{"label": T("Contact", "联系方式"), "url": "about/#contact"}])
        if d["site"].get("tour"):
            add(["demo", "video", "tour", "演示", "视频"], V(d["site"]["tour"], "text"), [{"label": T("Play the tour", "播放演示"), "url": "#tour"}])
        add(["try", "meeting copilot", "copilot", "试试", "会议助手"],
            T("The page of the meeting copilot has a card with recorded answers that you can switch between.", "会议助手的项目页有一张卡片，可以切换查看录好的回答。"),
            [{"label": T("Try it", "试一试"), "url": "projects/local-meeting-copilot/#recorded-answers"}])
        for n in d["lab"]["carbon"]["notes"]:
            add(["carbon", "corsia", "emission", "碳", "碳市场", "减排"], V(n, "summary"), [link(f'carbon/{n["slug"]}/', V(n, "title"))])
        for w in cases:
            add([w["name"], w.get("name_zh"), sp.slug(w).replace("-", " "), *TOPICS.get(sp.slug(w), [])], V(w, "description"), [link(f"projects/{sp.slug(w)}/", V(w, "name"))])
        for a in d["skills"]:
            add(_skill_words(a), f'{a["name"]}: {V(a, "description")}', [{"label": a["name"], "url": f'skills/#{a["id"]}'}])
        out[lang] = {
            "entries": e,
            "titles": {**{path: title(path) for path in pages}, "about/#contact": T("Contact", "联系方式"), "about/#background": T("Background", "背景"),
                       "https://www.amazon.com/dp/B0HVB7R5KZ": T("The book on Amazon.com", "Amazon.com 上的商品页"),
                       "projects/#self-check": T("How projects are scored", "项目如何评分"), "projects/local-meeting-copilot/#recorded-answers": T("Try it", "试一试")},
            "hello": T("Hi, I'm XL-01. Ask me about this site, or pick a question below.", "你好，我是 XL-01。可以问我这个网站的内容，也可以点下面的问题。"),
            "greet": T("Hi! I'm XL-01. Click me if you need a guide.", "你好！我是 XL-01，需要向导就点我。"),
            "back": T("Oh, you're back!", "你回来啦！"),
            "unknown": T("I can't answer that one yet. Let me show you around instead; these pages are a good place to start:",
                         "这个问题我还答不上来。要不先随便逛逛，可以从这几页开始："),
            "unknown_detail": T("I'm not sure about that detail, and I don't want to guess. Here is what I can tell you:", "这个细节我不太确定，就不乱猜了。先说说我知道的："),
            "fallback": [link("projects/"), link("skills/"), link("research/"), link("about/")],
            "suggest": [T("What is XLWave Labs?", "XLWave Labs 是做什么的？"), T("Show me the projects", "带我看看项目"),
                        T("Which skills can I install?", "有哪些技能可以安装？"), T("Who are you?", "你是谁？")],
            "note": T("XL-01 answers from this site's pages only. It is not connected to an AI model yet, and nothing you type is sent anywhere.",
                      "XL-01 只用本站页面的内容回答，还没有连接大模型，你输入的内容不会发送到任何地方。"),
            "note_agent": T("Questions are sent to XLWave Labs' AI agent to answer.", "问题会发送给 XLWave Labs 的 AI 助手来回答。"),
        }
    return out
