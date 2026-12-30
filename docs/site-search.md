# Site search and saved items

One search over the site's skills, projects and research, and a star that keeps an item in the visitor's own browser. Both run without a server and without an AI model.

## What was taken from qmd

[qmd](https://github.com/tobi/qmd) by Tobi Lutke (MIT, version 2.9.0, commit `efce8a2`) is a search engine for Markdown files on one's own computer. The site uses its method, written again. **No code of qmd is copied or shipped.**

| Idea in qmd | Here |
|---|---|
| Documents cut at their headings | `scripts/site_search.py` cuts each page at its `h2` headings; a result links to the section that fits best |
| BM25 with extra weight for titles (4 for the title, 1.5 for the path) | The same weights for the title and for headings or the description (`FIELD` in `search.js`) |
| The question goes to two searches | Ranked once over whole pages and once over single sections |
| Query expansion by a language model | Words that mean the same, from `content/answers/words.txt`, and the names visitors use for each project, from `subjects.txt`. No model |
| Reciprocal rank fusion, k = 60, the question's own lists count double, +0.05 for a first place and +0.02 for places two and three | The same |
| Chinese text split so that it can be found without a word list | Neighbouring pairs of characters |
| Search by meaning (vectors), re-ranking by a model, MCP server, command line | **Not used.** They need Node.js, a database file and local models, and this site is static |

## The index

`python scripts/generate_dashboard.py` writes `data/search.en.json` and `data/search.zh.json` from the finished pages on every build, so new, changed and removed content is picked up without a separate step. Nobody edits the index by hand.

Included: all skills and commands, all project pages, the carbon notes, the listed research, and the pages Skills, Projects, Workflows, Research, Activity and About. Left out: the home page (its text comes from the other pages), the search page itself, and the two demos (single tools without text to read).

Only the search page loads the index, at about 70 KB compressed.

## Saved items

The browser keeps a list of page addresses, newest first, in `localStorage` under `hub-saved`, for example `["skills/#skill-qmd", "projects/carbon-intelligence/"]`. The site sends the list nowhere. Both languages share the list. Damaged data reads as an empty list, addresses that no longer exist are skipped, and a message on the screen says so when the browser refuses to save. The list does not move to another device, and clearing the browser's data removes it.

A search asks no search service. The words are kept in the page address (`?q=`), so a reload or a shared link shows them to the host of the site.

## Checks

```
python scripts/generate_dashboard.py
node --test tests/search.test.mjs
node tests/browser/quality.mjs
node tests/browser/engines.mjs chrome=PATH edge=PATH firefox=GECKODRIVER,FIREFOX webkit=WEBKITWEBDRIVER,MINIBROWSER
```

ChatGPT wrote two sets of 40 questions from the public site. The first run of set 1 gave 35 right. The ranking was then improved, and set 2, which was new, gave 37 of 40 on its first run. The ranking was not changed after that.

## Known limits

- It finds words and listed synonyms, not meaning.
- Set 2 missed "Carbon at Risk 第五期", "世界银行 MRV 证书" and "December 22 releases".
- WebKit was tested with WebKitGTK on Linux, not with Safari on a Mac or an iPhone.

## Going back

The live site is rebuilt from the `main` branch of this repository (`HUB_VERSION` in `wxl0304.github.io` says `main`). The state before this change is kept in the branch `pre-site-search-2026-12-30` (commit `100b57b`). Two ways back:

1. Put `100b57b` in `HUB_VERSION` and push. The site is rebuilt from that commit at once.
2. Or revert the merge on `main`: `git revert -m 1 <merge commit>`. The next rebuild, at most every 30 minutes, uses it.

Saved items in visitors' browsers do no harm to the earlier version, which does not read them.
