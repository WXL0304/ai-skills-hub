# Maintenance guide

Nothing becomes public without a named approval. Commands run from the repository folder.

## Every two weeks (5 minutes)

1. `python scripts/hub.py traffic` saves traffic before GitHub drops it.
2. `python scripts/hub.py scan` lists new or changed skills.

## Every month

The Quality workflow fails when a project evaluation is overdue. Measure again, update `data/scorecards.json`, then follow the [evaluation process](project-evaluation.md).

## When something changes

| Change | Edit | Then |
|---|---|---|
| A skill or project | `data/` on a branch, or `private/curation.json`, then `approve` and `add --ids` | `propose`, then a pull request |
| Anything visitors can see | Add a dated entry to `milestones` in `data/site.json`, both languages | `python scripts/activity_check.py` checks the last commit; pull requests run it |
| Roadmap, capabilities | `data/site.json` on a branch | The same |
| A test was run | `python scripts/hub.py test` | `propose` |
| A project's results | `data/scorecards.json` | `scorecards.py --record`, `scorecards.py`, then `propose` |
| A new project | Copy the [project charter](templates/project-charter.md) | Add its scorecard first; the checks fail without one |
| A new project picture | Run the program, save 1200 × 750 WebP in `dashboard/assets/media`, name it in `media` with a description | Look at it for private details, then the same |
| A project's cover, name or sentence | `scripts/covers/panels.html`, `content/covers.json`, `data/workflows.public.json` | `node scripts/covers/render.mjs`, look at the pictures, then the same |
| Colours, fonts, layout | `dashboard/assets` | Browser checks below |
| A release on GitHub | Nothing | `propose` reads the releases itself |

The GitHub profile refreshes its numbers and releases once a day and commits only when one changed.

## Before publishing

```
python scripts/hub.py audit
python scripts/hub.py preview
node tests/browser/quality.mjs ../private/preview-site
```

Add `--lighthouse` after a design change. Goals: performance 90, accessibility 95, best practices 90, search 90. The browser checks need Node 22 or later and Chrome; set `CHROME_PATH` if Chrome is somewhere unusual.

Pull `main` first and work on a branch. Run `propose`, read the file list, then `propose --confirm`, and open a pull request. The [cloud-first rules](cloud-first.md) explain why. After the merge, run `sync` to refresh the private backup.

## After publishing

Open the Actions tab and confirm that Deploy passed. Open the home page, one project and the Chinese version. For a new version, add it to `CHANGELOG.md` before publishing, then run `release`.

## If something goes wrong

| Problem | Do |
|---|---|
| Deploy failed | The old site stays online. Read the first red step, fix it, run `audit`, open another pull request |
| The new site is wrong | `git revert <commit>` and push. The previous version returns in a few minutes |
| Private information was published | Set the repository to private, remove the text, replace any exposed key, then ask GitHub Support to clear cached copies. History keeps old text, so a revert is not enough |
| Lighthouse dropped | Compare picture sizes and new files first |
| A traffic reading is refused | Sign in again with `gh auth login`, or import the CSV |

## Every quarter

- Run `python scripts/hub.py portfolio` and fix the lowest score first.
- Check each project's status word is still true, and archive what is no longer maintained.
- Look for new major versions of the GitHub Actions used in `.github/workflows`.
